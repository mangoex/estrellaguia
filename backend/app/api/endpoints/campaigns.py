import secrets
from collections import Counter
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.schemas import AddTargetsRequest, CampaignCreate, CampaignPatch
from app.core.auth import get_current_user, get_visible_user_ids, require_admin
from app.core.campaign_policy import closing_has_occurred, is_campaign_open
from app.core.excel_io import parse_responses_file
from app.core.scoring_360 import score_360_response
from app.core.scoring_clima import score_clima_response
from app.db.models import EvaluationTarget, SurveyCampaign, SurveyResponse, SurveyTemplate, User
from app.db.session import get_db

router = APIRouter(prefix="/api/campaigns", tags=["campaigns"])


def _gen_hash() -> str:
    return secrets.token_urlsafe(12)


def serialize_campaign(
    campaign: SurveyCampaign,
    visible_user_ids: Optional[set] = None,
) -> dict:
    template = campaign.template
    targets_out = []
    for t in campaign.targets:
        if visible_user_ids is not None and t.evaluated_user_id not in visible_user_ids:
            continue
        role_counts = Counter(
            (r.evaluator_role or "otro").lower() for r in t.responses if r.evaluator_role
        )
        targets_out.append(
            {
                "id": t.id,
                "evaluated_user_id": t.evaluated_user_id,
                "evaluated_name": t.evaluated_user.name if t.evaluated_user else "",
                "evaluated_area": t.evaluated_user.area if t.evaluated_user else "",
                "link_hash": t.link_hash,
                "is_active": t.is_active,
                "response_count": len(t.responses),
                "role_counts": dict(role_counts),
            }
        )

    return {
        "id": campaign.id,
        "template_id": campaign.template_id,
        "template_name": template.name if template else "",
        "title": campaign.title,
        "category": template.category if template else "",
        "link_hash": campaign.link_hash,
        "is_active": campaign.is_active,
        "fecha_fin": campaign.fecha_fin.isoformat() if campaign.fecha_fin else None,
        "created_at": campaign.created_at.isoformat() if campaign.created_at else None,
        "response_count": len(campaign.responses),
        "accepting_responses": is_campaign_open(campaign),
        "closing_has_occurred": closing_has_occurred(campaign),
        "targets": targets_out,
    }


@router.get("")
def list_campaigns(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaigns = db.query(SurveyCampaign).order_by(SurveyCampaign.id.desc()).all()
    visible_set = None if current_user.role == "admin" else set(get_visible_user_ids(current_user, db))
    return [serialize_campaign(c, visible_user_ids=visible_set) for c in campaigns]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_campaign(
    payload: CampaignCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    tpl = db.query(SurveyTemplate).filter(SurveyTemplate.id == payload.template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Plantilla no encontrada")

    is_target_mode = tpl.category in ("EVAL_180", "EVAL_360")
    campaign = SurveyCampaign(
        template_id=tpl.id,
        title=payload.title.strip(),
        link_hash=None if is_target_mode else _gen_hash(),
        is_active=True,
        fecha_fin=payload.fecha_fin,
    )
    db.add(campaign)
    db.flush()

    if is_target_mode and payload.evaluated_user_ids:
        seen = set()
        for uid in payload.evaluated_user_ids:
            if uid in seen:
                continue
            seen.add(uid)
            user = db.query(User).filter(User.id == uid).first()
            if user:
                db.add(
                    EvaluationTarget(
                        campaign_id=campaign.id,
                        evaluated_user_id=user.id,
                        link_hash=_gen_hash(),
                        is_active=True,
                    )
                )

    db.commit()
    db.refresh(campaign)
    return serialize_campaign(campaign)


@router.patch("/{campaign_id}")
def patch_campaign(
    campaign_id: int,
    payload: CampaignPatch,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    campaign = db.query(SurveyCampaign).filter(SurveyCampaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaña no encontrada")

    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(campaign, k, v)
    db.commit()
    db.refresh(campaign)
    return serialize_campaign(campaign)


@router.post("/{campaign_id}/targets")
def add_campaign_targets(
    campaign_id: int,
    payload: AddTargetsRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    campaign = db.query(SurveyCampaign).filter(SurveyCampaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaña no encontrada")

    existing_uids = {t.evaluated_user_id for t in campaign.targets}
    for uid in payload.evaluated_user_ids:
        if uid in existing_uids:
            continue
        user = db.query(User).filter(User.id == uid).first()
        if user:
            db.add(
                EvaluationTarget(
                    campaign_id=campaign.id,
                    evaluated_user_id=user.id,
                    link_hash=_gen_hash(),
                    is_active=True,
                )
            )
            existing_uids.add(uid)

    db.commit()
    db.refresh(campaign)
    return serialize_campaign(campaign)


@router.delete("/{campaign_id}")
def delete_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    campaign = db.query(SurveyCampaign).filter(SurveyCampaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaña no encontrada")
    db.delete(campaign)
    db.commit()
    return {"deleted": True}


@router.post("/{campaign_id}/import-responses")
async def import_campaign_responses(
    campaign_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    campaign = db.query(SurveyCampaign).filter(SurveyCampaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaña no encontrada")

    tpl = campaign.template
    content = await file.read()
    rows, errors = parse_responses_file(content, file.filename or "")
    if errors and not rows:
        return {"records_created": 0, "errors": errors}

    q_by_id = {q["id"]: q for q in (tpl.questions or [])}
    q_by_text = {q.get("text", "").strip().lower(): q for q in (tpl.questions or []) if q.get("text")}
    targets_by_email = {
        (t.evaluated_user.email.lower() if t.evaluated_user else ""): t for t in campaign.targets
    }
    targets_by_name = {
        (t.evaluated_user.name.lower() if t.evaluated_user else ""): t for t in campaign.targets
    }

    created = 0
    for idx, row in enumerate(rows, start=2):
        try:
            area = str(row.get("respondent_area") or row.get("area") or row.get("Área") or "").strip()
            position = str(row.get("respondent_position") or row.get("position") or row.get("Puesto") or "").strip()
            role = str(row.get("evaluator_role") or row.get("rol") or row.get("Rol") or "").strip().lower()

            target_id = None
            if tpl.category in ("EVAL_180", "EVAL_360"):
                t_key = str(row.get("evaluated_email") or row.get("evaluated_name") or row.get("evaluado") or "").strip().lower()
                target = targets_by_email.get(t_key) or targets_by_name.get(t_key)
                if target:
                    target_id = target.id

            answers = {}
            open_answers = {}
            for col, val in row.items():
                if val is None or str(val).strip() == "":
                    continue
                col_str = str(col).strip()
                q = q_by_id.get(col_str) or q_by_text.get(col_str.lower())
                if not q:
                    continue
                if q.get("type") == "open_text":
                    open_answers[q["id"]] = str(val).strip()
                else:
                    answers[q["id"]] = val

            if tpl.category in ("EVAL_180", "EVAL_360"):
                calc, overall = score_360_response(tpl.questions or [], answers)
            else:
                calc, overall = score_clima_response(tpl.questions or [], tpl.scale_config or {}, answers)

            db.add(
                SurveyResponse(
                    campaign_id=campaign.id,
                    target_id=target_id,
                    respondent_area=area,
                    respondent_position=position,
                    evaluator_role=role,
                    answers=answers,
                    open_answers=open_answers,
                    calculated_scores=calc,
                    overall_score=overall,
                )
            )
            created += 1
        except Exception as exc:
            errors.append(f"Fila {idx}: {exc}")

    db.commit()
    return {"records_created": created, "errors": errors}

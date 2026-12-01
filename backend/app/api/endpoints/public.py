from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.schemas import PublicSurveySubmit
from app.core.campaign_policy import is_campaign_open
from app.core.scoring_360 import score_360_response
from app.core.scoring_clima import score_clima_response
from app.db.models import EvaluationTarget, OrganizationConfig, SurveyCampaign, SurveyResponse
from app.db.session import get_db

router = APIRouter(prefix="/api/public", tags=["public"])


def _resolve_link(link_hash: str, db: Session):
    campaign = db.query(SurveyCampaign).filter(SurveyCampaign.link_hash == link_hash).first()
    if campaign:
        return "campaign", campaign, None
    target = db.query(EvaluationTarget).filter(EvaluationTarget.link_hash == link_hash).first()
    if target and target.campaign:
        return "target", target.campaign, target
    raise HTTPException(status_code=404, detail="Encuesta no encontrada o enlace inválido")


@router.get("/survey/{link_hash}")
def get_public_survey(link_hash: str, db: Session = Depends(get_db)):
    mode, campaign, target = _resolve_link(link_hash, db)
    if not is_campaign_open(campaign, target=target):
        raise HTTPException(status_code=404, detail="Esta encuesta ya cerró o no está activa")

    tpl = campaign.template
    org = db.query(OrganizationConfig).first()
    org_dict = {
        "name": org.name if org else "Estrella Guía I.A.P.",
        "logo_url": org.logo_url if org else "",
        "primary_color": org.primary_color if org else "#008B6B",
        "accent_color": org.accent_color if org else "#C7E678",
        "areas": org.areas if org else [],
    }

    scale_config = tpl.scale_config or {}
    if tpl.category == "EVAL_360":
        allowed_roles = scale_config.get("roles", ["auto", "jefe", "par", "colaborador"])
    elif tpl.category == "EVAL_180":
        allowed_roles = scale_config.get("roles", ["auto", "jefe"])
    else:
        allowed_roles = []

    target_dict = None
    if target:
        target_dict = {
            "id": target.id,
            "evaluated_name": target.evaluated_user.name if target.evaluated_user else "",
            "evaluated_area": target.evaluated_user.area if target.evaluated_user else "",
        }

    return {
        "mode": mode,
        "campaign_id": campaign.id,
        "title": campaign.title,
        "category": tpl.category,
        "organization": org_dict,
        "target": target_dict,
        "allowed_roles": allowed_roles,
        "scale_config": scale_config,
        "dimensions": tpl.dimensions or [],
        "questions": tpl.questions or [],
    }


@router.post("/survey/{link_hash}", status_code=status.HTTP_201_CREATED)
def submit_public_survey(
    link_hash: str,
    payload: PublicSurveySubmit,
    db: Session = Depends(get_db),
):
    mode, campaign, target = _resolve_link(link_hash, db)
    if not is_campaign_open(campaign, target=target):
        raise HTTPException(status_code=404, detail="Esta encuesta ya cerró o no está activa")

    tpl = campaign.template
    if tpl.category in ("EVAL_180", "EVAL_360"):
        calc_scores, overall = score_360_response(tpl.questions or [], payload.answers or {})
    else:
        calc_scores, overall = score_clima_response(
            tpl.questions or [],
            tpl.scale_config or {},
            payload.answers or {},
        )

    resp = SurveyResponse(
        campaign_id=campaign.id,
        target_id=target.id if target else None,
        respondent_area=(payload.respondent_area or "").strip(),
        respondent_position=(payload.respondent_position or "").strip(),
        evaluator_role=(payload.evaluator_role or "").strip().lower(),
        answers=payload.answers or {},
        open_answers=payload.open_answers or {},
        calculated_scores=calc_scores,
        overall_score=overall,
    )
    db.add(resp)
    db.commit()
    return {"message": "Respuesta registrada con éxito."}

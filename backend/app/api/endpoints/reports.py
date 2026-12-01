import io
from datetime import date, datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.endpoints.campaigns import serialize_campaign
from app.core.auth import get_current_user, get_visible_user_ids
from app.core.excel_io import export_360_report_excel, export_clima_report_excel
from app.core.scoring_360 import build_360_report
from app.core.scoring_clima import build_clima_report
from app.db.models import EvaluationTarget, SurveyCampaign, SurveyResponse, User
from app.db.session import get_db

router = APIRouter(prefix="/api/reports", tags=["reports"])


def _compute_clima(
    campaign: SurveyCampaign,
    db: Session,
    current_user: User,
    area: Optional[str] = None,
    position: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> dict:
    # RBAC: evaluador is locked to their own area
    effective_area = area
    if current_user.role != "admin":
        if area and area != current_user.area:
            raise HTTPException(
                status_code=403,
                detail="No tienes permiso para consultar el clima laboral de otra área",
            )
        effective_area = current_user.area or ""

    all_resps = db.query(SurveyResponse).filter(SurveyResponse.campaign_id == campaign.id).all()
    if current_user.role != "admin":
        scoped_all = [r for r in all_resps if (r.respondent_area or "") == effective_area]
    else:
        scoped_all = all_resps

    available_areas = [r.respondent_area for r in scoped_all if r.respondent_area]
    available_positions = [r.respondent_position for r in scoped_all if r.respondent_position]

    filtered = []
    for r in scoped_all:
        if effective_area is not None and effective_area != "" and (r.respondent_area or "") != effective_area:
            continue
        if position and (r.respondent_position or "") != position:
            continue
        if start_date and r.created_at and r.created_at.date() < start_date:
            continue
        if end_date and r.created_at and r.created_at.date() > end_date:
            continue
        filtered.append(r)

    camp_dict = {
        "id": campaign.id,
        "title": campaign.title,
        "category": campaign.template.category if campaign.template else "",
        "fecha_fin": campaign.fecha_fin.isoformat() if campaign.fecha_fin else None,
        "is_active": campaign.is_active,
    }
    return build_clima_report(
        campaign_dict=camp_dict,
        template=campaign.template,
        responses=filtered,
        available_areas=available_areas,
        available_positions=available_positions,
    )


def _compute_360(
    campaign: SurveyCampaign,
    db: Session,
    current_user: User,
    target_id: Optional[int] = None,
    area: Optional[str] = None,
    evaluator_role: Optional[str] = None,
) -> dict:
    visible_ids = set(get_visible_user_ids(current_user, db))
    visible_targets = [
        t for t in campaign.targets
        if current_user.role == "admin" or t.evaluated_user_id in visible_ids
    ]

    if area:
        visible_targets = [
            t for t in visible_targets
            if t.evaluated_user and (t.evaluated_user.area or "") == area
        ]

    selected_target = None
    if target_id is not None:
        target = db.query(EvaluationTarget).filter(EvaluationTarget.id == target_id).first()
        if not target or target.campaign_id != campaign.id:
            raise HTTPException(status_code=404, detail="Evaluado no encontrado en esta campaña")
        if current_user.role != "admin" and target.evaluated_user_id not in visible_ids:
            raise HTTPException(status_code=403, detail="No tienes permiso para ver este reporte")
        selected_target = target

    # Build targets_summary
    targets_summary = []
    available_areas = []
    for t in campaign.targets:
        if current_user.role != "admin" and t.evaluated_user_id not in visible_ids:
            continue
        u = t.evaluated_user
        if u and u.area:
            available_areas.append(u.area)
        if area and (not u or u.area != area):
            continue
        ext_scores = [
            r.overall_score
            for r in t.responses
            if r.overall_score is not None and (r.evaluator_role or "").lower() != "auto"
        ]
        all_scores = [r.overall_score for r in t.responses if r.overall_score is not None]
        avg = (
            round(sum(ext_scores) / len(ext_scores), 2)
            if ext_scores
            else (round(sum(all_scores) / len(all_scores), 2) if all_scores else None)
        )
        targets_summary.append(
            {
                "id": t.id,
                "evaluated_user_id": t.evaluated_user_id,
                "evaluated_name": u.name if u else "",
                "evaluated_area": u.area if u else "",
                "response_count": len(t.responses),
                "average_score": avg,
            }
        )

    if selected_target:
        resps = list(selected_target.responses)
        selected_target_dict = {
            "id": selected_target.id,
            "evaluated_user_id": selected_target.evaluated_user_id,
            "evaluated_name": selected_target.evaluated_user.name if selected_target.evaluated_user else "",
            "evaluated_area": selected_target.evaluated_user.area if selected_target.evaluated_user else "",
        }
        anonymize = selected_target.evaluated_user_id == current_user.id and current_user.role != "admin"
    else:
        target_ids = {t.id for t in visible_targets}
        resps = [r for r in campaign.responses if r.target_id in target_ids]
        selected_target_dict = None
        anonymize = current_user.role != "admin"

    if evaluator_role:
        resps = [r for r in resps if (r.evaluator_role or "").lower() == evaluator_role.lower()]

    camp_dict = {
        "id": campaign.id,
        "title": campaign.title,
        "category": campaign.template.category if campaign.template else "",
        "fecha_fin": campaign.fecha_fin.isoformat() if campaign.fecha_fin else None,
        "is_active": campaign.is_active,
    }
    return build_360_report(
        campaign_dict=camp_dict,
        template=campaign.template,
        targets_summary=targets_summary,
        selected_target_dict=selected_target_dict,
        responses=resps,
        available_areas=available_areas,
        anonymize_individual=anonymize,
    )


@router.get("/clima/{campaign_id}")
def get_clima_report(
    campaign_id: int,
    area: Optional[str] = Query(None),
    position: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    compare_campaign_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaign = db.query(SurveyCampaign).filter(SurveyCampaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaña no encontrada")

    report = _compute_clima(campaign, db, current_user, area, position, start_date, end_date)
    if compare_campaign_id:
        cmp_camp = db.query(SurveyCampaign).filter(SurveyCampaign.id == compare_campaign_id).first()
        if cmp_camp:
            report["comparison"] = _compute_clima(cmp_camp, db, current_user, area, position)
    return report


@router.get("/360/{campaign_id}")
def get_360_report(
    campaign_id: int,
    target_id: Optional[int] = Query(None),
    area: Optional[str] = Query(None),
    evaluator_role: Optional[str] = Query(None),
    compare_campaign_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaign = db.query(SurveyCampaign).filter(SurveyCampaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaña no encontrada")

    report = _compute_360(campaign, db, current_user, target_id, area, evaluator_role)
    if compare_campaign_id:
        cmp_camp = db.query(SurveyCampaign).filter(SurveyCampaign.id == compare_campaign_id).first()
        if cmp_camp:
            cmp_target_id = None
            if target_id and report.get("selected_target"):
                uid = report["selected_target"]["evaluated_user_id"]
                match = next((t for t in cmp_camp.targets if t.evaluated_user_id == uid), None)
                cmp_target_id = match.id if match else None
            report["comparison"] = _compute_360(cmp_camp, db, current_user, cmp_target_id, area, evaluator_role)
    return report


@router.get("/{campaign_id}/export-excel")
def export_report_excel(
    campaign_id: int,
    target_id: Optional[int] = Query(None),
    area: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaign = db.query(SurveyCampaign).filter(SurveyCampaign.id == campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaña no encontrada")

    cat = campaign.template.category if campaign.template else ""
    if cat in ("EVAL_360", "EVAL_180"):
        report = _compute_360(campaign, db, current_user, target_id=target_id, area=area)
        xlsx_bytes = export_360_report_excel(report)
    else:
        report = _compute_clima(campaign, db, current_user, area=area)
        xlsx_bytes = export_clima_report_excel(report)

    filename = f"reporte_campana_{campaign.id}.xlsx"
    return StreamingResponse(
        io.BytesIO(xlsx_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

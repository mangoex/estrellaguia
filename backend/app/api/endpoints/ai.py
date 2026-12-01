from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.schemas import InterpretPromptRequest, SummarizeOpenAnswersRequest
from app.core.auth import get_current_user, get_visible_user_ids, require_admin
from app.core.prompt_engine import interpret_prompt, summarize_open_answers
from app.db.models import EvaluationTarget, SurveyCampaign, SurveyResponse, User
from app.db.session import get_db

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/interpret-prompt")
def api_interpret_prompt(
    payload: InterpretPromptRequest,
    _: User = Depends(require_admin),
):
    return interpret_prompt(payload.category, payload.intent_prompt)


@router.post("/summarize-open-answers")
def api_summarize_open_answers(
    payload: SummarizeOpenAnswersRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaign = db.query(SurveyCampaign).filter(SurveyCampaign.id == payload.campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaña no encontrada")

    q = db.query(SurveyResponse).filter(SurveyResponse.campaign_id == campaign.id)
    category = campaign.template.category if campaign.template else ""

    if category in ("EVAL_360", "EVAL_180"):
        visible_ids = set(get_visible_user_ids(current_user, db))
        if payload.target_id:
            target = db.query(EvaluationTarget).filter(EvaluationTarget.id == payload.target_id).first()
            if not target or target.campaign_id != campaign.id:
                raise HTTPException(status_code=404, detail="Evaluado no encontrado")
            if current_user.role != "admin" and target.evaluated_user_id not in visible_ids:
                raise HTTPException(status_code=403, detail="No autorizado para este evaluado")
            q = q.filter(SurveyResponse.target_id == target.id)
        elif current_user.role != "admin":
            allowed_target_ids = [
                t.id for t in campaign.targets if t.evaluated_user_id in visible_ids
            ]
            q = q.filter(SurveyResponse.target_id.in_(allowed_target_ids or [-1]))
    else:
        if current_user.role != "admin":
            if payload.area and payload.area != current_user.area:
                raise HTTPException(status_code=403, detail="Solo puedes consultar tu propia área")
            q = q.filter(SurveyResponse.respondent_area == (current_user.area or ""))
        elif payload.area:
            q = q.filter(SurveyResponse.respondent_area == payload.area)

    responses = q.all()
    texts = []
    for resp in responses:
        for val in (resp.open_answers or {}).values():
            if val and str(val).strip():
                texts.append(str(val).strip())

    return summarize_open_answers(texts)

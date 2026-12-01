from typing import List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.schemas import TemplateCreate, TemplateOut, TemplateUpdate
from app.core.auth import get_current_user, require_admin
from app.core.excel_io import parse_template_excel
from app.db.models import SurveyTemplate, User
from app.db.session import get_db

router = APIRouter(prefix="/api/templates", tags=["templates"])


@router.get("", response_model=List[TemplateOut])
def list_templates(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    templates = db.query(SurveyTemplate).order_by(SurveyTemplate.id.asc()).all()
    return [TemplateOut.model_validate(t) for t in templates]


@router.get("/{template_id}", response_model=TemplateOut)
def get_template(template_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    tpl = db.query(SurveyTemplate).filter(SurveyTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Plantilla no encontrada")
    return TemplateOut.model_validate(tpl)


@router.post("", response_model=TemplateOut, status_code=status.HTTP_201_CREATED)
def create_template(
    payload: TemplateCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    tpl = SurveyTemplate(**payload.model_dump(), is_system_seed=False)
    db.add(tpl)
    db.commit()
    db.refresh(tpl)
    return TemplateOut.model_validate(tpl)


@router.put("/{template_id}", response_model=TemplateOut)
def update_template(
    template_id: int,
    payload: TemplateUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    tpl = db.query(SurveyTemplate).filter(SurveyTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Plantilla no encontrada")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(tpl, k, v)
    db.commit()
    db.refresh(tpl)
    return TemplateOut.model_validate(tpl)


@router.delete("/{template_id}")
def delete_template(
    template_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    tpl = db.query(SurveyTemplate).filter(SurveyTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Plantilla no encontrada")
    db.delete(tpl)
    db.commit()
    return {"deleted": True}


@router.post("/import-excel")
async def import_template_excel(
    file: UploadFile = File(...),
    category: str = Form("CLIMA_LABORAL"),
    _: User = Depends(require_admin),
):
    content = await file.read()
    try:
        parsed = parse_template_excel(content, category)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Error al procesar Excel: {exc}")
    return parsed

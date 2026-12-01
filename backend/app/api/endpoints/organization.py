from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.schemas import OrganizationOut, OrganizationUpdate
from app.core.auth import require_admin
from app.db.models import OrganizationConfig, User
from app.db.session import get_db

router = APIRouter(prefix="/api/organization", tags=["organization"])


@router.get("", response_model=OrganizationOut)
def get_organization(db: Session = Depends(get_db)):
    org = db.query(OrganizationConfig).first()
    if not org:
        raise HTTPException(status_code=404, detail="Configuración institucional no encontrada")
    return OrganizationOut.model_validate(org)


@router.put("", response_model=OrganizationOut)
def update_organization(
    payload: OrganizationUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    org = db.query(OrganizationConfig).first()
    if not org:
        raise HTTPException(status_code=404, detail="Configuración institucional no encontrada")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(org, field, value)
    db.commit()
    db.refresh(org)
    return OrganizationOut.model_validate(org)

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.schemas import UserCreate, UserOut, UserUpdate
from app.core.auth import get_current_user, get_visible_user_ids, hash_password, require_admin
from app.db.models import User
from app.db.session import get_db

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("", response_model=List[UserOut])
def list_users(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    users = db.query(User).order_by(User.id.asc()).all()
    return [UserOut.model_validate(u) for u in users]


@router.get("/my-team", response_model=List[UserOut])
def get_my_team(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    visible_ids = get_visible_user_ids(current_user, db)
    users = db.query(User).filter(User.id.in_(visible_ids)).order_by(User.id.asc()).all()
    return [UserOut.model_validate(u) for u in users]


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    email_norm = payload.email.strip().lower()
    if db.query(User).filter(User.email == email_norm).first():
        raise HTTPException(status_code=400, detail="Ya existe un usuario con ese correo")
    if payload.role not in ("admin", "evaluador"):
        raise HTTPException(status_code=400, detail="Rol inválido (use 'admin' o 'evaluador')")

    user = User(
        name=payload.name.strip(),
        email=email_norm,
        password_hash=hash_password(payload.password),
        role=payload.role,
        area=payload.area or "",
        position=payload.position or "",
        hierarchy_level=payload.hierarchy_level or "",
        manager_id=payload.manager_id,
        is_active=payload.is_active,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.put("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    data = payload.model_dump(exclude_unset=True)
    if "email" in data and data["email"]:
        email_norm = data["email"].strip().lower()
        conflict = db.query(User).filter(User.email == email_norm, User.id != user_id).first()
        if conflict:
            raise HTTPException(status_code=400, detail="Correo ya en uso")
        user.email = email_norm
        data.pop("email")

    if "password" in data:
        pwd = data.pop("password")
        if pwd:
            user.password_hash = hash_password(pwd)

    if "role" in data and data["role"] not in ("admin", "evaluador"):
        raise HTTPException(status_code=400, detail="Rol inválido")

    for k, v in data.items():
        setattr(user, k, v)

    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="No puedes eliminar tu propia cuenta")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    db.delete(user)
    db.commit()
    return {"deleted": True}

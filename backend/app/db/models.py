from datetime import datetime, date, timezone
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.db.session import Base


def _utcnow():
    return datetime.now(timezone.utc)


class OrganizationConfig(Base):
    __tablename__ = "organization_config"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, default="Estrella Guía I.A.P.")
    logo_url = Column(String(500), nullable=True, default="")
    primary_color = Column(String(30), nullable=False, default="#008B6B")
    accent_color = Column(String(30), nullable=False, default="#C7E678")
    areas = Column(JSON, nullable=False, default=list)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    email = Column(String(200), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(30), nullable=False, default="evaluador")  # "admin" | "evaluador"
    area = Column(String(150), nullable=True, default="")
    position = Column(String(150), nullable=True, default="")
    hierarchy_level = Column(String(50), nullable=True, default="")
    manager_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow)

    manager = relationship("User", remote_side=[id], backref="subordinates")


class SurveyTemplate(Base):
    __tablename__ = "survey_templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(250), nullable=False)
    category = Column(String(50), nullable=False, index=True)  # CLIMA_LABORAL, EVAL_180, EVAL_360, PERSONALIZADA
    description = Column(Text, nullable=True, default="")
    intent_prompt = Column(Text, nullable=True, default="")
    scale_config = Column(JSON, nullable=False, default=dict)
    dimensions = Column(JSON, nullable=False, default=list)
    questions = Column(JSON, nullable=False, default=list)
    report_config = Column(JSON, nullable=False, default=dict)
    is_system_seed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=_utcnow)


class SurveyCampaign(Base):
    __tablename__ = "survey_campaigns"

    id = Column(Integer, primary_key=True, index=True)
    template_id = Column(Integer, ForeignKey("survey_templates.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(250), nullable=False)
    link_hash = Column(String(64), unique=True, index=True, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    fecha_fin = Column(Date, nullable=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow)

    template = relationship("SurveyTemplate")
    targets = relationship(
        "EvaluationTarget",
        back_populates="campaign",
        cascade="all, delete-orphan",
    )
    responses = relationship(
        "SurveyResponse",
        back_populates="campaign",
        cascade="all, delete-orphan",
    )


class EvaluationTarget(Base):
    __tablename__ = "evaluation_targets"

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("survey_campaigns.id", ondelete="CASCADE"), nullable=False)
    evaluated_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    link_hash = Column(String(64), unique=True, index=True, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow)

    campaign = relationship("SurveyCampaign", back_populates="targets")
    evaluated_user = relationship("User")
    assignments = relationship(
        "EvaluationAssignment",
        back_populates="target",
        cascade="all, delete-orphan",
    )
    responses = relationship(
        "SurveyResponse",
        back_populates="target",
        cascade="all, delete-orphan",
    )


class EvaluationAssignment(Base):
    __tablename__ = "evaluation_assignments"

    id = Column(Integer, primary_key=True, index=True)
    target_id = Column(Integer, ForeignKey("evaluation_targets.id", ondelete="CASCADE"), nullable=False, index=True)
    evaluator_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    evaluator_role = Column(String(40), nullable=False)  # auto, jefe, par, colaborador
    link_hash = Column(String(64), unique=True, index=True, nullable=False)
    used_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow)

    target = relationship("EvaluationTarget", back_populates="assignments")
    evaluator_user = relationship("User")


class SurveyResponse(Base):
    __tablename__ = "survey_responses"

    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("survey_campaigns.id", ondelete="CASCADE"), nullable=False, index=True)
    target_id = Column(Integer, ForeignKey("evaluation_targets.id", ondelete="CASCADE"), nullable=True, index=True)
    assignment_id = Column(Integer, ForeignKey("evaluation_assignments.id", ondelete="SET NULL"), nullable=True, index=True)
    respondent_area = Column(String(150), nullable=True, default="")
    respondent_position = Column(String(150), nullable=True, default="")
    evaluator_role = Column(String(40), nullable=True, default="")  # auto, jefe, par, colaborador
    answers = Column(JSON, nullable=False, default=dict)
    open_answers = Column(JSON, nullable=False, default=dict)
    calculated_scores = Column(JSON, nullable=False, default=dict)
    overall_score = Column(Float, nullable=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow)

    campaign = relationship("SurveyCampaign", back_populates="responses")
    target = relationship("EvaluationTarget", back_populates="responses")

from sqlalchemy.orm import Session

from app.core.auth import hash_password
from app.core.config import settings
from app.db.models import OrganizationConfig, SurveyTemplate, User
from app.db.seed_data import (
    CLIMA_DIMENSIONS,
    CLIMA_QUESTIONS,
    CLIMA_REPORT_CONFIG,
    CLIMA_SCALE_CONFIG,
    COMPETENCIES_360_DIMENSIONS,
    COMPETENCIES_360_QUESTIONS,
    ORG_DEFAULT_AREAS,
    REPORT_CONFIG_360,
    SCALE_CONFIG_180,
    SCALE_CONFIG_360,
)


def seed_database(db: Session) -> None:
    """Idempotently seeds OrganizationConfig, initial admin user, and 3 Estrella Guía templates."""
    # 1. OrganizationConfig
    org = db.query(OrganizationConfig).first()
    if not org:
        org = OrganizationConfig(
            name="Estrella Guía I.A.P.",
            logo_url="",
            primary_color="#008B6B",
            accent_color="#C7E678",
            areas=list(ORG_DEFAULT_AREAS),
        )
        db.add(org)

    # 2. Initial Admin User
    admin = db.query(User).filter(User.email == settings.admin_init_email).first()
    if not admin:
        admin = User(
            name=settings.admin_init_name,
            email=settings.admin_init_email,
            password_hash=hash_password(settings.admin_init_password),
            role="admin",
            area="Administración",
            position="Dirección de Recursos Humanos",
            is_active=True,
        )
        db.add(admin)

    # 3. System Survey Templates
    system_templates = [
        {
            "name": "Clima Laboral Estrella Guía",
            "category": "CLIMA_LABORAL",
            "description": "Instrumento institucional de Clima Laboral Estrella Guía con 8 indicadores, 32 reactivos Likert, menciones de área, satisfacción general y preguntas abiertas.",
            "intent_prompt": "Medir el clima laboral institucional en 8 dimensiones con porcentaje de favorabilidad y alertas automáticas debajo de 80%.",
            "scale_config": CLIMA_SCALE_CONFIG,
            "dimensions": CLIMA_DIMENSIONS,
            "questions": CLIMA_QUESTIONS,
            "report_config": CLIMA_REPORT_CONFIG,
        },
        {
            "name": "Evaluación 360° por Competencias EG",
            "category": "EVAL_360",
            "description": "Evaluación integral 360° de Estrella Guía con 26 competencias (78 reactivos en 1ra y 3ra persona) y retroalimentación cualitativa para Autoevaluación, Jefe, Pares y Colaboradores.",
            "intent_prompt": "Evaluar 26 competencias laborales en escala 1 a 5 comparando autoevaluación contra jefe, pares y colaboradores, detectando fortalezas, necesidades y puntos ciegos.",
            "scale_config": SCALE_CONFIG_360,
            "dimensions": COMPETENCIES_360_DIMENSIONS,
            "questions": COMPETENCIES_360_QUESTIONS,
            "report_config": REPORT_CONFIG_360,
        },
        {
            "name": "Evaluación 180° por Competencias EG",
            "category": "EVAL_180",
            "description": "Evaluación 180° de Estrella Guía con 26 competencias (78 reactivos en 1ra y 3ra persona) para Autoevaluación y Jefe inmediato.",
            "intent_prompt": "Evaluar 26 competencias laborales en escala 1 a 5 comparando autoevaluación contra jefe inmediato, detectando fortalezas y oportunidades de desarrollo.",
            "scale_config": SCALE_CONFIG_180,
            "dimensions": COMPETENCIES_360_DIMENSIONS,
            "questions": COMPETENCIES_360_QUESTIONS,
            "report_config": REPORT_CONFIG_360,
        },
    ]

    for tpl_data in system_templates:
        existing = (
            db.query(SurveyTemplate)
            .filter(
                SurveyTemplate.name == tpl_data["name"],
                SurveyTemplate.is_system_seed == True,  # noqa: E712
            )
            .first()
        )
        if not existing:
            db.add(SurveyTemplate(**tpl_data, is_system_seed=True))

    db.commit()

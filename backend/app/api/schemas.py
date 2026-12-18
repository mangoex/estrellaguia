from datetime import date, datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str
    area: Optional[str] = ""
    position: Optional[str] = ""
    hierarchy_level: Optional[str] = ""
    manager_id: Optional[int] = None
    is_active: bool = True


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "evaluador"
    area: Optional[str] = ""
    position: Optional[str] = ""
    hierarchy_level: Optional[str] = ""
    manager_id: Optional[int] = None
    is_active: bool = True


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    role: Optional[str] = None
    area: Optional[str] = None
    position: Optional[str] = None
    hierarchy_level: Optional[str] = None
    manager_id: Optional[int] = None
    is_active: Optional[bool] = None


class OrganizationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    logo_url: Optional[str] = ""
    primary_color: str
    accent_color: str
    areas: List[str] = Field(default_factory=list)


class OrganizationUpdate(BaseModel):
    name: Optional[str] = None
    logo_url: Optional[str] = None
    primary_color: Optional[str] = None
    accent_color: Optional[str] = None
    areas: Optional[List[str]] = None


class TemplateCreate(BaseModel):
    name: str
    category: str
    description: Optional[str] = ""
    intent_prompt: Optional[str] = ""
    scale_config: Dict[str, Any] = Field(default_factory=dict)
    dimensions: List[str] = Field(default_factory=list)
    questions: List[Dict[str, Any]] = Field(default_factory=list)
    report_config: Dict[str, Any] = Field(default_factory=dict)


class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    intent_prompt: Optional[str] = None
    scale_config: Optional[Dict[str, Any]] = None
    dimensions: Optional[List[str]] = None
    questions: Optional[List[Dict[str, Any]]] = None
    report_config: Optional[Dict[str, Any]] = None


class TemplateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str
    description: Optional[str] = ""
    intent_prompt: Optional[str] = ""
    scale_config: Dict[str, Any]
    dimensions: List[str]
    questions: List[Dict[str, Any]]
    report_config: Dict[str, Any]
    is_system_seed: bool
    created_at: datetime


class InterpretPromptRequest(BaseModel):
    category: str
    intent_prompt: str


class SummarizeOpenAnswersRequest(BaseModel):
    campaign_id: int
    area: Optional[str] = None
    target_id: Optional[int] = None


class CampaignCreate(BaseModel):
    template_id: int
    title: str
    fecha_fin: Optional[date] = None
    evaluated_user_ids: Optional[List[int]] = None


class CampaignPatch(BaseModel):
    is_active: Optional[bool] = None
    fecha_fin: Optional[date] = None
    title: Optional[str] = None


class AddTargetsRequest(BaseModel):
    evaluated_user_ids: List[int]


class AssignmentItem(BaseModel):
    evaluator_user_id: int
    evaluator_role: str


class AddAssignmentsRequest(BaseModel):
    assignments: List[AssignmentItem]


class PublicSurveySubmit(BaseModel):
    respondent_area: Optional[str] = ""
    respondent_position: Optional[str] = ""
    evaluator_role: Optional[str] = ""
    answers: Dict[str, Any] = Field(default_factory=dict)
    open_answers: Dict[str, Any] = Field(default_factory=dict)

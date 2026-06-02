from pydantic import BaseModel, EmailStr
from datetime import datetime


class ResidenceInfo(BaseModel):
    id: int
    street: str
    number: str
    additional_info: str | None

    model_config = {"from_attributes": True}


class ResidentResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    phone: str | None
    residence: ResidenceInfo
    created_at: datetime

    model_config = {"from_attributes": True}


class ResidentUpdateRequest(BaseModel):
    full_name: str | None = None
    phone: str | None = None

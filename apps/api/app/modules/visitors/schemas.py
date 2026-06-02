from pydantic import BaseModel
from datetime import datetime


class VisitorCreate(BaseModel):
    full_name: str
    phone: str | None = None
    photo_url: str | None = None


class VisitorUpdate(BaseModel):
    full_name: str | None = None
    phone: str | None = None
    photo_url: str | None = None


class VisitorResponse(BaseModel):
    id: int
    resident_id: int
    full_name: str
    phone: str | None
    photo_url: str | None
    created_at: datetime

    model_config = {"from_attributes": True}

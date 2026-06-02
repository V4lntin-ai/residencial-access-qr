from pydantic import BaseModel
from datetime import datetime


class ResidenceCreate(BaseModel):
    street: str
    number: str
    additional_info: str | None = None


class ResidenceUpdate(BaseModel):
    street: str | None = None
    number: str | None = None
    additional_info: str | None = None


class ResidenceResponse(BaseModel):
    id: int
    neighborhood_id: int
    street: str
    number: str
    additional_info: str | None
    created_at: datetime

    model_config = {"from_attributes": True}

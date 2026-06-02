from pydantic import BaseModel
from datetime import datetime


class GuardResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    shift: str | None
    booth: str | None
    created_at: datetime

    model_config = {"from_attributes": True}

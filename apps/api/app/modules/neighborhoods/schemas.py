from pydantic import BaseModel
from datetime import datetime
from typing import Any


class NeighborhoodResponse(BaseModel):
    id: int
    name: str
    address: str
    timezone: str
    config: dict[str, Any]
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}

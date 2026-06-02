from pydantic import BaseModel, model_validator, field_validator
from datetime import datetime
from typing import Any

from app.shared.enums import InvitationType, InvitationStatus


class VehicleCreate(BaseModel):
    brand: str
    model: str
    color: str
    license_plate: str


class VehicleResponse(BaseModel):
    id: int
    brand: str
    model: str
    color: str
    license_plate: str

    model_config = {"from_attributes": True}


class InvitationCreate(BaseModel):
    invitation_type: InvitationType
    reason: str
    notes: str | None = None
    valid_from: datetime
    valid_until: datetime
    schedule_start: str | None = None  # HH:MM
    schedule_end: str | None = None    # HH:MM
    max_uses: int | None = None
    recurrence: dict[str, Any] | None = None
    visitor_id: int | None = None
    visitor_name: str | None = None
    vehicle: VehicleCreate | None = None

    @model_validator(mode="after")
    def require_visitor_info(self):
        if not self.visitor_id and not self.visitor_name:
            raise ValueError("Debes proporcionar visitor_id o visitor_name")
        return self

    @model_validator(mode="after")
    def valid_date_range(self):
        if self.valid_from >= self.valid_until:
            raise ValueError("valid_until debe ser posterior a valid_from")
        return self

    @field_validator("schedule_start", "schedule_end", mode="before")
    @classmethod
    def validate_time_format(cls, v):
        if v is not None:
            try:
                parts = v.split(":")
                assert len(parts) == 2
                h, m = int(parts[0]), int(parts[1])
                assert 0 <= h <= 23 and 0 <= m <= 59
            except Exception:
                raise ValueError("El horario debe tener formato HH:MM")
        return v


class InvitationResponse(BaseModel):
    id: int
    token: str
    invitation_type: InvitationType
    status: InvitationStatus
    reason: str
    notes: str | None
    valid_from: datetime
    valid_until: datetime
    schedule_start: str | None
    schedule_end: str | None
    max_uses: int | None
    use_count: int
    recurrence: dict[str, Any] | None
    visitor_id: int | None
    visitor_name: str | None
    vehicle: VehicleResponse | None
    created_at: datetime

    model_config = {"from_attributes": True}


class QRTokenResponse(BaseModel):
    qr_token: str
    invitation_id: int
    token: str
    valid_until: datetime

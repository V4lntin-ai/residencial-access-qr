from pydantic import BaseModel
from datetime import datetime
from typing import Any

from app.shared.enums import AccessResult, AccessEventType, InvitationType


RESULT_MESSAGES: dict[AccessResult, str] = {
    AccessResult.AUTHORIZED: "Acceso autorizado",
    AccessResult.EXPIRED: "Acceso expirado",
    AccessResult.NOT_YET_VALID: "Acceso aún no vigente",
    AccessResult.REVOKED: "Acceso revocado",
    AccessResult.EXHAUSTED: "Cupo de usos agotado",
    AccessResult.OUT_OF_SCHEDULE: "Visitante fuera del horario permitido",
    AccessResult.NOT_FOUND: "Invitación no encontrada",
    AccessResult.INVALID_TOKEN: "Código QR inválido",
    AccessResult.DENIED: "Acceso denegado",
}


class ScanRequest(BaseModel):
    qr_token: str
    event_type: AccessEventType
    guard_notes: str | None = None


class VehicleInfo(BaseModel):
    brand: str
    model: str
    color: str
    license_plate: str

    model_config = {"from_attributes": True}


class InvitationInfo(BaseModel):
    id: int
    invitation_type: InvitationType
    reason: str
    visitor_name: str | None
    valid_from: datetime
    valid_until: datetime
    schedule_start: str | None
    schedule_end: str | None
    use_count: int
    max_uses: int | None
    vehicle: VehicleInfo | None

    model_config = {"from_attributes": True}


class ResidentInfo(BaseModel):
    full_name: str
    neighborhood_name: str
    address: str


class ScanResponse(BaseModel):
    event_id: int
    result: AccessResult
    result_message: str
    authorized: bool
    event_type: AccessEventType
    scanned_at: datetime
    invitation: InvitationInfo | None = None
    resident: ResidentInfo | None = None


class AccessEventResponse(BaseModel):
    id: int
    result: AccessResult
    result_message: str
    event_type: AccessEventType
    scanned_token: str | None
    guard_notes: str | None
    invitation: InvitationInfo | None
    created_at: datetime

    model_config = {"from_attributes": True}

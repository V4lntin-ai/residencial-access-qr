from pydantic import BaseModel
from datetime import date

from app.shared.enums import AccessResult, InvitationType


class DayCount(BaseModel):
    day: date
    count: int


class ResultCount(BaseModel):
    result: AccessResult
    label: str
    count: int


class TypeCount(BaseModel):
    invitation_type: InvitationType
    count: int


class StatsResponse(BaseModel):
    events_today: int
    events_authorized_today: int
    events_denied_today: int
    active_invitations: int
    events_last_7_days: list[DayCount]
    events_by_result: list[ResultCount]
    events_by_type: list[TypeCount]

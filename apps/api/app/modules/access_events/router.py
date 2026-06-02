from datetime import date
from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, require_role, CurrentUser
from app.shared.enums import UserRole, AccessResult, AccessEventType
from .schemas import ScanRequest, ScanResponse, AccessEventResponse, RESULT_MESSAGES, InvitationInfo
from .service import AccessEventService

router = APIRouter(prefix="/access", tags=["Control de acceso"])
service = AccessEventService()


@router.post("/scan", response_model=ScanResponse)
async def scan_qr(
    body: ScanRequest,
    request: Request,
    current_user: CurrentUser = Depends(require_role(UserRole.GUARD)),
    db: AsyncSession = Depends(get_db),
):
    device_ip = request.client.host if request.client else None
    return await service.scan(
        user_id=current_user.user_id,
        neighborhood_id=current_user.neighborhood_id,
        data=body,
        device_ip=device_ip,
        db=db,
    )


@router.get("/events", response_model=list[AccessEventResponse])
async def my_events(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    result: AccessResult | None = Query(None, description="Filtrar por resultado"),
    event_type: AccessEventType | None = Query(None, description="Filtrar por tipo"),
    date_from: date | None = Query(None, description="Fecha inicio (YYYY-MM-DD)"),
    date_to: date | None = Query(None, description="Fecha fin (YYYY-MM-DD)"),
    current_user: CurrentUser = Depends(require_role(UserRole.GUARD)),
    db: AsyncSession = Depends(get_db),
):
    events = await service.list_events(
        current_user.user_id,
        db,
        limit=limit,
        offset=offset,
        result_filter=result,
        event_type_filter=event_type,
        date_from=date_from,
        date_to=date_to,
    )
    return [_to_response(e) for e in events]


@router.get("/events/all", response_model=list[AccessEventResponse])
async def all_events(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    result: AccessResult | None = Query(None),
    event_type: AccessEventType | None = Query(None),
    date_from: date | None = Query(None),
    date_to: date | None = Query(None),
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    events = await service.list_all_events(
        current_user.neighborhood_id,
        db,
        limit=limit,
        offset=offset,
        result_filter=result,
        event_type_filter=event_type,
        date_from=date_from,
        date_to=date_to,
    )
    return [_to_response(e) for e in events]


def _to_response(event) -> AccessEventResponse:
    invitation_info = None
    if event.invitation:
        inv = event.invitation
        visitor_display = inv.visitor.full_name if inv.visitor else inv.visitor_name
        invitation_info = InvitationInfo(
            id=inv.id,
            invitation_type=inv.invitation_type,
            reason=inv.reason,
            visitor_name=visitor_display,
            valid_from=inv.valid_from,
            valid_until=inv.valid_until,
            schedule_start=inv.schedule_start,
            schedule_end=inv.schedule_end,
            use_count=inv.use_count,
            max_uses=inv.max_uses,
            vehicle=inv.vehicle,
        )

    return AccessEventResponse(
        id=event.id,
        result=event.result,
        result_message=RESULT_MESSAGES.get(event.result, str(event.result)),
        event_type=event.event_type,
        scanned_token=event.scanned_token,
        guard_notes=event.guard_notes,
        invitation=invitation_info,
        created_at=event.created_at,
    )

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, require_role, CurrentUser
from app.shared.enums import UserRole, InvitationStatus
from app.modules.invitations.schemas import InvitationResponse
from .schemas import StatsResponse
from .service import AdminService

router = APIRouter(prefix="/admin", tags=["Administración"])
service = AdminService()


@router.get("/stats", response_model=StatsResponse)
async def get_stats(
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    return await service.get_stats(current_user.neighborhood_id, db)


@router.get("/invitations", response_model=list[InvitationResponse])
async def list_all_invitations(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    status: InvitationStatus | None = Query(None),
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    return await service.list_invitations(
        current_user.neighborhood_id, db, limit=limit, offset=offset, status_filter=status
    )


@router.patch("/invitations/{invitation_id}/revoke", response_model=InvitationResponse)
async def admin_revoke_invitation(
    invitation_id: int,
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    return await service.revoke_invitation(invitation_id, current_user.neighborhood_id, db)

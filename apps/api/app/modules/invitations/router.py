from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, require_role, CurrentUser
from app.shared.enums import UserRole, InvitationStatus
from .schemas import InvitationCreate, InvitationResponse, QRTokenResponse
from .service import InvitationService

router = APIRouter(prefix="/invitations", tags=["Invitaciones"])
service = InvitationService()


@router.get("", response_model=list[InvitationResponse])
async def list_invitations(
    status: InvitationStatus | None = Query(None, description="Filtrar por estado"),
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    return await service.list(current_user.user_id, db, status_filter=status)


@router.post("", response_model=InvitationResponse, status_code=201)
async def create_invitation(
    body: InvitationCreate,
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    return await service.create(current_user.user_id, current_user.neighborhood_id, body, db)


@router.get("/{invitation_id}", response_model=InvitationResponse)
async def get_invitation(
    invitation_id: int,
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    return await service.get(current_user.user_id, invitation_id, db)


@router.get("/{invitation_id}/qr", response_model=QRTokenResponse)
async def get_qr_token(
    invitation_id: int,
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    invitation = await service.get(current_user.user_id, invitation_id, db)
    return service.build_qr_response(invitation, current_user.neighborhood_id)


@router.patch("/{invitation_id}/revoke", response_model=InvitationResponse)
async def revoke_invitation(
    invitation_id: int,
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    return await service.revoke(current_user.user_id, invitation_id, db)

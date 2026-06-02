from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_user, CurrentUser, require_role
from app.shared.enums import UserRole
from .schemas import ResidentResponse, ResidentUpdateRequest
from .service import ResidentService

router = APIRouter(prefix="/residents", tags=["Residentes"])
service = ResidentService()


@router.get("/me", response_model=ResidentResponse)
async def my_profile(
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    resident = await service.get_my_profile(current_user.user_id, db)
    return ResidentResponse(
        id=resident.id,
        user_id=resident.user_id,
        full_name=resident.user.full_name,
        email=resident.user.email,
        phone=resident.user.phone,
        residence=resident.residence,
        created_at=resident.created_at,
    )


@router.patch("/me", response_model=ResidentResponse)
async def update_my_profile(
    body: ResidentUpdateRequest,
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    resident = await service.update_profile(current_user.user_id, body.full_name, body.phone, db)
    return ResidentResponse(
        id=resident.id,
        user_id=resident.user_id,
        full_name=resident.user.full_name,
        email=resident.user.email,
        phone=resident.user.phone,
        residence=resident.residence,
        created_at=resident.created_at,
    )


@router.get("", response_model=list[ResidentResponse])
async def list_residents(
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    residents = await service.list_by_neighborhood(current_user.neighborhood_id, db)
    return [
        ResidentResponse(
            id=r.id,
            user_id=r.user_id,
            full_name=r.user.full_name,
            email=r.user.email,
            phone=r.user.phone,
            residence=r.residence,
            created_at=r.created_at,
        )
        for r in residents
    ]

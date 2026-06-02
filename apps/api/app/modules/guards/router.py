from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, require_role
from app.shared.enums import UserRole
from app.core.dependencies import CurrentUser
from .schemas import GuardResponse
from .service import GuardService

router = APIRouter(prefix="/guards", tags=["Guardias"])
service = GuardService()


@router.get("/me", response_model=GuardResponse)
async def my_profile(
    current_user: CurrentUser = Depends(require_role(UserRole.GUARD)),
    db: AsyncSession = Depends(get_db),
):
    guard = await service.get_my_profile(current_user.user_id, db)
    return GuardResponse(
        id=guard.id,
        user_id=guard.user_id,
        full_name=guard.user.full_name,
        email=guard.user.email,
        shift=guard.shift,
        booth=guard.booth,
        created_at=guard.created_at,
    )


@router.get("", response_model=list[GuardResponse])
async def list_guards(
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    guards = await service.list_by_neighborhood(current_user.neighborhood_id, db)
    return [
        GuardResponse(
            id=g.id,
            user_id=g.user_id,
            full_name=g.user.full_name,
            email=g.user.email,
            shift=g.shift,
            booth=g.booth,
            created_at=g.created_at,
        )
        for g in guards
    ]

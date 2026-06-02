from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, require_role, CurrentUser
from app.shared.enums import UserRole
from .schemas import UserCreate, UserStatusUpdate, UserResponse
from .service import UserService

router = APIRouter(prefix="/users", tags=["Usuarios"])
service = UserService()


@router.get("", response_model=list[UserResponse])
async def list_users(
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    return await service.list_by_neighborhood(current_user.neighborhood_id, db)


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    body: UserCreate,
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    return await service.create(current_user.neighborhood_id, body, db)


@router.patch("/{user_id}/status", response_model=UserResponse)
async def update_user_status(
    user_id: int,
    body: UserStatusUpdate,
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    return await service.update_status(user_id, current_user.neighborhood_id, body, db)

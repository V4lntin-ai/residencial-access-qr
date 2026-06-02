from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_user, CurrentUser, require_role
from app.shared.enums import UserRole
from .schemas import VisitorCreate, VisitorUpdate, VisitorResponse
from .service import VisitorService

router = APIRouter(prefix="/visitors", tags=["Visitantes"])
service = VisitorService()


@router.get("", response_model=list[VisitorResponse])
async def list_visitors(
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    return await service.list(current_user.user_id, db)


@router.post("", response_model=VisitorResponse, status_code=status.HTTP_201_CREATED)
async def create_visitor(
    body: VisitorCreate,
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    return await service.create(current_user.user_id, body, db)


@router.put("/{visitor_id}", response_model=VisitorResponse)
async def update_visitor(
    visitor_id: int,
    body: VisitorUpdate,
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    return await service.update(current_user.user_id, visitor_id, body, db)


@router.delete("/{visitor_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_visitor(
    visitor_id: int,
    current_user: CurrentUser = Depends(require_role(UserRole.RESIDENT)),
    db: AsyncSession = Depends(get_db),
):
    await service.delete(current_user.user_id, visitor_id, db)

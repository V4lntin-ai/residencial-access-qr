from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_user, require_role, CurrentUser
from app.shared.enums import UserRole
from .schemas import ResidenceCreate, ResidenceUpdate, ResidenceResponse
from .service import ResidenceService

router = APIRouter(prefix="/residences", tags=["Domicilios"])
service = ResidenceService()


@router.get("", response_model=list[ResidenceResponse])
async def list_residences(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.list_by_neighborhood(current_user.neighborhood_id, db)


@router.get("/{residence_id}", response_model=ResidenceResponse)
async def get_residence(
    residence_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.get(residence_id, current_user.neighborhood_id, db)


@router.post("", response_model=ResidenceResponse, status_code=status.HTTP_201_CREATED)
async def create_residence(
    body: ResidenceCreate,
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    return await service.create(current_user.neighborhood_id, body, db)


@router.put("/{residence_id}", response_model=ResidenceResponse)
async def update_residence(
    residence_id: int,
    body: ResidenceUpdate,
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    return await service.update(residence_id, current_user.neighborhood_id, body, db)


@router.delete("/{residence_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_residence(
    residence_id: int,
    current_user: CurrentUser = Depends(require_role(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    await service.delete(residence_id, current_user.neighborhood_id, db)

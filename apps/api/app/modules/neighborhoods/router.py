from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_user, CurrentUser
from .schemas import NeighborhoodResponse
from .service import NeighborhoodService

router = APIRouter(prefix="/neighborhoods", tags=["Fraccionamientos"])
service = NeighborhoodService()


@router.get("/public", response_model=list[NeighborhoodResponse])
async def list_neighborhoods_public(db: AsyncSession = Depends(get_db)):
    return await service.list_active(db)


@router.get("/mine", response_model=NeighborhoodResponse)
async def my_neighborhood(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.get(current_user.neighborhood_id, db)


@router.get("", response_model=list[NeighborhoodResponse])
async def list_neighborhoods(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.list_active(db)

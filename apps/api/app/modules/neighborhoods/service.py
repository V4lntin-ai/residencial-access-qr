from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.shared.models import Neighborhood
from app.core.exceptions import AppException


class NeighborhoodService:

    async def get(self, neighborhood_id: int, db: AsyncSession) -> Neighborhood:
        neighborhood = await db.get(Neighborhood, neighborhood_id)
        if not neighborhood:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Fraccionamiento no encontrado",
                code="NEIGHBORHOOD_NOT_FOUND",
            )
        return neighborhood

    async def list_active(self, db: AsyncSession) -> list[Neighborhood]:
        result = await db.execute(
            select(Neighborhood).where(Neighborhood.is_active == True).order_by(Neighborhood.name)
        )
        return list(result.scalars().all())

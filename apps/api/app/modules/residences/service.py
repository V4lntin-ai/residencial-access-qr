from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.shared.models import Residence
from app.core.exceptions import AppException
from .schemas import ResidenceCreate, ResidenceUpdate


class ResidenceService:

    async def list_by_neighborhood(
        self, neighborhood_id: int, db: AsyncSession
    ) -> list[Residence]:
        result = await db.execute(
            select(Residence)
            .where(Residence.neighborhood_id == neighborhood_id)
            .order_by(Residence.street, Residence.number)
        )
        return list(result.scalars().all())

    async def get(
        self, residence_id: int, neighborhood_id: int, db: AsyncSession
    ) -> Residence:
        result = await db.execute(
            select(Residence).where(
                Residence.id == residence_id,
                Residence.neighborhood_id == neighborhood_id,
            )
        )
        residence = result.scalar_one_or_none()
        if not residence:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Domicilio no encontrado",
                code="RESIDENCE_NOT_FOUND",
            )
        return residence

    async def create(
        self, neighborhood_id: int, data: ResidenceCreate, db: AsyncSession
    ) -> Residence:
        residence = Residence(neighborhood_id=neighborhood_id, **data.model_dump())
        db.add(residence)
        await db.commit()
        await db.refresh(residence)
        return residence

    async def update(
        self,
        residence_id: int,
        neighborhood_id: int,
        data: ResidenceUpdate,
        db: AsyncSession,
    ) -> Residence:
        residence = await self.get(residence_id, neighborhood_id, db)
        for field, value in data.model_dump(exclude_none=True).items():
            setattr(residence, field, value)
        await db.commit()
        await db.refresh(residence)
        return residence

    async def delete(
        self, residence_id: int, neighborhood_id: int, db: AsyncSession
    ) -> None:
        residence = await self.get(residence_id, neighborhood_id, db)
        await db.delete(residence)
        await db.commit()

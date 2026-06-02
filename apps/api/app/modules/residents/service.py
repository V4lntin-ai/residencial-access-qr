from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.shared.models import Resident, User, Residence
from app.core.exceptions import AppException


class ResidentService:

    async def get_my_profile(self, user_id: int, db: AsyncSession) -> Resident:
        result = await db.execute(
            select(Resident)
            .where(Resident.user_id == user_id)
            .options(
                selectinload(Resident.user),
                selectinload(Resident.residence),
            )
        )
        resident = result.scalar_one_or_none()
        if not resident:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Perfil de residente no encontrado",
                code="RESIDENT_NOT_FOUND",
            )
        return resident

    async def update_profile(
        self, user_id: int, full_name: str | None, phone: str | None, db: AsyncSession
    ) -> Resident:
        resident = await self.get_my_profile(user_id, db)
        if full_name is not None:
            resident.user.full_name = full_name
        if phone is not None:
            resident.user.phone = phone or None
        await db.commit()
        await db.refresh(resident)
        await db.refresh(resident.user)
        return resident

    async def list_by_neighborhood(
        self, neighborhood_id: int, db: AsyncSession
    ) -> list[Resident]:
        result = await db.execute(
            select(Resident)
            .join(Resident.user)
            .where(User.neighborhood_id == neighborhood_id, User.deleted_at.is_(None))
            .options(selectinload(Resident.user), selectinload(Resident.residence))
            .order_by(User.full_name)
        )
        return list(result.scalars().all())

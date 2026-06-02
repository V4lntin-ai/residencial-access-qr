from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.shared.models import Visitor, Resident
from app.core.exceptions import AppException
from .schemas import VisitorCreate, VisitorUpdate


class VisitorService:

    async def _get_resident(self, user_id: int, db: AsyncSession) -> Resident:
        result = await db.execute(select(Resident).where(Resident.user_id == user_id))
        resident = result.scalar_one_or_none()
        if not resident:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Perfil de residente no encontrado",
                code="RESIDENT_NOT_FOUND",
            )
        return resident

    async def list(self, user_id: int, db: AsyncSession) -> list[Visitor]:
        resident = await self._get_resident(user_id, db)
        result = await db.execute(
            select(Visitor)
            .where(Visitor.resident_id == resident.id)
            .order_by(Visitor.full_name)
        )
        return list(result.scalars().all())

    async def create(self, user_id: int, data: VisitorCreate, db: AsyncSession) -> Visitor:
        resident = await self._get_resident(user_id, db)
        visitor = Visitor(resident_id=resident.id, **data.model_dump())
        db.add(visitor)
        await db.commit()
        await db.refresh(visitor)
        return visitor

    async def update(
        self, user_id: int, visitor_id: int, data: VisitorUpdate, db: AsyncSession
    ) -> Visitor:
        resident = await self._get_resident(user_id, db)
        result = await db.execute(
            select(Visitor).where(
                Visitor.id == visitor_id, Visitor.resident_id == resident.id
            )
        )
        visitor = result.scalar_one_or_none()
        if not visitor:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Visitante no encontrado",
                code="VISITOR_NOT_FOUND",
            )
        for field, value in data.model_dump(exclude_none=True).items():
            setattr(visitor, field, value)
        await db.commit()
        await db.refresh(visitor)
        return visitor

    async def delete(self, user_id: int, visitor_id: int, db: AsyncSession) -> None:
        resident = await self._get_resident(user_id, db)
        result = await db.execute(
            select(Visitor).where(
                Visitor.id == visitor_id, Visitor.resident_id == resident.id
            )
        )
        visitor = result.scalar_one_or_none()
        if not visitor:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Visitante no encontrado",
                code="VISITOR_NOT_FOUND",
            )
        await db.delete(visitor)
        await db.commit()

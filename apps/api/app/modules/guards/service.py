from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.shared.models import Guard, User
from app.core.exceptions import AppException


class GuardService:

    async def get_my_profile(self, user_id: int, db: AsyncSession) -> Guard:
        result = await db.execute(
            select(Guard)
            .where(Guard.user_id == user_id)
            .options(selectinload(Guard.user))
        )
        guard = result.scalar_one_or_none()
        if not guard:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Perfil de guardia no encontrado",
                code="GUARD_NOT_FOUND",
            )
        return guard

    async def list_by_neighborhood(
        self, neighborhood_id: int, db: AsyncSession
    ) -> list[Guard]:
        result = await db.execute(
            select(Guard)
            .join(Guard.user)
            .where(User.neighborhood_id == neighborhood_id, User.deleted_at.is_(None))
            .options(selectinload(Guard.user))
            .order_by(User.full_name)
        )
        return list(result.scalars().all())

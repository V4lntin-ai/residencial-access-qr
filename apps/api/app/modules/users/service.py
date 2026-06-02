from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.shared.models import User, Resident, Guard, Residence
from app.shared.enums import UserRole
from app.core.security import hash_password
from app.core.exceptions import AppException
from .schemas import UserCreate, UserStatusUpdate


class UserService:

    async def list_by_neighborhood(
        self, neighborhood_id: int, db: AsyncSession
    ) -> list[User]:
        result = await db.execute(
            select(User)
            .where(User.neighborhood_id == neighborhood_id, User.deleted_at.is_(None))
            .order_by(User.full_name)
        )
        return list(result.scalars().all())

    async def create(
        self, neighborhood_id: int, data: UserCreate, db: AsyncSession
    ) -> User:
        existing = await db.execute(select(User).where(User.email == data.email))
        if existing.scalar_one_or_none():
            raise AppException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ya existe un usuario con ese correo",
                code="EMAIL_TAKEN",
            )

        if data.role == UserRole.RESIDENT and not data.residence_id:
            raise AppException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Se requiere residence_id para el rol RESIDENT",
                code="MISSING_RESIDENCE",
            )

        if data.role == UserRole.RESIDENT:
            residence = await db.get(Residence, data.residence_id)
            if not residence or residence.neighborhood_id != neighborhood_id:
                raise AppException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Domicilio no encontrado en este fraccionamiento",
                    code="RESIDENCE_NOT_FOUND",
                )

        user = User(
            email=data.email,
            password_hash=hash_password(data.password),
            full_name=data.full_name,
            phone=data.phone,
            role=data.role,
            neighborhood_id=neighborhood_id,
        )
        db.add(user)
        await db.flush()

        if data.role == UserRole.RESIDENT:
            db.add(Resident(user_id=user.id, residence_id=data.residence_id))
        elif data.role == UserRole.GUARD:
            db.add(Guard(user_id=user.id, shift=data.shift, booth=data.booth))

        await db.commit()
        await db.refresh(user)
        return user

    async def update_status(
        self, user_id: int, neighborhood_id: int, data: UserStatusUpdate, db: AsyncSession
    ) -> User:
        result = await db.execute(
            select(User).where(
                User.id == user_id,
                User.neighborhood_id == neighborhood_id,
                User.deleted_at.is_(None),
            )
        )
        user = result.scalar_one_or_none()
        if not user:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Usuario no encontrado",
                code="USER_NOT_FOUND",
            )
        user.status = data.status
        await db.commit()
        await db.refresh(user)
        return user

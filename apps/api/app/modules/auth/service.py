from datetime import datetime, timedelta, timezone
import hashlib

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from jose import JWTError
from fastapi import status

from app.shared.models import User, RefreshToken, Neighborhood, Residence, Resident
from app.shared.enums import UserStatus, UserRole
from app.core.security import (
    verify_password, hash_password, create_access_token,
    create_refresh_token, decode_refresh_token
)
from app.core.config import settings
from app.core.exceptions import AppException


class AuthService:

    async def login(
        self,
        email: str,
        password: str,
        db: AsyncSession,
        ip: str | None = None,
        user_agent: str | None = None,
    ) -> tuple[User, str, str]:
        result = await db.execute(
            select(User).where(User.email == email, User.deleted_at.is_(None))
        )
        user = result.scalar_one_or_none()

        if not user or not verify_password(password, user.password_hash):
            raise AppException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Credenciales incorrectas",
                code="INVALID_CREDENTIALS",
            )

        if user.status != UserStatus.ACTIVE:
            raise AppException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Tu cuenta está suspendida. Contacta al administrador.",
                code="ACCOUNT_SUSPENDED",
            )

        access_token = create_access_token(user.id, user.role.value, user.neighborhood_id)
        refresh_raw, refresh_hash = create_refresh_token(user.id)

        db.add(RefreshToken(
            user_id=user.id,
            token_hash=refresh_hash,
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_EXPIRE_DAYS),
            ip_address=ip,
            user_agent=user_agent,
        ))
        await db.commit()

        return user, access_token, refresh_raw

    async def refresh(
        self,
        refresh_token_raw: str,
        db: AsyncSession,
        ip: str | None = None,
        user_agent: str | None = None,
    ) -> tuple[User, str, str]:
        try:
            decode_refresh_token(refresh_token_raw)
        except JWTError:
            raise AppException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Sesión inválida. Inicia sesión nuevamente.",
                code="INVALID_REFRESH_TOKEN",
            )

        token_hash = hashlib.sha256(refresh_token_raw.encode()).hexdigest()

        result = await db.execute(
            select(RefreshToken).where(
                RefreshToken.token_hash == token_hash,
                RefreshToken.is_revoked == False,
            )
        )
        db_token = result.scalar_one_or_none()

        if not db_token:
            raise AppException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Sesión inválida. Inicia sesión nuevamente.",
                code="INVALID_REFRESH_TOKEN",
            )

        if db_token.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
            raise AppException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Sesión expirada. Inicia sesión nuevamente.",
                code="SESSION_EXPIRED",
            )

        user = await db.get(User, db_token.user_id)
        if not user or user.status != UserStatus.ACTIVE:
            raise AppException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuario no disponible",
                code="USER_UNAVAILABLE",
            )

        # Rotar: revocar token actual y emitir uno nuevo
        db_token.is_revoked = True

        new_refresh_raw, new_refresh_hash = create_refresh_token(user.id)
        db.add(RefreshToken(
            user_id=user.id,
            token_hash=new_refresh_hash,
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_EXPIRE_DAYS),
            ip_address=ip,
            user_agent=user_agent,
        ))

        new_access_token = create_access_token(user.id, user.role.value, user.neighborhood_id)
        await db.commit()

        return user, new_access_token, new_refresh_raw

    async def change_password(
        self, user_id: int, current_password: str, new_password: str, db: AsyncSession
    ) -> None:
        user = await db.get(User, user_id)
        if not user or not verify_password(current_password, user.password_hash):
            raise AppException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La contraseña actual es incorrecta",
                code="INVALID_PASSWORD",
            )
        if len(new_password) < 8:
            raise AppException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="La nueva contraseña debe tener al menos 8 caracteres",
                code="PASSWORD_TOO_SHORT",
            )
        user.password_hash = hash_password(new_password)
        await db.commit()

    async def register(
        self,
        data,
        db: AsyncSession,
        ip: str | None = None,
        user_agent: str | None = None,
    ) -> tuple[User, str, str]:
        existing = await db.execute(select(User).where(User.email == data.email))
        if existing.scalar_one_or_none():
            raise AppException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ya existe una cuenta con ese correo electrónico",
                code="EMAIL_TAKEN",
            )

        neighborhood = await db.get(Neighborhood, data.neighborhood_id)
        if not neighborhood or not neighborhood.is_active:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Fraccionamiento no encontrado",
                code="NEIGHBORHOOD_NOT_FOUND",
            )

        # Buscar residencia existente o crear una nueva
        res_result = await db.execute(
            select(Residence).where(
                Residence.neighborhood_id == data.neighborhood_id,
                Residence.street == data.street,
                Residence.number == data.number,
            )
        )
        residence = res_result.scalar_one_or_none()
        if not residence:
            residence = Residence(
                neighborhood_id=data.neighborhood_id,
                street=data.street,
                number=data.number,
            )
            db.add(residence)
            await db.flush()

        user = User(
            email=data.email,
            password_hash=hash_password(data.password),
            full_name=data.full_name,
            phone=data.phone,
            role=UserRole.RESIDENT,
            neighborhood_id=data.neighborhood_id,
        )
        db.add(user)
        await db.flush()

        db.add(Resident(user_id=user.id, residence_id=residence.id))

        access_token = create_access_token(user.id, user.role.value, user.neighborhood_id)
        refresh_raw, refresh_hash = create_refresh_token(user.id)
        db.add(RefreshToken(
            user_id=user.id,
            token_hash=refresh_hash,
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_EXPIRE_DAYS),
            ip_address=ip,
            user_agent=user_agent,
        ))

        await db.commit()
        await db.refresh(user)
        return user, access_token, refresh_raw

    async def logout(self, refresh_token_raw: str, db: AsyncSession) -> None:
        token_hash = hashlib.sha256(refresh_token_raw.encode()).hexdigest()
        result = await db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )
        db_token = result.scalar_one_or_none()
        if db_token:
            db_token.is_revoked = True
            await db.commit()

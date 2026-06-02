from datetime import datetime, timezone
from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.shared.models import Invitation, Vehicle, Resident, Visitor
from app.shared.enums import InvitationStatus
from app.core.exceptions import AppException
from app.core.security import create_qr_token
from .schemas import InvitationCreate, QRTokenResponse


class InvitationService:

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

    async def _load_invitation(self, invitation_id: int, db: AsyncSession) -> Invitation:
        result = await db.execute(
            select(Invitation)
            .where(Invitation.id == invitation_id)
            .options(selectinload(Invitation.vehicle))
        )
        return result.scalar_one()

    async def create(
        self, user_id: int, neighborhood_id: int, data: InvitationCreate, db: AsyncSession
    ) -> Invitation:
        resident = await self._get_resident(user_id, db)

        if data.visitor_id:
            result = await db.execute(
                select(Visitor).where(
                    Visitor.id == data.visitor_id,
                    Visitor.resident_id == resident.id,
                )
            )
            if not result.scalar_one_or_none():
                raise AppException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Visitante no encontrado en tu catálogo",
                    code="VISITOR_NOT_FOUND",
                )

        invitation = Invitation(
            resident_id=resident.id,
            invitation_type=data.invitation_type,
            reason=data.reason,
            notes=data.notes,
            valid_from=data.valid_from,
            valid_until=data.valid_until,
            schedule_start=data.schedule_start,
            schedule_end=data.schedule_end,
            max_uses=data.max_uses,
            recurrence=data.recurrence,
            visitor_id=data.visitor_id,
            visitor_name=data.visitor_name,
        )
        db.add(invitation)
        await db.flush()

        if data.vehicle:
            vehicle = Vehicle(invitation_id=invitation.id, **data.vehicle.model_dump())
            db.add(vehicle)

        await db.commit()
        return await self._load_invitation(invitation.id, db)

    async def list(
        self,
        user_id: int,
        db: AsyncSession,
        status_filter: InvitationStatus | None = None,
    ) -> list[Invitation]:
        resident = await self._get_resident(user_id, db)
        query = (
            select(Invitation)
            .where(Invitation.resident_id == resident.id, Invitation.deleted_at.is_(None))
            .options(selectinload(Invitation.vehicle))
            .order_by(Invitation.created_at.desc())
        )
        if status_filter:
            query = query.where(Invitation.status == status_filter)
        result = await db.execute(query)
        return list(result.scalars().all())

    async def get(self, user_id: int, invitation_id: int, db: AsyncSession) -> Invitation:
        resident = await self._get_resident(user_id, db)
        result = await db.execute(
            select(Invitation)
            .where(
                Invitation.id == invitation_id,
                Invitation.resident_id == resident.id,
                Invitation.deleted_at.is_(None),
            )
            .options(selectinload(Invitation.vehicle))
        )
        invitation = result.scalar_one_or_none()
        if not invitation:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Invitación no encontrada",
                code="INVITATION_NOT_FOUND",
            )
        return invitation

    async def revoke(self, user_id: int, invitation_id: int, db: AsyncSession) -> Invitation:
        invitation = await self.get(user_id, invitation_id, db)
        if invitation.status == InvitationStatus.REVOKED:
            raise AppException(
                status_code=status.HTTP_409_CONFLICT,
                detail="La invitación ya fue revocada",
                code="ALREADY_REVOKED",
            )
        invitation.status = InvitationStatus.REVOKED
        await db.commit()
        return await self._load_invitation(invitation.id, db)

    def build_qr_response(
        self, invitation: Invitation, neighborhood_id: int
    ) -> QRTokenResponse:
        qr_token = create_qr_token(
            invitation.token, neighborhood_id, invitation.valid_until
        )
        return QRTokenResponse(
            qr_token=qr_token,
            invitation_id=invitation.id,
            token=invitation.token,
            valid_until=invitation.valid_until,
        )

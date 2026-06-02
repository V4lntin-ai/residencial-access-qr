from datetime import datetime, timezone, timedelta, date as dt_date, time as dt_time
from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.shared.models import Invitation, AccessEvent, Guard, Resident, User
from app.shared.enums import InvitationStatus, AccessResult, InvitationType
from app.core.exceptions import AppException
from app.modules.access_events.schemas import RESULT_MESSAGES
from .schemas import StatsResponse, DayCount, ResultCount, TypeCount


class AdminService:

    async def get_stats(self, neighborhood_id: int, db: AsyncSession) -> StatsResponse:
        today = datetime.now(timezone.utc).date()
        week_start = today - timedelta(days=6)

        # Base subquery: event IDs en este fraccionamiento
        nid_filter = (
            select(AccessEvent.id)
            .join(AccessEvent.guard)
            .join(Guard.user)
            .where(User.neighborhood_id == neighborhood_id)
            .scalar_subquery()
        )

        # Eventos hoy
        today_result = await db.execute(
            select(func.count(AccessEvent.id))
            .join(AccessEvent.guard)
            .join(Guard.user)
            .where(
                User.neighborhood_id == neighborhood_id,
                func.date(AccessEvent.created_at) == today,
            )
        )
        events_today = today_result.scalar_one() or 0

        # Autorizados hoy
        auth_result = await db.execute(
            select(func.count(AccessEvent.id))
            .join(AccessEvent.guard)
            .join(Guard.user)
            .where(
                User.neighborhood_id == neighborhood_id,
                func.date(AccessEvent.created_at) == today,
                AccessEvent.result == AccessResult.AUTHORIZED,
            )
        )
        events_auth_today = auth_result.scalar_one() or 0

        # Invitaciones activas
        active_result = await db.execute(
            select(func.count(Invitation.id))
            .join(Invitation.resident)
            .join(Resident.user)
            .where(
                User.neighborhood_id == neighborhood_id,
                Invitation.status == InvitationStatus.ACTIVE,
                Invitation.deleted_at.is_(None),
            )
        )
        active_invitations = active_result.scalar_one() or 0

        # Eventos por día últimos 7 días
        days_result = await db.execute(
            select(
                func.date(AccessEvent.created_at).label("day"),
                func.count(AccessEvent.id).label("count"),
            )
            .join(AccessEvent.guard)
            .join(Guard.user)
            .where(
                User.neighborhood_id == neighborhood_id,
                func.date(AccessEvent.created_at) >= week_start,
            )
            .group_by(func.date(AccessEvent.created_at))
            .order_by(func.date(AccessEvent.created_at))
        )
        days_raw = days_result.all()

        # Rellenar días sin eventos con 0
        days_map = {row.day: row.count for row in days_raw}
        events_last_7_days = [
            DayCount(day=today - timedelta(days=i), count=days_map.get(today - timedelta(days=i), 0))
            for i in range(6, -1, -1)
        ]

        # Eventos por resultado (global del fraccionamiento)
        by_result = await db.execute(
            select(AccessEvent.result, func.count(AccessEvent.id).label("count"))
            .join(AccessEvent.guard)
            .join(Guard.user)
            .where(User.neighborhood_id == neighborhood_id)
            .group_by(AccessEvent.result)
            .order_by(func.count(AccessEvent.id).desc())
        )
        events_by_result = [
            ResultCount(
                result=row.result,
                label=RESULT_MESSAGES.get(row.result, str(row.result)),
                count=row.count,
            )
            for row in by_result.all()
        ]

        # Eventos por tipo de invitación
        by_type = await db.execute(
            select(Invitation.invitation_type, func.count(AccessEvent.id).label("count"))
            .join(AccessEvent.invitation)
            .join(AccessEvent.guard)
            .join(Guard.user)
            .where(
                User.neighborhood_id == neighborhood_id,
                AccessEvent.invitation_id.is_not(None),
            )
            .group_by(Invitation.invitation_type)
            .order_by(func.count(AccessEvent.id).desc())
        )
        events_by_type = [
            TypeCount(invitation_type=row.invitation_type, count=row.count)
            for row in by_type.all()
        ]

        return StatsResponse(
            events_today=events_today,
            events_authorized_today=events_auth_today,
            events_denied_today=events_today - events_auth_today,
            active_invitations=active_invitations,
            events_last_7_days=events_last_7_days,
            events_by_result=events_by_result,
            events_by_type=events_by_type,
        )

    async def list_invitations(
        self,
        neighborhood_id: int,
        db: AsyncSession,
        limit: int = 100,
        offset: int = 0,
        status_filter: InvitationStatus | None = None,
    ) -> list[Invitation]:
        query = (
            select(Invitation)
            .join(Invitation.resident)
            .join(Resident.user)
            .where(
                User.neighborhood_id == neighborhood_id,
                Invitation.deleted_at.is_(None),
            )
            .options(
                selectinload(Invitation.vehicle),
                selectinload(Invitation.visitor),
                selectinload(Invitation.resident).options(selectinload(Resident.user)),
            )
            .order_by(Invitation.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        if status_filter:
            query = query.where(Invitation.status == status_filter)
        result = await db.execute(query)
        return list(result.scalars().all())

    async def revoke_invitation(
        self, invitation_id: int, neighborhood_id: int, db: AsyncSession
    ) -> Invitation:
        result = await db.execute(
            select(Invitation)
            .join(Invitation.resident)
            .join(Resident.user)
            .where(
                Invitation.id == invitation_id,
                User.neighborhood_id == neighborhood_id,
                Invitation.deleted_at.is_(None),
            )
            .options(selectinload(Invitation.vehicle), selectinload(Invitation.visitor))
        )
        invitation = result.scalar_one_or_none()
        if not invitation:
            raise AppException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Invitación no encontrada",
                code="INVITATION_NOT_FOUND",
            )
        if invitation.status == InvitationStatus.REVOKED:
            raise AppException(
                status_code=status.HTTP_409_CONFLICT,
                detail="La invitación ya fue revocada",
                code="ALREADY_REVOKED",
            )
        invitation.status = InvitationStatus.REVOKED
        await db.commit()
        await db.refresh(invitation)
        return invitation

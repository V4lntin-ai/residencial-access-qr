from datetime import datetime, timezone, time as dt_time, date as dt_date
from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import selectinload
from jose import JWTError

from app.shared.models import Invitation, AccessEvent, Guard, Resident, Visitor, User, Residence
from app.shared.enums import InvitationStatus, AccessResult, AccessEventType
from app.core.security import decode_qr_token
from app.core.exceptions import AppException
from .schemas import ScanRequest, ScanResponse, RESULT_MESSAGES, InvitationInfo, ResidentInfo


class AccessEventService:

    async def _get_guard(self, user_id: int, db: AsyncSession) -> Guard:
        result = await db.execute(select(Guard).where(Guard.user_id == user_id))
        guard = result.scalar_one_or_none()
        if not guard:
            raise AppException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tienes perfil de guardia activo",
                code="GUARD_NOT_FOUND",
            )
        return guard

    async def _load_event_full(self, event_id: int, db: AsyncSession) -> AccessEvent:
        result = await db.execute(
            select(AccessEvent)
            .where(AccessEvent.id == event_id)
            .options(
                selectinload(AccessEvent.invitation).options(
                    selectinload(Invitation.vehicle),
                    selectinload(Invitation.visitor),
                    selectinload(Invitation.resident).options(
                        selectinload(Resident.user),
                        selectinload(Resident.residence).options(
                            selectinload(Residence.neighborhood),
                        ),
                    ),
                )
            )
        )
        return result.scalar_one()

    async def _record_event(
        self,
        guard_id: int,
        event_type: AccessEventType,
        result: AccessResult,
        invitation_id: int | None,
        scanned_token: str | None,
        guard_notes: str | None,
        device_ip: str | None,
        db: AsyncSession,
    ) -> AccessEvent:
        event = AccessEvent(
            invitation_id=invitation_id,
            guard_id=guard_id,
            event_type=event_type,
            result=result,
            scanned_token=scanned_token,
            guard_notes=guard_notes,
            device_ip=device_ip,
        )
        db.add(event)
        await db.commit()
        return await self._load_event_full(event.id, db)

    def _validate(self, invitation: Invitation, now: datetime) -> AccessResult:
        if invitation.status == InvitationStatus.REVOKED:
            return AccessResult.REVOKED

        if invitation.status == InvitationStatus.EXHAUSTED:
            return AccessResult.EXHAUSTED

        valid_from = invitation.valid_from
        valid_until = invitation.valid_until
        if valid_from.tzinfo is None:
            valid_from = valid_from.replace(tzinfo=timezone.utc)
        if valid_until.tzinfo is None:
            valid_until = valid_until.replace(tzinfo=timezone.utc)

        if now < valid_from:
            return AccessResult.NOT_YET_VALID

        if now > valid_until:
            return AccessResult.EXPIRED

        if invitation.max_uses is not None and invitation.use_count >= invitation.max_uses:
            return AccessResult.EXHAUSTED

        # Ventana horaria diaria
        if invitation.schedule_start and invitation.schedule_end:
            current_time = now.time().replace(tzinfo=None)
            start = dt_time.fromisoformat(invitation.schedule_start)
            end = dt_time.fromisoformat(invitation.schedule_end)
            if not (start <= current_time <= end):
                return AccessResult.OUT_OF_SCHEDULE

        # Días de recurrencia (ISO weekday: 1=lunes…7=domingo)
        if invitation.recurrence:
            days = invitation.recurrence.get("days", [])
            if days and now.isoweekday() not in days:
                return AccessResult.OUT_OF_SCHEDULE
            rec_start = invitation.recurrence.get("start")
            rec_end = invitation.recurrence.get("end")
            if rec_start and rec_end:
                current_time = now.time().replace(tzinfo=None)
                if not (
                    dt_time.fromisoformat(rec_start)
                    <= current_time
                    <= dt_time.fromisoformat(rec_end)
                ):
                    return AccessResult.OUT_OF_SCHEDULE

        return AccessResult.AUTHORIZED

    async def scan(
        self,
        user_id: int,
        neighborhood_id: int,
        data: ScanRequest,
        device_ip: str | None,
        db: AsyncSession,
    ) -> ScanResponse:
        guard = await self._get_guard(user_id, db)
        now = datetime.now(timezone.utc)

        invitation_token: str | None = None
        try:
            payload = decode_qr_token(data.qr_token)
            invitation_token = payload.get("inv")
            qr_nid = payload.get("nid")
            if qr_nid != neighborhood_id:
                raise JWTError("neighborhood mismatch")
        except JWTError:
            event = await self._record_event(
                guard_id=guard.id,
                event_type=data.event_type,
                result=AccessResult.INVALID_TOKEN,
                invitation_id=None,
                scanned_token=None,
                guard_notes=data.guard_notes,
                device_ip=device_ip,
                db=db,
            )
            return self._build_response(event, now)

        result = await db.execute(
            select(Invitation)
            .where(Invitation.token == invitation_token, Invitation.deleted_at.is_(None))
            .options(
                selectinload(Invitation.vehicle),
                selectinload(Invitation.visitor),
                selectinload(Invitation.resident).options(
                    selectinload(Resident.user),
                    selectinload(Resident.residence).options(
                        selectinload(Residence.neighborhood),
                    ),
                ),
            )
        )
        invitation = result.scalar_one_or_none()

        if not invitation:
            event = await self._record_event(
                guard_id=guard.id,
                event_type=data.event_type,
                result=AccessResult.NOT_FOUND,
                invitation_id=None,
                scanned_token=invitation_token,
                guard_notes=data.guard_notes,
                device_ip=device_ip,
                db=db,
            )
            return self._build_response(event, now)

        access_result = self._validate(invitation, now)

        if access_result == AccessResult.AUTHORIZED:
            invitation.use_count += 1
            if invitation.max_uses is not None and invitation.use_count >= invitation.max_uses:
                invitation.status = InvitationStatus.EXHAUSTED

        event = await self._record_event(
            guard_id=guard.id,
            event_type=data.event_type,
            result=access_result,
            invitation_id=invitation.id,
            scanned_token=invitation_token,
            guard_notes=data.guard_notes,
            device_ip=device_ip,
            db=db,
        )
        return self._build_response(event, now)

    def _build_response(self, event: AccessEvent, scanned_at: datetime) -> ScanResponse:
        invitation_info: InvitationInfo | None = None
        resident_info: ResidentInfo | None = None

        if event.invitation:
            inv = event.invitation
            # Resolver nombre: catálogo > campo libre
            visitor_display = (
                inv.visitor.full_name if inv.visitor else inv.visitor_name
            )
            invitation_info = InvitationInfo(
                id=inv.id,
                invitation_type=inv.invitation_type,
                reason=inv.reason,
                visitor_name=visitor_display,
                valid_from=inv.valid_from,
                valid_until=inv.valid_until,
                schedule_start=inv.schedule_start,
                schedule_end=inv.schedule_end,
                use_count=inv.use_count,
                max_uses=inv.max_uses,
                vehicle=inv.vehicle,
            )
            if inv.resident:
                res = inv.resident
                address = f"{res.residence.street} {res.residence.number}"
                if res.residence.additional_info:
                    address += f", {res.residence.additional_info}"
                resident_info = ResidentInfo(
                    full_name=res.user.full_name,
                    neighborhood_name=res.residence.neighborhood.name,
                    address=address,
                )

        return ScanResponse(
            event_id=event.id,
            result=event.result,
            result_message=RESULT_MESSAGES.get(event.result, str(event.result)),
            authorized=event.result == AccessResult.AUTHORIZED,
            event_type=event.event_type,
            scanned_at=scanned_at,
            invitation=invitation_info,
            resident=resident_info,
        )

    async def list_events(
        self,
        guard_user_id: int,
        db: AsyncSession,
        limit: int = 50,
        offset: int = 0,
        result_filter: AccessResult | None = None,
        event_type_filter: AccessEventType | None = None,
        date_from: dt_date | None = None,
        date_to: dt_date | None = None,
    ) -> list[AccessEvent]:
        guard = await self._get_guard(guard_user_id, db)

        conditions = [AccessEvent.guard_id == guard.id]
        conditions += _build_event_filters(result_filter, event_type_filter, date_from, date_to)

        result = await db.execute(
            select(AccessEvent)
            .where(*conditions)
            .options(
                selectinload(AccessEvent.invitation).options(
                    selectinload(Invitation.vehicle),
                    selectinload(Invitation.visitor),
                )
            )
            .order_by(AccessEvent.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return list(result.scalars().all())

    async def list_all_events(
        self,
        neighborhood_id: int,
        db: AsyncSession,
        limit: int = 100,
        offset: int = 0,
        result_filter: AccessResult | None = None,
        event_type_filter: AccessEventType | None = None,
        date_from: dt_date | None = None,
        date_to: dt_date | None = None,
    ) -> list[AccessEvent]:
        conditions = [User.neighborhood_id == neighborhood_id]
        conditions += _build_event_filters(result_filter, event_type_filter, date_from, date_to)

        result = await db.execute(
            select(AccessEvent)
            .join(AccessEvent.guard)
            .join(Guard.user)
            .where(*conditions)
            .options(
                selectinload(AccessEvent.invitation).options(
                    selectinload(Invitation.vehicle),
                    selectinload(Invitation.visitor),
                ),
                selectinload(AccessEvent.guard),
            )
            .order_by(AccessEvent.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return list(result.scalars().all())


def _build_event_filters(
    result_filter: AccessResult | None,
    event_type_filter: AccessEventType | None,
    date_from: dt_date | None,
    date_to: dt_date | None,
) -> list:
    conditions = []
    if result_filter:
        conditions.append(AccessEvent.result == result_filter)
    if event_type_filter:
        conditions.append(AccessEvent.event_type == event_type_filter)
    if date_from:
        conditions.append(func.date(AccessEvent.created_at) >= date_from)
    if date_to:
        conditions.append(func.date(AccessEvent.created_at) <= date_to)
    return conditions

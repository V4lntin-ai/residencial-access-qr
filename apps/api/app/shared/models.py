from datetime import datetime
from typing import Any
from sqlalchemy import (
    String, Integer, Boolean, DateTime, Text, JSON,
    ForeignKey, Enum as SAEnum
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
import uuid

from app.db.base import Base
from app.db.mixins import TimestampMixin, SoftDeleteMixin
from app.shared.enums import (
    UserRole, UserStatus, InvitationType,
    InvitationStatus, AccessResult, AccessEventType
)


class Neighborhood(Base, TimestampMixin):
    __tablename__ = "neighborhoods"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    timezone: Mapped[str] = mapped_column(String(50), default="America/Mexico_City")
    config: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    users: Mapped[list["User"]] = relationship(back_populates="neighborhood")
    residences: Mapped[list["Residence"]] = relationship(back_populates="neighborhood")


class User(Base, TimestampMixin, SoftDeleteMixin):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    role: Mapped[UserRole] = mapped_column(SAEnum(UserRole), nullable=False)
    status: Mapped[UserStatus] = mapped_column(
        SAEnum(UserStatus), default=UserStatus.ACTIVE, nullable=False
    )
    neighborhood_id: Mapped[int] = mapped_column(ForeignKey("neighborhoods.id"), nullable=False)

    neighborhood: Mapped["Neighborhood"] = relationship(back_populates="users")
    resident: Mapped["Resident | None"] = relationship(back_populates="user", uselist=False)
    guard: Mapped["Guard | None"] = relationship(back_populates="user", uselist=False)
    refresh_tokens: Mapped[list["RefreshToken"]] = relationship(back_populates="user")


class RefreshToken(Base, TimestampMixin):
    __tablename__ = "refresh_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    token_hash: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_revoked: Mapped[bool] = mapped_column(Boolean, default=False)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(String(500), nullable=True)

    user: Mapped["User"] = relationship(back_populates="refresh_tokens")


class Residence(Base, TimestampMixin):
    __tablename__ = "residences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    neighborhood_id: Mapped[int] = mapped_column(ForeignKey("neighborhoods.id"), nullable=False)
    street: Mapped[str] = mapped_column(String(150), nullable=False)
    number: Mapped[str] = mapped_column(String(20), nullable=False)
    additional_info: Mapped[str | None] = mapped_column(String(255), nullable=True)

    neighborhood: Mapped["Neighborhood"] = relationship(back_populates="residences")
    residents: Mapped[list["Resident"]] = relationship(back_populates="residence")


class Resident(Base, TimestampMixin):
    __tablename__ = "residents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True, nullable=False)
    residence_id: Mapped[int] = mapped_column(ForeignKey("residences.id"), nullable=False)

    user: Mapped["User"] = relationship(back_populates="resident")
    residence: Mapped["Residence"] = relationship(back_populates="residents")
    invitations: Mapped[list["Invitation"]] = relationship(back_populates="resident")
    visitors: Mapped[list["Visitor"]] = relationship(back_populates="resident")


class Guard(Base, TimestampMixin):
    __tablename__ = "guards"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True, nullable=False)
    shift: Mapped[str | None] = mapped_column(String(50), nullable=True)
    booth: Mapped[str | None] = mapped_column(String(50), nullable=True)

    user: Mapped["User"] = relationship(back_populates="guard")
    access_events: Mapped[list["AccessEvent"]] = relationship(back_populates="guard")


class Visitor(Base, TimestampMixin):
    __tablename__ = "visitors"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    resident_id: Mapped[int] = mapped_column(ForeignKey("residents.id"), nullable=False)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    photo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    resident: Mapped["Resident"] = relationship(back_populates="visitors")
    invitations: Mapped[list["Invitation"]] = relationship(back_populates="visitor")


class Vehicle(Base, TimestampMixin):
    __tablename__ = "vehicles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    invitation_id: Mapped[int] = mapped_column(ForeignKey("invitations.id"), nullable=False)
    brand: Mapped[str] = mapped_column(String(50), nullable=False)
    model: Mapped[str] = mapped_column(String(50), nullable=False)
    color: Mapped[str] = mapped_column(String(30), nullable=False)
    license_plate: Mapped[str] = mapped_column(String(20), nullable=False)

    invitation: Mapped["Invitation"] = relationship(back_populates="vehicle")


class Invitation(Base, TimestampMixin, SoftDeleteMixin):
    __tablename__ = "invitations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    token: Mapped[str] = mapped_column(
        String(36),
        default=lambda: str(uuid.uuid4()),
        unique=True,
        nullable=False,
        index=True
    )
    resident_id: Mapped[int] = mapped_column(ForeignKey("residents.id"), nullable=False)
    visitor_id: Mapped[int | None] = mapped_column(ForeignKey("visitors.id"), nullable=True)
    invitation_type: Mapped[InvitationType] = mapped_column(SAEnum(InvitationType), nullable=False)
    status: Mapped[InvitationStatus] = mapped_column(
        SAEnum(InvitationStatus), default=InvitationStatus.ACTIVE
    )
    reason: Mapped[str] = mapped_column(String(255), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    valid_from: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    valid_until: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    schedule_start: Mapped[str | None] = mapped_column(String(5), nullable=True)
    schedule_end: Mapped[str | None] = mapped_column(String(5), nullable=True)
    max_uses: Mapped[int | None] = mapped_column(Integer, nullable=True)
    use_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    recurrence: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    visitor_name: Mapped[str | None] = mapped_column(String(150), nullable=True)

    resident: Mapped["Resident"] = relationship(back_populates="invitations")
    visitor: Mapped["Visitor | None"] = relationship(back_populates="invitations")
    vehicle: Mapped["Vehicle | None"] = relationship(back_populates="invitation", uselist=False)
    access_events: Mapped[list["AccessEvent"]] = relationship(back_populates="invitation")


class AccessEvent(Base, TimestampMixin):
    __tablename__ = "access_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    invitation_id: Mapped[int | None] = mapped_column(ForeignKey("invitations.id"), nullable=True)
    guard_id: Mapped[int] = mapped_column(ForeignKey("guards.id"), nullable=False)
    event_type: Mapped[AccessEventType] = mapped_column(SAEnum(AccessEventType), nullable=False)
    result: Mapped[AccessResult] = mapped_column(SAEnum(AccessResult), nullable=False)
    scanned_token: Mapped[str | None] = mapped_column(String(36), nullable=True)
    guard_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    device_ip: Mapped[str | None] = mapped_column(String(45), nullable=True)

    invitation: Mapped["Invitation | None"] = relationship(back_populates="access_events")
    guard: Mapped["Guard"] = relationship(back_populates="access_events")

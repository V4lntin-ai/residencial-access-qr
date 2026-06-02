from pydantic import BaseModel, EmailStr
from datetime import datetime

from app.shared.enums import UserRole, UserStatus


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: str | None = None
    role: UserRole
    # Solo para RESIDENT
    residence_id: int | None = None
    # Solo para GUARD
    shift: str | None = None
    booth: str | None = None


class UserStatusUpdate(BaseModel):
    status: UserStatus


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    phone: str | None
    role: UserRole
    status: UserStatus
    neighborhood_id: int
    created_at: datetime

    model_config = {"from_attributes": True}

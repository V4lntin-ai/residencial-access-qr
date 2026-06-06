import re
from pydantic import BaseModel, EmailStr, Field, field_validator


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str = Field(..., min_length=2, max_length=150)
    phone: str | None = Field(None, max_length=20)
    neighborhood_id: int
    street: str = Field(..., min_length=1, max_length=150)
    number: str = Field(..., min_length=1, max_length=20)

    @field_validator('password')
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        errors = []
        if not re.search(r'[A-Z]', v):
            errors.append('una letra mayúscula')
        if not re.search(r'[0-9]', v):
            errors.append('un número')
        if not re.search(r'[!@#$%^&*(),.?":{}|<>_\-]', v):
            errors.append('un carácter especial (!@#$…)')
        if errors:
            raise ValueError(f"La contraseña debe incluir: {', '.join(errors)}")
        return v


class UserInfo(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    neighborhood_id: int

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserInfo


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

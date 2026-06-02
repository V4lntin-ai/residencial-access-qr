from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from jose import JWTError

from app.db.session import AsyncSessionLocal
from app.core.security import decode_access_token
from app.shared.enums import UserRole

bearer_scheme = HTTPBearer()


async def get_db():
    async with AsyncSessionLocal() as session:
        yield session


class CurrentUser:
    def __init__(self, user_id: int, role: str, neighborhood_id: int):
        self.user_id = user_id
        self.role = UserRole(role)
        self.neighborhood_id = neighborhood_id


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
) -> CurrentUser:
    try:
        payload = decode_access_token(credentials.credentials)
        return CurrentUser(
            user_id=int(payload["sub"]),
            role=payload["role"],
            neighborhood_id=payload["nid"]
        )
    except (JWTError, KeyError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido o expirado",
            headers={"WWW-Authenticate": "Bearer"}
        )


def require_role(*roles: UserRole):
    async def dependency(
        current_user: CurrentUser = Depends(get_current_user)
    ) -> CurrentUser:
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tienes permisos para esta acción"
            )
        return current_user
    return dependency

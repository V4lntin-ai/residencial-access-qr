from fastapi import APIRouter, Depends, Request, Response, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_user, CurrentUser
from app.core.config import settings
from app.modules.auth.schemas import LoginRequest, RegisterRequest, TokenResponse, UserInfo, ChangePasswordRequest
from app.modules.auth.service import AuthService

router = APIRouter(prefix="/auth", tags=["Autenticación"])
service = AuthService()

REFRESH_COOKIE_NAME = "refresh_token"


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=60 * 60 * 24 * settings.JWT_REFRESH_EXPIRE_DAYS,
        path="/api/auth",
    )


@router.post("/login", response_model=TokenResponse)
async def login(
    body: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    user, access_token, refresh_raw = await service.login(
        email=body.email,
        password=body.password,
        db=db,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    _set_refresh_cookie(response, refresh_raw)
    return TokenResponse(access_token=access_token, user=UserInfo.model_validate(user))


@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(
    body: RegisterRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    user, access_token, refresh_raw = await service.register(
        data=body,
        db=db,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    _set_refresh_cookie(response, refresh_raw)
    return TokenResponse(access_token=access_token, user=UserInfo.model_validate(user))


@router.post("/refresh", response_model=TokenResponse)
async def refresh(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    refresh_raw = request.cookies.get(REFRESH_COOKIE_NAME)
    if not refresh_raw:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sin sesión activa",
        )
    user, access_token, new_refresh_raw = await service.refresh(
        refresh_raw,
        db,
        ip=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    _set_refresh_cookie(response, new_refresh_raw)
    return TokenResponse(access_token=access_token, user=UserInfo.model_validate(user))


@router.post("/logout", status_code=204)
async def logout(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    refresh_raw = request.cookies.get(REFRESH_COOKIE_NAME)
    if refresh_raw:
        await service.logout(refresh_raw, db)
    response.delete_cookie(REFRESH_COOKIE_NAME, path="/api/auth")


@router.patch("/change-password", status_code=204)
async def change_password(
    body: ChangePasswordRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await service.change_password(current_user.user_id, body.current_password, body.new_password, db)


@router.get("/me", response_model=UserInfo)
async def me(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from app.shared.models import User
    user = await db.get(User, current_user.user_id)
    return UserInfo.model_validate(user)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.modules.auth.router import router as auth_router
from app.modules.visitors.router import router as visitors_router
from app.modules.invitations.router import router as invitations_router
from app.modules.access_events.router import router as access_router
from app.modules.residents.router import router as residents_router
from app.modules.guards.router import router as guards_router
from app.modules.neighborhoods.router import router as neighborhoods_router
from app.modules.residences.router import router as residences_router
from app.modules.users.router import router as users_router
from app.modules.admin.router import router as admin_router

app = FastAPI(
    title=settings.APP_NAME,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

app.include_router(auth_router, prefix="/api")
app.include_router(visitors_router, prefix="/api")
app.include_router(invitations_router, prefix="/api")
app.include_router(access_router, prefix="/api")
app.include_router(residents_router, prefix="/api")
app.include_router(guards_router, prefix="/api")
app.include_router(neighborhoods_router, prefix="/api")
app.include_router(residences_router, prefix="/api")
app.include_router(users_router, prefix="/api")
app.include_router(admin_router, prefix="/api")


@app.get("/health")
async def health():
    return {"status": "ok", "env": settings.ENV}

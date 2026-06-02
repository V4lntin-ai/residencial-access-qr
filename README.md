# AccessQR — Sistema de control de acceso residencial

Monorepo con backend FastAPI y frontend React/Vite.

```
residencial-access/
├── apps/
│   ├── api/      # FastAPI + SQLAlchemy + PostgreSQL
│   └── web/      # React 18 + Vite + Tailwind CSS
└── scripts/      # Scripts de arranque
```

## Requisitos

- Python 3.12+
- Node.js 18+
- PostgreSQL 14+

## Configuración inicial

### 1. Base de datos

```bash
createdb access_qr
```

### 2. Backend

```bash
cd apps/api

# Crear entorno virtual e instalar dependencias
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# Configurar variables de entorno
cp .env.example .env
# Edita .env: DATABASE_URL y los tres JWT secrets
# Para generar un secret: python3 -c "import secrets; print(secrets.token_hex(32))"

# Aplicar migraciones
.venv/bin/alembic upgrade head
```

### 3. Frontend

```bash
cd apps/web
npm install
```

## Arranque

### Ambos servidores a la vez

```bash
./scripts/start-all.sh
```

### Por separado

```bash
./scripts/start-api.sh   # API en http://localhost:8000
./scripts/start-web.sh   # Web en http://localhost:5173
```

### Manual

```bash
# API
cd apps/api && .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Web
cd apps/web && npm run dev
```

## Variables de entorno

Ver `apps/api/.env.example`. Los campos requeridos son:

| Variable | Descripción |
|---|---|
| `DATABASE_URL` | URL de conexión PostgreSQL (`postgresql+asyncpg://...`) |
| `JWT_ACCESS_SECRET` | Secret para access tokens (mín. 32 chars aleatorios) |
| `JWT_REFRESH_SECRET` | Secret para refresh tokens |
| `JWT_QR_SECRET` | Secret para tokens QR |

## Migraciones

```bash
cd apps/api

# Aplicar todas las migraciones pendientes
.venv/bin/alembic upgrade head

# Crear una nueva migración
.venv/bin/alembic revision --autogenerate -m "descripcion"

# Revertir la última migración
.venv/bin/alembic downgrade -1
```

## Endpoints principales

La documentación interactiva está disponible en `http://localhost:8000/docs` cuando `DEBUG=true`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Autenticación |
| POST | `/api/auth/refresh` | Renovar access token |
| GET | `/api/invitations/` | Listar invitaciones del residente |
| POST | `/api/invitations/` | Crear invitación |
| GET | `/api/invitations/{id}/qr` | Obtener QR |
| POST | `/api/access-events/scan` | Escanear QR (guardia) |

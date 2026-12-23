# ServIQ — AI-Powered Restaurant Operating System

> Phase 1: Authentication & Restaurant Onboarding

A production-ready SaaS platform for restaurant and café management, featuring JWT authentication, restaurant onboarding, and a modular dashboard — built with Next.js 15, FastAPI, and PostgreSQL.

---

## Tech Stack

| Layer          | Technology                                |
| -------------- | ----------------------------------------- |
| Frontend       | Next.js 15, React, TypeScript, Tailwind CSS, shadcn/ui |
| Backend        | FastAPI, Python 3.11+                     |
| Database       | PostgreSQL 16 (Docker)                    |
| ORM            | SQLAlchemy 2.0                            |
| Authentication | JWT (python-jose) + bcrypt (passlib)      |
| Validation     | Pydantic v2                               |

---

## Features (Phase 1)

- ✅ Modern SaaS Landing Page
- ✅ User Registration & Login
- ✅ Forgot / Reset Password (token-based)
- ✅ JWT Authentication with protected routes
- ✅ Restaurant Onboarding (15 fields + logo upload)
- ✅ Protected Dashboard with 8 module placeholders
- ✅ PostgreSQL integration via Docker Compose
- ✅ REST API with proper error handling
- ✅ Fully responsive UI (mobile, tablet, desktop)
- ✅ File upload abstraction (swap to S3/GCS later)

---

## Project Structure

```
SERVIQ/
├── docker-compose.yml              # PostgreSQL container
├── .env                            # Docker env vars
├── .gitignore
├── README.md
│
├── backend/
│   ├── .env                        # Backend config
│   ├── .env.example
│   ├── requirements.txt
│   ├── uploads/                    # Logo storage
│   └── app/
│       ├── main.py                 # FastAPI entry point
│       ├── config.py               # Settings (pydantic-settings)
│       ├── database.py             # SQLAlchemy engine & session
│       ├── models/
│       │   ├── user.py             # User model
│       │   └── restaurant.py       # Restaurant model
│       ├── schemas/
│       │   ├── user.py             # Auth request/response schemas
│       │   └── restaurant.py       # Restaurant schemas
│       ├── routers/
│       │   ├── auth.py             # Auth API endpoints
│       │   └── restaurant.py       # Restaurant API endpoints
│       ├── services/
│       │   ├── auth_service.py     # Auth business logic
│       │   └── restaurant_service.py
│       └── utils/
│           ├── security.py         # JWT + bcrypt utilities
│           ├── dependencies.py     # FastAPI dependencies
│           └── storage.py          # File upload abstraction
│
└── frontend/
    ├── .env.local                  # Frontend config
    ├── .env.example
    ├── next.config.ts
    ├── package.json
    └── src/
        ├── app/
        │   ├── layout.tsx          # Root layout + AuthProvider
        │   ├── page.tsx            # Landing page
        │   ├── globals.css
        │   ├── (auth)/
        │   │   ├── login/page.tsx
        │   │   ├── register/page.tsx
        │   │   ├── forgot-password/page.tsx
        │   │   └── reset-password/page.tsx
        │   ├── onboarding/page.tsx
        │   └── dashboard/page.tsx
        ├── components/
        │   ├── ui/                 # shadcn/ui components
        │   ├── layout/             # Navbar, Footer
        │   ├── landing/            # Hero, Features, HowItWorks, CTA
        │   ├── auth/               # Login, Register, ForgotPw, ResetPw forms
        │   ├── onboarding/         # Onboarding form
        │   └── dashboard/          # Header, Sidebar, ModuleCard
        ├── hooks/
        │   └── use-auth.ts
        ├── providers/
        │   └── auth-provider.tsx
        ├── lib/
        │   ├── api.ts              # Axios instance
        │   ├── auth.ts             # Token helpers
        │   └── utils.ts            # shadcn utils
        └── types/
            └── index.ts
```

---

## Prerequisites

- **Docker & Docker Compose** — for PostgreSQL
- **Python 3.11+** — for the backend
- **Node.js 18+** — for the frontend
- **npm** — Node package manager

---

## Installation & Setup

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd SERVIQ
```

### 2. Start PostgreSQL

**Option A: Using Homebrew (Native macOS - Recommended if Docker is not installed)**

```bash
# Start PostgreSQL service
brew services start postgresql@16

# Create user and database
createuser -s serviq
psql -U $(whoami) -d postgres -c "ALTER USER serviq WITH PASSWORD 'serviq_secret';"
createdb -U serviq serviq_db
```

**Option B: Using Docker Compose**

```bash
docker compose up -d
```

### 3. Set up the Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate   # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy env file (already provided, but review the values)
cp .env.example .env

# Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`. API docs at `http://localhost:8000/docs`.

### 4. Set up the Frontend

```bash
cd frontend

# Install dependencies
npm install

# Copy env file
cp .env.example .env.local

# Start dev server
npm run dev
```

The app will be available at `http://localhost:3000`.

---

## API Endpoints

### Authentication

| Method | Endpoint                    | Description              | Auth |
| ------ | --------------------------- | ------------------------ | ---- |
| POST   | `/api/auth/register`        | Register a new user      | No   |
| POST   | `/api/auth/login`           | Login, receive JWT       | No   |
| POST   | `/api/auth/forgot-password` | Request password reset   | No   |
| POST   | `/api/auth/reset-password`  | Reset password with token| No   |
| GET    | `/api/auth/me`              | Get current user profile | Yes  |

### Restaurant

| Method | Endpoint                    | Description              | Auth |
| ------ | --------------------------- | ------------------------ | ---- |
| POST   | `/api/restaurant/onboard`   | Create restaurant        | Yes  |
| GET    | `/api/restaurant/me`        | Get user's restaurant    | Yes  |

### Health

| Method | Endpoint       | Description   |
| ------ | -------------- | ------------- |
| GET    | `/api/health`  | Health check  |

---

## User Flow

1. **Landing Page** → User visits `/`
2. **Register** → Creates account at `/register`
3. **Auto-login** → JWT issued, redirected to `/onboarding`
4. **Onboarding** → Fill restaurant details, upload logo
5. **Dashboard** → Redirected to `/dashboard` with module cards
6. **Subsequent logins** → Onboarded users go straight to dashboard

---

## Environment Variables

### Backend (`.env`)

| Variable                      | Description                          | Default                              |
| ----------------------------- | ------------------------------------ | ------------------------------------ |
| `DATABASE_URL`                | PostgreSQL connection string         | `postgresql://serviq:serviq_secret@localhost:5432/serviq_db` |
| `SECRET_KEY`                  | JWT signing key                      | (change in production)               |
| `ALGORITHM`                   | JWT algorithm                        | `HS256`                              |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token expiry in minutes              | `1440` (24 hours)                    |
| `RESET_TOKEN_EXPIRE_MINUTES`  | Reset token expiry                   | `30`                                 |
| `UPLOAD_DIR`                  | File upload directory                | `uploads`                            |
| `CORS_ORIGINS`                | Allowed frontend origins             | `http://localhost:3000`              |

### Frontend (`.env.local`)

| Variable              | Description     | Default                       |
| --------------------- | --------------- | ----------------------------- |
| `NEXT_PUBLIC_API_URL`  | Backend API URL | `http://localhost:8000/api`   |

---

## Architecture Decisions

- **Clean Architecture**: Routers → Services → Models separation
- **Storage Abstraction**: `StorageBackend` interface — implement `S3Storage` or `GCSStorage` by extending the base class
- **Email Ready**: Replace the `forgot_password` response token with an email service (SendGrid, Resend, SES) — the service layer is already structured for it
- **Scalable Models**: UUID primary keys, connection pooling, indexed columns
- **Auth Context**: React context with JWT persistence and auto-fetch on mount

---

## Future Phases

- 🍽️ Menu Management
- 🪑 Table Management
- 📱 QR Code Ordering
- 📋 Order Tracking
- 👨‍🍳 Kitchen Display System
- 📦 Inventory Management
- 📊 Analytics & Reports
- 🤖 AI Assistant
- 📸 Camera Integration

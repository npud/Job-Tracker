# Tracker

A job-application tracker. Sign up, then add, edit, filter and delete the jobs you've applied to.

- **Backend:** FastAPI, SQLAlchemy 2, Alembic, PostgreSQL 16, managed with [uv](https://docs.astral.sh/uv/)
- **Frontend:** React, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS
- **Auth:** JWT in an httpOnly cookie, passwords hashed with Argon2

## Quick start (Docker)

All you need is [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
cp .env.example .env
docker compose up --build
```

The first build takes a few minutes. When it's done:

| What | Where |
|---|---|
| App | http://localhost:5173 |
| API docs (Swagger) | http://localhost:8000/docs |
| Postgres | `localhost:5432`, user/password/db `tracker` |

Database migrations run automatically every time the backend starts. Your code is mounted into the containers, so editing files reloads the API and the page without rebuilding.

Before deploying anywhere, set `JWT_SECRET` in `.env` to a real secret:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

### Everyday Docker commands

```bash
docker compose up -d              # start in the background
docker compose logs -f backend    # follow one service's logs
docker compose down               # stop everything (your data is kept)
docker compose down -v            # stop AND delete the database volume
```

After changing dependencies (`pyproject.toml`/`uv.lock` or `package.json`/`package-lock.json`), rebuild. `-V` gives the frontend a fresh `node_modules`:

```bash
docker compose up --build -V
```

## Running without Docker (just the database in Docker)

Useful for debugging with your editor. You'll need Python 3.12 with `uv`, and Node 26.

```bash
cp .env.example .env              # if you haven't already
docker compose up -d db

# Terminal 1: API on http://localhost:8000
cd backend
uv sync
uv run alembic upgrade head
uv run fastapi dev app/main.py

# Terminal 2: frontend on http://localhost:5173
cd frontend
npm install
npm run dev
```

Vite forwards `/api` requests to the API, so the browser only ever talks to `localhost:5173`. That's why the login cookie works without any CORS setup.

## Tests and checks

The backend tests use a separate `tracker_test` database, which is created automatically the first time the database volume is set up. Each test runs inside a transaction that's rolled back, so tests never leave data behind.

```bash
# Backend, inside Docker
docker compose exec backend pytest
docker compose exec backend ruff check .

# Backend, locally
cd backend && uv run pytest && uv run ruff check .

# Frontend
cd frontend
npm run lint
npm run format:check
npm run build                     # type-checks, then builds
```

## Project layout

```
Tracker/
├── compose.yaml          # db + backend + frontend
├── .env.example          # copy to .env
├── docker/db-init/       # creates the tracker_test database
├── backend/
│   ├── alembic/          # migrations
│   ├── app/
│   │   ├── main.py       # app factory, CORS, routers, /api/health
│   │   ├── core/         # settings, password hashing, JWT
│   │   ├── db/           # engine, session, Base
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic request/response models
│   │   ├── services/     # business logic (all queries are scoped to the current user)
│   │   └── api/          # routes and dependencies
│   └── tests/
└── frontend/
    └── src/
        ├── api/          # fetch client, types, endpoint functions, query keys
        ├── hooks/        # TanStack Query hooks (auth, applications, companies)
        ├── components/   # layout, route guards, form, shared UI
        ├── pages/        # login, register, applications list, application form
        └── lib/          # validation, formatting, navigation helpers
```

## Troubleshooting

- **"port is already allocated":** something else is using 5432, 8000 or 5173. Usually it's a local `fastapi dev` or `npm run dev` that's still running. Stop it, or stop the conflicting container.
- **`tracker_test` doesn't exist:** the init script only runs when the database volume is first created. Either create it by hand with `docker compose exec db psql -U tracker -c 'CREATE DATABASE tracker_test;'`, or reset everything with `docker compose down -v`, which deletes your data.
- **The frontend can't find a package you just installed:** run `docker compose up --build -V`.

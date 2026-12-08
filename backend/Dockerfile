# Development image for the FastAPI backend. Used by `docker compose up` from the repo root.
FROM python:3.12-slim

# uv, copied from its official image (same version used locally)
COPY --from=ghcr.io/astral-sh/uv:0.12.5 /uv /uvx /bin/

WORKDIR /app

# The virtualenv lives outside /app, so mounting your code over /app (see compose.yaml)
# doesn't hide the installed packages.
ENV UV_PROJECT_ENVIRONMENT=/opt/venv \
    UV_PYTHON_DOWNLOADS=never \
    UV_LINK_MODE=copy \
    PATH="/opt/venv/bin:$PATH" \
    PYTHONUNBUFFERED=1

# Dependencies first, so this slow layer is cached until pyproject.toml or uv.lock change
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --locked --no-install-project

COPY . .

EXPOSE 8000

# Bring the database schema up to date, then start the API with auto-reload
CMD ["sh", "-c", "alembic upgrade head && exec fastapi dev app/main.py --host 0.0.0.0 --port 8000"]

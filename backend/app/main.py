from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.routes import applications, auth, companies
from app.core.config import settings
from app.db.session import getDb


def createApp() -> FastAPI:
    app = FastAPI(title="Tracker API")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"]
    )

    @app.get("/api/health", tags=["health"])
    def health(db: Annotated[Session, Depends(getDb)]) -> dict[str, str]:
        try:
            db.execute(text("SELECT 1"))
        except SQLAlchemyError:
            raise HTTPException(status_code=503, detail="Database unavailable")
        return {"status": "ok", "database": "ok"}

    app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
    app.include_router(companies.router, prefix="/api/companies", tags=["companies"])
    app.include_router(
        applications.router, prefix="/api/applications", tags=["applications"]
    )

    return app


app = createApp()

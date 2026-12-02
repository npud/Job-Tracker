import uuid
from datetime import date, datetime
from enum import StrEnum

from sqlalchemy import Date, DateTime, Enum, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.company import Company


class ApplicationStatus(StrEnum):
    wishlist = "wishlist"
    applied = "applied"
    phoneScreen = "phone_screen"
    interview = "interview"
    offer = "offer"
    rejected = "rejected"
    withdrawn = "withdrawn"


class RemoteType(StrEnum):
    onsite = "onsite"
    hybrid = "hybrid"
    remote = "remote"


def enumValues(enumClass: type[StrEnum]) -> list[str]:
    """Store each member's value ("phone_screen") in the database, not its Python name ("phoneScreen")."""
    return [member.value for member in enumClass]


class Application(Base):
    __tablename__ = "applications"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    userId: Mapped[uuid.UUID] = mapped_column(
        "user_id", ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    # RESTRICT: Postgres itself refuses to delete a company that still has applications
    companyId: Mapped[uuid.UUID] = mapped_column(
        "company_id", ForeignKey("companies.id", ondelete="RESTRICT"), index=True
    )
    roleTitle: Mapped[str] = mapped_column("role_title", String(200))
    postingUrl: Mapped[str | None] = mapped_column("posting_url", String(2000))
    # native_enum=False stores statuses as plain strings, so adding one later needs no migration
    status: Mapped[ApplicationStatus] = mapped_column(
        Enum(
            ApplicationStatus,
            native_enum=False,
            length=32,
            values_callable=enumValues,
        ),
        default=ApplicationStatus.wishlist,
    )
    salaryMin: Mapped[int | None] = mapped_column("salary_min", Integer)
    salaryMax: Mapped[int | None] = mapped_column("salary_max", Integer)
    currency: Mapped[str] = mapped_column(String(3), default="USD", server_default="USD")
    location: Mapped[str | None] = mapped_column(String(200))
    remoteType: Mapped[RemoteType | None] = mapped_column(
        "remote_type",
        Enum(RemoteType, native_enum=False, length=32, values_callable=enumValues),
    )
    source: Mapped[str | None] = mapped_column(String(100))
    appliedAt: Mapped[date | None] = mapped_column("applied_at", Date)
    createdAt: Mapped[datetime] = mapped_column(
        "created_at", DateTime(timezone=True), server_default=func.now()
    )
    updatedAt: Mapped[datetime] = mapped_column(
        "updated_at", DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Lets you write application.company; lazy="joined" loads it in the same query
    company: Mapped[Company] = relationship(lazy="joined")

import uuid
from datetime import date, datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from app.models import ApplicationStatus, RemoteType
from app.schemas.company import CompanyName, CompanySummary

RoleTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
# 3-letter currency code like "USD". The pattern is checked before uppercasing, so allow both cases.
Currency = Annotated[
    str, StringConstraints(strip_whitespace=True, to_upper=True, pattern=r"^[A-Za-z]{3}$")
]
Salary = Annotated[int, Field(ge=0)]


class ApplicationCreate(BaseModel):
    # Send exactly one of these: an existing company's ID, or a name to find-or-create
    companyId: uuid.UUID | None = None
    companyName: CompanyName | None = None

    roleTitle: RoleTitle
    postingUrl: str | None = Field(default=None, max_length=2000)
    status: ApplicationStatus = ApplicationStatus.wishlist
    salaryMin: Salary | None = None
    salaryMax: Salary | None = None
    currency: Currency = "USD"
    location: str | None = Field(default=None, max_length=200)
    remoteType: RemoteType | None = None
    source: str | None = Field(default=None, max_length=100)
    appliedAt: date | None = None

    @model_validator(mode="after")
    def checkCompanyAndSalary(self) -> "ApplicationCreate":
        if (self.companyId is None) == (self.companyName is None):
            raise ValueError("Provide exactly one of companyId or companyName")
        if (
            self.salaryMin is not None
            and self.salaryMax is not None
            and self.salaryMin > self.salaryMax
        ):
            raise ValueError("salaryMin cannot be greater than salaryMax")
        return self


class ApplicationUpdate(BaseModel):
    """Every field is optional: PATCH only changes the fields that are sent."""

    companyId: uuid.UUID | None = None
    roleTitle: RoleTitle | None = None
    postingUrl: str | None = Field(default=None, max_length=2000)
    status: ApplicationStatus | None = None
    salaryMin: Salary | None = None
    salaryMax: Salary | None = None
    currency: Currency | None = None
    location: str | None = Field(default=None, max_length=200)
    remoteType: RemoteType | None = None
    source: str | None = Field(default=None, max_length=100)
    appliedAt: date | None = None

    @model_validator(mode="after")
    def rejectNullRequiredFields(self) -> "ApplicationUpdate":
        # These columns can't be empty in the database, so "field": null is an error
        for fieldName in ("companyId", "roleTitle", "status", "currency"):
            if fieldName in self.model_fields_set and getattr(self, fieldName) is None:
                raise ValueError(f"{fieldName} cannot be null")
        return self


class ApplicationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    company: CompanySummary
    roleTitle: str
    postingUrl: str | None
    status: ApplicationStatus
    salaryMin: int | None
    salaryMax: int | None
    currency: str
    location: str | None
    remoteType: RemoteType | None
    source: str | None
    appliedAt: date | None
    createdAt: datetime
    updatedAt: datetime

import uuid
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

CompanyName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]


class CompanyCreate(BaseModel):
    name: CompanyName
    website: str | None = Field(default=None, max_length=500)
    notes: str | None = None


class CompanyUpdate(BaseModel):
    name: CompanyName | None = None
    website: str | None = Field(default=None, max_length=500)
    notes: str | None = None

    @model_validator(mode="after")
    def rejectNullName(self) -> "CompanyUpdate":
        # Leaving "name" out is fine (it stays unchanged); sending "name": null is not
        if "name" in self.model_fields_set and self.name is None:
            raise ValueError("name cannot be null")
        return self


class CompanyRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    website: str | None
    notes: str | None
    createdAt: datetime


class CompanySummary(BaseModel):
    """The short version of a company that's embedded in each application."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str

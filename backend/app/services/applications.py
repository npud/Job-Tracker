import uuid
from typing import Literal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Application, ApplicationStatus
from app.schemas.application import ApplicationCreate, ApplicationUpdate
from app.services.companies import (
    CompanyNotFoundError,
    getCompany,
    getOrCreateCompanyByName,
)

ApplicationSort = Literal[
    "createdAt", "-createdAt",
    "updatedAt", "-updatedAt",
    "appliedAt", "-appliedAt",
    "roleTitle", "-roleTitle",
]

sortColumns = {
    "createdAt": Application.createdAt,
    "updatedAt": Application.updatedAt,
    "appliedAt": Application.appliedAt,
    "roleTitle": Application.roleTitle,
}


class InvalidApplicationError(Exception):
    pass


def listApplications(
    db: Session,
    userId: uuid.UUID,
    statuses: list[ApplicationStatus] | None = None,
    sort: ApplicationSort = "-createdAt",
) -> list[Application]:
    query = select(Application).where(Application.userId == userId)
    if statuses:
        query = query.where(Application.status.in_(statuses))

    # "-appliedAt" means newest first; empty values always go last either way
    descending = sort.startswith("-")
    column = sortColumns[sort.lstrip("-")]
    orderBy = column.desc() if descending else column.asc()
    query = query.order_by(orderBy.nulls_last(), Application.id)

    return list(db.scalars(query))


def getApplication(
    db: Session, userId: uuid.UUID, applicationId: uuid.UUID
) -> Application | None:
    query = select(Application).where(
        Application.id == applicationId, Application.userId == userId
    )
    return db.scalar(query)


def createApplication(db: Session, userId: uuid.UUID, data: ApplicationCreate) -> Application:
    if data.companyId is not None:
        company = getCompany(db, userId, data.companyId)
        if company is None:
            raise CompanyNotFoundError
    else:
        assert data.companyName is not None  # guaranteed by ApplicationCreate's validator
        company = getOrCreateCompanyByName(db, userId, data.companyName)

    fields = data.model_dump(exclude={"companyId", "companyName"})
    application = Application(userId=userId, companyId=company.id, **fields)
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


def updateApplication(
    db: Session, userId: uuid.UUID, application: Application, data: ApplicationUpdate
) -> Application:
    changes = data.model_dump(exclude_unset=True)  # only the fields the client actually sent

    if "companyId" in changes and getCompany(db, userId, changes["companyId"]) is None:
        raise CompanyNotFoundError

    # Check the salary range using the values the application will have after the update
    salaryMin = changes.get("salaryMin", application.salaryMin)
    salaryMax = changes.get("salaryMax", application.salaryMax)
    if salaryMin is not None and salaryMax is not None and salaryMin > salaryMax:
        raise InvalidApplicationError("salaryMin cannot be greater than salaryMax")

    for fieldName, value in changes.items():
        setattr(application, fieldName, value)
    db.commit()
    db.refresh(application)
    return application


def deleteApplication(db: Session, application: Application) -> None:
    db.delete(application)
    db.commit()

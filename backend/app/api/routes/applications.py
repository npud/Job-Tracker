import uuid
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status

from app.api.deps import CurrentUser, DbSession
from app.models import Application, ApplicationStatus
from app.schemas.application import (
    ApplicationCreate,
    ApplicationRead,
    ApplicationUpdate,
)
from app.services import applications as applicationService
from app.services.companies import CompanyNotFoundError

router = APIRouter()

companyNotFound = HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")


def getApplicationOr404(
    db: DbSession, currentUser: CurrentUser, applicationId: uuid.UUID
) -> Application:
    application = applicationService.getApplication(db, currentUser.id, applicationId)
    if application is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    return application


@router.get("", response_model=list[ApplicationRead])
def listApplications(
    db: DbSession,
    currentUser: CurrentUser,
    # ?status=applied&status=interview filters to either status
    statuses: Annotated[list[ApplicationStatus] | None, Query(alias="status")] = None,
    sort: applicationService.ApplicationSort = "-createdAt",
) -> list[Application]:
    return applicationService.listApplications(db, currentUser.id, statuses, sort)


@router.post("", response_model=ApplicationRead, status_code=status.HTTP_201_CREATED)
def createApplication(
    data: ApplicationCreate, db: DbSession, currentUser: CurrentUser
) -> Application:
    try:
        return applicationService.createApplication(db, currentUser.id, data)
    except CompanyNotFoundError:
        raise companyNotFound from None


@router.get("/{applicationId}", response_model=ApplicationRead)
def getApplication(
    applicationId: uuid.UUID, db: DbSession, currentUser: CurrentUser
) -> Application:
    return getApplicationOr404(db, currentUser, applicationId)


@router.patch("/{applicationId}", response_model=ApplicationRead)
def updateApplication(
    applicationId: uuid.UUID, data: ApplicationUpdate, db: DbSession, currentUser: CurrentUser
) -> Application:
    application = getApplicationOr404(db, currentUser, applicationId)
    try:
        return applicationService.updateApplication(db, currentUser.id, application, data)
    except CompanyNotFoundError:
        raise companyNotFound from None
    except applicationService.InvalidApplicationError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(error)
        ) from None


@router.delete("/{applicationId}", status_code=status.HTTP_204_NO_CONTENT)
def deleteApplication(
    applicationId: uuid.UUID, db: DbSession, currentUser: CurrentUser
) -> None:
    application = getApplicationOr404(db, currentUser, applicationId)
    applicationService.deleteApplication(db, application)

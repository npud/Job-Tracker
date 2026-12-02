import uuid

from fastapi import APIRouter, HTTPException, status

from app.api.deps import CurrentUser, DbSession
from app.models import Company
from app.schemas.company import CompanyCreate, CompanyRead, CompanyUpdate
from app.services import companies as companyService

router = APIRouter()

companyNameTaken = HTTPException(
    status_code=status.HTTP_409_CONFLICT, detail="You already have a company with this name"
)


def getCompanyOr404(db: DbSession, currentUser: CurrentUser, companyId: uuid.UUID) -> Company:
    company = companyService.getCompany(db, currentUser.id, companyId)
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    return company


@router.get("", response_model=list[CompanyRead])
def listCompanies(db: DbSession, currentUser: CurrentUser) -> list[Company]:
    return companyService.listCompanies(db, currentUser.id)


@router.post("", response_model=CompanyRead, status_code=status.HTTP_201_CREATED)
def createCompany(data: CompanyCreate, db: DbSession, currentUser: CurrentUser) -> Company:
    try:
        return companyService.createCompany(db, currentUser.id, data)
    except companyService.CompanyNameTakenError:
        raise companyNameTaken from None


@router.patch("/{companyId}", response_model=CompanyRead)
def updateCompany(
    companyId: uuid.UUID, data: CompanyUpdate, db: DbSession, currentUser: CurrentUser
) -> Company:
    company = getCompanyOr404(db, currentUser, companyId)
    try:
        return companyService.updateCompany(db, company, data)
    except companyService.CompanyNameTakenError:
        raise companyNameTaken from None


@router.delete("/{companyId}", status_code=status.HTTP_204_NO_CONTENT)
def deleteCompany(companyId: uuid.UUID, db: DbSession, currentUser: CurrentUser) -> None:
    company = getCompanyOr404(db, currentUser, companyId)
    try:
        companyService.deleteCompany(db, company)
    except companyService.CompanyHasApplicationsError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This company still has applications. Delete or move them first.",
        ) from None

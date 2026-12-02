import uuid

from sqlalchemy import exists, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Application, Company
from app.schemas.company import CompanyCreate, CompanyUpdate


class CompanyNotFoundError(Exception):
    pass


class CompanyNameTakenError(Exception):
    pass


class CompanyHasApplicationsError(Exception):
    pass


def listCompanies(db: Session, userId: uuid.UUID) -> list[Company]:
    query = select(Company).where(Company.userId == userId).order_by(Company.name)
    return list(db.scalars(query))


def getCompany(db: Session, userId: uuid.UUID, companyId: uuid.UUID) -> Company | None:
    """Filtering by userId too means another user's company looks exactly like a missing one."""
    query = select(Company).where(Company.id == companyId, Company.userId == userId)
    return db.scalar(query)


def getOrCreateCompanyByName(db: Session, userId: uuid.UUID, name: str) -> Company:
    """Used when creating an application with companyName. Doesn't commit; the caller does."""
    query = select(Company).where(Company.userId == userId, Company.name == name)
    company = db.scalar(query)
    if company is None:
        company = Company(userId=userId, name=name)
        db.add(company)
        db.flush()  # sends the INSERT now so company.id can be used straight away
    return company


def createCompany(db: Session, userId: uuid.UUID, data: CompanyCreate) -> Company:
    company = Company(userId=userId, **data.model_dump())
    db.add(company)
    commitOrRaiseNameTaken(db)
    db.refresh(company)
    return company


def updateCompany(db: Session, company: Company, data: CompanyUpdate) -> Company:
    for fieldName, value in data.model_dump(exclude_unset=True).items():
        setattr(company, fieldName, value)
    commitOrRaiseNameTaken(db)
    db.refresh(company)
    return company


def deleteCompany(db: Session, company: Company) -> None:
    hasApplications = db.scalar(
        select(exists().where(Application.companyId == company.id))
    )
    if hasApplications:
        raise CompanyHasApplicationsError
    db.delete(company)
    db.commit()


def commitOrRaiseNameTaken(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError:  # the (user_id, name) unique constraint
        db.rollback()
        raise CompanyNameTakenError from None

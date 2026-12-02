from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hashPassword, verifyPassword
from app.models import User
from app.schemas.user import UserCreate

dummyPasswordHash = hashPassword("dummy-password-for-timing")

class EmailTakenError(Exception):
    pass

def getUserByEmail(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email))

def createUser(db: Session, data: UserCreate) -> User:
    if getUserByEmail(db, data.email) is not None:
        raise EmailTakenError
    user = User(email=data.email, passwordHash = hashPassword(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise EmailTakenError from None
    db.refresh(user)
    return user

def authenticateUser(db: Session, email: str, password: str) -> User | None:
    user = getUserByEmail(db, email)
    if user is None:
        verifyPassword(password,dummyPasswordHash)
        return None
    if not verifyPassword(password, user.passwordHash):
        return None
    return user
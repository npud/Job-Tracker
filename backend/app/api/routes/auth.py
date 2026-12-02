import uuid

from fastapi import APIRouter, HTTPException, Response, status

from app.api.deps import CurrentUser, DbSession
from app.core.config import settings
from app.core.security import authCookieName, createAccessToken
from app.models import User
from app.schemas.user import UserCreate, UserLogin, UserRead
from app.services.users import EmailTakenError, authenticateUser, createUser

router = APIRouter()

def setAuthCookie(response:Response, userID: uuid.UUID) -> None:
    response.set_cookie(
        key=authCookieName,
        value=createAccessToken(userID),
        max_age=settings.jwt_expires_minutes * 60,
        httponly=True,
        samesite="lax",
        secure=settings.isProduction,
        path="/",
    )

@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, response: Response, db: DbSession) -> User:
    try:
        user = createUser(db, data)
    except EmailTakenError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Email already registered"
        ) from None
    setAuthCookie(response, user.id)
    return user

@router.post("/login", response_model=UserRead)
def login(data: UserLogin, response: Response, db: DbSession) -> User:
    user = authenticateUser(db, data.email, data.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password"
        )
    setAuthCookie(response, user.id)
    return user

@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    response.delete_cookie(
        key=authCookieName,
        httponly=True,
        samesite="lax",
        secure=settings.isProduction,
        path="/"
    )
@router.get("/me", response_model=UserRead)
def me(currentUser: CurrentUser) -> User:
    return currentUser
    
    
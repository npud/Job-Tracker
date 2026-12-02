import uuid
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import authCookieName, decodeAccessToken
from app.db.session import getDb
from app.models import User

DbSession = Annotated[Session, Depends(getDb)]

def getCurrentUser(
    db: DbSession,
    accessToken: Annotated[str | None, Cookie(alias=authCookieName)] = None,
) -> User:
    notAuthenticated = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated"
    )
    if accessToken is None:
        raise notAuthenticated

    userId: uuid.UUID | None = decodeAccessToken(accessToken)
    if userId is None:
        raise notAuthenticated

    user = db.get(User, userId)
    if user is None:  # token is valid but the account no longer exists
        raise notAuthenticated
    return user


CurrentUser = Annotated[User, Depends(getCurrentUser)]
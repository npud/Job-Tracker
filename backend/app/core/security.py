import uuid
from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.core.config import settings

passwordHasher = PasswordHash.recommended()
jwtAlgorithm = "HS256"
authCookieName = "access_token"

def hashPassword(password: str) -> str:
    return passwordHasher.hash(password)

def verifyPassword(password: str, PasswordHash: str) -> bool:
    return passwordHasher.verify(password, PasswordHash)

def createAccessToken(userID: uuid.UUID) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": str(userID),
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_expires_minutes)
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=jwtAlgorithm)

def decodeAccessToken(token: str) -> uuid.UUID | None:
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[jwtAlgorithm],
            options={"require": ["exp", "sub"]}
        )
        return uuid.UUID(payload["sub"])
    except (jwt.InvalidTokenError, ValueError):
        return None
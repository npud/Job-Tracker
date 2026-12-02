from collections.abc import Generator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

import app.models  # noqa: F401 (registers every table on Base.metadata)
from app.core.config import settings
from app.db.base import Base
from app.db.session import getDb
from app.main import createApp


@pytest.fixture(scope="session")
def testEngine() -> Generator[Engine, None, None]:
    """One engine for the whole test run. Tables are created at the start and dropped at the end."""
    if settings.test_database_url is None:
        pytest.exit("TEST_DATABASE_URL is not set in .env")

    engine = create_engine(settings.test_database_url)
    # Safety net: create/drop_all below wipes tables, so never point it at the dev database.
    if not str(engine.url.database).endswith("_test"):
        pytest.exit(f"Refusing to run tests against non-test database {engine.url.database!r}")

    Base.metadata.drop_all(engine)  # clean up anything left by a crashed earlier run
    Base.metadata.create_all(engine)
    yield engine
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def dbSession(testEngine: Engine) -> Generator[Session, None, None]:
    """A session inside a transaction that's rolled back after each test, so tests never see each other's data."""
    connection = testEngine.connect()
    transaction = connection.begin()
    # "create_savepoint": the app's db.commit() only commits a savepoint, so the
    # outer transaction can still be rolled back at the end of the test.
    session = Session(
        bind=connection,
        join_transaction_mode="create_savepoint",
        expire_on_commit=False,
    )
    yield session
    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def testApp(dbSession: Session) -> FastAPI:
    """The app, using the test session instead of the real database."""
    app = createApp()
    app.dependency_overrides[getDb] = lambda: dbSession
    return app


@pytest.fixture
def client(testApp: FastAPI) -> Generator[TestClient, None, None]:
    """An HTTP client that isn't logged in."""
    with TestClient(testApp) as testClient:
        yield testClient


def makeLoggedInClient(testApp: FastAPI, email: str) -> Generator[TestClient, None, None]:
    with TestClient(testApp) as testClient:
        response = testClient.post(
            "/api/auth/register", json={"email": email, "password": "correct-horse-battery"}
        )
        assert response.status_code == 201
        yield testClient


@pytest.fixture
def aliceClient(testApp: FastAPI) -> Generator[TestClient, None, None]:
    """A client logged in as Alice. Each client keeps its own cookies."""
    yield from makeLoggedInClient(testApp, "alice@example.com")


@pytest.fixture
def bobClient(testApp: FastAPI) -> Generator[TestClient, None, None]:
    """A second, separate user, for checking that users can't see each other's data."""
    yield from makeLoggedInClient(testApp, "bob@example.com")

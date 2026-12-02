from fastapi.testclient import TestClient

from app.core.security import authCookieName

defaultEmail = "alice@example.com"
defaultPassword = "correct-horse-battery"


def registerUser(client: TestClient, email: str = defaultEmail, password: str = defaultPassword):
    return client.post("/api/auth/register", json={"email": email, "password": password})


def loginUser(client: TestClient, email: str = defaultEmail, password: str = defaultPassword):
    return client.post("/api/auth/login", json={"email": email, "password": password})


# ---- register ----

def testRegisterCreatesUserAndSetsCookie(client: TestClient) -> None:
    response = registerUser(client)

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == defaultEmail
    assert set(body) == {"id", "email", "createdAt"}  # password hash is never returned
    assert authCookieName in response.cookies


def testRegisterLowercasesEmail(client: TestClient) -> None:
    response = registerUser(client, email="Alice@Example.COM")

    assert response.status_code == 201
    assert response.json()["email"] == defaultEmail


def testRegisterDuplicateEmailReturns409(client: TestClient) -> None:
    registerUser(client)
    response = registerUser(client, email="ALICE@example.com") #same email, different case

    assert response.status_code == 409


def testRegisterRejectsShortPassword(client: TestClient) -> None:
    response = registerUser(client, password="short")

    assert response.status_code == 422


def testRegisterRejectsInvalidEmail(client: TestClient) -> None:
    response = registerUser(client, email="not-an-email")

    assert response.status_code == 422


# ---- login ----

def testLoginSucceedsAndSetsCookie(client: TestClient) -> None:
    registerUser(client)
    client.cookies.clear()  # forget the cookie from registering

    response = loginUser(client)

    assert response.status_code == 200
    assert response.json()["email"] == defaultEmail
    assert authCookieName in response.cookies


def testLoginWrongPasswordReturns401(client: TestClient) -> None:
    registerUser(client)
    client.cookies.clear()

    response = loginUser(client, password="wrong-passwor")

    assert response.status_code == 401
    assert authCookieName not in response.cookies


def testLoginUnknownEmailReturns401(client: TestClient) -> None:
    response = loginUser(client, email="nobody@example.com")

    assert response.status_code == 401


# ---- me / logout ----

def testMeWithoutCookieReturns401(client: TestClient) -> None:
    response = client.get("/api/auth/me")

    assert response.status_code == 401


def testMeWithInvalidTokenReturns401(client: TestClient) -> None:
    client.cookies.set(authCookieName, "not-a-real-token")

    response = client.get("/api/auth/me")

    assert response.status_code == 401


def testMeWithCookieReturnsCurrentUser(client: TestClient) -> None:
    registerUser(client)

    response = client.get("/api/auth/me")

    assert response.status_code == 200
    assert response.json()["email"] == defaultEmail


def testLogoutClearsCookie(client: TestClient) -> None:
    registerUser(client)

    response = client.post("/api/auth/logout")

    assert response.status_code == 204
    assert client.get("/api/auth/me").status_code == 401
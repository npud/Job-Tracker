from fastapi.testclient import TestClient


def createCompany(client: TestClient, name: str = "Acme", **fields):
    return client.post("/api/companies", json={"name": name, **fields})


def testCreateAndListCompanies(aliceClient: TestClient) -> None:
    response = createCompany(aliceClient, "Globex", website="https://globex.example")
    assert response.status_code == 201
    assert response.json()["website"] == "https://globex.example"
    createCompany(aliceClient, "Acme")

    names = [company["name"] for company in aliceClient.get("/api/companies").json()]

    assert names == ["Acme", "Globex"]  # sorted by name


def testCreateCompanyStripsWhitespaceAndRejectsBlankName(aliceClient: TestClient) -> None:
    assert createCompany(aliceClient, "  Acme  ").json()["name"] == "Acme"
    assert createCompany(aliceClient, "   ").status_code == 422


def testDuplicateCompanyNameReturns409(aliceClient: TestClient) -> None:
    createCompany(aliceClient, "Acme")

    response = createCompany(aliceClient, "Acme")

    assert response.status_code == 409


def testDifferentUsersCanUseTheSameCompanyName(
    aliceClient: TestClient, bobClient: TestClient
) -> None:
    assert createCompany(aliceClient, "Acme").status_code == 201
    assert createCompany(bobClient, "Acme").status_code == 201


def testUpdateCompanyOnlyChangesSentFields(aliceClient: TestClient) -> None:
    company = createCompany(aliceClient, "Acme", notes="Great team").json()

    response = aliceClient.patch(f"/api/companies/{company['id']}", json={"name": "Acme Corp"})

    assert response.status_code == 200
    assert response.json()["name"] == "Acme Corp"
    assert response.json()["notes"] == "Great team"  # untouched


def testUpdateCompanyRejectsNullName(aliceClient: TestClient) -> None:
    company = createCompany(aliceClient).json()

    response = aliceClient.patch(f"/api/companies/{company['id']}", json={"name": None})

    assert response.status_code == 422


def testDeleteUnusedCompany(aliceClient: TestClient) -> None:
    company = createCompany(aliceClient).json()

    response = aliceClient.delete(f"/api/companies/{company['id']}")

    assert response.status_code == 204
    assert aliceClient.get("/api/companies").json() == []


def testDeleteCompanyWithApplicationsReturns409(aliceClient: TestClient) -> None:
    company = createCompany(aliceClient).json()
    aliceClient.post(
        "/api/applications", json={"companyId": company["id"], "roleTitle": "Engineer"}
    )

    response = aliceClient.delete(f"/api/companies/{company['id']}")

    assert response.status_code == 409


def testCompaniesRequireLogin(client: TestClient) -> None:
    assert client.get("/api/companies").status_code == 401
    assert createCompany(client).status_code == 401


# ---- users can't touch each other's companies ----

def testUsersOnlySeeTheirOwnCompanies(aliceClient: TestClient, bobClient: TestClient) -> None:
    createCompany(aliceClient, "Alice Co")

    assert bobClient.get("/api/companies").json() == []


def testOtherUsersCompanyReturns404(aliceClient: TestClient, bobClient: TestClient) -> None:
    company = createCompany(aliceClient).json()
    url = f"/api/companies/{company['id']}"

    assert bobClient.patch(url, json={"name": "Hacked"}).status_code == 404
    assert bobClient.delete(url).status_code == 404
    assert aliceClient.get("/api/companies").json()[0]["name"] == "Acme"  # unchanged

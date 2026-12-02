import uuid

from fastapi.testclient import TestClient


def createApplication(client: TestClient, **fields):
    payload = {"companyName": "Acme", "roleTitle": "Backend Engineer", **fields}
    return client.post("/api/applications", json=payload)


# ---- create ----

def testCreateApplicationWithNewCompanyName(aliceClient: TestClient) -> None:
    response = createApplication(aliceClient)

    assert response.status_code == 201
    body = response.json()
    assert body["company"]["name"] == "Acme"
    assert body["roleTitle"] == "Backend Engineer"
    assert body["status"] == "wishlist"  # default
    assert body["currency"] == "USD"  # default
    assert aliceClient.get("/api/companies").json()[0]["name"] == "Acme"  # company was created


def testCreateApplicationReusesExistingCompanyByName(aliceClient: TestClient) -> None:
    first = createApplication(aliceClient).json()
    second = createApplication(aliceClient, roleTitle="Frontend Engineer").json()

    assert first["company"]["id"] == second["company"]["id"]
    assert len(aliceClient.get("/api/companies").json()) == 1


def testCreateApplicationWithCompanyId(aliceClient: TestClient) -> None:
    company = aliceClient.post("/api/companies", json={"name": "Globex"}).json()

    response = aliceClient.post(
        "/api/applications", json={"companyId": company["id"], "roleTitle": "Engineer"}
    )

    assert response.status_code == 201
    assert response.json()["company"] == {"id": company["id"], "name": "Globex"}


def testCreateApplicationWithAllFields(aliceClient: TestClient) -> None:
    response = createApplication(
        aliceClient,
        postingUrl="https://acme.example/jobs/1",
        status="phone_screen",
        salaryMin=90000,
        salaryMax=120000,
        currency="eur",
        location="Berlin",
        remoteType="hybrid",
        source="LinkedIn",
        appliedAt="2026-11-01",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "phone_screen"
    assert body["currency"] == "EUR"  # uppercased
    assert body["remoteType"] == "hybrid"
    assert body["appliedAt"] == "2026-11-01"


def testCreateApplicationNeedsExactlyOneCompanyField(aliceClient: TestClient) -> None:
    company = aliceClient.post("/api/companies", json={"name": "Globex"}).json()
    neither = aliceClient.post("/api/applications", json={"roleTitle": "Engineer"})
    both = createApplication(aliceClient, companyId=company["id"])

    assert neither.status_code == 422
    assert both.status_code == 422


def testCreateApplicationValidation(aliceClient: TestClient) -> None:
    assert createApplication(aliceClient, roleTitle="").status_code == 422
    assert createApplication(aliceClient, status="hired").status_code == 422
    assert createApplication(aliceClient, salaryMin=-1).status_code == 422
    assert createApplication(aliceClient, salaryMin=200, salaryMax=100).status_code == 422
    assert createApplication(aliceClient, currency="dollars").status_code == 422
    assert createApplication(aliceClient, appliedAt="not-a-date").status_code == 422


def testApplicationsRequireLogin(client: TestClient) -> None:
    assert client.get("/api/applications").status_code == 401
    assert createApplication(client).status_code == 401


# ---- read / list ----

def testGetApplication(aliceClient: TestClient) -> None:
    created = createApplication(aliceClient).json()

    response = aliceClient.get(f"/api/applications/{created['id']}")

    assert response.status_code == 200
    assert response.json() == created


def testGetUnknownApplicationReturns404(aliceClient: TestClient) -> None:
    response = aliceClient.get(f"/api/applications/{uuid.uuid4()}")

    assert response.status_code == 404


def testListFiltersByStatus(aliceClient: TestClient) -> None:
    createApplication(aliceClient, roleTitle="A", status="applied")
    createApplication(aliceClient, roleTitle="B", status="interview")
    createApplication(aliceClient, roleTitle="C", status="rejected")

    applied = aliceClient.get("/api/applications", params={"status": "applied"}).json()
    active = aliceClient.get(
        "/api/applications", params={"status": ["applied", "interview"]}
    ).json()

    assert [app["roleTitle"] for app in applied] == ["A"]
    assert sorted(app["roleTitle"] for app in active) == ["A", "B"]


def testListSortsByAppliedAt(aliceClient: TestClient) -> None:
    createApplication(aliceClient, roleTitle="Old", appliedAt="2026-01-01")
    createApplication(aliceClient, roleTitle="Not applied yet")
    createApplication(aliceClient, roleTitle="New", appliedAt="2026-06-01")

    newestFirst = aliceClient.get("/api/applications", params={"sort": "-appliedAt"}).json()
    oldestFirst = aliceClient.get("/api/applications", params={"sort": "appliedAt"}).json()

    # Applications with no date always come last
    assert [app["roleTitle"] for app in newestFirst] == ["New", "Old", "Not applied yet"]
    assert [app["roleTitle"] for app in oldestFirst] == ["Old", "New", "Not applied yet"]


def testListRejectsUnknownSort(aliceClient: TestClient) -> None:
    response = aliceClient.get("/api/applications", params={"sort": "password"})

    assert response.status_code == 422


# ---- update ----

def testPatchOnlyChangesSentFields(aliceClient: TestClient) -> None:
    created = createApplication(aliceClient, location="Remote", source="Referral").json()

    response = aliceClient.patch(
        f"/api/applications/{created['id']}", json={"status": "applied", "location": None}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "applied"
    assert body["location"] is None  # explicitly cleared
    assert body["source"] == "Referral"  # not sent, so unchanged
    assert body["roleTitle"] == "Backend Engineer"


def testPatchRejectsNullForRequiredField(aliceClient: TestClient) -> None:
    created = createApplication(aliceClient).json()

    response = aliceClient.patch(f"/api/applications/{created['id']}", json={"roleTitle": None})

    assert response.status_code == 422


def testPatchChecksSalaryRangeAgainstExistingValues(aliceClient: TestClient) -> None:
    created = createApplication(aliceClient, salaryMin=100000).json()

    response = aliceClient.patch(
        f"/api/applications/{created['id']}", json={"salaryMax": 50000}
    )

    assert response.status_code == 422


def testPatchCanMoveApplicationToAnotherCompany(aliceClient: TestClient) -> None:
    created = createApplication(aliceClient).json()
    globex = aliceClient.post("/api/companies", json={"name": "Globex"}).json()

    response = aliceClient.patch(
        f"/api/applications/{created['id']}", json={"companyId": globex["id"]}
    )

    assert response.json()["company"]["name"] == "Globex"


# ---- delete ----

def testDeleteApplication(aliceClient: TestClient) -> None:
    created = createApplication(aliceClient).json()

    response = aliceClient.delete(f"/api/applications/{created['id']}")

    assert response.status_code == 204
    assert aliceClient.get(f"/api/applications/{created['id']}").status_code == 404


# ---- users can't touch each other's data ----

def testUsersOnlySeeTheirOwnApplications(aliceClient: TestClient, bobClient: TestClient) -> None:
    createApplication(aliceClient)

    assert bobClient.get("/api/applications").json() == []


def testOtherUsersApplicationReturns404(aliceClient: TestClient, bobClient: TestClient) -> None:
    created = createApplication(aliceClient).json()
    url = f"/api/applications/{created['id']}"

    assert bobClient.get(url).status_code == 404
    assert bobClient.patch(url, json={"status": "rejected"}).status_code == 404
    assert bobClient.delete(url).status_code == 404
    assert aliceClient.get(url).json()["status"] == "wishlist"  # unchanged


def testCannotAttachApplicationToOtherUsersCompany(
    aliceClient: TestClient, bobClient: TestClient
) -> None:
    aliceCompany = aliceClient.post("/api/companies", json={"name": "Alice Co"}).json()
    bobApplication = createApplication(bobClient).json()

    created = bobClient.post(
        "/api/applications", json={"companyId": aliceCompany["id"], "roleTitle": "Engineer"}
    )
    moved = bobClient.patch(
        f"/api/applications/{bobApplication['id']}", json={"companyId": aliceCompany["id"]}
    )

    assert created.status_code == 404
    assert moved.status_code == 404


def testSameCompanyNameForDifferentUsersCreatesSeparateCompanies(
    aliceClient: TestClient, bobClient: TestClient
) -> None:
    aliceApplication = createApplication(aliceClient).json()
    bobApplication = createApplication(bobClient).json()

    assert aliceApplication["company"]["id"] != bobApplication["company"]["id"]

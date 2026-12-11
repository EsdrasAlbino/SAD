from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_exemplos():
    ids = {e["id"] for e in client.get("/api/examples").json()}
    assert "atacantes" in ids
    assert client.get("/api/examples/nao-existe").status_code == 404


def test_solve_atacantes():
    ex = client.get("/api/examples/atacantes").json()
    res = client.post("/api/solve", json=ex).json()
    assert [r["alternative"] for r in res["ranking"]] == ["C", "A", "B", "E", "D", "F"]
    assert abs(res["gaia"]["delta"] - 0.924) < 1e-3
    assert len(res["stability"]) == 6
    assert res["comparison"]["champion"] == "C"


def test_solve_erro_amigavel():
    ex = client.get("/api/examples/atacantes").json()
    ex["criteria"][3]["q"] = 10  # q > p na função Nível
    r = client.post("/api/solve", json=ex)
    assert r.status_code == 422
    assert "q (indiferença)" in r.json()["detail"]


def test_importar_csv():
    ex = client.get("/api/examples/atacantes").json()
    csv_bytes = client.post("/api/export/problem-csv", json=ex).content
    r = client.post("/api/import/csv", files={"file": ("meu_problema.csv", csv_bytes, "text/csv")})
    assert r.status_code == 200
    body = r.json()
    assert body["title"] == "meu_problema"
    assert body["matrix"] == ex["matrix"]


def test_importar_csv_invalido():
    r = client.post("/api/import/csv", files={"file": ("x.csv", b"alternativa,x\nA,1\n", "text/csv")})
    assert r.status_code == 422


def test_exportar_csv_e_pdf():
    ex = client.get("/api/examples/atacantes").json()
    csv_r = client.post("/api/export/csv", json=ex)
    assert csv_r.headers["content-type"].startswith("text/csv")
    assert csv_r.text.splitlines()[1].startswith("1,C,")
    pdf_r = client.post("/api/export/pdf", json=ex)
    assert pdf_r.headers["content-type"] == "application/pdf"
    assert pdf_r.content[:5] == b"%PDF-"
    assert "attachment" in pdf_r.headers["content-disposition"]

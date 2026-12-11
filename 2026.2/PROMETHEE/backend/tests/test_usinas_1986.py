"""Replicação do exemplo das 6 usinas de Brans, Vincke & Mareschal (1986).

Os valores "publicados" vêm com 3 casas; a matriz π é comparada célula a célula e os saldos
(somas sobre as outras 5 usinas, como no artigo) com folga para o arredondamento acumulado.
"""

import pytest

from .conftest import load, run


@pytest.fixture
def usinas():
    return load("usinas_1986")


def test_matriz_pi(usinas):
    r = run(usinas)
    pub = usinas["published"]["pi"]
    for i in range(6):
        for j in range(6):
            if i != j:
                assert r.pi[i, j] == pytest.approx(pub[i][j], abs=0.0015), (i, j)


def test_saldos_como_somas(usinas):
    r = run(usinas)
    for name, value in usinas["published"]["phi_sum"].items():
        i = r.alternatives.index(name)
        assert r.phi[i] * 5 == pytest.approx(value, abs=0.003), name


def test_ranking_promethee_ii(usinas):
    r = run(usinas)
    assert [r.alternatives[i] for i in r.ranking] == usinas["published"]["ranking_ii"]


def test_incomparaveis_promethee_i(usinas):
    res = run(usinas).to_dict()
    assert res["promethee_i"]["incomparable"] == usinas["published"]["incomparable_i"]
    # A5 supera todas as outras usinas
    assert {b for a, b in res["promethee_i"]["outranks"] if a == "A5"} == {"A1", "A2", "A3", "A4", "A6"}


def test_api_tem_o_exemplo():
    from fastapi.testclient import TestClient

    from app.main import app

    ids = {e["id"] for e in TestClient(app).get("/api/examples").json()}
    assert ids == {"atacantes", "usinas_1986"}

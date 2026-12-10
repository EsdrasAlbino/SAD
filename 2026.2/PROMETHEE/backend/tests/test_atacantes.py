"""Reproduz os números apresentados no seminário (slides 6, 10, 11, 12 e 15)."""

import pytest

from app.gaia import gaia

from .conftest import run

TOL = 1e-3


def test_placar_a_contra_b(atacantes):
    r = run(atacantes)
    a, b = r.alternatives.index("A"), r.alternatives.index("B")
    assert r.pi[a, b] == pytest.approx(0.363, abs=TOL)
    assert r.pi[b, a] == pytest.approx(0.390, abs=TOL)
    salario = 2
    assert r.pref[salario, b, a] == pytest.approx(0.84)


def test_fluxos_do_slide_11(atacantes):
    r = run(atacantes)
    pub = atacantes["published"]
    for name in r.alternatives:
        i = r.alternatives.index(name)
        # o slide trunca na 3ª casa; a diferença fica abaixo de 0,001
        assert r.phi_plus[i] == pytest.approx(pub["phi_plus"][name], abs=TOL)
        assert r.phi_minus[i] == pytest.approx(pub["phi_minus"][name], abs=TOL)
        assert r.phi[i] == pytest.approx(pub["phi"][name], abs=TOL)


def test_ranking_promethee_ii(atacantes):
    r = run(atacantes)
    assert [r.alternatives[i] for i in r.ranking] == atacantes["published"]["ranking_ii"]


def test_promethee_i_a_e_b_incomparaveis(atacantes):
    res = run(atacantes).to_dict()
    assert res["promethee_i"]["incomparable"] == atacantes["published"]["incomparable_i"]


def test_gaia_delta(atacantes):
    r = run(atacantes)
    assert gaia(r.unicriterion, r.weights)["delta"] == pytest.approx(0.924, abs=TOL)

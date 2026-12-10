import numpy as np
import pytest

from app.gaia import gaia
from app.sensitivity import flows_with_weight, stability

from .conftest import run


def test_gaia_projecao_preserva_produto_com_pesos(atacantes):
    r = run(atacantes)
    g = gaia(r.unicriterion, r.weights)
    assert 0 < g["delta"] <= 1
    assert sum(g["explained_variance"]) == pytest.approx(1)
    # o eixo pi é a projeção dos pesos: aponta para o lado das melhores alternativas
    alt = np.array(g["alternatives"])
    score = alt @ np.array(g["decision_axis"])
    best = r.ranking[0]
    assert score[best] == score.max()


def _order(r, j, x):
    phi = flows_with_weight(r.unicriterion, r.weights, j, x)
    return list(np.argsort(-phi, kind="stable"))


@pytest.mark.parametrize("j", range(6))
def test_intervalos_conferem_com_forca_bruta(atacantes, j):
    r = run(atacantes)
    st = stability(r.alternatives, r.criteria, r.unicriterion, r.weights, r.ranking)[j]
    lo, hi = st["full_ranking"]
    assert lo <= r.weights[j] <= hi
    for x in np.linspace(lo, hi, 41)[1:-1]:
        assert _order(r, j, x) == r.ranking
    if lo > 1e-6:
        assert _order(r, j, lo - 1e-4) != r.ranking
    if hi < 1 - 1e-6:
        assert _order(r, j, hi + 1e-4) != r.ranking
    flo, fhi = st["first_place"]
    assert flo <= lo and fhi >= hi
    for x in np.linspace(flo, fhi, 41)[1:-1]:
        assert _order(r, j, x)[0] == r.ranking[0]


def test_flows_with_weight_no_peso_atual_reproduz_phi(atacantes):
    r = run(atacantes)
    for j in range(6):
        assert np.allclose(flows_with_weight(r.unicriterion, r.weights, j, r.weights[j]), r.phi)

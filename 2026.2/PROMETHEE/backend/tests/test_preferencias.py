"""As 6 funções de preferência nos pontos de quebra (d = 0, d = q, d = p, d < 0)."""

import numpy as np
import pytest

from app.promethee import Criterion, PrometheeError, preference, solve


def P(d, fn, **kw):
    return float(preference(np.array([d]), fn, **kw)[0])


@pytest.mark.parametrize("fn,kw", [(1, {}), (2, {"q": 2}), (3, {"p": 3}), (4, {"q": 1, "p": 3}),
                                   (5, {"q": 1, "p": 3}), (6, {"s": 1})])
def test_diferenca_nula_ou_negativa_vale_zero(fn, kw):
    assert P(0, fn, **kw) == 0
    assert P(-5, fn, **kw) == 0


def test_usual():
    assert P(1e-6, 1) == 1


def test_forma_em_u():
    assert P(2, 2, q=2) == 0       # até q não importa
    assert P(2.01, 2, q=2) == 1


def test_forma_em_v():
    assert P(1.5, 3, p=3) == pytest.approx(0.5)
    assert P(3, 3, p=3) == 1
    assert P(10, 3, p=3) == 1


def test_nivel():
    assert P(1, 4, q=1, p=3) == 0
    assert P(2, 4, q=1, p=3) == 0.5
    assert P(3, 4, q=1, p=3) == 0.5
    assert P(3.1, 4, q=1, p=3) == 1


def test_v_com_indiferenca():
    assert P(1, 5, q=1, p=3) == 0
    assert P(2, 5, q=1, p=3) == pytest.approx(0.5)
    assert P(3, 5, q=1, p=3) == 1


def test_gaussiano():
    assert P(1, 6, s=1) == pytest.approx(1 - np.exp(-0.5))
    assert P(1.2, 6, s=1) == pytest.approx(0.513, abs=1e-3)  # nota do olheiro, slide 10


def test_salario_do_slide_6():
    # B ganha 120 e A 380 (menor é melhor): d = 260, q = 50, p = 300 -> (260 - 50) / 250
    assert P(260, 5, q=50, p=300) == pytest.approx(0.84)


@pytest.mark.parametrize("crit", [
    Criterion("x", 1, "max", 4, q=5, p=2),       # q > p
    Criterion("x", 1, "max", 3),                 # falta p
    Criterion("x", 1, "max", 6, s=0),            # s = 0
    Criterion("x", 1, "max", 7),                 # função inexistente
    Criterion("x", -1, "max", 1),                # peso negativo
    Criterion("x", 1, "maior", 1),               # sentido inválido
])
def test_parametros_invalidos(crit):
    with pytest.raises(PrometheeError):
        crit.validate()


def test_entradas_invalidas():
    c = [Criterion("x", 1, "max", 1)]
    with pytest.raises(PrometheeError):
        solve(["A"], c, [[1]])                    # uma alternativa só
    with pytest.raises(PrometheeError):
        solve(["A", "A"], c, [[1], [2]])          # nomes repetidos
    with pytest.raises(PrometheeError):
        solve(["A", "B"], c, [[1, 2], [2, 3]])    # matriz com colunas a mais
    with pytest.raises(PrometheeError):
        solve(["A", "B"], [Criterion("x", 0, "max", 1)], [[1], [2]])  # todos os pesos 0


def test_pesos_nao_normalizados_dao_o_mesmo_resultado():
    crits = lambda w: [Criterion("a", w[0], "max", 1), Criterion("b", w[1], "min", 3, p=2)]
    m = [[1, 3], [2, 1], [0, 2]]
    r1 = solve(["X", "Y", "Z"], crits([1, 3]), m)
    r2 = solve(["X", "Y", "Z"], crits([0.25, 0.75]), m)
    assert np.allclose(r1.phi, r2.phi)


def test_propriedades_dos_fluxos():
    crits = [Criterion("a", 2, "max", 5, q=0.5, p=2), Criterion("b", 1, "min", 6, s=1)]
    m = [[1, 3], [2, 1], [0, 2], [3, 3]]
    r = solve(list("WXYZ"), crits, m)
    assert r.phi.sum() == pytest.approx(0)                       # saldos somam 0
    assert np.all((r.pi >= 0) & (r.pi + r.pi.T <= 1 + 1e-12))    # placares em [0, 1]
    assert np.allclose(r.unicriterion @ r.weights, r.phi)       # phi = soma w_j phi_j


def test_criterio_de_custo_inverte_o_sentido():
    r = solve(["barato", "caro"], [Criterion("preço", 1, "min", 1)], [[10], [20]])
    assert r.alternatives[r.ranking[0]] == "barato"

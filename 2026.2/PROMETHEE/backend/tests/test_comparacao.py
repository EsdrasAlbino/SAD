import numpy as np
import pytest

from app.comparacao import compare, topsis, weighted_sum
from app.promethee import Criterion

from .conftest import run


def crit(sense="max", weight=1.0):
    return Criterion(name="c", weight=weight, sense=sense, fn_type=1)


def test_topsis_um_criterio():
    # V = [1, 3]/sqrt(10): o pior fica na anti-ideal (0) e o melhor na ideal (1)
    s = topsis([crit()], [[1], [3]], np.array([1.0]))
    assert s == pytest.approx([0.0, 1.0])


def test_topsis_conta_feita_a_mao():
    # 3 alternativas, 2 critérios (max, min), pesos 0,5 e 0,5
    m = [[4, 2], [2, 1], [3, 3]]
    s = topsis([crit("max"), crit("min")], m, np.array([0.5, 0.5]))
    n1, n2 = np.sqrt(29), np.sqrt(14)
    v = np.array([[4 / n1, 2 / n2], [2 / n1, 1 / n2], [3 / n1, 3 / n2]]) * 0.5
    ideal = np.array([v[:, 0].max(), v[:, 1].min()])
    anti = np.array([v[:, 0].min(), v[:, 1].max()])
    dp = np.linalg.norm(v - ideal, axis=1)
    dm = np.linalg.norm(v - anti, axis=1)
    assert s == pytest.approx(dm / (dp + dm))


def test_soma_ponderada_inverte_custo():
    m = [[10, 100], [20, 50], [30, 0]]
    s = weighted_sum([crit("max"), crit("min")], m, np.array([0.5, 0.5]))
    # coluna 1: 0, 0,5, 1 ; coluna 2 (custo): 0, 0,5, 1
    assert s == pytest.approx([0.0, 0.5, 1.0])


def test_soma_ponderada_coluna_constante():
    s = weighted_sum([crit(), crit()], [[1, 5], [2, 5]], np.array([0.5, 0.5]))
    assert s == pytest.approx([0.5, 1.0])


def test_atacantes_todos_elegem_c(atacantes):
    res = run(atacantes)
    criteria = [Criterion(**c) for c in atacantes["criteria"]]
    comp = compare(res, criteria, atacantes["matrix"])
    assert [m["id"] for m in comp["methods"]] == ["promethee_ii", "promethee_i", "topsis", "soma_ponderada"]
    assert comp["champion"] == "C"
    assert comp["unanimous"]
    assert comp["votes"]["C"] == 4
    ii = comp["methods"][0]
    assert ii["ranking"] == ["C", "A", "B", "E", "D", "F"]


def test_desempate_pelo_promethee_ii():
    # A vence no PROMETHEE, B vence na soma ponderada: empate em votos, fica quem é melhor no PROMETHEE II
    alts = ["A", "B"]
    criteria = [Criterion(name="x", weight=1, sense="max", fn_type=1),
                Criterion(name="y", weight=1, sense="max", fn_type=1)]
    m = [[2, 1], [1, 2]]
    from app.promethee import solve

    res = solve(alts, criteria, m)
    comp = compare(res, criteria, m)
    assert comp["champion"] == res.alternatives[res.ranking[0]]

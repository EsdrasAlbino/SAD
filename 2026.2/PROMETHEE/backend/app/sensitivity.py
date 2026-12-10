# Análise de sensibilidade dos pesos.
# Como phi é linear nos pesos, ao variar o peso do critério j para x (e reescalar os outros),
# phi(a, x) = x * phi_j(a) + (1 - x) * R_j(a). O ranking só muda quando duas retas se cruzam.

from __future__ import annotations

import numpy as np

EPS = 1e-12


def _rest_flows(unicriterion: np.ndarray, weights: np.ndarray, j: int) -> np.ndarray:
    k = len(weights)
    others = [i for i in range(k) if i != j]
    rest_w = weights[others]
    if rest_w.sum() <= EPS:
        # se os outros pesos forem todos 0, divide igualmente
        rest_w = np.ones(len(others))
    rest_w = rest_w / rest_w.sum()
    return unicriterion[:, others] @ rest_w


def _interval(slope_terms: list[tuple[float, float]], current: float) -> tuple[float, float]:
    # slope_terms: (diferença em x=0, diferença em x=1) de cada par
    lo, hi = 0.0, 1.0
    for d0, d1 in slope_terms:
        denom = d0 - d1
        if abs(denom) <= EPS:
            continue  # retas paralelas
        x = d0 / denom  # d(x) = d0 + x (d1 - d0) = 0
        if not (0.0 <= x <= 1.0):
            continue
        if x < current - 1e-9:
            lo = max(lo, x)
        elif x > current + 1e-9:
            hi = min(hi, x)
    return lo, hi


def stability(alternatives: list[str], criteria: list[str], unicriterion: np.ndarray,
              weights: np.ndarray, ranking: list[int]) -> list[dict]:
    unicriterion = np.asarray(unicriterion, dtype=float)
    weights = np.asarray(weights, dtype=float)
    k = len(criteria)
    out = []
    for j in range(k):
        if k == 1:
            out.append({"criterion": criteria[j], "weight": 1.0, "full_ranking": [1.0, 1.0],
                        "first_place": [1.0, 1.0], "lines": {}})
            continue
        at0 = _rest_flows(unicriterion, weights, j)   # phi(a; x = 0)
        at1 = unicriterion[:, j]                        # phi(a; x = 1)

        full_pairs = []
        for pos in range(len(ranking) - 1):
            a, b = ranking[pos], ranking[pos + 1]
            full_pairs.append((at0[a] - at0[b], at1[a] - at1[b]))
        top = ranking[0]
        top_pairs = [(at0[top] - at0[b], at1[top] - at1[b]) for b in ranking[1:]]

        w = float(weights[j])
        # basta olhar os pares vizinhos no ranking: a primeira troca sempre acontece entre vizinhos
        out.append({
            "criterion": criteria[j],
            "weight": w,
            "full_ranking": list(_interval(full_pairs, w)),
            "first_place": list(_interval(top_pairs, w)),
            "lines": {alternatives[a]: [float(at0[a]), float(at1[a])] for a in range(len(alternatives))},
        })
    return out


def flows_with_weight(unicriterion: np.ndarray, weights: np.ndarray, j: int, x: float) -> np.ndarray:
    unicriterion = np.asarray(unicriterion, dtype=float)
    weights = np.asarray(weights, dtype=float)
    return x * unicriterion[:, j] + (1 - x) * _rest_flows(unicriterion, weights, j)

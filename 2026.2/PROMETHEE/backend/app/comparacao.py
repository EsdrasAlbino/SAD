# Comparação do PROMETHEE com outros métodos (TOPSIS e soma ponderada).
# Cada método aponta quem fica em 1º e no fim contamos os "votos".

from __future__ import annotations

import numpy as np

from .promethee import Criterion, PrometheeResult


def _benefit(criteria: list[Criterion]) -> np.ndarray:
    return np.array([c.sense == "max" for c in criteria])


def topsis(criteria: list[Criterion], matrix, weights: np.ndarray) -> np.ndarray:
    # Hwang e Yoon (1981): normalização vetorial e distância à solução ideal
    X = np.asarray(matrix, dtype=float)
    norm = np.sqrt((X ** 2).sum(axis=0))
    norm[norm == 0] = 1.0
    V = X / norm * weights
    ben = _benefit(criteria)
    ideal = np.where(ben, V.max(axis=0), V.min(axis=0))
    anti = np.where(ben, V.min(axis=0), V.max(axis=0))
    d_plus = np.sqrt(((V - ideal) ** 2).sum(axis=1))
    d_minus = np.sqrt(((V - anti) ** 2).sum(axis=1))
    total = d_plus + d_minus
    return np.divide(d_minus, total, out=np.full(len(X), 0.5), where=total > 0)


def weighted_sum(criteria: list[Criterion], matrix, weights: np.ndarray) -> np.ndarray:
    # normaliza cada coluna entre 0 e 1 (min-max), invertendo os critérios de custo
    X = np.asarray(matrix, dtype=float)
    lo, hi = X.min(axis=0), X.max(axis=0)
    rng = hi - lo
    safe = np.where(rng > 0, rng, 1.0)
    R = np.where(_benefit(criteria), (X - lo) / safe, (hi - X) / safe)
    R[:, rng == 0] = 1.0
    return R @ weights


def _order(scores: np.ndarray) -> list[int]:
    return sorted(range(len(scores)), key=lambda i: -scores[i])


def compare(result: PrometheeResult, criteria: list[Criterion], matrix) -> dict:
    alts = result.alternatives
    n = len(alts)
    methods = []

    methods.append({
        "id": "promethee_ii",
        "name": "PROMETHEE II",
        "description": "fluxo líquido φ",
        "scores": {alts[i]: float(result.phi[i]) for i in range(n)},
        "ranking": [alts[i] for i in result.ranking],
        "top": [alts[result.ranking[0]]],
    })

    # no PROMETHEE I o "1º lugar" são as alternativas que ninguém supera
    nao_superadas = [alts[a] for a in range(n) if all(result.relations[b][a] != "P+" for b in range(n))]
    methods.append({
        "id": "promethee_i",
        "name": "PROMETHEE I",
        "description": "ninguém supera (φ⁺ e φ⁻)",
        "scores": None,
        "ranking": nao_superadas,
        "top": nao_superadas,
    })

    for mid, name, desc, fn in [
        ("topsis", "TOPSIS", "proximidade da solução ideal", topsis),
        ("soma_ponderada", "Soma ponderada", "notas normalizadas × pesos", weighted_sum),
    ]:
        s = fn(criteria, matrix, result.weights)
        order = _order(s)
        methods.append({
            "id": mid,
            "name": name,
            "description": desc,
            "scores": {alts[i]: float(s[i]) for i in range(n)},
            "ranking": [alts[i] for i in order],
            "top": [alts[order[0]]],
        })

    votes = {a: 0 for a in alts}
    for m in methods:
        for a in m["top"]:
            votes[a] += 1
    # desempate pela posição no PROMETHEE II
    pos = {alts[i]: p for p, i in enumerate(result.ranking)}
    champion = max(alts, key=lambda a: (votes[a], -pos[a]))

    return {
        "methods": methods,
        "votes": votes,
        "champion": champion,
        "unanimous": votes[champion] == len(methods),
    }

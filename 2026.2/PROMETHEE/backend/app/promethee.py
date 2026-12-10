# PROMETHEE I e II

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal, Sequence

import numpy as np

Sense = Literal["max", "min"]

FUNCTION_NAMES = {
    1: "Usual",
    2: "Forma em U (quase-critério)",
    3: "Forma em V (preferência linear)",
    4: "Nível",
    5: "V com indiferença (linear)",
    6: "Gaussiano",
}

REQUIRED_PARAMS = {1: (), 2: ("q",), 3: ("p",), 4: ("q", "p"), 5: ("q", "p"), 6: ("s",)}

# tolerância para comparar fluxos
EPS = 1e-9


class PrometheeError(ValueError):
    pass


@dataclass
class Criterion:
    name: str
    weight: float
    sense: Sense = "max"
    fn_type: int = 1
    q: float | None = None
    p: float | None = None
    s: float | None = None

    def validate(self) -> None:
        if self.fn_type not in FUNCTION_NAMES:
            raise PrometheeError(f"Critério '{self.name}': função de preferência deve ser de 1 a 6.")
        if self.sense not in ("max", "min"):
            raise PrometheeError(f"Critério '{self.name}': sentido deve ser 'max' ou 'min'.")
        if not np.isfinite(self.weight) or self.weight < 0:
            raise PrometheeError(f"Critério '{self.name}': o peso deve ser um número maior ou igual a 0.")
        for param in REQUIRED_PARAMS[self.fn_type]:
            value = getattr(self, param)
            if value is None or not np.isfinite(value):
                raise PrometheeError(
                    f"Critério '{self.name}': a função {self.fn_type} "
                    f"({FUNCTION_NAMES[self.fn_type]}) precisa do parâmetro {param}."
                )
            if value < 0:
                raise PrometheeError(f"Critério '{self.name}': o parâmetro {param} não pode ser negativo.")
        if self.fn_type == 3 and self.p == 0:
            raise PrometheeError(f"Critério '{self.name}': p deve ser maior que 0.")
        if self.fn_type in (4, 5) and self.q > self.p:  # type: ignore[operator]
            raise PrometheeError(f"Critério '{self.name}': q (indiferença) não pode ser maior que p (preferência).")
        if self.fn_type == 5 and self.q == self.p:
            raise PrometheeError(f"Critério '{self.name}': na função 5, p deve ser maior que q.")
        if self.fn_type == 6 and self.s == 0:
            raise PrometheeError(f"Critério '{self.name}': s deve ser maior que 0.")


def preference(d: np.ndarray, fn_type: int, q: float | None = None, p: float | None = None,
               s: float | None = None) -> np.ndarray:
    d = np.asarray(d, dtype=float)
    out = np.zeros_like(d)
    pos = d > 0
    if fn_type == 1:  # usual
        out[pos] = 1.0
    elif fn_type == 2:  # forma em U
        out[d > q] = 1.0
    elif fn_type == 3:  # forma em V
        out[pos] = np.minimum(d[pos] / p, 1.0)
    elif fn_type == 4:  # nível
        out[(d > q) & (d <= p)] = 0.5
        out[d > p] = 1.0
    elif fn_type == 5:  # V com indiferença
        mid = (d > q) & (d <= p)
        out[mid] = (d[mid] - q) / (p - q)
        out[d > p] = 1.0
    elif fn_type == 6:  # gaussiana
        out[pos] = 1.0 - np.exp(-(d[pos] ** 2) / (2.0 * s**2))
    else:
        raise PrometheeError(f"Função de preferência desconhecida: {fn_type}")
    return out


@dataclass
class PrometheeResult:
    alternatives: list[str]
    criteria: list[str]
    weights: np.ndarray            # pesos normalizados
    pref: np.ndarray               # P_j(a, b), shape (k, n, n)
    pi: np.ndarray                 # pi(a, b)
    phi_plus: np.ndarray
    phi_minus: np.ndarray
    phi: np.ndarray
    unicriterion: np.ndarray       # phi_j(a), shape (n, k)
    ranking: list[int]             # índices em ordem (PROMETHEE II)
    relations: list[list[str]] = field(default_factory=list)  # "P+", "P-", "I" ou "R"

    def to_dict(self) -> dict:
        n = len(self.alternatives)
        return {
            "alternatives": self.alternatives,
            "criteria": self.criteria,
            "weights": self.weights.tolist(),
            "pi": self.pi.tolist(),
            "preference_by_criterion": self.pref.tolist(),
            "phi_plus": self.phi_plus.tolist(),
            "phi_minus": self.phi_minus.tolist(),
            "phi": self.phi.tolist(),
            "unicriterion_flows": self.unicriterion.tolist(),
            "ranking": [
                {
                    "position": pos + 1,
                    "index": i,
                    "alternative": self.alternatives[i],
                    "phi_plus": float(self.phi_plus[i]),
                    "phi_minus": float(self.phi_minus[i]),
                    "phi": float(self.phi[i]),
                }
                for pos, i in enumerate(self.ranking)
            ],
            "promethee_i": {
                "relations": self.relations,
                "outranks": [
                    [self.alternatives[a], self.alternatives[b]]
                    for a in range(n) for b in range(n) if self.relations[a][b] == "P+"
                ],
                "indifferent": [
                    [self.alternatives[a], self.alternatives[b]]
                    for a in range(n) for b in range(a + 1, n) if self.relations[a][b] == "I"
                ],
                "incomparable": [
                    [self.alternatives[a], self.alternatives[b]]
                    for a in range(n) for b in range(a + 1, n) if self.relations[a][b] == "R"
                ],
            },
        }


def _as_matrix(matrix: Sequence[Sequence[float]], n_alt: int, n_crit: int) -> np.ndarray:
    try:
        x = np.asarray(matrix, dtype=float)
    except (TypeError, ValueError) as exc:
        raise PrometheeError("A matriz de desempenho só pode ter números.") from exc
    if x.shape != (n_alt, n_crit):
        raise PrometheeError(
            f"A matriz deve ter {n_alt} linhas (alternativas) e {n_crit} colunas (critérios); "
            f"recebida {x.shape[0] if x.ndim else 0}×{x.shape[1] if x.ndim > 1 else 0}."
        )
    if not np.all(np.isfinite(x)):
        raise PrometheeError("A matriz de desempenho tem células vazias ou inválidas.")
    return x


def normalize_weights(weights: Sequence[float]) -> np.ndarray:
    w = np.asarray(weights, dtype=float)
    total = w.sum()
    if total <= 0:
        raise PrometheeError("Pelo menos um critério precisa ter peso maior que 0.")
    return w / total


def preference_matrices(x: np.ndarray, criteria: Sequence[Criterion]) -> np.ndarray:
    n, k = x.shape
    pref = np.zeros((k, n, n))
    for j, c in enumerate(criteria):
        col = x[:, j]
        d = col[:, None] - col[None, :]  # d[a, b] = g(a) - g(b)
        if c.sense == "min":
            d = -d
        pref[j] = preference(d, c.fn_type, c.q, c.p, c.s)
        np.fill_diagonal(pref[j], 0.0)
    return pref


def promethee_i_relations(phi_plus: np.ndarray, phi_minus: np.ndarray) -> list[list[str]]:
    # P+: a supera b, P-: b supera a, I: indiferença, R: incomparáveis
    n = len(phi_plus)
    rel = [["" for _ in range(n)] for _ in range(n)]
    for a in range(n):
        for b in range(n):
            if a == b:
                continue
            dp = phi_plus[a] - phi_plus[b]
            dm = phi_minus[a] - phi_minus[b]
            plus_better, plus_equal = dp > EPS, abs(dp) <= EPS
            minus_better, minus_equal = dm < -EPS, abs(dm) <= EPS
            if plus_equal and minus_equal:
                rel[a][b] = "I"
            elif (plus_better or plus_equal) and (minus_better or minus_equal):
                rel[a][b] = "P+"
            elif (dp < -EPS or plus_equal) and (dm > EPS or minus_equal):
                rel[a][b] = "P-"
            else:
                rel[a][b] = "R"
    return rel


def solve(alternatives: Sequence[str], criteria: Sequence[Criterion],
          matrix: Sequence[Sequence[float]]) -> PrometheeResult:
    alternatives = [str(a).strip() for a in alternatives]
    if len(alternatives) < 2:
        raise PrometheeError("São necessárias pelo menos 2 alternativas.")
    if len(set(alternatives)) != len(alternatives):
        raise PrometheeError("Há alternativas com o mesmo nome.")
    if len(criteria) < 1:
        raise PrometheeError("É necessário pelo menos 1 critério.")
    for c in criteria:
        c.validate()

    n, k = len(alternatives), len(criteria)
    x = _as_matrix(matrix, n, k)
    w = normalize_weights([c.weight for c in criteria])

    pref = preference_matrices(x, criteria)          # (k, n, n)
    pi = np.tensordot(w, pref, axes=1)               # (n, n)
    phi_plus = pi.sum(axis=1) / (n - 1)
    phi_minus = pi.sum(axis=0) / (n - 1)
    phi = phi_plus - phi_minus

    # fluxos unicritério (usados no GAIA e na sensibilidade)
    unicriterion = ((pref.sum(axis=2) - pref.sum(axis=1)) / (n - 1)).T  # (n, k)

    # ordena por phi decrescente; em caso de empate mantém a ordem original
    ranking = sorted(range(n), key=lambda i: (-round(phi[i], 12), i))

    return PrometheeResult(
        alternatives=alternatives,
        criteria=[c.name for c in criteria],
        weights=w,
        pref=pref,
        pi=pi,
        phi_plus=phi_plus,
        phi_minus=phi_minus,
        phi=phi,
        unicriterion=unicriterion,
        ranking=ranking,
        relations=promethee_i_relations(phi_plus, phi_minus),
    )

# Plano GAIA: PCA da matriz de fluxos unicritério (Brans e Mareschal, 2005)

from __future__ import annotations

import numpy as np


def gaia(unicriterion: np.ndarray, weights: np.ndarray) -> dict:
    phi = np.asarray(unicriterion, dtype=float)  # (n, k)
    n, k = phi.shape
    centered = phi - phi.mean(axis=0, keepdims=True)
    cov = centered.T @ centered / n
    eigvals, eigvecs = np.linalg.eigh(cov)
    order = np.argsort(eigvals)[::-1]
    eigvals = np.clip(eigvals[order], 0.0, None)
    eigvecs = eigvecs[:, order]

    if k == 1:
        # com um critério só não existe segundo eixo
        u = np.hstack([eigvecs[:, :1], np.zeros((1, 1))])
    else:
        u = eigvecs[:, :2].copy()

    # inverte os eixos para o vetor dos pesos apontar para a direita/para cima
    w_proj = np.asarray(weights, dtype=float) @ u
    for c in range(2):
        if w_proj[c] < 0:
            u[:, c] *= -1
            w_proj[c] *= -1

    total = eigvals.sum()
    delta = float(eigvals[:2].sum() / total) if total > 0 else 1.0

    alt_xy = centered @ u            # (n, 2)
    crit_xy = np.eye(k) @ u          # (k, 2)
    return {
        "alternatives": alt_xy.tolist(),
        "criteria": crit_xy.tolist(),
        "decision_axis": w_proj.tolist(),
        "delta": delta,
        "explained_variance": (eigvals / total).tolist() if total > 0 else [1.0] + [0.0] * (k - 1),
    }

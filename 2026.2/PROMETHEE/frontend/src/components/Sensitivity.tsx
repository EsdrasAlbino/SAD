"use client";

import { useMemo, useState } from "react";
import { br } from "@/lib/format";
import type { Result } from "@/lib/types";
import { Button } from "./ui";

const PALETTE = ["#0f766e", "#c2410c", "#4f46e5", "#a16207", "#be185d", "#0369a1", "#4d7c0f", "#7c3aed"];

// phi é linear nos pesos, então dá para simular no próprio navegador
export function Sensitivity({ result, onApply }: { result: Result; onApply: (weights: number[]) => void }) {
  const base = result.weights;
  const [weights, setWeights] = useState<number[]>(() => base.map((w) => Math.round(w * 1000) / 10));
  const [selected, setSelected] = useState(0);

  const total = weights.reduce((a, b) => a + b, 0);
  const norm = total > 0 ? weights.map((w) => w / total) : base;
  const changed = norm.some((w, j) => Math.abs(w - base[j]) > 1e-6);

  const whatIf = useMemo(() => {
    const phi = result.unicriterion_flows.map((row) => row.reduce((acc, v, j) => acc + v * norm[j], 0));
    const order = phi.map((v, i) => ({ i, v })).sort((a, b) => b.v - a.v || a.i - b.i);
    return order.map(({ i, v }, pos) => {
      const before = result.ranking.findIndex((r) => r.index === i);
      return { name: result.alternatives[i], phi: v, pos, move: before - pos };
    });
  }, [norm, result]);

  const st = result.stability[selected];

  return (
    <div className="grid gap-8 xl:grid-cols-2">
      <div>
        <h3 className="mb-4 text-sm font-medium">Simular outros pesos</h3>
        <div className="space-y-3">
          {result.criteria.map((name, j) => (
            <div key={j} className="grid grid-cols-[minmax(0,10rem)_1fr_3.5rem] items-center gap-3">
              <label htmlFor={`w-${j}`} className="truncate text-sm" title={name}>
                <span className="mr-1 text-muted tabular">f{j + 1}</span>
                {name}
              </label>
              <input
                id={`w-${j}`}
                type="range"
                min={0}
                max={100}
                step={0.5}
                value={weights[j]}
                onChange={(e) => setWeights(weights.map((w, k) => (k === j ? Number(e.target.value) : w)))}
              />
              <span className="text-right text-sm tabular">{br(norm[j] * 100, 1)}%</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => setWeights(base.map((w) => Math.round(w * 1000) / 10))} disabled={!changed}>
            Restaurar
          </Button>
          <Button variant="primary" onClick={() => onApply(norm)} disabled={!changed || total <= 0}>
            Aplicar pesos
          </Button>
        </div>

        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-1.5 font-medium">#</th>
              <th className="py-1.5 font-medium">Alternativa</th>
              <th className="py-1.5 text-right font-medium">φ simulado</th>
              <th className="py-1.5 text-right font-medium">Posição</th>
            </tr>
          </thead>
          <tbody>
            {whatIf.map((r) => (
              <tr key={r.name} className="border-b border-line/70 last:border-0">
                <td className="py-1.5 text-muted tabular">{r.pos + 1}º</td>
                <td className="py-1.5 font-medium">{r.name}</td>
                <td className="py-1.5 text-right tabular">{br(r.phi, 3, true)}</td>
                <td className="py-1.5 text-right tabular">
                  {r.move > 0 && <span className="text-accent">▲ {r.move}</span>}
                  {r.move < 0 && <span className="text-neg">▼ {-r.move}</span>}
                  {r.move === 0 && <span className="text-muted">-</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h3 className="mb-1 text-sm font-medium">Intervalos de estabilidade</h3>
        <p className="mb-4 text-xs text-muted">
          Faixa do peso de cada critério (os demais reescalados proporcionalmente) em que o 1º lugar e a ordem
          completa não mudam. Selecione um critério para ver o gráfico.
        </p>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-1.5 font-medium">Critério</th>
              <th className="py-1.5 text-right font-medium">Peso</th>
              <th className="py-1.5 text-right font-medium">1º lugar igual</th>
              <th className="py-1.5 text-right font-medium">Ordem igual</th>
            </tr>
          </thead>
          <tbody>
            {result.stability.map((s, j) => (
              <tr
                key={j}
                onClick={() => setSelected(j)}
                className={`cursor-pointer border-b border-line/70 last:border-0 ${
                  j === selected ? "bg-accent-soft" : "hover:bg-canvas"
                }`}
                aria-selected={j === selected}
              >
                <td className="py-1.5 pl-1">
                  <span className="mr-1 text-muted tabular">f{j + 1}</span>
                  {s.criterion}
                </td>
                <td className="py-1.5 text-right tabular">{br(s.weight * 100, 1)}%</td>
                <td className="py-1.5 text-right tabular">
                  {br(s.first_place[0] * 100, 1)}% a {br(s.first_place[1] * 100, 1)}%
                </td>
                <td className="py-1.5 pr-1 text-right tabular">
                  {br(s.full_ranking[0] * 100, 1)}% a {br(s.full_ranking[1] * 100, 1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {st && Object.keys(st.lines).length > 0 && <WeightChart st={st} />}
      </div>
    </div>
  );
}

function WeightChart({ st }: { st: Result["stability"][number] }) {
  const W = 460;
  const H = 240;
  const pad = { l: 44, r: 64, t: 12, b: 34 };
  const entries = Object.entries(st.lines);
  const all = entries.flatMap(([, v]) => v);
  const lo = Math.min(...all, 0);
  const hi = Math.max(...all, 0);
  const X = (x: number) => pad.l + x * (W - pad.l - pad.r);
  const Y = (v: number) => pad.t + ((hi - v) / (hi - lo || 1)) * (H - pad.t - pad.b);
  const [a, b] = st.full_ranking;

  // afasta os rótulos para não sobrepor
  const labels = entries
    .map(([name, [, y1]], k) => ({ name, y: Y(y1), color: PALETTE[k % PALETTE.length] }))
    .sort((p, q) => p.y - q.y);
  for (let i = 1; i < labels.length; i++) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 12);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-5 h-auto w-full" role="img"
      aria-label={`Saldo de cada alternativa conforme o peso de ${st.criterion}`}>
      <rect x={X(a)} y={pad.t} width={X(b) - X(a)} height={H - pad.t - pad.b} fill="#e6f2f0" />
      <line x1={pad.l} x2={W - pad.r} y1={Y(0)} y2={Y(0)} stroke="#c9ced5" />
      <line x1={X(st.weight)} x2={X(st.weight)} y1={pad.t} y2={H - pad.b} stroke="#1c2430" strokeDasharray="3 3" />
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <text key={t} x={X(t)} y={H - pad.b + 14} fontSize="10" textAnchor="middle" fill="#5b6573">
          {t * 100}%
        </text>
      ))}
      <text x={(pad.l + W - pad.r) / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="#5b6573">
        peso de {st.criterion}
      </text>
      {[lo, 0, hi].map((v) => (
        <text key={v} x={pad.l - 6} y={Y(v) + 3} fontSize="10" textAnchor="end" fill="#5b6573">
          {br(v, 2)}
        </text>
      ))}
      {entries.map(([name, [y0, y1]], k) => (
        <line key={name} x1={X(0)} y1={Y(y0)} x2={X(1)} y2={Y(y1)} stroke={PALETTE[k % PALETTE.length]}
          strokeWidth="1.8" />
      ))}
      {labels.map((l) => (
        <text key={l.name} x={X(1) + 6} y={l.y + 4} fontSize="11" fill={l.color} fontWeight="600">
          {l.name.length > 9 ? `${l.name.slice(0, 8)}…` : l.name}
        </text>
      ))}
    </svg>
  );
}

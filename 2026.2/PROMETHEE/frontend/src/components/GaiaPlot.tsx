import { pct } from "@/lib/format";
import type { Result } from "@/lib/types";

export function GaiaPlot({ result }: { result: Result }) {
  const g = result.gaia;
  const S = 440;
  const c = S / 2;
  const span = Math.max(...g.alternatives.flat().map(Math.abs), 1e-9);
  const critSpan = Math.max(...g.criteria.flat().map(Math.abs), 1e-9);
  const unit = (S / 2 - 50) / span;
  const critScale = (span / critSpan) * 0.9;
  const X = (v: number) => c + v * unit;
  const Y = (v: number) => c - v * unit; // y para cima

  const [px, py] = g.decision_axis;
  const pn = Math.hypot(px, py) || 1;


  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,440px)_1fr]">
      <svg viewBox={`0 0 ${S} ${S}`} className="h-auto w-full rounded-lg border border-line bg-white" role="img"
        aria-label="Mapa GAIA">
        <defs>
          <marker id="gaia-crit" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#8a93a0" />
          </marker>
          <marker id="gaia-pi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--color-pi)" />
          </marker>
        </defs>
        <line x1={0} x2={S} y1={c} y2={c} stroke="#eef0f2" />
        <line y1={0} y2={S} x1={c} x2={c} stroke="#eef0f2" />
        {g.criteria.map(([x, y], j) => (
          <g key={j}>
            <line x1={c} y1={c} x2={X(x * critScale)} y2={Y(y * critScale)} stroke="#8a93a0" strokeWidth="1.3"
              markerEnd="url(#gaia-crit)" />
            <text x={X(x * critScale * 1.12)} y={Y(y * critScale * 1.12) + 4} fontSize="11" textAnchor="middle"
              fill="#5b6573">
              f{j + 1}
            </text>
            <title>{result.criteria[j]}</title>
          </g>
        ))}
        <line x1={c} y1={c} x2={X((px / pn) * span)} y2={Y((py / pn) * span)} stroke="var(--color-pi)"
          strokeWidth="2" markerEnd="url(#gaia-pi)" />
        <text x={X((px / pn) * span * 1.12)} y={Y((py / pn) * span * 1.12) + 5} fontSize="15" textAnchor="middle"
          fill="var(--color-pi)" fontWeight="600">
          π
        </text>
        {g.alternatives.map(([x, y], a) => (
          <g key={a}>
            <circle cx={X(x)} cy={Y(y)} r="5" fill="var(--color-accent)" />
            <text x={X(x)} y={Y(y) - 9} fontSize="12" textAnchor="middle" fontWeight="600" fill="#1c2430">
              {result.alternatives[a]}
            </text>
          </g>
        ))}
      </svg>

      <div className="space-y-4 text-sm">
        <div>
          <p className="text-2xl font-medium tabular">δ = {pct(g.delta)}</p>
          <p className="text-muted">da variância explicada pelos dois eixos.</p>
        </div>
        <p className="text-muted">
          Setas cinza: critérios. Pontos: alternativas. Seta laranja: eixo de decisão π (projeção dos pesos).
          Critérios em direções opostas estão em conflito.
        </p>
        <ol className="grid grid-cols-1 gap-x-4 gap-y-0.5 text-xs text-muted sm:grid-cols-2">
          {result.criteria.map((name, j) => (
            <li key={j}>
              <span className="tabular text-ink">f{j + 1}</span> {name}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

import { preference } from "@/lib/promethee";

export function PreferenceCurve({
  fn,
  q,
  p,
  s,
  maxDiff,
  mark,
}: {
  fn: number;
  q: number | null;
  p: number | null;
  s: number | null;
  maxDiff: number;
  // diferença a destacar com um ponto na curva
  mark?: number;
}) {
  const W = 220;
  const H = 92;
  const pad = { l: 22, r: 8, t: 8, b: 20 };
  const domain = Math.max(maxDiff, (p ?? 0) * 1.25, (q ?? 0) * 1.6, (s ?? 0) * 3, 1e-9) || 1;
  const x = (d: number) => pad.l + (d / domain) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v) * (H - pad.t - pad.b);

  const steps = 160;
  const pts: string[] = [`${x(0)},${y(0)}`];
  for (let i = 0; i <= steps; i++) {
    const d = (i / steps) * domain;
    pts.push(`${x(d)},${y(preference(d, fn, q ?? 0, p ?? 0, s ?? 1))}`);
  }
  const path = `M ${pts.join(" L ")}`;

  const marks: { v: number; label: string }[] = [];
  if (q !== null && [2, 4, 5].includes(fn)) marks.push({ v: q, label: "q" });
  if (p !== null && [3, 4, 5].includes(fn)) marks.push({ v: p, label: "p" });
  if (s !== null && fn === 6) marks.push({ v: s, label: "s" });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Curva da função de preferência">
      <line x1={pad.l} y1={y(0)} x2={W - pad.r} y2={y(0)} stroke="#3a4458" />
      <line x1={pad.l} y1={y(0)} x2={pad.l} y2={pad.t} stroke="#3a4458" />
      <line x1={pad.l} y1={y(1)} x2={W - pad.r} y2={y(1)} stroke="#1d2433" strokeDasharray="3 3" />
      <text x={pad.l - 5} y={y(1) + 3} fontSize="9" textAnchor="end" fill="#8d97ab">1</text>
      <text x={pad.l - 5} y={y(0) + 3} fontSize="9" textAnchor="end" fill="#8d97ab">0</text>
      {marks.map((m) => (
        <g key={m.label}>
          <line x1={x(m.v)} x2={x(m.v)} y1={y(0)} y2={pad.t} stroke="#3a4458" strokeDasharray="2 3" />
          <text x={x(m.v)} y={H - 6} fontSize="10" textAnchor="middle" fill="#8d97ab" fontStyle="italic">
            {m.label}
          </text>
        </g>
      ))}
      <text x={W - pad.r} y={H - 6} fontSize="9" textAnchor="end" fill="#8d97ab">diferença d →</text>
      <path d={path} fill="none" stroke="var(--color-link)" strokeWidth="2" strokeLinejoin="round" />
      {mark !== undefined && mark > 0 && (
        <circle cx={x(mark)} cy={y(preference(mark, fn, q ?? 0, p ?? 0, s ?? 1))} r="4.5" fill="var(--color-link)" stroke="var(--color-panel)" strokeWidth="2" />
      )}
    </svg>
  );
}

import type { Result } from "@/lib/types";

// grafo do PROMETHEE I (só as arestas da redução transitiva)
export function PrometheeIGraph({ result }: { result: Result }) {
  const n = result.alternatives.length;
  const rel = result.promethee_i.relations;
  const order = result.ranking.map((r) => r.index);
  const beats = (a: number, b: number) => rel[a][b] === "P+";

  // nível de cada nó = maior caminho até ele
  const level = new Array(n).fill(0);
  for (let it = 0; it < n; it++) {
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) if (beats(b, a)) level[a] = Math.max(level[a], level[b] + 1);
  }

  const edges: [number, number][] = [];
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      if (!beats(a, b)) continue;
      let direct = true;
      for (let c = 0; c < n && direct; c++) if (c !== a && c !== b && beats(a, c) && beats(c, b)) direct = false;
      if (direct) edges.push([a, b]);
    }

  const levels = Math.max(...level) + 1;
  const byLevel: number[][] = Array.from({ length: levels }, () => []);
  for (const a of order) byLevel[level[a]].push(a);
  const widest = Math.max(...byLevel.map((l) => l.length));

  const W = Math.max(320, widest * 110);
  const rowH = 70;
  const H = levels * rowH + 10;
  const R = 20;
  const pos: { x: number; y: number }[] = new Array(n);
  byLevel.forEach((nodes, l) =>
    nodes.forEach((a, k) => {
      pos[a] = { x: ((k + 1) / (nodes.length + 1)) * W, y: l * rowH + 30 };
    }),
  );

  const incomparable = result.promethee_i.incomparable;
  const incSet = new Set(incomparable.flat());

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-xl" role="img"
        aria-label="Grafo do PROMETHEE I">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#8a93a0" />
          </marker>
        </defs>
        {edges.map(([a, b]) => {
          const p1 = pos[a];
          const p2 = pos[b];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          return (
            <line key={`${a}-${b}`} x1={p1.x + (dx / len) * R} y1={p1.y + (dy / len) * R}
              x2={p2.x - (dx / len) * (R + 3)} y2={p2.y - (dy / len) * (R + 3)}
              stroke="#8a93a0" strokeWidth="1.5" markerEnd="url(#arrow)" />
          );
        })}
        {incomparable.map(([a, b]) => {
          const ia = result.alternatives.indexOf(a);
          const ib = result.alternatives.indexOf(b);
          if (level[ia] !== level[ib]) return null;
          return (
            <line key={`r-${a}-${b}`} x1={pos[ia].x} y1={pos[ia].y} x2={pos[ib].x} y2={pos[ib].y}
              stroke="var(--color-neg)" strokeWidth="1.5" strokeDasharray="4 4" />
          );
        })}
        {result.alternatives.map((name, a) => (
          <g key={name}>
            <circle cx={pos[a].x} cy={pos[a].y} r={R} fill={incSet.has(name) ? "#fdf1e4" : "#e6f2f0"}
              stroke={incSet.has(name) ? "var(--color-neg)" : "var(--color-accent)"} strokeWidth="1.5" />
            <text x={pos[a].x} y={pos[a].y + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill="#1c2430">
              {name.length > 6 ? `${name.slice(0, 5)}…` : name}
            </text>
            <title>{name}</title>
          </g>
        ))}
      </svg>
      <div className="mt-3 text-sm">
        {incomparable.length === 0 ? (
          <p className="text-muted">Nenhum par incomparável.</p>
        ) : (
          <p>
            <span className="font-medium text-neg">Incomparáveis: </span>
            {incomparable.map(([a, b]) => `${a} e ${b}`).join("; ")}
          </p>
        )}
        {result.promethee_i.indifferent.length > 0 && (
          <p className="mt-1 text-muted">
            Indiferentes: {result.promethee_i.indifferent.map(([a, b]) => `${a} e ${b}`).join("; ")}
          </p>
        )}
      </div>
    </div>
  );
}

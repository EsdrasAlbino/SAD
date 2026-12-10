import { br } from "@/lib/format";
import type { Published, Result } from "@/lib/types";

export function Replication({ published, result }: { published: Published; result: Result }) {
  const n = result.alternatives.length;
  const usesSums = !!published.phi_sum;
  const pubPhi = published.phi_sum ?? published.phi ?? {};
  const scale = usesSums ? n - 1 : 1;
  const tol = usesSums ? 0.003 : 0.001;

  const rows = result.ranking.map((r) => {
    const pub = pubPhi[r.alternative];
    const calc = r.phi * scale;
    return { name: r.alternative, pub, calc, ok: pub === undefined || Math.abs(pub - calc) <= tol };
  });

  const calcRank = result.ranking.map((r) => r.alternative);
  const rankOk = !published.ranking_ii || published.ranking_ii.join() === calcRank.join();

  const key = (p: string[]) => [...p].sort().join("-");
  const calcInc = new Set(result.promethee_i.incomparable.map(key));
  const incOk =
    !published.incomparable_i ||
    (published.incomparable_i.length === calcInc.size && published.incomparable_i.every((p) => calcInc.has(key(p))));

  let piMax: number | null = null;
  if (published.pi) {
    piMax = 0;
    published.pi.forEach((row, i) =>
      row.forEach((v, j) => {
        if (v !== null && i !== j) piMax = Math.max(piMax ?? 0, Math.abs(v - result.pi[i][j]));
      }),
    );
  }
  const deltaOk = published.gaia_delta === undefined || Math.abs(published.gaia_delta - result.gaia.delta) <= 0.001;

  const Check = ({ ok }: { ok: boolean }) =>
    ok ? <span className="font-semibold text-accent">✓ igual</span> : <span className="font-semibold text-red-700">✗ diferente</span>;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-1.5 font-medium">Alternativa</th>
              <th className="py-1.5 text-right font-medium">φ publicado{usesSums ? " (soma)" : ""}</th>
              <th className="py-1.5 text-right font-medium">φ calculado{usesSums ? " (soma)" : ""}</th>
              <th className="py-1.5 text-right font-medium">Confere</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {rows.map((r) => (
              <tr key={r.name} className="border-b border-line/70 last:border-0">
                <td className="py-1.5 font-medium">{r.name}</td>
                <td className="py-1.5 text-right">{r.pub === undefined ? "-" : br(r.pub, 3, true)}</td>
                <td className="py-1.5 text-right">{br(r.calc, 3, true)}</td>
                <td className="py-1.5 text-right">{r.pub === undefined ? "-" : <Check ok={r.ok} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {usesSums && (
          <p className="mt-2 text-xs text-muted">
            No artigo os fluxos aparecem como soma sobre as outras {n - 1} alternativas. No resto do sistema usamos a
            média (divisão por {n - 1}), como em Brans &amp; Mareschal (2005).
          </p>
        )}
      </div>
      <ul className="space-y-2.5 text-sm">
        {published.ranking_ii && (
          <li className="flex justify-between gap-4 border-b border-line/70 pb-2">
            <span>
              Ranking PROMETHEE II
              <span className="block text-xs text-muted">{published.ranking_ii.join(" > ")}</span>
            </span>
            <Check ok={rankOk} />
          </li>
        )}
        {published.incomparable_i && (
          <li className="flex justify-between gap-4 border-b border-line/70 pb-2">
            <span>
              Pares incomparáveis no PROMETHEE I
              <span className="block text-xs text-muted">
                {published.incomparable_i.map(([a, b]) => `${a}-${b}`).join(", ")}
              </span>
            </span>
            <Check ok={incOk} />
          </li>
        )}
        {piMax !== null && (
          <li className="flex justify-between gap-4 border-b border-line/70 pb-2">
            <span>
              Matriz π, célula a célula
              <span className="block text-xs text-muted">maior diferença: {br(piMax, 4)} (arredondamento da 3ª casa)</span>
            </span>
            <Check ok={piMax <= 0.0015} />
          </li>
        )}
        {published.gaia_delta !== undefined && (
          <li className="flex justify-between gap-4 border-b border-line/70 pb-2">
            <span>
              δ do mapa GAIA
              <span className="block text-xs text-muted">
                publicado {br(published.gaia_delta * 100, 1)}% · calculado {br(result.gaia.delta * 100, 1)}%
              </span>
            </span>
            <Check ok={deltaOk} />
          </li>
        )}
        <li className="pt-1 text-xs text-muted">Fonte: {published.reference}</li>
      </ul>
    </div>
  );
}

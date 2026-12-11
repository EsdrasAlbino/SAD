import { br } from "@/lib/format";
import type { Result } from "@/lib/types";

export function PiMatrix({ result }: { result: Result }) {
  const { alternatives: alts, pi } = result;
  return (
    <div className="overflow-x-auto">
      <table className="text-sm tabular">
        <thead>
          <tr>
            <th className="px-2 py-1.5 text-left text-xs font-medium text-muted">a \ b</th>
            {alts.map((a) => (
              <th key={a} className="px-2 py-1.5 text-right text-xs font-medium text-muted">
                {a}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {alts.map((a, i) => (
            <tr key={a}>
              <th className="px-2 py-1.5 text-left text-xs font-medium">{a}</th>
              {alts.map((b, j) => (
                <td
                  key={b}
                  className="px-2 py-1.5 text-right"
                  style={i === j ? undefined : { background: `rgba(15,118,110,${(pi[i][j] * 0.55).toFixed(3)})` }}
                  title={i === j ? undefined : `${a} sobre ${b}: ${br(pi[i][j])}`}
                >
                  {i === j ? <span className="text-muted">-</span> : br(pi[i][j])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">
        Grau de preferência da linha sobre a coluna: π(a, b) = Σ wⱼ Pⱼ(a, b).
      </p>
    </div>
  );
}

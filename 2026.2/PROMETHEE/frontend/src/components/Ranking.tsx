import { br } from "@/lib/format";
import type { Result } from "@/lib/types";

export function Ranking({ result }: { result: Result }) {
  const max = Math.max(...result.ranking.map((r) => Math.abs(r.phi)), 1e-9);
  const best = result.ranking[0];
  return (
    <div>
      <p className="mb-4 text-base">
        1º lugar: <strong className="font-medium">{best.alternative}</strong> (φ ={" "}
        <span className="tabular">{br(best.phi, 3, true)}</span>)
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-2 pr-2 font-medium">#</th>
              <th className="py-2 pr-4 font-medium">Alternativa</th>
              <th className="py-2 pr-4 text-right font-medium" title="Média dos placares a favor">
                φ⁺
              </th>
              <th className="py-2 pr-4 text-right font-medium" title="Média dos placares contra">
                φ⁻
              </th>
              <th className="py-2 pr-4 text-right font-medium">φ</th>
              <th className="w-[38%] py-2 font-medium">
                <span className="sr-only">Gráfico do saldo</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {result.ranking.map((r) => {
              const w = (Math.abs(r.phi) / max) * 50;
              return (
                <tr key={r.alternative} className="border-b border-line/70 last:border-0">
                  <td className="py-2 pr-2 text-muted tabular">{r.position}º</td>
                  <td className="py-2 pr-4 font-medium">{r.alternative}</td>
                  <td className="py-2 pr-4 text-right tabular">{br(r.phi_plus)}</td>
                  <td className="py-2 pr-4 text-right tabular">{br(r.phi_minus)}</td>
                  <td className="py-2 pr-4 text-right font-medium tabular">{br(r.phi, 3, true)}</td>
                  <td className="py-2">
                    <div className="relative h-4" aria-hidden>
                      <div className="absolute inset-y-0 left-1/2 w-px bg-line" />
                      <div
                        className={`absolute inset-y-0.5 rounded-sm ${r.phi >= 0 ? "bg-accent" : "bg-neg"}`}
                        style={r.phi >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">
        φ⁺: fluxo de saída (força). φ⁻: fluxo de entrada (fraqueza). φ = φ⁺ - φ⁻, entre -1 e 1.
      </p>
    </div>
  );
}

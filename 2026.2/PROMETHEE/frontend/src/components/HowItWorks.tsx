import { PreferenceCurve } from "./PreferenceCurve";

// os 3 passos do método com números do exemplo do seminário
const DUELO = [
  { crit: "Gols por jogo", a: 0.75, b: 0.55, melhor: "a" },
  { crit: "Salário (R$ mil)", a: 380, b: 120, melhor: "b" },
  { crit: "Idade", a: 29, b: 26, melhor: "b" },
] as const;

const num = (v: number) => String(v).replace(".", ",");

function Step({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-md border border-line p-4">
      <p className="font-medium text-ink">{title}</p>
      <div className="my-4 flex flex-1 items-center">{children}</div>
      <p className="text-sm text-muted">{text}</p>
    </div>
  );
}

export function HowItWorks() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Step title="1. Compara de dois em dois" text="Em cada critério, vê quem foi melhor (em destaque).">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th className="pb-1 text-left font-medium">A</th>
              <th />
              <th className="pb-1 text-right font-medium">B</th>
            </tr>
          </thead>
          <tbody>
            {DUELO.map((d) => (
              <tr key={d.crit}>
                <td className={`py-1 tabular ${d.melhor === "a" ? "font-semibold text-link" : "text-muted"}`}>{num(d.a)}</td>
                <td className="py-1 text-center text-xs text-muted">{d.crit}</td>
                <td className={`py-1 text-right tabular ${d.melhor === "b" ? "font-semibold text-link" : "text-muted"}`}>
                  {num(d.b)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Step>

      <Step title="2. Diferença vira nota" text="Diferença pequena vale pouco; grande vale 1 (preferência total).">
        <div className="w-full rounded-sm bg-canvas px-2 pt-2">
          <PreferenceCurve fn={5} q={0.5} p={3} s={null} maxDiff={4} />
        </div>
      </Step>

      <Step title="3. Força menos fraqueza" text="Maior saldo φ, melhor posição no ranking.">
        <div className="w-full space-y-2 text-sm">
          {(
            [
              ["φ⁺ força", 0.51, "bg-accent"],
              ["φ⁻ fraqueza", 0.03, "bg-neg"],
            ] as const
          ).map(([label, v, cor]) => (
            <div key={label} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2">
              <span className="text-xs text-muted">{label}</span>
              <div className="h-2.5 bg-canvas">
                <div className={`h-2.5 ${cor}`} style={{ width: `${v * 100}%` }} />
              </div>
              <span className="text-right text-xs tabular">{num(v)}</span>
            </div>
          ))}
          <p className="pt-1 text-ink">
            Saldo do C: φ = <strong>+0,48</strong>
          </p>
        </div>
      </Step>
    </div>
  );
}

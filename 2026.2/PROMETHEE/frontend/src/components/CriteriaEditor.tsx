"use client";

import { br } from "@/lib/format";
import { explain, fmtInput, FUNCTIONS, parseNumber } from "@/lib/promethee";
import type { CriterionDraft, Draft } from "@/lib/types";
import { PreferenceCurve } from "./PreferenceCurve";
import { Field, inputClass } from "./ui";

// uma cor por critério (barra de pesos)
export const CRIT_COLORS = ["#5b8def", "#4fb3a0", "#e07a5f", "#b46ddb", "#c9a227", "#d46a9a", "#7fb3d5", "#9aa5b8"];

const PARAM_HELP = {
  q: { label: "q", hint: "até aqui tanto faz" },
  p: { label: "p", hint: "daqui em diante, preferência total" },
  s: { label: "s", hint: "meio-termo da curva" },
} as const;

export function CriteriaEditor({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  const weights = draft.criteria.map((c) => Math.max(parseNumber(c.weight) ?? 0, 0));
  const total = weights.reduce((a, b) => a + b, 0);
  const share = (j: number) => (total > 0 ? weights[j] / total : 0);
  const color = (j: number) => CRIT_COLORS[j % CRIT_COLORS.length];

  const update = (j: number, patch: Partial<CriterionDraft>) =>
    onChange({ ...draft, criteria: draft.criteria.map((c, k) => (k === j ? { ...c, ...patch } : c)) });

  const spread = (j: number) => {
    const col = draft.matrix.map((row) => parseNumber(row[j] ?? "")).filter((v): v is number => v !== null);
    return col.length ? Math.max(...col) - Math.min(...col) : 0;
  };

  const equalize = () => onChange({ ...draft, criteria: draft.criteria.map((c) => ({ ...c, weight: "1" })) });

  return (
    <div className="space-y-8">
      <div>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="font-semibold text-ink">O que importa mais?</h3>
            <p className="text-sm text-muted">Arraste para dar mais ou menos peso. A barra mostra a fatia de cada critério.</p>
          </div>
          <button type="button" onClick={equalize} className="text-sm font-medium text-link hover:underline">
            Deixar todos iguais
          </button>
        </div>

        <div className="mb-5 flex h-3 overflow-hidden rounded-sm bg-canvas" aria-hidden>
          {draft.criteria.map((c, j) =>
            share(j) > 0 ? (
              <div key={j} style={{ width: `${share(j) * 100}%`, background: color(j) }} title={c.name} />
            ) : null,
          )}
        </div>

        <ul className="divide-y divide-line rounded-md border border-line">
          {draft.criteria.map((c, j) => {
            const max = Math.max(10, weights[j]);
            return (
              <li key={j} className="grid items-center gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1.3fr)_auto_minmax(0,1.6fr)_4rem]">
                <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-ink">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: color(j) }} />
                  <span className="truncate">{c.name || "Sem nome"}</span>
                </span>

                <div className="inline-flex rounded-md border border-line p-0.5 text-xs" role="group" aria-label={`Sentido de ${c.name}`}>
                  {(["max", "min"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={c.sense === s}
                      onClick={() => update(j, { sense: s })}
                      className={`rounded px-2.5 py-1 transition-colors ${
                        c.sense === s ? "bg-accent text-white" : "text-muted hover:text-ink"
                      }`}
                    >
                      {s === "max" ? "Maior é melhor" : "Menor é melhor"}
                    </button>
                  ))}
                </div>

                <input
                  type="range"
                  min={0}
                  max={max}
                  step={0.5}
                  value={weights[j]}
                  onChange={(e) => update(j, { weight: fmtInput(Number(e.target.value)) })}
                  aria-label={`Peso de ${c.name}`}
                  className="w-full"
                  style={{ accentColor: color(j) }}
                />

                <span className="text-right text-sm font-semibold tabular text-ink">{br(share(j) * 100, 0)}%</span>
              </li>
            );
          })}
        </ul>
      </div>

      <details className="rounded-md border border-line">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-ink">
          Ajuste fino: quando uma diferença começa a contar
          <span className="ml-2 font-normal text-muted">(função de preferência do PROMETHEE)</span>
        </summary>
        <div className="grid gap-4 border-t border-line p-4 md:grid-cols-2 xl:grid-cols-3">
          {draft.criteria.map((c, j) => {
            const fn = FUNCTIONS[c.fn_type];
            const range = spread(j);
            return (
              <div key={j} className="rounded-md border border-line p-4">
                <p className="mb-3 flex items-center gap-2 truncate text-sm font-semibold">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: color(j) }} />
                  {c.name || "Sem nome"}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <Field label="Função">
                      <select
                        value={c.fn_type}
                        onChange={(e) => update(j, { fn_type: Number(e.target.value) })}
                        className={inputClass}
                      >
                        {Object.entries(FUNCTIONS).map(([k, f]) => (
                          <option key={k} value={k}>
                            {f.short}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  {fn.params.map((key) => (
                    <Field key={key} label={PARAM_HELP[key].label} hint={PARAM_HELP[key].hint}>
                      <input
                        inputMode="decimal"
                        value={c[key]}
                        onChange={(e) => update(j, { [key]: e.target.value })}
                        className={inputClass}
                        placeholder="0"
                      />
                    </Field>
                  ))}
                </div>
                <div className="mt-3 rounded-md bg-canvas px-2 pt-2">
                  <PreferenceCurve
                    fn={c.fn_type}
                    q={parseNumber(c.q)}
                    p={parseNumber(c.p)}
                    s={parseNumber(c.s)}
                    maxDiff={range}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">{explain(c)}</p>
              </div>
            );
          })}
        </div>
      </details>
    </div>
  );
}

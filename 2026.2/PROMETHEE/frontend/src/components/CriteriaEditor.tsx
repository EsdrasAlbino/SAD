"use client";

import { br } from "@/lib/format";
import { explain, FUNCTIONS, parseNumber } from "@/lib/promethee";
import type { CriterionDraft, Draft } from "@/lib/types";
import { PreferenceCurve } from "./PreferenceCurve";
import { Field, inputClass } from "./ui";

const PARAM_HELP = {
  q: { label: "q", hint: "até aqui tanto faz" },
  p: { label: "p", hint: "daqui em diante, preferência total" },
  s: { label: "s", hint: "meio-termo da curva" },
} as const;

export function CriteriaEditor({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  const weights = draft.criteria.map((c) => Math.max(parseNumber(c.weight) ?? 0, 0));
  const total = weights.reduce((a, b) => a + b, 0);

  const update = (j: number, patch: Partial<CriterionDraft>) =>
    onChange({ ...draft, criteria: draft.criteria.map((c, k) => (k === j ? { ...c, ...patch } : c)) });

  const spread = (j: number) => {
    const col = draft.matrix.map((row) => parseNumber(row[j] ?? "")).filter((v): v is number => v !== null);
    return col.length ? Math.max(...col) - Math.min(...col) : 0;
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {draft.criteria.map((c, j) => {
        const fn = FUNCTIONS[c.fn_type];
        const range = spread(j);
        return (
          <div key={j} className="rounded-lg border border-line p-4">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h3 className="truncate text-sm font-semibold">
                <span className="mr-1.5 font-normal text-muted tabular">f{j + 1}</span>
                {c.name || "Sem nome"}
              </h3>
              <span className="shrink-0 text-xs text-muted tabular">
                {total > 0 ? `${br((weights[j] / total) * 100, 1)}% do peso` : "-"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Peso">
                <input
                  inputMode="decimal"
                  value={c.weight}
                  onChange={(e) => update(j, { weight: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Sentido">
                <select
                  value={c.sense}
                  onChange={(e) => update(j, { sense: e.target.value as "max" | "min" })}
                  className={inputClass}
                >
                  <option value="max">Maior é melhor</option>
                  <option value="min">Menor é melhor</option>
                </select>
              </Field>
              <div className="col-span-2">
                <Field label="Função de preferência">
                  <select
                    value={c.fn_type}
                    onChange={(e) => update(j, { fn_type: Number(e.target.value) })}
                    className={inputClass}
                  >
                    {Object.entries(FUNCTIONS).map(([k, f]) => (
                      <option key={k} value={k}>
                        {f.short}
                        {f.params.length ? ` (pede ${f.params.join(" e ")})` : " (não pede nada)"}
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
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {explain(c)}
              {range > 0 && (
                <>
                  {" "}
                  Maior diferença nos dados: <span className="tabular text-ink">{br(range, range < 10 ? 2 : 0)}</span>.
                </>
              )}
            </p>
          </div>
        );
      })}
    </div>
  );
}

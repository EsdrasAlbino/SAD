"use client";

import type { Draft } from "@/lib/types";
import { inputClass } from "./ui";

export function DataEditor({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  const setCell = (i: number, j: number, value: string) => {
    const matrix = draft.matrix.map((row) => [...row]);
    matrix[i][j] = value;
    onChange({ ...draft, matrix });
  };

  const setAlt = (i: number, value: string) => {
    const alternatives = [...draft.alternatives];
    alternatives[i] = value;
    onChange({ ...draft, alternatives });
  };

  const setCritName = (j: number, value: string) => {
    const criteria = draft.criteria.map((c, k) => (k === j ? { ...c, name: value } : c));
    onChange({ ...draft, criteria });
  };

  const addAlt = () =>
    onChange({
      ...draft,
      alternatives: [...draft.alternatives, `Opção ${draft.alternatives.length + 1}`],
      matrix: [...draft.matrix, draft.criteria.map(() => "")],
    });

  const removeAlt = (i: number) =>
    onChange({
      ...draft,
      alternatives: draft.alternatives.filter((_, k) => k !== i),
      matrix: draft.matrix.filter((_, k) => k !== i),
    });

  const addCrit = () =>
    onChange({
      ...draft,
      criteria: [
        ...draft.criteria,
        { name: `Critério ${draft.criteria.length + 1}`, weight: "1", sense: "max", fn_type: 1, q: "", p: "", s: "" },
      ],
      matrix: draft.matrix.map((row) => [...row, ""]),
    });

  const removeCrit = (j: number) =>
    onChange({
      ...draft,
      criteria: draft.criteria.filter((_, k) => k !== j),
      matrix: draft.matrix.map((row) => row.filter((_, k) => k !== j)),
    });

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-canvas">
            <tr>
              <th className="w-44 min-w-36 px-3 py-2 text-left text-xs font-medium text-muted">Alternativa</th>
              {draft.criteria.map((c, j) => (
                <th key={j} className="min-w-32 border-l border-line px-2 py-2 text-left align-bottom">
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-medium text-muted tabular">f{j + 1}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        c.sense === "max" ? "bg-accent-soft text-link" : "bg-neg-soft text-neg"
                      }`}
                      title={c.sense === "max" ? "Maior é melhor" : "Menor é melhor"}
                    >
                      {c.sense === "max" ? "maior ↑" : "menor ↓"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeCrit(j)}
                      disabled={draft.criteria.length <= 1}
                      className="ml-auto rounded px-1 text-muted hover:bg-panel hover:text-red-400 disabled:invisible"
                      aria-label={`Remover critério ${c.name}`}
                      title="Remover critério"
                    >
                      ×
                    </button>
                  </div>
                  <input
                    value={c.name}
                    onChange={(e) => setCritName(j, e.target.value)}
                    className={`${inputClass} mt-1 h-8 font-medium`}
                    aria-label={`Nome do critério ${j + 1}`}
                  />
                </th>
              ))}
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {draft.alternatives.map((alt, i) => (
              <tr key={i} className="border-t border-line">
                <td className="px-2 py-1.5">
                  <input
                    value={alt}
                    onChange={(e) => setAlt(i, e.target.value)}
                    className={`${inputClass} h-8 font-medium`}
                    aria-label={`Nome da alternativa ${i + 1}`}
                  />
                </td>
                {draft.criteria.map((c, j) => (
                  <td key={j} className="border-l border-line px-2 py-1.5">
                    <input
                      inputMode="decimal"
                      value={draft.matrix[i]?.[j] ?? ""}
                      onChange={(e) => setCell(i, j, e.target.value)}
                      className={`${inputClass} tabular h-8 text-right`}
                      aria-label={`${alt} em ${c.name}`}
                      placeholder="-"
                    />
                  </td>
                ))}
                <td className="px-1 text-center">
                  <button
                    type="button"
                    onClick={() => removeAlt(i)}
                    disabled={draft.alternatives.length <= 2}
                    className="rounded px-1.5 text-muted hover:bg-raised hover:text-red-400 disabled:invisible"
                    aria-label={`Remover alternativa ${alt}`}
                    title="Remover alternativa"
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={addAlt} className="text-sm font-medium text-link hover:underline">
          + Alternativa
        </button>
        <span className="text-line">|</span>
        <button type="button" onClick={addCrit} className="text-sm font-medium text-link hover:underline">
          + Critério
        </button>
        <span className="ml-auto text-xs text-muted">Aceita vírgula ou ponto como decimal.</span>
      </div>
    </div>
  );
}

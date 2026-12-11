import type { Criterion, CriterionDraft, Draft, Problem } from "./types";

export const FUNCTIONS: Record<number, { name: string; short: string; params: ("q" | "p" | "s")[] }> = {
  1: { name: "Usual", short: "I · Usual", params: [] },
  2: { name: "Forma em U", short: "II · Forma em U", params: ["q"] },
  3: { name: "Forma em V", short: "III · Forma em V", params: ["p"] },
  4: { name: "Nível", short: "IV · Nível", params: ["q", "p"] },
  5: { name: "V com indiferença", short: "V · V com indiferença", params: ["q", "p"] },
  6: { name: "Gaussiano", short: "VI · Gaussiano", params: ["s"] },
};

// mesma fórmula do backend, usada para desenhar a curva
export function preference(d: number, fn: number, q = 0, p = 0, s = 1): number {
  if (d <= 0) return 0;
  switch (fn) {
    case 1:
      return 1;
    case 2:
      return d > q ? 1 : 0;
    case 3:
      return p > 0 ? Math.min(d / p, 1) : 1;
    case 4:
      return d <= q ? 0 : d <= p ? 0.5 : 1;
    case 5:
      return d <= q ? 0 : d <= p ? (p > q ? (d - q) / (p - q) : 1) : 1;
    case 6:
      return s > 0 ? 1 - Math.exp(-(d * d) / (2 * s * s)) : 1;
    default:
      return 0;
  }
}

// texto de ajuda de cada função
export function explain(c: CriterionDraft): string {
  const q = c.q.trim() || "q";
  const p = c.p.trim() || "p";
  const s = c.s.trim() || "s";
  switch (c.fn_type) {
    case 1:
      return "Qualquer diferença já conta como preferência total.";
    case 2:
      return `Diferenças de até ${q} não importam; acima disso, preferência total.`;
    case 3:
      return `A preferência cresce em linha reta e chega ao máximo numa diferença de ${p}.`;
    case 4:
      return `Até ${q} não importa; entre ${q} e ${p} vale meia preferência; acima de ${p}, preferência total.`;
    case 5:
      return `Até ${q} não importa; a preferência cresce de ${q} a ${p} e é total acima de ${p}.`;
    case 6:
      return `Curva suave, sem saltos: uma diferença de ${s} já dá cerca de 39% de preferência.`;
    default:
      return "";
  }
}

export function parseNumber(text: string): number | null {
  const t = text.trim().replace(/\s/g, "");
  if (!t) return null;
  const normalized = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

export function fmtInput(n: number | null | undefined): string {
  if (n === null || n === undefined) return "";
  return String(n).replace(".", ",");
}

export function toDraft(problem: Problem): Draft {
  return {
    title: problem.title ?? "",
    alternatives: [...problem.alternatives],
    criteria: problem.criteria.map((c) => ({
      name: c.name,
      weight: fmtInput(c.weight),
      sense: c.sense,
      fn_type: c.fn_type,
      q: fmtInput(c.q),
      p: fmtInput(c.p),
      s: fmtInput(c.s),
    })),
    matrix: problem.matrix.map((row) => row.map((v) => fmtInput(v))),
  };
}

export type DraftCheck = { ok: true; problem: Problem } | { ok: false; error: string };

// valida os dados antes de mandar para a API
export function fromDraft(d: Draft): DraftCheck {
  const alts = d.alternatives.map((a) => a.trim());
  if (alts.length < 2) return { ok: false, error: "Adicione pelo menos 2 alternativas." };
  if (alts.some((a) => !a)) return { ok: false, error: "Dê um nome a todas as alternativas." };
  if (new Set(alts).size !== alts.length) return { ok: false, error: "Há alternativas com o mesmo nome." };
  if (d.criteria.length < 1) return { ok: false, error: "Adicione pelo menos 1 critério." };

  const criteria: Criterion[] = [];
  for (const c of d.criteria) {
    const name = c.name.trim();
    if (!name) return { ok: false, error: "Dê um nome a todos os critérios." };
    const weight = parseNumber(c.weight);
    if (weight === null || weight < 0) return { ok: false, error: `Peso inválido em “${name}”.` };
    const crit: Criterion = { name, weight, sense: c.sense, fn_type: c.fn_type, q: null, p: null, s: null };
    for (const key of FUNCTIONS[c.fn_type].params) {
      const v = parseNumber(c[key]);
      if (v === null || v < 0) {
        return { ok: false, error: `Em “${name}”, preencha ${key} com um número maior ou igual a 0.` };
      }
      crit[key] = v;
    }
    if ((c.fn_type === 4 || c.fn_type === 5) && (crit.q ?? 0) > (crit.p ?? 0)) {
      return { ok: false, error: `Em “${name}”, q (indiferença) não pode ser maior que p (preferência).` };
    }
    if (c.fn_type === 5 && crit.q === crit.p) {
      return { ok: false, error: `Em “${name}”, p precisa ser maior que q.` };
    }
    if (c.fn_type === 3 && crit.p === 0) return { ok: false, error: `Em “${name}”, p precisa ser maior que 0.` };
    if (c.fn_type === 6 && crit.s === 0) return { ok: false, error: `Em “${name}”, s precisa ser maior que 0.` };
    criteria.push(crit);
  }
  if (criteria.every((c) => c.weight === 0)) {
    return { ok: false, error: "Pelo menos um critério precisa ter peso maior que 0." };
  }

  const matrix: number[][] = [];
  for (let i = 0; i < alts.length; i++) {
    const row: number[] = [];
    for (let j = 0; j < criteria.length; j++) {
      const v = parseNumber(d.matrix[i]?.[j] ?? "");
      if (v === null) {
        return { ok: false, error: `Falta o valor de “${alts[i]}” em “${criteria[j].name}”.` };
      }
      row.push(v);
    }
    matrix.push(row);
  }
  return { ok: true, problem: { title: d.title.trim() || null, alternatives: alts, criteria, matrix } };
}

export function emptyDraft(): Draft {
  return {
    title: "Meu problema de decisão",
    alternatives: ["Opção 1", "Opção 2", "Opção 3"],
    criteria: [
      { name: "Custo", weight: "1", sense: "min", fn_type: 5, q: "", p: "", s: "" },
      { name: "Qualidade", weight: "1", sense: "max", fn_type: 3, q: "", p: "", s: "" },
    ],
    matrix: [
      ["", ""],
      ["", ""],
      ["", ""],
    ],
  };
}

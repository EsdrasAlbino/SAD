import type { Example, ExampleSummary, Problem, Result } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {}

async function request(path: string, init?: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError("Não foi possível falar com o servidor. Confira a conexão e tente de novo.");
  }
  if (!res.ok) {
    let detail = `Erro ${res.status} no servidor.`;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") detail = body.detail;
      else if (Array.isArray(body.detail) && body.detail[0]?.msg) {
        const loc = (body.detail[0].loc ?? []).filter((x: unknown) => x !== "body").join(" › ");
        detail = `Dado inválido (${loc}): ${body.detail[0].msg}`;
      }
    } catch {
      /* corpo sem JSON */
    }
    throw new ApiError(detail);
  }
  return res;
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export async function health(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/health`, { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function listExamples(): Promise<ExampleSummary[]> {
  return (await request("/api/examples")).json();
}

export async function getExample(id: string): Promise<Example> {
  return (await request(`/api/examples/${encodeURIComponent(id)}`)).json();
}

export async function solve(problem: Problem, signal?: AbortSignal): Promise<Result> {
  return (await request("/api/solve", { ...json(problem), signal })).json();
}

export async function importCsv(file: File): Promise<Problem> {
  const form = new FormData();
  form.append("file", file);
  return (await request("/api/import/csv", { method: "POST", body: form })).json();
}

export type ExportKind = "csv" | "pdf" | "problem-csv";

export async function exportFile(kind: ExportKind, problem: Problem): Promise<void> {
  const res = await request(`/api/export/${kind}`, json(problem));
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] ?? (kind === "pdf" ? "relatorio_promethee.pdf" : "promethee.csv");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

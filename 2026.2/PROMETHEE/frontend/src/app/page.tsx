"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CriteriaEditor } from "@/components/CriteriaEditor";
import { DataEditor } from "@/components/DataEditor";
import { GaiaPlot } from "@/components/GaiaPlot";
import { PiMatrix } from "@/components/PiMatrix";
import { PrometheeIGraph } from "@/components/PrometheeIGraph";
import { Ranking } from "@/components/Ranking";
import { Replication } from "@/components/Replication";
import { Sensitivity } from "@/components/Sensitivity";
import { Button, Field, inputClass, Notice, Section } from "@/components/ui";
import * as api from "@/lib/api";
import { emptyDraft, fmtInput, fromDraft, toDraft } from "@/lib/promethee";
import type { Draft, ExampleSummary, Problem, Published, Result } from "@/lib/types";

type ServerState = "checking" | "waking" | "ready" | "down";

const NAV = [
  ["dados", "Dados"],
  ["criterios", "Critérios"],
  ["resultado", "Ranking"],
  ["promethee-i", "PROMETHEE I"],
  ["gaia", "GAIA"],
  ["sensibilidade", "Sensibilidade"],
  ["exportar", "Exportar"],
] as const;

export default function Home() {
  const [server, setServer] = useState<ServerState>("checking");
  const [examples, setExamples] = useState<ExampleSummary[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [loaded, setLoaded] = useState<{ json: string; published: Published | null } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const touched = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const loadExample = useCallback(async (id: string) => {
    setApiError(null);
    try {
      const ex = await api.getExample(id);
      const d = toDraft({ ...ex, title: ex.title });
      setDraft(d);
      setLoaded({ json: JSON.stringify(d), published: ex.published ?? null });
    } catch (e) {
      setApiError((e as Error).message);
    }
  }, []);

  // espera a API responder (no plano grátis do Render ela demora para iniciar)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const slow = setTimeout(() => !cancelled && setServer("waking"), 1500);
      const started = Date.now();
      while (!cancelled && Date.now() - started < 120_000) {
        if (await api.health()) {
          clearTimeout(slow);
          setServer("ready");
          try {
            setExamples(await api.listExamples());
          } catch {
            /* lista é opcional */
          }
          if (!touched.current) await loadExample("atacantes");
          return;
        }
        await new Promise((r) => setTimeout(r, 3000));
      }
      clearTimeout(slow);
      if (!cancelled) setServer("down");
    })();
    return () => {
      cancelled = true;
    };
  }, [loadExample]);

  // recalcula quando os dados mudam (com debounce)
  useEffect(() => {
    if (server !== "ready") return;
    const check = fromDraft(draft);
    if (!check.ok) {
      setInputError(check.error);
      return;
    }
    setInputError(null);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await api.solve(check.problem, ctrl.signal);
        setResult(res);
        setProblem(check.problem);
        setApiError(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError" && !ctrl.signal.aborted) setApiError((e as Error).message);
      }
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [draft, server]);

  const edit = (d: Draft) => {
    touched.current = true;
    setDraft(d);
  };

  const onImport = async (file: File) => {
    setBusy("import");
    setApiError(null);
    try {
      const p = await api.importCsv(file);
      touched.current = true;
      setDraft(toDraft(p));
      setLoaded(null);
      document.getElementById("dados")?.scrollIntoView();
    } catch (e) {
      setApiError(`Não deu para importar o CSV: ${(e as Error).message}`);
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const onExport = async (kind: api.ExportKind) => {
    if (!problem) return;
    setBusy(kind);
    try {
      await api.exportFile(kind, problem);
    } catch (e) {
      setApiError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const applyWeights = (w: number[]) =>
    edit({
      ...draft,
      criteria: draft.criteria.map((c, j) => ({ ...c, weight: fmtInput(Math.round(w[j] * 10000) / 10000) })),
    });

  const published = loaded && loaded.json === JSON.stringify(draft) ? loaded.published : null;
  const stale = !!inputError && !!result;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-6">
          <a href="#" className="shrink-0 text-sm font-medium">
            PROMETHEE <span className="font-normal text-muted">· SAD 2026.2</span>
          </a>
          <nav className="flex gap-1 overflow-x-auto text-sm" aria-label="Seções">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-md px-2.5 py-1 text-muted hover:bg-canvas hover:text-ink">
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-medium">PROMETHEE I e II</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Ordenação de alternativas pelo método PROMETHEE (Brans, Vincke e Mareschal, 1986). Preencha a tabela,
            configure os critérios e o resultado é recalculado a cada alteração.
          </p>
        </div>

        {server === "waking" && (
          <Notice>Conectando ao servidor. O backend fica hospedado no plano gratuito do Render e pode levar até 1 minuto para iniciar.</Notice>
        )}
        {server === "down" && (
          <Notice tone="error">
            Não foi possível conectar ao servidor. Tente recarregar a página.
          </Notice>
        )}
        {apiError && <Notice tone="error">{apiError}</Notice>}

        <Section
          id="dados"
          title="1. Dados"
          lead="Uma linha por alternativa e uma coluna por critério. Dá para carregar um dos exemplos ou importar um CSV."
          actions={
            <>
              {examples.map((ex) => (
                <Button key={ex.id} onClick={() => loadExample(ex.id)} disabled={server !== "ready"}>
                  {ex.id === "usinas_1986" ? "Exemplo: usinas (1986)" : ex.id === "atacantes" ? "Exemplo: atacantes" : ex.title}
                </Button>
              ))}
              <Button onClick={() => fileInput.current?.click()} disabled={server !== "ready" || busy === "import"}>
                {busy === "import" ? "Importando..." : "Importar CSV"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  touched.current = true;
                  setDraft(emptyDraft());
                  setLoaded(null);
                }}
              >
                Limpar
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])}
              />
            </>
          }
        >
          <div className="mb-4 max-w-md">
            <Field label="Nome do problema">
              <input value={draft.title} onChange={(e) => edit({ ...draft, title: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <DataEditor draft={draft} onChange={edit} />
          <details className="mt-4 text-sm text-muted">
            <summary className="cursor-pointer font-medium text-ink">Formato do CSV</summary>
            <p className="mt-2">
              Primeira coluna com o rótulo da linha e uma coluna por critério. Linhas <code>peso</code>,{" "}
              <code>sentido</code> (max ou min), <code>funcao</code> (1 a 6), <code>q</code>, <code>p</code> e{" "}
              <code>s</code>, depois uma linha por alternativa. Também aceita ponto e vírgula como separador.
            </p>
            <pre className="mt-2 overflow-x-auto rounded-md bg-canvas p-3 text-xs text-ink">{`alternativa,Gols por jogo,Salário
peso,1,1
sentido,max,min
funcao,3,5
q,,50
p,0.3,300
s,,
A,0.75,380
B,0.55,120`}</pre>
            <button
              type="button"
              className="mt-2 font-medium text-accent hover:underline disabled:opacity-50"
              onClick={() => onExport("problem-csv")}
              disabled={!problem}
            >
              Baixar a tabela atual em CSV
            </button>
          </details>
        </Section>

        <Section
          id="criterios"
          title="2. Critérios"
          lead="Peso, sentido e função de preferência de cada critério. O gráfico mostra P(d), a preferência (0 a 1) dada a uma diferença d."
        >
          <CriteriaEditor draft={draft} onChange={edit} />
        </Section>

        {inputError && <Notice tone="warn">{inputError}</Notice>}

        <div className={stale ? "pointer-events-none opacity-50 transition-opacity" : "transition-opacity"} aria-busy={stale}>
          {result ? (
            <div className="space-y-6">
              <Section id="resultado" title="3. Ranking (PROMETHEE II)">
                <Ranking result={result} />
              </Section>

              {published && (
                <Section
                  id="replicacao"
                  title="Comparação com os valores publicados"
                  lead="Valores de referência do exemplo e valores calculados pelo sistema."
                >
                  <Replication published={published} result={result} />
                </Section>
              )}

              <Section
                id="promethee-i"
                title="4. Ranking parcial (PROMETHEE I)"
                lead="a supera b quando φ⁺(a) ≥ φ⁺(b) e φ⁻(a) ≤ φ⁻(b). A seta vai de a para b."
              >
                <PrometheeIGraph result={result} />
              </Section>

              <Section id="placares" title="Matriz de preferência π(a, b)">
                <PiMatrix result={result} />
              </Section>

              <Section
                id="gaia"
                title="5. Plano GAIA"
                lead="Projeção (PCA) dos fluxos unicritério nos dois primeiros componentes principais."
              >
                <GaiaPlot result={result} />
              </Section>

              <Section
                id="sensibilidade"
                title="6. Análise de sensibilidade"
                lead="Testa outros pesos e mostra em que faixa cada peso pode variar sem mudar o resultado."
              >
                <Sensitivity key={result.weights.join()} result={result} onApply={applyWeights} />
              </Section>

              <Section id="exportar" title="Exportar">
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" onClick={() => onExport("pdf")} disabled={!!busy || stale}>
                    {busy === "pdf" ? "Gerando PDF..." : "Relatório em PDF"}
                  </Button>
                  <Button onClick={() => onExport("csv")} disabled={!!busy || stale}>
                    {busy === "csv" ? "Gerando..." : "Resultado em CSV"}
                  </Button>
                  <Button onClick={() => onExport("problem-csv")} disabled={!!busy || stale}>
                    Dados do problema em CSV
                  </Button>
                </div>
              </Section>
            </div>
          ) : (
            server === "ready" &&
            !inputError && <p className="py-10 text-center text-sm text-muted">Calculando...</p>
          )}
        </div>
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto max-w-6xl space-y-1 px-4 py-6 text-xs text-muted sm:px-6">
          <p>
            Sistemas de Apoio à Decisão · CIn-UFPE · Prof. Adiel Filho · Daniel Ramos, Felipe Leite, Matheus Henrique e
            Matheus Stepple.
          </p>
          <p>
            Método: Brans, Vincke &amp; Mareschal,{" "}
            <a
              className="underline hover:text-ink"
              href="https://doi.org/10.1016/0377-2217(86)90044-5"
              target="_blank"
              rel="noreferrer"
            >
              How to select and how to rank projects: the PROMETHEE method
            </a>{" "}
            (EJOR, 1986).
          </p>
        </div>
      </footer>
    </div>
  );
}

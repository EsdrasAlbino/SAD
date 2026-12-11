"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CriteriaEditor } from "@/components/CriteriaEditor";
import { DataEditor } from "@/components/DataEditor";
import { GaiaPlot } from "@/components/GaiaPlot";
import { PiMatrix } from "@/components/PiMatrix";
import { PrometheeIGraph } from "@/components/PrometheeIGraph";
import { Ranking } from "@/components/Ranking";
import { Replication } from "@/components/Replication";
import { Sensitivity } from "@/components/Sensitivity";
import { Article } from "@/components/Article";
import { Champion } from "@/components/Champion";
import { Landing, LANDING_SECTIONS } from "@/components/Landing";
import { Button, Field, inputClass, Notice, Section } from "@/components/ui";
import * as api from "@/lib/api";
import { PRESETS } from "@/lib/presets";
import { emptyDraft, fmtInput, fromDraft, toDraft } from "@/lib/promethee";
import type { Draft, ExampleSummary, Problem, Published, Result } from "@/lib/types";

type ServerState = "checking" | "waking" | "ready" | "down";

// cada tela tem um endereço (#alternativas, #resultado...), assim o "voltar" do navegador funciona
const MENU = [
  ["inicio", "Início"],
  ["alternativas", "1. Alternativas"],
  ["criterios", "2. Critérios"],
  ["resultado", "3. Resultado"],
  ["artigo", "Exemplo do artigo"],
] as const;

type Stage = (typeof MENU)[number][0];

const isStage = (h: string): h is Stage => MENU.some(([id]) => id === h);
const onHashChange = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const readHash = () => window.location.hash.slice(1);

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
  const hash = useSyncExternalStore(onHashChange, readHash, () => "");
  const stage: Stage = isStage(hash) ? hash : "inicio";
  const touched = useRef(false);
  // seção do início para onde rolar depois de voltar da página do artigo
  const pendingSection = useRef<string | null>(null);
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

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (stage === "inicio" && pendingSection.current) {
      const id = pendingSection.current;
      pendingSection.current = null;
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    }
  }, [stage]);

  const go = (next: Stage) => {
    window.location.hash = next;
  };

  // exemplos da API (atacantes, usinas) ou feitos aqui no front (notebook, apartamento)
  const openExample = async (id: string, next: Stage) => {
    touched.current = true;
    const preset = PRESETS.find((p) => p.id === id);
    if (preset) {
      setDraft(toDraft(preset.problem));
      setLoaded(null);
    } else {
      await loadExample(id);
    }
    go(next);
  };

  const navClass = (active: boolean) =>
    `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-link ${
      active ? "bg-accent-soft font-medium text-link" : "text-muted hover:bg-raised hover:text-ink"
    }`;

  // o início e o exemplo do artigo usam o mesmo menu; as telas da ferramenta mostram os passos
  const landingNav = stage === "inicio" || stage === "artigo";

  const header = (
    <header className="sticky top-0 z-10 border-b border-line bg-panel">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2 sm:px-6">
        <a href="#inicio" className="py-1.5 text-sm font-semibold text-ink">
          PROMETHEE <span className="font-normal text-muted">· SAD CIn/UFPE</span>
        </a>
        <nav aria-label="Menu" className="-mx-1 flex flex-1 flex-wrap items-center">
          {landingNav
            ? LANDING_SECTIONS.map(([id, label]) => (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-current={stage === "artigo" && id === "sec-artigo" ? "page" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    if (stage === "inicio") {
                      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
                    } else {
                      pendingSection.current = id;
                      go("inicio");
                    }
                  }}
                  className={navClass(stage === "artigo" && id === "sec-artigo")}
                >
                  {label}
                </a>
              ))
            : MENU.map(([id, label]) => (
                <a key={id} href={`#${id}`} aria-current={stage === id ? "page" : undefined} className={navClass(stage === id)}>
                  {label}
                </a>
              ))}
          {landingNav && (
            <button
              type="button"
              onClick={() => go("alternativas")}
              className="ml-auto rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              Começar
            </button>
          )}
        </nav>
      </div>
    </header>
  );

  const notices = (
    <>
      {server === "waking" && (
        <Notice>Conectando ao servidor. Ele fica no plano gratuito do Render e pode levar até 1 minuto para acordar.</Notice>
      )}
      {server === "down" && <Notice tone="error">Não foi possível conectar ao servidor. Tente recarregar a página.</Notice>}
      {apiError && <Notice tone="error">{apiError}</Notice>}
    </>
  );

  const stepNav = (back: Stage, backLabel: string, next?: Stage, nextLabel?: string) => (
    <div className="flex flex-wrap justify-between gap-3">
      <Button onClick={() => go(back)}>{backLabel}</Button>
      {next && (
        <Button variant="primary" onClick={() => go(next)}>
          {nextLabel}
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col">
      {header}

      {stage === "inicio" && (
        <Landing
          onStart={() => go("alternativas")}
          onArticle={() => go("artigo")}
          onTopic={(id) => openExample(id, "alternativas")}
        />
      )}

      <main className={`mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 ${stage === "inicio" ? "hidden" : ""}`}>
        {notices}

        {stage === "artigo" && (
          <Article onOpen={() => openExample("usinas_1986", "resultado")} onBack={() => go("inicio")} />
        )}

        {stage === "alternativas" && (
          <>
            <Section
              id="tabela"
              num={1}
              title="Alternativas"
              lead="Cada linha é uma opção, cada coluna um critério. Use um exemplo ou monte a sua do zero."
              actions={
                <>
                  {examples.map((ex) => (
                    <Button key={ex.id} onClick={() => openExample(ex.id, "alternativas")} disabled={server !== "ready"}>
                      {ex.id === "usinas_1986" ? "Usinas (1986)" : ex.id === "atacantes" ? "Atacantes" : ex.title}
                    </Button>
                  ))}
                  {PRESETS.map((p) => (
                    <Button key={p.id} onClick={() => openExample(p.id, "alternativas")} disabled={server !== "ready"}>
                      {p.label}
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
                  className="mt-2 font-medium text-link hover:underline disabled:opacity-50"
                  onClick={() => onExport("problem-csv")}
                  disabled={!problem}
                >
                  Baixar a tabela atual em CSV
                </button>
              </details>
            </Section>
            {inputError && <Notice tone="warn">{inputError}</Notice>}
            {stepNav("inicio", "Voltar ao início", "criterios", "Próximo: critérios")}
          </>
        )}

        {stage === "criterios" && (
          <>
            <Section
              id="tabela-criterios"
              num={2}
              title="Critérios"
              lead="Diga o quanto cada coisa importa e se é melhor ter mais ou menos dela."
            >
              <CriteriaEditor draft={draft} onChange={edit} />
            </Section>
            {inputError && <Notice tone="warn">{inputError}</Notice>}
            {stepNav("alternativas", "Voltar", "resultado", "Ver resultado")}
          </>
        )}

        {stage === "resultado" && (
          <>
            {inputError && <Notice tone="warn">{inputError}</Notice>}
            <div className={stale ? "pointer-events-none opacity-50 transition-opacity" : "transition-opacity"} aria-busy={stale}>
              {result ? (
                <div className="space-y-6">
                  <Section
                    id="top"
                    num={3}
                    title="Quem é o top?"
                    actions={
                      <>
                        <Button onClick={() => onExport("pdf")} disabled={!!busy || stale}>
                          {busy === "pdf" ? "Gerando..." : "Baixar PDF"}
                        </Button>
                        <Button onClick={() => onExport("csv")} disabled={!!busy || stale}>
                          {busy === "csv" ? "Gerando..." : "Baixar CSV"}
                        </Button>
                      </>
                    }
                  >
                    <Champion result={result} />
                  </Section>

                  {published && (
                    <Section id="replicacao" title="Confere com o artigo?">
                      <Replication published={published} result={result} />
                    </Section>
                  )}

                  <div className="grid gap-6 lg:grid-cols-2">
                    <Section id="ranking" title="PROMETHEE II" lead="Saldo φ = força - fraqueza.">
                      <Ranking result={result} />
                    </Section>
                    <Section id="promethee-i" title="PROMETHEE I" lead="A seta vai de quem supera para quem é superado.">
                      <PrometheeIGraph result={result} />
                    </Section>
                  </div>

                  <details className="group rounded-md border border-line bg-panel">
                    <summary className="cursor-pointer px-5 py-4 font-semibold text-ink sm:px-7">
                      Mais detalhes: matriz π, plano GAIA e sensibilidade dos pesos
                    </summary>
                    <div className="space-y-10 border-t border-line px-5 py-6 sm:px-7">
                      <div>
                        <h3 className="mb-3 font-semibold">Matriz de preferência π(a, b)</h3>
                        <PiMatrix result={result} />
                      </div>
                      <div>
                        <h3 className="mb-3 font-semibold">Plano GAIA</h3>
                        <GaiaPlot result={result} />
                      </div>
                      <div>
                        <h3 className="mb-3 font-semibold">Sensibilidade dos pesos</h3>
                        <Sensitivity key={result.weights.join()} result={result} onApply={applyWeights} />
                      </div>
                    </div>
                  </details>
                </div>
              ) : (
                server === "ready" &&
                !inputError && <p className="py-10 text-center text-sm text-muted">Calculando...</p>
              )}
            </div>
            {stepNav("criterios", "Voltar para os critérios", "alternativas", "Editar alternativas")}
          </>
        )}

      </main>

      <footer className="border-t border-line bg-panel">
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

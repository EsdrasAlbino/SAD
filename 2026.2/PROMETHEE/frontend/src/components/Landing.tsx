"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Podium } from "./Champion";
import { HowItWorks } from "./HowItWorks";

// temas que ficam trocando no topo; o pódio é o ranking real de cada exemplo
export const TOPICS = [
  { id: "atacantes", label: "Atacante", question: "Quem é o melhor atacante?", top: ["C", "A", "B"] },
  { id: "usinas_1986", label: "Usina", question: "Qual usina construir?", top: ["A5", "A2", "A4"] },
  { id: "notebook", label: "Notebook", question: "Qual notebook comprar?", top: ["Pixel Pro", "Aurora 14", "Studio 16"] },
  { id: "apartamento", label: "Apartamento", question: "Onde alugar um apartamento?", top: ["Várzea", "Casa Forte", "Madalena"] },
] as const;

// seções de baixo usam o exemplo do seminário (6 atacantes, pesos iguais)
export const LANDING_SECTIONS = [
  ["sec-alternativas", "Alternativas"],
  ["sec-criterios", "Critérios"],
  ["sec-resultado", "Resultado"],
  ["sec-artigo", "Exemplo do artigo"],
] as const;

const JOGADORES = [
  ["A", 0.75, 9, 380, 29],
  ["B", 0.55, 5, 120, 26],
  ["C", 0.7, 8, 200, 25],
  ["D", 0.45, 4, 260, 30],
  ["E", 0.4, 6, 150, 23],
  ["F", 0.5, 3, 340, 32],
] as const;

const CRITERIOS = [
  ["Gols por jogo", "maior"],
  ["Assistências", "maior"],
  ["Salário (R$ mil)", "menor"],
  ["Idade", "menor"],
  ["Lesões", "menor"],
  ["Nota do olheiro", "maior"],
] as const;

const num = (v: number) => String(v).replace(".", ",");

const btn = "inline-flex h-10 items-center rounded-md px-5 text-sm font-medium transition-colors";

function Part({ id, title, text, children }: { id: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-14 border-t border-line">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-[1fr_1.5fr]">
        <div>
          <h2 className="text-2xl font-semibold text-ink">{title}</h2>
          <p className="mt-2 text-muted">{text}</p>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export function Landing({
  onStart,
  onArticle,
  onTopic,
}: {
  onStart: () => void;
  onArticle: () => void;
  onTopic: (id: string) => void;
}) {
  const [i, setI] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useState(false);
  const current = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const topic = TOPICS[i];

  // primeiro o tema atual sai devagar, depois o próximo entra
  const show = useCallback((k: number) => {
    if (timer.current) clearTimeout(timer.current);
    if (k === current.current) {
      setLeaving(false);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(true);
    timer.current = setTimeout(
      () => {
        current.current = k;
        setI(k);
        setLeaving(false);
      },
      reduced ? 0 : 650,
    );
  }, []);

  // cada tema fica 5 s na tela (o mesmo tempo da linha que enche no exemplo ativo)
  useEffect(() => {
    if (paused || leaving || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => show((i + 1) % TOPICS.length), 5000);
    return () => clearTimeout(t);
  }, [i, paused, leaving, show]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <div>
      <section className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.2fr_1fr] md:py-24">
        <div>
          <p className="text-sm text-muted">CIN0192 · Sistemas de Apoio à Decisão · CIn/UFPE</p>
          <h1 className="mt-3 min-h-[2.5em] overflow-hidden pb-1 text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            <span key={topic.id} className={`roll roll-in block ${leaving ? "is-leaving" : ""}`}>
              {topic.question}
            </span>
          </h1>
          <p className="mt-4 text-lg text-muted">
            Você coloca as opções e o que importa para você. O PROMETHEE e mais três métodos dizem qual é a melhor.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" onClick={onStart} className={`${btn} bg-accent text-white hover:bg-accent-hover`}>
              Começar análise
            </button>
            <button type="button" onClick={onArticle} className={`${btn} border border-line text-ink hover:bg-raised`}>
              Ver o exemplo do artigo
            </button>
          </div>
          <div className="mt-8" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <p className="text-sm text-muted">Ou comece por um exemplo:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TOPICS.map((t, k) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onTopic(t.id)}
                  onFocus={() => show(k)}
                  onMouseEnter={() => show(k)}
                  className={`relative overflow-hidden rounded-md border px-3 py-1.5 text-sm transition-colors ${
                    k === i ? "border-accent bg-accent-soft text-ink" : "border-line text-muted hover:text-ink"
                  }`}
                >
                  {t.label}
                  {k === i && !paused && !leaving && (
                    <span key={topic.id} className="chip-timer" style={{ animationDuration: "5000ms" }} aria-hidden />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
        <figure>
          <div key={topic.id} className={`roll ${leaving ? "is-leaving-soft" : ""}`}>
            <Podium names={[...topic.top]} big animated />
          </div>
          <figcaption className="mt-3 text-center text-sm text-muted">Ranking do exemplo: {topic.label.toLowerCase()}</figcaption>
        </figure>
      </section>

      <Part
        id="sec-alternativas"
        title="Alternativas"
        text="As opções que você quer comparar: jogadores, usinas, notebooks, bairros... Aqui, os 6 atacantes do seminário."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="py-2 font-medium">Jogador</th>
                <th className="py-2 text-right font-medium">Gols/jogo</th>
                <th className="py-2 text-right font-medium">Assist.</th>
                <th className="py-2 text-right font-medium">Salário</th>
                <th className="py-2 text-right font-medium">Idade</th>
              </tr>
            </thead>
            <tbody>
              {JOGADORES.map(([n, g, a, s, i]) => (
                <tr key={n} className="border-b border-line/70">
                  <td className="py-2 font-medium">{n}</td>
                  <td className="py-2 text-right tabular">{num(g)}</td>
                  <td className="py-2 text-right tabular">{a}</td>
                  <td className="py-2 text-right tabular">{s}</td>
                  <td className="py-2 text-right tabular">{i}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Part>

      <Part
        id="sec-criterios"
        title="Critérios"
        text="O que importa na escolha. Cada critério tem um peso e diz se é melhor ter mais ou menos."
      >
        <ul className="divide-y divide-line border-y border-line text-sm">
          {CRITERIOS.map(([n, s]) => (
            <li key={n} className="grid grid-cols-[1fr_7rem_6rem] items-center gap-3 py-2.5">
              <span className="text-ink">{n}</span>
              <span className="text-muted">{s} é melhor</span>
              <span className="flex items-center gap-2">
                <span className="h-2 flex-1 rounded-sm bg-link/60" />
                <span className="w-9 text-right tabular text-muted">1/6</span>
              </span>
            </li>
          ))}
        </ul>
      </Part>

      <section id="sec-resultado" className="scroll-mt-14 border-t border-line">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-semibold text-ink">Resultado</h2>
          <p className="mt-2 text-muted">
            O PROMETHEE monta o ranking em três passos. Depois PROMETHEE I, TOPSIS e soma ponderada também votam, e você vê se os métodos concordam.
          </p>
          <div className="mt-8">
            <HowItWorks />
          </div>
        </div>
      </section>

      <section id="sec-artigo" className="scroll-mt-14 border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-6 px-4 py-14 sm:px-6">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold text-ink">Exemplo do artigo</h2>
            <p className="mt-2 text-muted">
              Refizemos o exemplo das 6 usinas de Brans, Vincke e Mareschal (1986) e comparamos com os valores publicados.
            </p>
          </div>
          <button type="button" onClick={onArticle} className={`${btn} border border-line text-ink hover:bg-raised`}>
            Ver o exemplo
          </button>
        </div>
      </section>
    </div>
  );
}

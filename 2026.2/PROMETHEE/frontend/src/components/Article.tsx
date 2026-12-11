"use client";

import { useEffect, useState } from "react";
import * as api from "@/lib/api";
import { br } from "@/lib/format";
import { FUNCTIONS } from "@/lib/promethee";
import type { Example, Result } from "@/lib/types";
import { Podium } from "./Champion";
import { CRIT_COLORS } from "./CriteriaEditor";
import { PreferenceCurve } from "./PreferenceCurve";

// página do exemplo de Brans, Vincke & Mareschal (1986): as 6 usinas hidrelétricas
const A = 4; // A5
const B = 1; // A2

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-md border border-line bg-panel p-5 sm:p-6">
      <h2 className="mb-5 text-xl font-semibold text-ink">
        {n}. {title}
      </h2>
      {children}
    </section>
  );
}

export function Article({ onOpen, onBack }: { onOpen: () => void; onBack: () => void }) {
  const [ex, setEx] = useState<Example | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const e = await api.getExample("usinas_1986");
        setEx(e);
        setRes(await api.solve(e));
      } catch (err) {
        setError((err as Error).message);
      }
    })();
  }, []);

  if (error) return <p className="py-20 text-center text-muted">{error}</p>;
  if (!ex || !res) return <p className="py-20 text-center text-muted">Carregando o exemplo...</p>;

  const names = ex.alternatives;
  const crits = ex.criteria;
  const best = crits.map((c, j) => {
    const col = ex.matrix.map((r) => r[j]);
    return c.sense === "max" ? Math.max(...col) : Math.min(...col);
  });

  // duelo A5 x A2
  const duel = crits.map((c, j) => {
    const a = ex.matrix[A][j];
    const b = ex.matrix[B][j];
    const d = c.sense === "max" ? a - b : b - a;
    return { c, j, a, b, d, pAB: res.preference_by_criterion[j][A][B], pBA: res.preference_by_criterion[j][B][A] };
  });
  const piAB = res.pi[A][B];
  const piBA = res.pi[B][A];

  const pub = ex.published;
  const rankOk = !pub?.ranking_ii || pub.ranking_ii.join() === res.ranking.map((r) => r.alternative).join();
  const pubPhi = pub?.phi ?? {};
  const phiOk = res.ranking.every((r) => pubPhi[r.alternative] === undefined || Math.abs(pubPhi[r.alternative] - r.phi) <= 0.001);
  const maxFlow = Math.max(...res.phi_plus, ...res.phi_minus);

  return (
    <div className="space-y-8 pb-8">
      <div className="py-4">
        <p className="text-sm text-muted">Brans, Vincke &amp; Mareschal (1986), EJOR 24</p>
        <h1 className="mt-1 text-3xl font-semibold text-ink">Exemplo do artigo: escolha de usinas</h1>
        <p className="mt-2 max-w-2xl text-muted">6 projetos de usina hidrelétrica e 6 critérios. Abaixo, a conta passo a passo.</p>
      </div>

      <Step n={1} title="O problema">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-center">
            <thead>
              <tr className="text-sm">
                <th />
                {crits.map((c, j) => (
                  <th key={c.name} className="px-2 pb-3 align-bottom font-medium text-ink">
                    <span className="mx-auto mb-1.5 block h-1.5 w-8 rounded-full" style={{ background: CRIT_COLORS[j] }} />
                    {c.name.replace(/ \(.*\)/, "")}
                    <span className="block text-xs font-normal text-muted">
                      {c.sense === "max" ? "↑ mais é melhor" : "↓ menos é melhor"}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {names.map((n, i) => (
                <tr key={n} className="border-t border-line">
                  <td className="py-2.5 pr-2 text-left font-semibold">{n}</td>
                  {crits.map((c, j) => {
                    const v = ex.matrix[i][j];
                    return (
                      <td key={c.name} className="py-2">
                        <span
                          className={`inline-block min-w-12 rounded-md px-2 py-1 tabular ${
                            v === best[j] ? "bg-accent-soft font-semibold text-link" : "text-ink"
                          }`}
                        >
                          {String(v).replace(".", ",")}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">Em verde, o melhor valor de cada critério. Ninguém é o melhor em tudo.</p>
      </Step>

      <Step n={2} title={`Um duelo: ${names[A]} contra ${names[B]}`}>
        <p className="mb-5 text-muted">
          Em cada critério, a diferença <strong className="font-medium text-ink">d</strong> vira uma preferência P entre 0 e 1. O ponto mostra onde o duelo caiu na curva.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {duel.map(({ c, j, a, b, d, pAB, pBA }) => {
            const winner = pAB > 0 ? names[A] : pBA > 0 ? names[B] : null;
            return (
              <div key={c.name} className="rounded-md border border-line p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: CRIT_COLORS[j] }} />
                  {c.name.replace(/ \(.*\)/, "")}
                  <span className="ml-auto text-xs font-normal text-muted">{FUNCTIONS[c.fn_type].name}</span>
                </div>
                <div className="mt-3 flex items-baseline justify-between text-sm tabular">
                  <span>
                    {names[A]} <strong>{String(a).replace(".", ",")}</strong>
                  </span>
                  <span className="text-muted">d = {br(Math.abs(d), Math.abs(d) < 10 ? 1 : 0)}</span>
                  <span>
                    <strong>{String(b).replace(".", ",")}</strong> {names[B]}
                  </span>
                </div>
                <div className="mt-2 rounded-md bg-canvas px-1.5 pt-1.5">
                  <PreferenceCurve fn={c.fn_type} q={c.q ?? null} p={c.p ?? null} s={c.s ?? null} maxDiff={Math.abs(d) * 1.3} mark={Math.abs(d)} />
                </div>
                <p className="mt-2 text-sm">
                  {winner ? (
                    <>
                      P = <strong className="tabular text-link">{br(Math.max(pAB, pBA), 2)}</strong> para {winner}
                    </>
                  ) : (
                    <span className="text-muted">Empate (P = 0)</span>
                  )}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-6 grid gap-3 rounded-md bg-canvas p-5 sm:grid-cols-2">
          {[
            [names[A], names[B], piAB, duel.map((x) => x.pAB)],
            [names[B], names[A], piBA, duel.map((x) => x.pBA)],
          ].map(([x, y, pi, ps]) => (
            <div key={x as string}>
              <p className="text-sm text-muted">
                π({x as string}, {y as string}) = média dos P (pesos iguais)
              </p>
              <p className="mt-1 text-sm tabular text-muted">
                ({(ps as number[]).map((p) => br(p, 2)).join(" + ")}) / 6
              </p>
              <p className="mt-1 text-3xl font-semibold tabular text-ink">{br(pi as number, 3)}</p>
            </div>
          ))}
        </div>
      </Step>

      <Step n={3} title="Força e fraqueza">
        <p className="mb-5 text-muted">
          Repetindo o duelo com todo mundo: φ⁺ é a média das vitórias, φ⁻ a média das derrotas. Saldo φ = φ⁺ - φ⁻.
        </p>
        <div className="space-y-3">
          {res.ranking.map((r) => (
            <div key={r.alternative} className="grid grid-cols-[2.5rem_1fr_4.5rem] items-center gap-3">
              <span className="font-semibold">{r.alternative}</span>
              <div className="space-y-1">
                <div className="h-3 bg-accent" style={{ width: `${(r.phi_plus / maxFlow) * 100}%` }} />
                <div className="h-3 bg-neg" style={{ width: `${(r.phi_minus / maxFlow) * 100}%` }} />
              </div>
              <span className={`text-right font-semibold tabular ${r.phi >= 0 ? "text-link" : "text-neg"}`}>
                {br(r.phi, 3, true)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-5 text-sm text-muted">
          <span className="flex items-center gap-2">
            <span className="h-3 w-6 bg-accent" /> φ⁺ força
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-6 bg-neg" /> φ⁻ fraqueza
          </span>
        </div>
      </Step>

      <Step n={4} title="Resultado">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div className="scale-110 [transform-origin:bottom]">
            <Podium names={res.ranking.map((r) => r.alternative)} />
          </div>
          <div className="space-y-3">
            <p className="text-lg text-ink">
              Ordem final: <strong>{res.ranking.map((r) => r.alternative).join(" > ")}</strong>
            </p>
            <ul className="space-y-2 text-sm">
              <li className={rankOk ? "text-link" : "text-neg"}>
                {rankOk ? "✓" : "✗"} Ordem igual à do artigo
              </li>
              <li className={phiOk ? "text-link" : "text-neg"}>
                {phiOk ? "✓" : "✗"} Saldos φ iguais aos do artigo (até a 3ª casa)
              </li>
            </ul>
          </div>
        </div>
      </Step>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onOpen}
          className="rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          Abrir esse exemplo na ferramenta
        </button>
        <button
          type="button"
          onClick={onBack}
          className="rounded-md border border-line bg-panel px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-raised"
        >
          Voltar ao início
        </button>
      </div>
    </div>
  );
}

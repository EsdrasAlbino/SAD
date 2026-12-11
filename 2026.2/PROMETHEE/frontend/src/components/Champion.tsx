import type { Result } from "@/lib/types";

// pódio com os 3 primeiros do PROMETHEE II (ordem visual: 2º, 1º, 3º)
// animated: os nomes entram rolando do 3º para o 1º, como num placar
export function Podium({ names, big = false, animated = false }: { names: string[]; big?: boolean; animated?: boolean }) {
  const slots = [
    { pos: 2, name: names[1], h: big ? "h-28" : "h-16", color: "bg-accent-soft text-link", delay: 260 },
    { pos: 1, name: names[0], h: big ? "h-44" : "h-24", color: "bg-accent text-white", delay: 520 },
    { pos: 3, name: names[2], h: big ? "h-20" : "h-10", color: "bg-line text-muted", delay: 0 },
  ];
  return (
    <div className={`flex items-end justify-center ${big ? "gap-2 sm:gap-3" : "gap-2"}`}>
      {slots.map((s) =>
        s.name ? (
          <div key={s.pos} className={`flex flex-col items-center ${big ? "w-24 sm:w-32" : "w-24"}`}>
            <span className="mb-1.5 block max-w-full overflow-hidden">
              <span
                className={`block truncate font-semibold text-ink ${big ? "text-lg sm:text-xl" : "text-sm"} ${animated ? "roll-in" : ""}`}
                style={animated ? { animationDelay: `${s.delay}ms` } : undefined}
              >
                {s.name}
              </span>
            </span>
            <div
              className={`flex w-full items-start justify-center rounded-t-sm pt-2 font-semibold ${big ? "text-2xl" : "text-lg"} ${s.h} ${s.color}`}
            >
              {s.pos}º
            </div>
          </div>
        ) : null,
      )}
    </div>
  );
}

function Pos({ n }: { n: number | null }) {
  if (n === null) return <span className="text-muted">-</span>;
  const style = n === 1 ? "bg-accent text-white" : n <= 3 ? "bg-accent-soft text-link" : "text-muted";
  return <span className={`inline-flex h-7 w-9 items-center justify-center rounded-md text-sm tabular ${style}`}>{n}º</span>;
}

export function Champion({ result }: { result: Result }) {
  const c = result.comparison;
  const total = c.methods.length;
  const order = result.ranking.map((r) => r.alternative);

  const posIn = (methodIndex: number, alt: string): number | null => {
    const m = c.methods[methodIndex];
    if (!m.scores) return m.top.includes(alt) ? 1 : null;
    return m.ranking.indexOf(alt) + 1;
  };

  return (
    <div className="space-y-8">
      <div className="grid items-end gap-6 md:grid-cols-2">
        <div>
          <p className="text-sm text-muted">Melhor escolha</p>
          <p className="text-4xl font-semibold text-ink">{c.champion}</p>
          <p className="mt-2 text-sm text-muted">
            {c.unanimous
              ? `Ficou em 1º nos ${total} métodos.`
              : `Ficou em 1º em ${c.votes[c.champion]} de ${total} métodos.`}
          </p>
        </div>
        <Podium names={order} />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-ink">Posição em cada método</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="py-2 pr-4 font-medium">Alternativa</th>
                {c.methods.map((m) => (
                  <th key={m.id} className="py-2 pr-4 text-center font-medium">
                    {m.name}
                  </th>
                ))}
                <th className="py-2 text-center font-medium">Votos</th>
              </tr>
            </thead>
            <tbody>
              {order.map((alt) => (
                <tr key={alt} className="border-b border-line/70 last:border-0">
                  <td className={`py-1.5 pr-4 ${alt === c.champion ? "font-semibold text-ink" : "text-ink"}`}>{alt}</td>
                  {c.methods.map((m, i) => (
                    <td key={m.id} className="py-1.5 pr-4 text-center">
                      <Pos n={posIn(i, alt)} />
                    </td>
                  ))}
                  <td className="py-1.5 text-center text-muted tabular">
                    {c.votes[alt]}/{total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">
          O PROMETHEE I não monta uma ordem completa: marca como 1º quem não é superado por nenhuma outra.
        </p>
      </div>
    </div>
  );
}

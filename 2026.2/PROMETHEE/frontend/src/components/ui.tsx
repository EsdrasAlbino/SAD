import type { ReactNode } from "react";

export function Section({
  id,
  num,
  title,
  lead,
  actions,
  children,
}: {
  id: string;
  num?: number;
  title: string;
  lead?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="rounded-md border border-line bg-panel p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-lg font-semibold text-ink">
            {num !== undefined && `${num}. `}
            {title}
          </h2>
          {lead && <p className="mt-1.5 text-sm leading-relaxed text-muted">{lead}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function Button({
  children,
  onClick,
  variant = "secondary",
  disabled,
  type = "button",
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
  type?: "button" | "submit";
  title?: string;
}) {
  const base =
    "inline-flex h-9 items-center gap-1.5 rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:cursor-not-allowed disabled:opacity-50";
  const styles = {
    primary: "bg-accent text-white hover:bg-accent-hover",
    secondary: "border border-line bg-panel text-ink hover:bg-raised",
    ghost: "text-muted hover:bg-raised hover:text-ink",
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled} title={title} className={`${base} ${styles}`}>
      {children}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">
        {label}
        {hint && <span className="font-normal text-muted/80"> · {hint}</span>}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  "h-9 w-full rounded-lg border border-line bg-panel px-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-link focus:outline-none focus:ring-2 focus:ring-link/20";

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "warn"; children: ReactNode }) {
  const styles = {
    info: "border-accent bg-accent-soft text-ink",
    error: "border-red-900/60 bg-red-950/40 text-red-200",
    warn: "border-amber-900/60 bg-amber-950/40 text-amber-100",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-md border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}

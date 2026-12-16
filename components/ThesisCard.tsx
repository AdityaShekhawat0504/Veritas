import Link from "next/link";
import type { ThesisCardData } from "@/lib/types";
import { hasContradictedCritical } from "@/lib/score";
import { DirectionBadge } from "./badges";
import { ScoreDial } from "./ScoreDial";

/** Proportional bar of holding / weakening / contradicted assumptions. */
function StatusBar({ assumptions }: { assumptions: ThesisCardData["assumptions"] }) {
  const n = assumptions.length || 1;
  const count = (s: string) => assumptions.filter((a) => a.status === s).length;
  const parts = [
    { k: "holding", c: count("holding"), cls: "bg-holding" },
    { k: "weakening", c: count("weakening"), cls: "bg-weakening" },
    { k: "contradicted", c: count("contradicted"), cls: "bg-contradicted" },
  ];
  return (
    <div>
      <div className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-border">
        {parts.map((p) =>
          p.c ? <span key={p.k} className={p.cls} style={{ width: `${(p.c / n) * 100}%` }} /> : null,
        )}
      </div>
      <div className="mt-2 flex gap-3 text-xs text-ink-faint">
        {parts.map((p) => (
          <span key={p.k} className="inline-flex items-center gap-1">
            <span className={`h-1.5 w-1.5 rounded-full ${p.cls}`} />
            {p.c} {p.k}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ThesisCard({ thesis }: { thesis: ThesisCardData }) {
  const flag = hasContradictedCritical(thesis.assumptions);

  return (
    <Link
      href={`/thesis/${thesis.id}`}
      className="group flex flex-col rounded-2xl border border-border bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-border-strong hover:bg-surface-2 hover:shadow-xl hover:shadow-black/30"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs">
            <DirectionBadge direction={thesis.direction} />
            <span className="text-ink-faint">·</span>
            <span className="min-w-0 truncate text-ink-muted">{thesis.actor}</span>
            <span className="text-ink-faint">·</span>
            <span className="whitespace-nowrap text-ink-faint">{thesis.horizon}</span>
          </div>
          <h3 className="mt-2 line-clamp-3 text-[15px] font-medium leading-snug text-ink">
            {thesis.claim}
          </h3>
        </div>
        <ScoreDial score={thesis.integrityScore} size={60} />
      </div>

      <div className="mt-auto pt-5">
        <StatusBar assumptions={thesis.assumptions} />
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
          <span className="capitalize text-ink-faint">Conviction {thesis.conviction}</span>
          {flag ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-contradicted/10 px-2 py-0.5 font-medium text-contradicted ring-1 ring-inset ring-contradicted/30">
              Critical assumption broken
            </span>
          ) : (
            <span className="text-ink-faint transition-colors group-hover:text-accent">Open →</span>
          )}
        </div>
      </div>
    </Link>
  );
}

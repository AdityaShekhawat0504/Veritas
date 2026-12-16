import Link from "next/link";
import { requireUserId } from "@/lib/auth";
import { getThesesForDashboard } from "@/lib/db";
import { hasContradictedCritical } from "@/lib/score";
import { ThesisCard } from "@/components/ThesisCard";
import { LoadSamplesButton } from "@/components/LoadSamplesButton";
import { Landing } from "@/components/Landing";

// Always reflect the latest DB state (scores change after checks).
export const dynamic = "force-dynamic";

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-5 py-4">
      <div className="text-xs text-ink-faint">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${tone ?? "text-ink"}`}>{value}</div>
    </div>
  );
}

export default async function HomePage() {
  const userId = await requireUserId();
  if (!userId) return <Landing />;

  const theses = await getThesesForDashboard(userId);
  const brokenCount = theses.filter((t) => hasContradictedCritical(t.assumptions)).length;
  const avg = theses.length
    ? Math.round(theses.reduce((s, t) => s + t.integrityScore, 0) / theses.length)
    : 0;
  const weakening = theses.reduce(
    (n, t) => n + t.assumptions.filter((a) => a.status !== "holding").length,
    0,
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Your theses</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Sorted by integrity, so the theses under the most pressure come first.
          </p>
        </div>
        <Link
          href="/thesis/new"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white shadow-lg shadow-accent/20 transition-colors hover:bg-accent/90"
        >
          New thesis
        </Link>
      </div>

      {theses.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-16 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-accent-soft text-accent ring-1 ring-inset ring-accent/30">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 4 6v6c0 4.5 3.4 7.5 8 9 4.6-1.5 8-4.5 8-9V6l-8-3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight text-ink">No theses yet</h2>
          <p className="mt-1.5 max-w-md text-sm text-ink-muted">
            Paste an investment memo to turn it into a thesis Veritas can monitor, or start with
            three worked examples.
          </p>
          <div className="mt-6 flex flex-col items-center gap-3">
            <LoadSamplesButton />
            <Link href="/thesis/new" className="text-sm font-medium text-ink-muted transition-colors hover:text-ink">
              Or paste your own memo →
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Theses tracked" value={String(theses.length)} />
            <Stat
              label="Average integrity"
              value={`${avg}`}
              tone={avg >= 80 ? "text-holding" : avg >= 60 ? "text-weakening" : "text-contradicted"}
            />
            <Stat label="Assumptions under pressure" value={String(weakening)} tone={weakening ? "text-weakening" : undefined} />
            <Stat
              label="Critical assumption broken"
              value={String(brokenCount)}
              tone={brokenCount ? "text-contradicted" : undefined}
            />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {theses.map((t) => (
              <ThesisCard key={t.id} thesis={t} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

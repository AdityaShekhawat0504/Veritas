import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUserId } from "@/lib/auth";
import { getThesisById } from "@/lib/db";
import type { Assumption, AssumptionCheckEntry, Source } from "@/lib/types";
import { ScoreDial } from "@/components/ScoreDial";
import { Sparkline } from "@/components/Sparkline";
import { MismatchBanner } from "@/components/MismatchBanner";
import { CheckButton } from "@/components/CheckButton";
import { OverrideControl } from "@/components/OverrideControl";
import { FrequencySelect } from "@/components/FrequencySelect";
import {
  StatusChip,
  CriticalityTag,
  CategoryTag,
  ConfidenceBadge,
  UnverifiedBadge,
  OverriddenBadge,
  DirectionBadge,
  ConvictionBadge,
} from "@/components/badges";

export const dynamic = "force-dynamic";

function fmtDate(d: Date | null): string {
  if (!d) return "Not checked yet";
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function SourceList({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {sources.map((src) => (
        <li key={src.url}>
          <a
            href={src.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            title={src.url}
            className="inline-flex max-w-[22rem] items-center gap-1 truncate rounded-md border border-border bg-surface-2 px-2 py-0.5 text-xs text-ink-muted transition-colors hover:border-accent/50 hover:text-accent"
          >
            <span className="truncate">{src.title}</span>
            <span className="shrink-0 text-ink-faint">{new URL(src.url).hostname.replace(/^www\./, "")} ↗</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

const KIND_LABEL: Record<AssumptionCheckEntry["kind"], string> = {
  AUTO: "Web check",
  OVERRIDE: "Your override",
  FAILED: "Check failed",
};

function History({ entries }: { entries: AssumptionCheckEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <details className="group mt-3 border-t border-border pt-3">
      <summary className="cursor-pointer list-none text-[10px] font-medium uppercase tracking-wider text-ink-faint hover:text-ink-muted">
        <span className="group-open:hidden">▸</span>
        <span className="hidden group-open:inline">▾</span> History · {entries.length}
      </summary>
      <ol className="mt-2 space-y-3 border-l border-border pl-4">
        {entries.map((e) => (
          <li key={e.id} className="relative">
            <span className="absolute -left-[1.3rem] top-1.5 h-2 w-2 rounded-full bg-border-strong" />
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-faint">
              <span>{fmtDateTime(e.createdAt)}</span>
              <span>·</span>
              <span>{KIND_LABEL[e.kind]}</span>
              {e.kind !== "FAILED" && <StatusChip status={e.status} />}
              {e.kind === "AUTO" && e.confidence && <ConfidenceBadge confidence={e.confidence} />}
              {e.kind === "AUTO" && !e.verified && <UnverifiedBadge />}
            </div>
            <p className="mt-1 text-sm text-ink-muted">{e.reason}</p>
            <SourceList sources={e.sources ?? []} />
          </li>
        ))}
      </ol>
    </details>
  );
}

function fmtDateTime(d: Date): string {
  return new Date(d).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AssumptionRow({ a, thesisId }: { a: Assumption; thesisId: string }) {
  const latestAuto = a.checks.find((c) => c.kind === "AUTO");
  // An override is never silently replaced: show the newer check alongside it.
  const disagreeing =
    a.overridden && latestAuto && latestAuto.status !== a.status ? latestAuto : null;
  const latestSources = !a.overridden && latestAuto ? latestAuto.sources ?? [] : [];

  return (
    <li className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <CriticalityTag criticality={a.criticality} />
          <CategoryTag category={a.category} />
          {a.overridden && <OverriddenBadge />}
          {!a.overridden && latestAuto && !latestAuto.verified && <UnverifiedBadge />}
        </div>
        <StatusChip status={a.status} />
      </div>
      <p className="mt-2.5 text-[15px] leading-snug text-ink">{a.text}</p>

      {a.reason && (
        <p className="mt-2 text-sm text-ink-muted">
          <span className="text-ink-faint">{a.overridden ? "Your note — " : "Assessment — "}</span>
          {a.reason}
        </p>
      )}
      <SourceList sources={latestSources} />

      {disagreeing && (
        <div className="mt-3 rounded-lg border border-weakening/30 bg-weakening/5 p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            <span>Latest web check ({fmtDate(disagreeing.createdAt)}) says</span>
            <StatusChip status={disagreeing.status} />
          </div>
          <p className="mt-1 text-ink-muted">{disagreeing.reason}</p>
          <SourceList sources={disagreeing.sources ?? []} />
        </div>
      )}

      {a.evidence.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-[10px] font-medium uppercase tracking-wider text-ink-faint">
            Evidence in the memo
          </p>
          <ul className="mt-1.5 space-y-1.5">
            {a.evidence.map((e) => (
              <li key={e.id} className="text-sm text-ink-muted">
                <span className="mr-1.5 text-ink-faint">·</span>
                {e.text}
                {e.source && (
                  <span className="ml-1.5 text-xs text-ink-faint">({e.source})</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-faint">
        <span>Checked {fmtDate(a.lastChecked)}</span>
        {!a.overridden && a.confidence && (
          <>
            <span>·</span>
            <ConfidenceBadge confidence={a.confidence} />
          </>
        )}
        <span className="ml-auto">
          <OverrideControl
            thesisId={thesisId}
            assumptionId={a.id}
            status={a.status}
            overridden={a.overridden}
          />
        </span>
      </div>

      <History entries={a.checks} />
    </li>
  );
}

export default async function ThesisDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await requireUserId();
  if (!userId) redirect("/signin");
  const thesis = await getThesisById(id, userId);
  if (!thesis) notFound();

  const history = thesis.checks.map((c) => c.score);
  const critical = thesis.assumptions.filter((a) => a.criticality === "critical");
  const supporting = thesis.assumptions.filter((a) => a.criticality === "supporting");

  return (
    <div>
      <div className="flex items-center gap-2 text-sm text-ink-muted">
        <Link href="/" className="hover:text-ink">
          Dashboard
        </Link>
        <span className="text-ink-faint">/</span>
        <span className="truncate text-ink">{thesis.actor}</span>
      </div>

      {/* Header */}
      <div className="mt-3 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <DirectionBadge direction={thesis.direction} />
            <span className="text-xs text-ink-faint">·</span>
            <span className="text-xs text-ink-muted">{thesis.actor}</span>
            <span className="text-xs text-ink-faint">·</span>
            <ConvictionBadge conviction={thesis.conviction} />
            <span className="text-xs text-ink-faint">·</span>
            <span className="text-xs text-ink-muted">{thesis.horizon}</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-tight text-ink">
            {thesis.claim}
          </h1>
          {thesis.decision && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm">
              <span className="text-ink-faint">Decision</span>
              <span className="font-medium capitalize text-ink">
                {thesis.decision.action}
              </span>
              {thesis.decision.sizing && (
                <span className="text-ink-muted">· {thesis.decision.sizing}</span>
              )}
            </div>
          )}
        </div>

        {/* Score panel */}
        <div className="flex shrink-0 flex-col items-center gap-4 rounded-xl border border-border bg-surface p-5 lg:w-64">
          <ScoreDial score={thesis.integrityScore} />
          <div className="w-full">
            <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-ink-faint">
              <span>History</span>
              <span>{history.length} checks</span>
            </div>
            <Sparkline points={history} width={216} />
          </div>
          <div className="w-full">
            <CheckButton thesisId={thesis.id} />
          </div>
          <div className="w-full border-t border-border pt-3">
            <FrequencySelect thesisId={thesis.id} value={thesis.checkFrequency} />
            <p className="mt-1.5 text-[11px] text-ink-faint">
              {thesis.checkFrequency === "OFF" || !thesis.nextCheckAt
                ? "Automatic checks are off."
                : `Next automatic check ${fmtDate(thesis.nextCheckAt)}.`}
            </p>
          </div>
        </div>
      </div>

      {/* Mismatch banner */}
      <div className="mt-6">
        <MismatchBanner conviction={thesis.conviction} score={thesis.integrityScore} />
      </div>

      {/* Assumptions */}
      <section className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-faint">
            Critical assumptions
          </h2>
          <span className="text-xs text-ink-faint">{critical.length}</span>
        </div>
        <ul className="mt-3 space-y-3">
          {critical.map((a) => (
            <AssumptionRow key={a.id} a={a} thesisId={thesis.id} />
          ))}
          {critical.length === 0 && (
            <li className="text-sm text-ink-faint">None.</li>
          )}
        </ul>
      </section>

      {supporting.length > 0 && (
        <section className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-faint">
              Supporting assumptions
            </h2>
            <span className="text-xs text-ink-faint">{supporting.length}</span>
          </div>
          <ul className="mt-3 space-y-3">
            {supporting.map((a) => (
              <AssumptionRow key={a.id} a={a} thesisId={thesis.id} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

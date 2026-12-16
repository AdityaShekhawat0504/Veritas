import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUserId } from "@/lib/auth";
import { listAlerts, markAlertsRead } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Alerts · Veritas" };

const TONE = {
  CRITICAL_CONTRADICTED: { label: "Critical broken", cls: "text-contradicted ring-contradicted/30 bg-contradicted/10" },
  STATUS_WORSENED: { label: "Status worse", cls: "text-weakening ring-weakening/30 bg-weakening/10" },
  SCORE_DROP: { label: "Score drop", cls: "text-weakening ring-weakening/30 bg-weakening/10" },
} as const;

export default async function AlertsPage() {
  const userId = await requireUserId();
  if (!userId) redirect("/signin");
  const alerts = await listAlerts(userId);
  // Opening the page marks everything read; the list still highlights what was new.
  await markAlertsRead(userId);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Alerts</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Raised when a check finds an assumption got worse or the integrity score dropped.
          </p>
        </div>
        <Link href="/settings" className="text-sm text-ink-muted hover:text-ink">
          Alert settings
        </Link>
      </div>

      {alerts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-14 text-center text-sm text-ink-muted">
          No alerts yet. Theses are checked automatically on their schedule, and anything that
          breaks shows up here.
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {alerts.map((a) => (
            <li
              key={a.id}
              className={`rounded-xl border bg-surface p-4 ${a.readAt ? "border-border" : "border-accent/40"}`}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ring-inset ${TONE[a.type].cls}`}>
                  {TONE[a.type].label}
                </span>
                {!a.readAt && <span className="font-medium text-accent">New</span>}
                <span className="ml-auto text-ink-faint">
                  {a.createdAt.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              <p className="mt-2 text-sm text-ink">{a.message}</p>
              <Link href={`/thesis/${a.thesis.id}`} className="mt-2 inline-block text-xs text-ink-muted hover:text-accent">
                {a.thesis.actor} · open thesis →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

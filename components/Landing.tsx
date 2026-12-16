import Link from "next/link";
import { ScoreDial } from "./ScoreDial";
import { StatusChip, CriticalityTag, CategoryTag, ConfidenceBadge } from "./badges";
import type { AssumptionCategory, AssumptionStatus, CheckConfidence, Criticality } from "@/lib/types";

// A real check, run by Veritas on 16 Dec 2026 on a sample NVIDIA memo. The
// reasons and sources below are what that run returned (shortened), not mock-ups.
const EXAMPLE: {
  text: string;
  criticality: Criticality;
  category: AssumptionCategory;
  status: AssumptionStatus;
  confidence: CheckConfidence;
  reason: string;
  source: { label: string; url: string };
}[] = [
  {
    text: "Hyperscaler data-center capex keeps rising.",
    criticality: "critical",
    category: "INDUSTRY",
    status: "holding",
    confidence: "HIGH",
    reason: "Microsoft said in its FY26 Q4 results that demand exceeds available supply, with most capex going to CPUs and GPUs.",
    source: {
      label: "microsoft.com · FY26 Q4 earnings",
      url: "https://www.microsoft.com/en-us/investor/events/fy-2026/earnings-fy-2026-q4",
    },
  },
  {
    text: "Gross margins stay in the low-70s.",
    criticality: "critical",
    category: "COMPANY",
    status: "weakening",
    confidence: "HIGH",
    reason: "Non-GAAP gross margin was 74.9% in Q3 FY27, but guidance for Q4 is 71.0–72.0%.",
    source: {
      label: "investor.nvidia.com · Q3 FY27 results",
      url: "https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/default.aspx",
    },
  },
  {
    text: "US export controls do not broaden over the next 12 months.",
    criticality: "critical",
    category: "REGULATORY",
    status: "weakening",
    confidence: "HIGH",
    reason: "On 16 Nov 2026 BIS issued a new rule aimed at preventing circumvention of China-facing controls.",
    source: {
      label: "bis.gov · press release",
      url: "https://www.bis.gov/press-release/bis-issues-rule-addressing-remote-access-american-super-intelligence-technology",
    },
  },
];

const STEPS = [
  {
    n: "01",
    title: "Paste the memo",
    body: "Veritas pulls out the core claim and the assumptions it rests on, ranks each as critical or supporting, and links the evidence. You review and edit before anything is saved.",
  },
  {
    n: "02",
    title: "Every assumption is checked against the web",
    body: "Filings, company releases, regulators and the financial press. Each result cites the pages it used. No source, no status change.",
  },
  {
    n: "03",
    title: "See what's left of the thesis",
    body: "An integrity score that falls as assumptions break, a full history of every check, and a warning when your conviction no longer matches the evidence.",
  },
];

export function Landing() {
  return (
    <div className="-mt-2">
      {/* Hero */}
      <section className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-holding" />
            Thesis monitoring for discretionary investors
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">
            Know when the reason you invested stops being true.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-muted">
            Veritas turns an investment memo into the assumptions it depends on, checks each one
            against current sources, and shows how much of the thesis is still intact, before the
            price tells you.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/signin"
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-accent/20 transition-colors hover:bg-accent/90"
            >
              Start with your first thesis
            </Link>
            <a
              href="#how"
              className="rounded-lg border border-border-strong px-5 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:border-ink-faint hover:text-ink"
            >
              How it works
            </a>
          </div>
          <p className="mt-4 text-xs text-ink-faint">
            Free while in early access. Sign in with Google; your theses are visible only to you.
          </p>
        </div>

        {/* Product illustration: a real check */}
        <div className="relative">
          <div className="absolute -inset-4 rounded-3xl bg-accent/5 blur-2xl" aria-hidden />
          <div className="relative rounded-2xl border border-border bg-surface/90 p-5 shadow-2xl shadow-black/40">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-wide text-holding">Long</span>
                  <span className="text-ink-faint">·</span>
                  <span className="text-ink-muted">NVIDIA</span>
                  <span className="text-ink-faint">·</span>
                  <span className="text-ink-muted">
                    Conviction <span className="font-medium text-ink">high</span>
                  </span>
                </div>
                <p className="mt-1.5 text-[15px] font-medium leading-snug text-ink">
                  NVIDIA remains the default platform for AI training and inference.
                </p>
              </div>
              <ScoreDial score={63} size={76} />
            </div>

            <div className="mt-3 rounded-lg border border-weakening/30 bg-weakening/5 px-3 py-2 text-xs text-weakening">
              High conviction, but only 63% intact.
            </div>

            <ul className="mt-4 space-y-2.5">
              {EXAMPLE.map((a) => (
                <li key={a.text} className="rounded-xl border border-border bg-surface-2/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <CriticalityTag criticality={a.criticality} />
                      <CategoryTag category={a.category} />
                    </div>
                    <StatusChip status={a.status} />
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">{a.text}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{a.reason}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={a.source.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="truncate rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] text-ink-muted transition-colors hover:border-accent/50 hover:text-accent"
                    >
                      {a.source.label} ↗
                    </a>
                    <ConfidenceBadge confidence={a.confidence} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-center text-[11px] text-ink-faint">
              A real check run by Veritas on 16 Dec 2026 on a sample memo. Shortened.
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mt-28 scroll-mt-24">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-accent">How it works</h2>
        <p className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-ink">
          Research tools help you write a thesis. Veritas watches it after you’ve written it.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-2xl border border-border bg-surface p-6">
              <span className="font-mono text-xs text-accent">{s.n}</span>
              <h3 className="mt-3 text-base font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Principles */}
      <section className="mt-20 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h3 className="text-base font-semibold text-ink">Evidence you can click</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li>· Sources come only from pages the search actually returned, never typed by the model.</li>
            <li>· Nothing found means the status stays put and is marked unverified.</li>
            <li>· You can override any status with a note. Later checks never silently replace it.</li>
            <li>· Every check, override and score is kept: a dated record of why you decided.</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h3 className="text-base font-semibold text-ink">What Veritas is not</h3>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li>· Not a stock picker, price predictor or trading tool.</li>
            <li>· The integrity score is not a buy or sell signal.</li>
            <li>· It reports on your assumptions. The decision stays yours.</li>
          </ul>
          <Link
            href="/signin"
            className="mt-5 inline-flex text-sm font-medium text-accent hover:underline"
          >
            Try it on your own memo →
          </Link>
        </div>
      </section>
    </div>
  );
}

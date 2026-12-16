// Check every assumption of one thesis in parallel and record the run.
// Shared by the manual "Check thesis now" route and the scheduled cron.

import { checkAssumption, CHECK_MODEL } from "./check";
import { logUsage, recordCheckRun, type AssumptionCheckResult } from "./db";
import type { ThesisWithRelations } from "./types";

export interface CheckRunSummary {
  score: number;
  previousScore: number;
  alerts: number;
  checked: number;
  failed: number;
  total: number;
}

export async function runThesisCheck(
  thesis: ThesisWithRelations,
  userId: string,
  trigger: "MANUAL" | "SCHEDULED",
): Promise<CheckRunSummary | null> {
  const settled = await Promise.allSettled(
    thesis.assumptions.map((a) =>
      checkAssumption({
        claim: thesis.claim,
        direction: thesis.direction,
        horizon: thesis.horizon,
        assumption: { text: a.text, criticality: a.criticality },
        evidence: a.evidence.map((e) => ({ text: e.text, source: e.source })),
        currentStatus: a.status,
      }),
    ),
  );

  const results: AssumptionCheckResult[] = settled.map((s, i) => {
    const assumptionId = thesis.assumptions[i].id;
    if (s.status === "fulfilled") {
      return { assumptionId, outcome: s.value.outcome, model: CHECK_MODEL };
    }
    console.error(`[check] assumption ${assumptionId} failed:`, s.reason);
    return { assumptionId, error: String(s.reason), model: CHECK_MODEL };
  });

  // Every model call is logged; the run counts once toward the daily quota.
  const usages = settled.flatMap((s) => (s.status === "fulfilled" ? [s.value.usage] : []));
  await logUsage(
    userId,
    usages.map((u, i) => ({ kind: "CHECK" as const, ...u, countsTowardQuota: i === 0 && trigger === "MANUAL" })),
  );

  const checked = results.filter((r) => "outcome" in r).length;
  if (checked === 0) return { score: thesis.integrityScore, previousScore: thesis.integrityScore, alerts: 0, checked: 0, failed: results.length, total: results.length };

  const recorded = await recordCheckRun(thesis.id, userId, results, trigger);
  if (!recorded) return null;
  return { ...recorded, checked, failed: results.length - checked, total: results.length };
}

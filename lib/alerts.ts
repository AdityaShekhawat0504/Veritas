// PURE alert rules: compare a thesis before and after a check. No I/O; unit-tested.

import type { AssumptionStatus, Criticality } from "./types";

export type AlertType = "CRITICAL_CONTRADICTED" | "STATUS_WORSENED" | "SCORE_DROP";

export interface AlertDraft {
  type: AlertType;
  message: string;
  data: Record<string, unknown>;
}

export interface AssumptionSnapshot {
  id: string;
  text: string;
  criticality: Criticality;
  status: AssumptionStatus;
}

const RANK: Record<AssumptionStatus, number> = { holding: 0, weakening: 1, contradicted: 2 };

function short(text: string, max = 90): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * Alerts for one check run:
 * - a critical assumption became contradicted (one alert each),
 * - any other assumption moved to a worse status (one alert each),
 * - the integrity score fell by at least `scoreDropThreshold` points.
 * Status changes only happen on verified (cited) results, so unverified
 * results can never raise an alert.
 */
export function alertsForCheck(input: {
  claim: string;
  before: AssumptionSnapshot[];
  after: AssumptionSnapshot[];
  previousScore: number;
  score: number;
  scoreDropThreshold: number;
}): AlertDraft[] {
  const alerts: AlertDraft[] = [];
  const prior = new Map(input.before.map((a) => [a.id, a]));

  for (const a of input.after) {
    const b = prior.get(a.id);
    if (!b || RANK[a.status] <= RANK[b.status]) continue;
    const data = { assumptionId: a.id, from: b.status, to: a.status };
    if (a.criticality === "critical" && a.status === "contradicted") {
      alerts.push({
        type: "CRITICAL_CONTRADICTED",
        message: `Critical assumption contradicted: "${short(a.text)}"`,
        data,
      });
    } else {
      alerts.push({
        type: "STATUS_WORSENED",
        message: `${a.criticality === "critical" ? "Critical" : "Supporting"} assumption ${b.status} → ${a.status}: "${short(a.text)}"`,
        data,
      });
    }
  }

  const drop = input.previousScore - input.score;
  if (drop >= input.scoreDropThreshold) {
    alerts.push({
      type: "SCORE_DROP",
      message: `Integrity fell ${drop} points (${input.previousScore} → ${input.score}) on "${short(input.claim, 70)}"`,
      data: { from: input.previousScore, to: input.score },
    });
  }
  return alerts;
}

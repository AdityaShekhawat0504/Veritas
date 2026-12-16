// Per-user daily limits on LLM work. The rule is pure (unit-tested); the
// database lookup lives in lib/db.ts.

export type UsageKind = "DECOMPOSE" | "CHECK";

/** Daily limits per user. A "CHECK" unit is one thesis check run. */
export const DAILY_LIMITS: Record<UsageKind, number> = {
  DECOMPOSE: 20,
  CHECK: 50,
};

const LABEL: Record<UsageKind, string> = {
  DECOMPOSE: "memo decompositions",
  CHECK: "thesis checks",
};

export interface QuotaDecision {
  allowed: boolean;
  used: number;
  limit: number;
  message?: string;
}

export function decideQuota(kind: UsageKind, usedToday: number): QuotaDecision {
  const limit = DAILY_LIMITS[kind];
  if (usedToday < limit) return { allowed: true, used: usedToday, limit };
  return {
    allowed: false,
    used: usedToday,
    limit,
    message: `Daily limit reached: ${limit} ${LABEL[kind]} per day. It resets at midnight UTC.`,
  };
}

/** Start of the current UTC day, the window quotas count over. */
export function startOfUtcDay(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

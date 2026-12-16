// PURE scheduling rules for automatic checks. No I/O; unit-tested.

export type CheckFrequency = "OFF" | "DAILY" | "WEEKLY";

const DAY_MS = 24 * 60 * 60 * 1000;

/** When the next automatic check is due after a check at `from`. Null when OFF. */
export function nextCheckAt(frequency: CheckFrequency, from: Date): Date | null {
  if (frequency === "OFF") return null;
  return new Date(from.getTime() + (frequency === "DAILY" ? 1 : 7) * DAY_MS);
}

export interface SchedulableThesis {
  id: string;
  userId: string;
  checkFrequency: CheckFrequency;
  nextCheckAt: Date | null;
}

/**
 * Theses due for an automatic check at `now`: frequency not OFF and
 * nextCheckAt reached (null counts as due). Oldest due first, so theses left
 * over from a run that hit its time budget go first next time. Each id at most once.
 */
export function selectDue<T extends SchedulableThesis>(theses: T[], now: Date): T[] {
  const seen = new Set<string>();
  return theses
    .filter((t) => t.checkFrequency !== "OFF")
    .filter((t) => t.nextCheckAt === null || t.nextCheckAt.getTime() <= now.getTime())
    .sort((a, b) => (a.nextCheckAt?.getTime() ?? 0) - (b.nextCheckAt?.getTime() ?? 0))
    .filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)));
}

/** Whether a run that started at `startedAt` may begin another thesis. */
export function withinBudget(startedAt: number, now: number, budgetMs: number, perThesisMs: number): boolean {
  return now - startedAt + perThesisMs <= budgetMs;
}

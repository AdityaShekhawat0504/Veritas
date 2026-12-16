import { describe, expect, it } from "vitest";
import { nextCheckAt, selectDue, withinBudget } from "./scheduler";
import { alertsForCheck, type AssumptionSnapshot } from "./alerts";

const now = new Date("2026-12-17T05:00:00Z");
const ago = (h: number) => new Date(now.getTime() - h * 3600_000);

describe("nextCheckAt", () => {
  it("adds one or seven days, and is null when off", () => {
    expect(nextCheckAt("DAILY", now)?.toISOString()).toBe("2026-12-18T05:00:00.000Z");
    expect(nextCheckAt("WEEKLY", now)?.toISOString()).toBe("2026-12-24T05:00:00.000Z");
    expect(nextCheckAt("OFF", now)).toBeNull();
  });
});

describe("selectDue", () => {
  const t = (id: string, f: "OFF" | "DAILY" | "WEEKLY", at: Date | null) => ({
    id,
    userId: "u",
    checkFrequency: f,
    nextCheckAt: at,
  });

  it("picks due theses only, oldest first, skipping OFF and future ones", () => {
    const due = selectDue(
      [t("future", "DAILY", new Date(now.getTime() + 1000)), t("new", "WEEKLY", ago(1)), t("old", "DAILY", ago(30)), t("off", "OFF", ago(99)), t("never", "WEEKLY", null)],
      now,
    );
    expect(due.map((d) => d.id)).toEqual(["never", "old", "new"]);
  });

  it("treats exactly-now as due and never returns a thesis twice", () => {
    const due = selectDue([t("a", "DAILY", now), t("a", "DAILY", now)], now);
    expect(due).toHaveLength(1);
  });
});

describe("withinBudget", () => {
  it("stops before a thesis would overrun the budget", () => {
    expect(withinBudget(0, 150_000, 240_000, 60_000)).toBe(true);
    expect(withinBudget(0, 200_000, 240_000, 60_000)).toBe(false);
  });
});

describe("alertsForCheck", () => {
  const a = (id: string, criticality: "critical" | "supporting", status: AssumptionSnapshot["status"]): AssumptionSnapshot => ({
    id,
    text: `Assumption ${id}`,
    criticality,
    status,
  });
  const base = { claim: "Claim", scoreDropThreshold: 10 };

  it("raises CRITICAL_CONTRADICTED for a critical assumption that breaks", () => {
    const r = alertsForCheck({ ...base, before: [a("1", "critical", "weakening")], after: [a("1", "critical", "contradicted")], previousScore: 80, score: 75 });
    expect(r.map((x) => x.type)).toEqual(["CRITICAL_CONTRADICTED"]);
  });

  it("raises STATUS_WORSENED for other downgrades and nothing for upgrades or no change", () => {
    const r = alertsForCheck({
      ...base,
      before: [a("1", "supporting", "holding"), a("2", "critical", "holding"), a("3", "critical", "weakening"), a("4", "supporting", "weakening")],
      after: [a("1", "supporting", "contradicted"), a("2", "critical", "weakening"), a("3", "critical", "holding"), a("4", "supporting", "weakening")],
      previousScore: 80,
      score: 78,
    });
    expect(r.map((x) => [x.type, x.data.assumptionId])).toEqual([
      ["STATUS_WORSENED", "1"],
      ["STATUS_WORSENED", "2"],
    ]);
  });

  it("raises SCORE_DROP at the threshold, not below it", () => {
    const same = [a("1", "critical", "holding")];
    expect(alertsForCheck({ ...base, before: same, after: same, previousScore: 80, score: 70 })[0]?.type).toBe("SCORE_DROP");
    expect(alertsForCheck({ ...base, before: same, after: same, previousScore: 80, score: 71 })).toEqual([]);
  });

  it("ignores assumptions that did not exist before", () => {
    expect(alertsForCheck({ ...base, before: [], after: [a("new", "critical", "contradicted")], previousScore: 50, score: 50 })).toEqual([]);
  });
});

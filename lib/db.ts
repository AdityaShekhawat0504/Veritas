// Data access layer. The rest of the app talks to the DB ONLY through here —
// no component, page, or route handler imports PrismaClient directly.
//
// v1: every query is scoped by userId. A user can only ever read or mutate
// their own theses; ownership is enforced here, not just in the UI.

import { Prisma, PrismaClient } from "@prisma/client";
import type {
  ThesisCardData,
  ThesisWithRelations,
  DecomposedThesis,
  AssumptionStatus,
  CheckOutcome,
  Criticality,
} from "./types";
import { computeIntegrityScore } from "./score";
import { SAMPLE_THESES, buildSampleCreateData } from "./sampleTheses";
import { decideQuota, startOfUtcDay, type QuotaDecision, type UsageKind } from "./quota";
import { alertsForCheck } from "./alerts";
import { nextCheckAt, type CheckFrequency, type SchedulableThesis } from "./scheduler";

// Singleton — avoid exhausting connections under Next.js hot-reload.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/** Dashboard: the user's theses, sorted by integrity ascending (breaks float to top). */
export async function getThesesForDashboard(
  userId: string,
): Promise<ThesisCardData[]> {
  const theses = await prisma.thesis.findMany({
    where: { userId },
    orderBy: [{ integrityScore: "asc" }, { updatedAt: "desc" }],
    include: {
      assumptions: { select: { criticality: true, status: true } },
    },
  });
  return theses as ThesisCardData[];
}

/** Detail page: one of the user's theses with all relations, or null if not theirs. */
export async function getThesisById(
  id: string,
  userId: string,
): Promise<ThesisWithRelations | null> {
  const thesis = await prisma.thesis.findFirst({
    where: { id, userId },
    include: {
      assumptions: {
        orderBy: [{ criticality: "asc" }, { id: "asc" }],
        include: {
          evidence: true,
          checks: { orderBy: { createdAt: "desc" }, take: 20 },
        },
      },
      decision: true,
      checks: { orderBy: { createdAt: "asc" } },
    },
  });
  return thesis as ThesisWithRelations | null;
}

/**
 * Persist a decomposed thesis (+ nested assumptions/evidence/decision) for a
 * user. Computes the initial integrity score and records the first Check row.
 */
export async function createThesis(
  input: DecomposedThesis & { actor: string },
  userId: string,
): Promise<string> {
  const initialScore = computeIntegrityScore(
    input.assumptions.map((a) => ({ criticality: a.criticality, status: "holding" })),
  );

  const thesis = await prisma.thesis.create({
    data: {
      userId,
      actor: input.actor,
      claim: input.claim,
      direction: input.direction,
      horizon: input.horizon,
      conviction: input.conviction,
      integrityScore: initialScore,
      nextCheckAt: nextCheckAt("WEEKLY", new Date()),
      decision: {
        create: { action: input.decision.action, sizing: input.decision.sizing },
      },
      assumptions: {
        create: input.assumptions.map((a) => ({
          text: a.text,
          criticality: a.criticality,
          category: a.category,
          status: "holding",
          evidence: {
            create: a.evidence.map((e) => ({ text: e.text, source: e.source })),
          },
        })),
      },
      checks: { create: { score: initialScore } },
      events: {
        create: { userId, type: "CREATED", data: { assumptions: input.assumptions.length } },
      },
    },
  });
  return thesis.id;
}

/** The result of checking one assumption: an outcome, or the error that stopped it. */
export type AssumptionCheckResult =
  | { assumptionId: string; outcome: CheckOutcome; model: string }
  | { assumptionId: string; error: string; model: string };

/**
 * Record one check run of a user's thesis. Append-only: writes a Check row, one
 * AssumptionCheck row per assumption (AUTO or FAILED) and a CHECKED event, then
 * refreshes the cached status fields and the integrity score.
 * An assumption the user overrode keeps its override; the new result is stored
 * in its history for the user to accept or ignore.
 * Returns null if the thesis isn't the user's.
 */
export async function recordCheckRun(
  thesisId: string,
  userId: string,
  results: AssumptionCheckResult[],
  trigger: "MANUAL" | "SCHEDULED" = "MANUAL",
): Promise<{ score: number; previousScore: number; alerts: number } | null> {
  const threshold = await getScoreDropThreshold(userId);
  return prisma.$transaction(async (tx) => {
    const thesis = await tx.thesis.findFirst({
      where: { id: thesisId, userId },
      include: {
        assumptions: {
          select: { id: true, text: true, criticality: true, status: true, overridden: true },
        },
      },
    });
    if (!thesis) return null;

    const owned = new Map(thesis.assumptions.map((a) => [a.id, a]));
    const applicable = results.filter((r) => owned.has(r.assumptionId));
    const nextStatus = new Map(thesis.assumptions.map((a) => [a.id, a.status as AssumptionStatus]));
    for (const r of applicable) {
      if ("outcome" in r && !owned.get(r.assumptionId)!.overridden) {
        nextStatus.set(r.assumptionId, r.outcome.status);
      }
    }
    const score = computeIntegrityScore(
      thesis.assumptions.map((a) => ({
        criticality: a.criticality as Criticality,
        status: nextStatus.get(a.id)!,
      })),
    );
    const previousScore = thesis.integrityScore;
    const now = new Date();

    const check = await tx.check.create({
      data: { thesisId, score, previousScore, trigger },
    });

    for (const r of applicable) {
      const current = owned.get(r.assumptionId)!;
      if ("outcome" in r) {
        const o = r.outcome;
        await tx.assumptionCheck.create({
          data: {
            assumptionId: r.assumptionId,
            checkId: check.id,
            kind: "AUTO",
            status: o.status,
            reason: o.reason,
            confidence: o.confidence,
            sources: o.sources as unknown as Prisma.InputJsonValue,
            verified: o.verified,
            model: r.model,
          },
        });
        await tx.assumption.update({
          where: { id: r.assumptionId },
          data: current.overridden
            ? { lastChecked: now }
            : {
                status: o.status,
                reason: o.reason,
                source: o.sources[0]?.url ?? null,
                confidence: o.confidence,
                verified: o.verified,
                lastChecked: now,
              },
        });
      } else {
        await tx.assumptionCheck.create({
          data: {
            assumptionId: r.assumptionId,
            checkId: check.id,
            kind: "FAILED",
            status: current.status,
            reason: "The check could not be completed; the previous status was kept.",
            model: r.model,
          },
        });
      }
    }

    await tx.thesis.update({
      where: { id: thesisId },
      data: {
        integrityScore: score,
        lastCheckedAt: now,
        nextCheckAt: nextCheckAt(thesis.checkFrequency, now),
      },
    });

    const snapshot = (status: (id: string) => AssumptionStatus) =>
      thesis.assumptions.map((a) => ({
        id: a.id,
        text: a.text,
        criticality: a.criticality as Criticality,
        status: status(a.id),
      }));
    const alerts = alertsForCheck({
      claim: thesis.claim,
      before: snapshot((id) => owned.get(id)!.status as AssumptionStatus),
      after: snapshot((id) => nextStatus.get(id)!),
      previousScore,
      score,
      scoreDropThreshold: threshold,
    });
    for (const al of alerts) {
      await tx.alert.create({
        data: { userId, thesisId, type: al.type, message: al.message, data: al.data as Prisma.InputJsonValue },
      });
    }
    if (alerts.length > 0) {
      await tx.thesisEvent.create({
        data: { thesisId, userId, type: "ALERTED", data: { types: alerts.map((a) => a.type) } },
      });
    }

    await tx.thesisEvent.create({
      data: {
        thesisId,
        userId,
        type: "CHECKED",
        data: {
          trigger,
          score,
          previousScore,
          checked: applicable.filter((r) => "outcome" in r).length,
          failed: applicable.filter((r) => "error" in r).length,
        },
      },
    });
    return { score, previousScore, alerts: alerts.length };
  });
}

/**
 * The user sets an assumption's status by hand (status + note), or removes
 * their override (status null), which restores the latest automatic result.
 * Writes an OVERRIDE history row, an OVERRIDDEN event and a new score point.
 * Returns null if the assumption isn't in one of the user's theses.
 */
export async function overrideAssumption(
  userId: string,
  thesisId: string,
  assumptionId: string,
  override: { status: AssumptionStatus; note: string } | null,
): Promise<{ score: number } | null> {
  return prisma.$transaction(async (tx) => {
    const thesis = await tx.thesis.findFirst({
      where: { id: thesisId, userId },
      include: { assumptions: { select: { id: true, criticality: true, status: true } } },
    });
    const target = thesis?.assumptions.find((a) => a.id === assumptionId);
    if (!thesis || !target) return null;

    let newStatus: AssumptionStatus;
    if (override) {
      newStatus = override.status;
      await tx.assumptionCheck.create({
        data: {
          assumptionId,
          kind: "OVERRIDE",
          status: override.status,
          reason: override.note,
          overrideNote: override.note,
          verified: false,
        },
      });
      await tx.assumption.update({
        where: { id: assumptionId },
        data: { status: newStatus, overridden: true, reason: override.note },
      });
    } else {
      const latestAuto = await tx.assumptionCheck.findFirst({
        where: { assumptionId, kind: "AUTO" },
        orderBy: { createdAt: "desc" },
      });
      newStatus = (latestAuto?.status as AssumptionStatus) ?? (target.status as AssumptionStatus);
      await tx.assumption.update({
        where: { id: assumptionId },
        data: latestAuto
          ? {
              status: newStatus,
              overridden: false,
              reason: latestAuto.reason,
              confidence: latestAuto.confidence,
              verified: latestAuto.verified,
              source:
                (latestAuto.sources as unknown as { url: string }[] | null)?.[0]?.url ?? null,
            }
          : { overridden: false },
      });
    }

    const previousScore = thesis.integrityScore;
    const score = computeIntegrityScore(
      thesis.assumptions.map((a) => ({
        criticality: a.criticality as Criticality,
        status: a.id === assumptionId ? newStatus : (a.status as AssumptionStatus),
      })),
    );
    if (score !== previousScore) {
      await tx.check.create({ data: { thesisId, score, previousScore, trigger: "MANUAL" } });
      await tx.thesis.update({ where: { id: thesisId }, data: { integrityScore: score } });
    }
    await tx.thesisEvent.create({
      data: {
        thesisId,
        userId,
        type: "OVERRIDDEN",
        data: {
          assumptionId,
          from: target.status,
          to: newStatus,
          note: override?.note ?? null,
          cleared: override === null,
        },
      },
    });
    return { score };
  });
}

/** True if the user already has at least one thesis (drives the empty state). */
export async function userHasTheses(userId: string): Promise<boolean> {
  const count = await prisma.thesis.count({ where: { userId } });
  return count > 0;
}

/**
 * Clone the demo sample theses into the user's own account (the "Load samples"
 * action), only if the dashboard is empty. The emptiness check and the inserts
 * run in one serializable transaction, so a double click cannot clone twice.
 * Returns the number of theses created, or null if the user already had theses.
 */
export async function cloneSamplesForUser(userId: string): Promise<number | null> {
  return prisma.$transaction(
    async (tx) => {
      if ((await tx.thesis.count({ where: { userId } })) > 0) return null;
      const firstCheck = nextCheckAt("WEEKLY", new Date());
      for (const sample of SAMPLE_THESES) {
        await tx.thesis.create({
          data: { ...buildSampleCreateData(sample, userId), nextCheckAt: firstCheck },
        });
      }
      return SAMPLE_THESES.length;
    },
    { isolationLevel: "Serializable" },
  );
}

// ---- Monitoring: schedule, alerts, settings ----

/**
 * Cron only: every thesis that may be due, across users, with just the fields
 * the scheduler needs. Each one is then loaded with its owner's userId.
 */
export async function listScheduledTheses(now: Date): Promise<SchedulableThesis[]> {
  return prisma.thesis.findMany({
    where: {
      checkFrequency: { not: "OFF" },
      OR: [{ nextCheckAt: null }, { nextCheckAt: { lte: now } }],
    },
    select: { id: true, userId: true, checkFrequency: true, nextCheckAt: true },
    orderBy: { nextCheckAt: "asc" },
    take: 500,
  });
}

/**
 * Claim a due thesis before checking it: moves nextCheckAt forward only if it
 * still has the value we read, so two overlapping runs cannot check it twice.
 */
export async function claimThesisForCheck(t: SchedulableThesis, now: Date): Promise<boolean> {
  const { count } = await prisma.thesis.updateMany({
    where: { id: t.id, userId: t.userId, nextCheckAt: t.nextCheckAt },
    data: { nextCheckAt: nextCheckAt(t.checkFrequency, now) },
  });
  return count === 1;
}

export async function setCheckFrequency(
  userId: string,
  thesisId: string,
  frequency: CheckFrequency,
): Promise<boolean> {
  const { count } = await prisma.thesis.updateMany({
    where: { id: thesisId, userId },
    data: { checkFrequency: frequency, nextCheckAt: nextCheckAt(frequency, new Date()) },
  });
  return count === 1;
}

export async function getScoreDropThreshold(userId: string): Promise<number> {
  const s = await prisma.userSettings.findUnique({ where: { userId } });
  return s?.scoreDropThreshold ?? 10;
}

export async function getSettings(userId: string) {
  return (
    (await prisma.userSettings.findUnique({ where: { userId } })) ?? {
      userId,
      emailAlerts: true,
      scoreDropThreshold: 10,
      weeklyDigest: false,
    }
  );
}

export async function updateSettings(
  userId: string,
  data: { scoreDropThreshold?: number; emailAlerts?: boolean; weeklyDigest?: boolean },
) {
  return prisma.userSettings.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
}

export async function listAlerts(userId: string) {
  return prisma.alert.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { thesis: { select: { id: true, claim: true, actor: true } } },
  });
}

export async function unreadAlertCount(userId: string): Promise<number> {
  return prisma.alert.count({ where: { userId, readAt: null } });
}

export async function markAlertsRead(userId: string): Promise<void> {
  await prisma.alert.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}

// ---- Usage and quotas ----

export interface UsageEntry {
  kind: UsageKind;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  webSearchCalls?: number;
  countsTowardQuota?: boolean;
}

export async function logUsage(userId: string, entries: UsageEntry[]): Promise<void> {
  if (entries.length === 0) return;
  await prisma.usageLog.createMany({
    data: entries.map((e) => ({
      userId,
      kind: e.kind,
      model: e.model,
      inputTokens: e.inputTokens ?? 0,
      outputTokens: e.outputTokens ?? 0,
      webSearchCalls: e.webSearchCalls ?? 0,
      countsTowardQuota: e.countsTowardQuota ?? true,
    })),
  });
}

/** Whether the user may run one more operation of this kind today. */
export async function checkQuota(userId: string, kind: UsageKind): Promise<QuotaDecision> {
  const used = await prisma.usageLog.count({
    where: { userId, kind, countsTowardQuota: true, createdAt: { gte: startOfUtcDay() } },
  });
  return decideQuota(kind, used);
}

export { prisma };

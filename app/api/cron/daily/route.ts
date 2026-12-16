// GET /api/cron/daily: Vercel Cron entry (once a day, see vercel.json).
// Requires `Authorization: Bearer ${CRON_SECRET}`; Vercel sends it automatically.
// Checks due theses oldest first until the time budget is spent; leftovers stay
// due and go first next run. Each thesis is claimed before it is checked, so
// overlapping runs never check it twice.

import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { claimThesisForCheck, getThesisById, listScheduledTheses } from "@/lib/db";
import { runThesisCheck } from "@/lib/runCheck";
import { selectDue, withinBudget } from "@/lib/scheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const BUDGET_MS = 240_000;
const PER_THESIS_MS = 60_000; // a slow web-search check, worst case

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const started = Date.now();
  const now = new Date();
  const due = selectDue(await listScheduledTheses(now), now);

  let checked = 0;
  let alerts = 0;
  let failed = 0;
  for (const t of due) {
    if (!withinBudget(started, Date.now(), BUDGET_MS, PER_THESIS_MS)) break;
    if (!(await claimThesisForCheck(t, now))) continue;
    try {
      const thesis = await getThesisById(t.id, t.userId);
      if (!thesis || thesis.assumptions.length === 0) continue;
      const summary = await runThesisCheck(thesis, t.userId, "SCHEDULED");
      if (summary && summary.checked > 0) {
        checked++;
        alerts += summary.alerts;
      } else {
        failed++;
      }
    } catch (err) {
      failed++;
      console.error(`[cron] thesis ${t.id} failed:`, err);
    }
  }

  const result = {
    due: due.length,
    checked,
    failed,
    remaining: due.length - checked - failed,
    alerts,
    seconds: Math.round((Date.now() - started) / 1000),
  };
  console.log("[cron] daily run", result);
  if (result.remaining > 0) {
    console.warn("[cron] due work exceeded one run; leftovers go first tomorrow.");
  }
  return NextResponse.json(result);
}

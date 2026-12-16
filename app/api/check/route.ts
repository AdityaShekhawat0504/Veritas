// POST { thesisId } -> check every assumption against the web as of today and
// record the run. Scoped to the signed-in user; all DB access via lib/db.ts.

import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { checkQuota, getThesisById } from "@/lib/db";
import { runThesisCheck } from "@/lib/runCheck";
import { checkBody, parseBody } from "@/lib/validation";

export const runtime = "nodejs";
// Web search takes 10-40 s per assumption; assumptions run in parallel.
export const maxDuration = 120;

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { data, error } = await parseBody(req, checkBody);
  if (error !== undefined) {
    return NextResponse.json({ error }, { status: 400 });
  }

  const thesis = await getThesisById(data.thesisId, userId);
  if (!thesis) {
    return NextResponse.json({ error: "Thesis not found." }, { status: 404 });
  }
  if (thesis.assumptions.length === 0) {
    return NextResponse.json({ error: "This thesis has no assumptions to check." }, { status: 400 });
  }

  const quota = await checkQuota(userId, "CHECK");
  if (!quota.allowed) {
    return NextResponse.json({ error: quota.message }, { status: 429 });
  }

  try {
    const summary = await runThesisCheck(thesis, userId, "MANUAL");
    if (!summary) {
      return NextResponse.json({ error: "Thesis not found." }, { status: 404 });
    }
    if (summary.checked === 0) {
      return NextResponse.json(
        { error: "The check could not be completed. Please try again." },
        { status: 502 },
      );
    }
    return NextResponse.json({
      integrityScore: summary.score,
      checked: summary.checked,
      total: summary.total,
    });
  } catch (err) {
    console.error("[/api/check] failed:", err);
    return NextResponse.json({ error: "Failed to save the check results." }, { status: 500 });
  }
}

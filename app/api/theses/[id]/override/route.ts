// POST { assumptionId, status, note } -> the user sets an assumption's status.
// POST { assumptionId, status: null } -> remove the override and restore the
// latest automatic check result. Scoped to the signed-in user.

import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { overrideAssumption } from "@/lib/db";
import { overrideBody, parseBody } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }
  const { id } = await params;

  const { data, error } = await parseBody(req, overrideBody);
  if (error !== undefined) {
    return NextResponse.json({ error }, { status: 400 });
  }

  const result = await overrideAssumption(
    userId,
    id,
    data.assumptionId,
    data.status ? { status: data.status, note: data.note } : null,
  );
  if (!result) {
    return NextResponse.json({ error: "Assumption not found." }, { status: 404 });
  }
  return NextResponse.json({ integrityScore: result.score });
}

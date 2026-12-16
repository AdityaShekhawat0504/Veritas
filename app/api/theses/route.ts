// POST a confirmed (decomposed + edited) thesis -> persist via the data layer.
// All DB access goes through lib/db.ts; this route never touches Prisma.

import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { createThesis } from "@/lib/db";
import { parseBody, thesisBody } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { data, error } = await parseBody(req, thesisBody);
  if (error !== undefined) {
    return NextResponse.json({ error }, { status: 400 });
  }

  try {
    const id = await createThesis(data, userId);
    return NextResponse.json({ id });
  } catch (err) {
    console.error("[/api/theses] failed:", err);
    return NextResponse.json({ error: "Failed to save the thesis." }, { status: 500 });
  }
}

// POST { frequency: "OFF" | "DAILY" | "WEEKLY" } -> how often this thesis is
// checked automatically. Scoped to the signed-in user.

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { setCheckFrequency } from "@/lib/db";
import { parseBody } from "@/lib/validation";

export const runtime = "nodejs";

const body = z.object({ frequency: z.enum(["OFF", "DAILY", "WEEKLY"]) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  const { id } = await params;
  const { data, error } = await parseBody(req, body);
  if (error !== undefined) return NextResponse.json({ error }, { status: 400 });
  if (!(await setCheckFrequency(userId, id, data.frequency))) {
    return NextResponse.json({ error: "Thesis not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

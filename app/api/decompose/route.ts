// POST { memo } -> structured thesis (LLM). The OpenAI key never leaves the server.

import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/auth";
import { decomposeMemo } from "@/lib/decompose";
import { checkQuota, logUsage } from "@/lib/db";
import { decomposeBody, parseBody } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { data, error } = await parseBody(req, decomposeBody);
  if (error !== undefined) {
    return NextResponse.json({ error }, { status: 400 });
  }

  const quota = await checkQuota(userId, "DECOMPOSE");
  if (!quota.allowed) {
    return NextResponse.json({ error: quota.message }, { status: 429 });
  }

  try {
    const { thesis, usage } = await decomposeMemo(data.memo);
    await logUsage(userId, [{ kind: "DECOMPOSE", ...usage }]);
    return NextResponse.json({ thesis });
  } catch (err) {
    console.error("[/api/decompose] failed:", err);
    return NextResponse.json(
      { error: "Decomposition failed. Please try again." },
      { status: 502 },
    );
  }
}

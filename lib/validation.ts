// zod schemas for every API input. Routes parse with these and never trust
// the request body's shape. Length caps keep stored rows and prompts bounded.

import { z } from "zod";

export const MAX_MEMO_CHARS = 16_000;

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

export const decomposeBody = z.object({
  memo: z
    .string()
    .trim()
    .min(1, "A memo is required.")
    .max(MAX_MEMO_CHARS, `Please trim the memo to under ${MAX_MEMO_CHARS.toLocaleString()} characters.`),
});

export const checkBody = z.object({
  thesisId: text(64),
});

export const thesisBody = z.object({
  actor: text(200),
  claim: text(1_000),
  direction: z.enum(["long", "short", "hold"]),
  horizon: z.string().trim().max(100),
  conviction: z.enum(["low", "medium", "high"]),
  decision: z.object({
    action: z.string().trim().max(200),
    sizing: optionalText(200),
  }),
  assumptions: z
    .array(
      z.object({
        text: text(1_000),
        criticality: z.enum(["critical", "supporting"]),
        category: z
          .enum(["COMPANY", "INDUSTRY", "MACRO", "REGULATORY", "VALUATION", "OTHER"])
          .default("OTHER"),
        evidence: z
          .array(z.object({ text: text(1_000), source: optionalText(500) }))
          .max(20),
      }),
    )
    .min(1, "A thesis needs at least one assumption.")
    .max(20),
});

export type ThesisBody = z.infer<typeof thesisBody>;

/** Set an override (status + note) or remove it (status null). */
export const overrideBody = z.union([
  z.object({
    assumptionId: text(64),
    status: z.enum(["holding", "weakening", "contradicted"]),
    note: text(1_000).describe("Why you are overriding the check"),
  }),
  z.object({ assumptionId: text(64), status: z.null(), note: z.string().optional() }),
]);

/** Parse a JSON request body. Returns the data or a user-facing error message. */
export async function parseBody<T>(
  req: Request,
  schema: z.ZodType<T>,
): Promise<{ data: T; error?: undefined } | { data?: undefined; error: string }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: "Invalid request body." };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const first = result.error.issues[0];
    const where = first?.path.length ? ` (${first.path.join(".")})` : "";
    return { error: `${first?.message ?? "Invalid input."}${where}` };
  }
  return { data: result.data };
}

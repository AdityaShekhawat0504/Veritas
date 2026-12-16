// assumption -> CheckOutcome, using the OpenAI Responses API with the hosted
// web_search tool. Server-side only.
//
// Sources come ONLY from url_citation annotations on the model's answer, never
// from URLs the model typed. A result without a citation is "unverified": it
// keeps the assumption's prior status, so Veritas never flips a status (and
// never says "contradicted") without evidence a user can click.

import { getOpenAI } from "./openai";
import { CHECK_SYSTEM_PROMPT, checkUserPrompt } from "./prompts";
import type {
  AssumptionStatus,
  CheckConfidence,
  CheckOutcome,
  Source,
} from "./types";

export const CHECK_MODEL = "gpt-5.4-mini";

const STATUSES: readonly AssumptionStatus[] = ["holding", "weakening", "contradicted"];
const CONFIDENCES: readonly CheckConfidence[] = ["LOW", "MEDIUM", "HIGH"];

export interface CheckInput {
  claim: string;
  direction: string;
  horizon: string;
  assumption: { text: string; criticality: string };
  evidence: { text: string; source: string | null }[];
  currentStatus: AssumptionStatus;
}

export interface CheckUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
  webSearchCalls: number;
}

/** Minimal shape of a url_citation annotation (as returned by the SDK). */
export interface CitationAnnotation {
  type: string;
  url?: string;
  title?: string;
}

/** Drop tracking parameters and keep only http(s) URLs. */
export function cleanUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  for (const key of [...u.searchParams.keys()]) {
    if (key.startsWith("utm_")) u.searchParams.delete(key);
  }
  return u.toString();
}

/** Unique sources from url_citation annotations, in citation order. */
export function sourcesFromAnnotations(annotations: CitationAnnotation[]): Source[] {
  const seen = new Set<string>();
  const out: Source[] = [];
  for (const a of annotations) {
    if (a.type !== "url_citation" || !a.url) continue;
    const url = cleanUrl(a.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({ url, title: (a.title || new URL(url).hostname).trim() });
  }
  return out;
}

/** Remove inline markdown citations and emphasis so the reason reads as plain text. */
export function cleanReason(text: string): string {
  return text
    .replace(/\s*\(\s*\[[^\]]*\]\([^)]*\)\s*\)/g, "") // " ([site](url))"
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // "[label](url)" -> "label"
    .replace(/\*\*|__/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Turn the model's three-line answer plus its annotations into a CheckOutcome.
 * Pure. Throws if the answer does not follow the format.
 */
export function toCheckOutcome(
  text: string,
  annotations: CitationAnnotation[],
  priorStatus: AssumptionStatus,
): CheckOutcome {
  const status = text.match(/STATUS:\s*(holding|weakening|contradicted)/i)?.[1]?.toLowerCase();
  const confidence = text.match(/CONFIDENCE:\s*(LOW|MEDIUM|HIGH)/i)?.[1]?.toUpperCase();
  const reasonRaw = text.match(/REASON:\s*([\s\S]+)/i)?.[1];

  if (!status || !STATUSES.includes(status as AssumptionStatus)) {
    throw new Error("The check returned no valid status.");
  }
  if (!reasonRaw || !reasonRaw.trim()) {
    throw new Error("The check returned no reason.");
  }

  const sources = sourcesFromAnnotations(annotations);
  const verified = sources.length > 0;
  const reason = cleanReason(reasonRaw);

  if (!verified) {
    // No evidence: never change the status on the model's word alone.
    return {
      status: priorStatus,
      reason: /no current source/i.test(reason)
        ? reason
        : `Not verified: no current source was found. ${reason}`,
      confidence: "LOW",
      sources: [],
      verified: false,
    };
  }

  return {
    status: status as AssumptionStatus,
    reason,
    confidence: CONFIDENCES.includes(confidence as CheckConfidence)
      ? (confidence as CheckConfidence)
      : "LOW",
    sources,
    verified: true,
  };
}

/** Check one assumption against the web as of today. Throws on API or format failure. */
export async function checkAssumption(
  input: CheckInput,
): Promise<{ outcome: CheckOutcome; usage: CheckUsage }> {
  const client = getOpenAI();
  const today = new Date().toISOString().slice(0, 10);

  const response = await client.responses.create({
    model: CHECK_MODEL,
    tools: [{ type: "web_search" }],
    instructions: CHECK_SYSTEM_PROMPT,
    input: checkUserPrompt({ ...input, today }),
  });

  const annotations: CitationAnnotation[] = [];
  for (const item of response.output) {
    if (item.type !== "message") continue;
    for (const part of item.content) {
      if (part.type === "output_text") annotations.push(...(part.annotations as CitationAnnotation[]));
    }
  }

  const outcome = toCheckOutcome(response.output_text ?? "", annotations, input.currentStatus);
  return {
    outcome,
    usage: {
      model: CHECK_MODEL,
      inputTokens: response.usage?.input_tokens ?? 0,
      outputTokens: response.usage?.output_tokens ?? 0,
      webSearchCalls: response.output.filter((o) => o.type === "web_search_call").length,
    },
  };
}

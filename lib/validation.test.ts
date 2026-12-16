import { describe, expect, it } from "vitest";
import { MAX_MEMO_CHARS, decomposeBody, thesisBody } from "./validation";

const thesis = {
  actor: "Analyst",
  claim: "NVIDIA keeps its data-centre lead.",
  direction: "long",
  horizon: "12 months",
  conviction: "high",
  decision: { action: "buy", sizing: "" },
  assumptions: [
    { text: "Hyperscaler capex keeps growing.", criticality: "critical", evidence: [{ text: "Guidance up", source: null }] },
  ],
};

describe("thesisBody", () => {
  it("accepts a valid thesis and normalises empty sizing to null", () => {
    const r = thesisBody.safeParse(thesis);
    expect(r.success).toBe(true);
    expect(r.success && r.data.decision.sizing).toBeNull();
  });

  it("rejects bad enums and evidence without text", () => {
    expect(thesisBody.safeParse({ ...thesis, direction: "up" }).success).toBe(false);
    const badEvidence = { ...thesis, assumptions: [{ ...thesis.assumptions[0], evidence: [{ source: "x" }] }] };
    expect(thesisBody.safeParse(badEvidence).success).toBe(false);
  });

  it("requires at least one assumption", () => {
    expect(thesisBody.safeParse({ ...thesis, assumptions: [] }).success).toBe(false);
  });
});

describe("decomposeBody", () => {
  it("caps memo length", () => {
    expect(decomposeBody.safeParse({ memo: "x".repeat(MAX_MEMO_CHARS + 1) }).success).toBe(false);
    expect(decomposeBody.safeParse({ memo: "  " }).success).toBe(false);
  });
});

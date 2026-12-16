import { describe, expect, it } from "vitest";
import { cleanReason, cleanUrl, sourcesFromAnnotations, toCheckOutcome } from "./check";

const nvidia = {
  type: "url_citation",
  url: "https://investor.nvidia.com/results?utm_source=openai",
  title: "NVIDIA Q3 FY27 results",
};

describe("toCheckOutcome", () => {
  it("maps a cited answer to a verified outcome", () => {
    const text =
      "STATUS: holding\nCONFIDENCE: HIGH\nREASON: Data center revenue rose to $107.6B in Q3 FY27 ([investor.nvidia.com](https://investor.nvidia.com/results?utm_source=openai)).";
    const o = toCheckOutcome(text, [nvidia], "weakening");
    expect(o).toEqual({
      status: "holding",
      confidence: "HIGH",
      reason: "Data center revenue rose to $107.6B in Q3 FY27.",
      sources: [{ url: "https://investor.nvidia.com/results", title: "NVIDIA Q3 FY27 results" }],
      verified: true,
    });
  });

  it("never changes status without a citation, even for 'contradicted'", () => {
    const o = toCheckOutcome("STATUS: contradicted\nCONFIDENCE: HIGH\nREASON: Demand collapsed.", [], "holding");
    expect(o.status).toBe("holding");
    expect(o.verified).toBe(false);
    expect(o.confidence).toBe("LOW");
    expect(o.sources).toEqual([]);
    expect(o.reason).toMatch(/^Not verified/);
  });

  it("ignores URLs the model typed without an annotation", () => {
    const text = "STATUS: weakening\nCONFIDENCE: MEDIUM\nREASON: See https://made-up.example.com/report.";
    const o = toCheckOutcome(text, [{ type: "file_citation" }], "holding");
    expect(o.verified).toBe(false);
    expect(o.sources).toEqual([]);
  });

  it("is case-insensitive and defaults a missing confidence to LOW", () => {
    const o = toCheckOutcome("status: Weakening\nreason: Margins slipped.", [nvidia], "holding");
    expect(o.status).toBe("weakening");
    expect(o.confidence).toBe("LOW");
  });

  it("throws on an answer that breaks the format", () => {
    expect(() => toCheckOutcome("I think it is fine.", [nvidia], "holding")).toThrow(/status/);
    expect(() => toCheckOutcome("STATUS: holding\nCONFIDENCE: HIGH", [nvidia], "holding")).toThrow(/reason/);
  });
});

describe("sourcesFromAnnotations", () => {
  it("dedupes, strips utm params and drops non-http URLs", () => {
    const s = sourcesFromAnnotations([
      nvidia,
      { ...nvidia, url: "https://investor.nvidia.com/results" },
      { type: "url_citation", url: "javascript:alert(1)", title: "x" },
      { type: "url_citation", url: "https://www.reuters.com/a" },
    ]);
    expect(s).toEqual([
      { url: "https://investor.nvidia.com/results", title: "NVIDIA Q3 FY27 results" },
      { url: "https://www.reuters.com/a", title: "www.reuters.com" },
    ]);
  });
});

describe("helpers", () => {
  it("cleanUrl rejects junk", () => {
    expect(cleanUrl("not a url")).toBeNull();
    expect(cleanUrl("ftp://x.com/a")).toBeNull();
  });

  it("cleanReason removes markdown links and emphasis", () => {
    expect(cleanReason("**$5B** in sales [Reuters](https://r.com) ([sec.gov](https://sec.gov))")).toBe(
      "$5B in sales Reuters",
    );
  });
});

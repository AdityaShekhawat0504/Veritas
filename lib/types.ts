// Single source of truth for shared domain types.
// String-union types mirror the (untyped) String columns in the Prisma schema.

export type Direction = "long" | "short" | "hold";
export type Conviction = "low" | "medium" | "high";
export type Criticality = "critical" | "supporting";
export type AssumptionStatus = "holding" | "weakening" | "contradicted";
export type AssumptionCategory =
  | "COMPANY"
  | "INDUSTRY"
  | "MACRO"
  | "REGULATORY"
  | "VALUATION"
  | "OTHER";
export type CheckConfidence = "LOW" | "MEDIUM" | "HIGH";
export type AssumptionCheckKind = "AUTO" | "OVERRIDE" | "FAILED";

/** A web source, taken only from the model's url_citation annotations. */
export interface Source {
  url: string;
  title: string;
}

/** One entry in an assumption's check history. */
export interface AssumptionCheckEntry {
  id: string;
  kind: AssumptionCheckKind;
  status: AssumptionStatus;
  reason: string;
  confidence: CheckConfidence | null;
  sources: Source[];
  verified: boolean;
  overrideNote: string | null;
  createdAt: Date;
}

export interface Evidence {
  id: string;
  assumptionId: string;
  text: string;
  source: string | null;
}

export interface Assumption {
  id: string;
  thesisId: string;
  text: string;
  criticality: Criticality;
  status: AssumptionStatus;
  reason: string | null;
  source: string | null;
  lastChecked: Date | null;
  category: AssumptionCategory;
  confidence: CheckConfidence | null;
  verified: boolean;
  overridden: boolean;
  evidence: Evidence[];
  checks: AssumptionCheckEntry[];
}

export interface Decision {
  id: string;
  thesisId: string;
  action: string;
  sizing: string | null;
}

export interface Check {
  id: string;
  thesisId: string;
  score: number;
  createdAt: Date;
}

export interface Thesis {
  id: string;
  actor: string;
  claim: string;
  direction: Direction;
  horizon: string;
  conviction: Conviction;
  integrityScore: number;
  checkFrequency: "OFF" | "DAILY" | "WEEKLY";
  nextCheckAt: Date | null;
  lastCheckedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** A thesis with the relations the detail page needs. */
export interface ThesisWithRelations extends Thesis {
  assumptions: Assumption[];
  decision: Decision | null;
  checks: Check[];
}

/** A thesis with just enough for a dashboard card. */
export interface ThesisCardData extends Thesis {
  assumptions: Pick<Assumption, "criticality" | "status">[];
}

/** Shape returned by the decompose LLM call (no DB ids yet). */
export interface DecomposedThesis {
  claim: string;
  direction: Direction;
  horizon: string;
  conviction: Conviction;
  decision: { action: string; sizing: string | null };
  assumptions: {
    text: string;
    criticality: Criticality;
    category: AssumptionCategory;
    evidence: { text: string; source: string | null }[];
  }[];
}

/** Result of checking one assumption with web search (see lib/check.ts). */
export interface CheckOutcome {
  status: AssumptionStatus;
  reason: string;
  confidence: CheckConfidence;
  sources: Source[];
  /** True only if at least one cited source backs the result. */
  verified: boolean;
}

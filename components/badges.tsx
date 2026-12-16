// Small presentational badges/chips shared across screens.
import type {
  AssumptionCategory,
  AssumptionStatus,
  CheckConfidence,
  Conviction,
  Criticality,
  Direction,
} from "@/lib/types";

export const CATEGORY_LABEL: Record<AssumptionCategory, string> = {
  COMPANY: "Company",
  INDUSTRY: "Industry",
  MACRO: "Macro",
  REGULATORY: "Regulatory",
  VALUATION: "Valuation",
  OTHER: "Other",
};

export function CategoryTag({ category }: { category: AssumptionCategory }) {
  return (
    <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ink-muted ring-1 ring-inset ring-border">
      {CATEGORY_LABEL[category]}
    </span>
  );
}

export function ConfidenceBadge({ confidence }: { confidence: CheckConfidence }) {
  const bars = { LOW: 1, MEDIUM: 2, HIGH: 3 }[confidence];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted" title={`${confidence.toLowerCase()} confidence`}>
      <span className="flex items-end gap-0.5" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={`w-1 rounded-sm ${i <= bars ? "bg-ink-muted" : "bg-border-strong"}`}
            style={{ height: 4 + i * 3 }}
          />
        ))}
      </span>
      <span className="capitalize">{confidence.toLowerCase()} confidence</span>
    </span>
  );
}

/** Shown when the latest check found no citable source. */
export function UnverifiedBadge() {
  return (
    <span
      className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-weakening ring-1 ring-inset ring-weakening/30"
      title="No current source was found, so the status was not changed."
    >
      Unverified
    </span>
  );
}

export function OverriddenBadge() {
  return (
    <span
      className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent ring-1 ring-inset ring-accent/30"
      title="You set this status by hand. Automatic checks are recorded but do not replace it."
    >
      Your override
    </span>
  );
}

export function StatusChip({ status }: { status: AssumptionStatus }) {
  const map: Record<AssumptionStatus, { label: string; cls: string; dot: string }> = {
    holding: {
      label: "Holding",
      cls: "bg-holding/10 text-holding ring-holding/30",
      dot: "bg-holding",
    },
    weakening: {
      label: "Weakening",
      cls: "bg-weakening/10 text-weakening ring-weakening/30",
      dot: "bg-weakening",
    },
    contradicted: {
      label: "Contradicted",
      cls: "bg-contradicted/10 text-contradicted ring-contradicted/30",
      dot: "bg-contradicted",
    },
  };
  const { label, cls, dot } = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

export function CriticalityTag({ criticality }: { criticality: Criticality }) {
  const isCritical = criticality === "critical";
  return (
    <span
      className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset ${
        isCritical
          ? "bg-accent-soft text-accent ring-accent/30"
          : "bg-surface-2 text-ink-faint ring-border"
      }`}
    >
      {isCritical ? "Critical" : "Supporting"}
    </span>
  );
}

export function DirectionBadge({ direction }: { direction: Direction }) {
  const map: Record<Direction, string> = {
    long: "text-holding",
    short: "text-contradicted",
    hold: "text-ink-muted",
  };
  return (
    <span className={`text-xs font-semibold uppercase tracking-wide ${map[direction]}`}>
      {direction}
    </span>
  );
}

export function ConvictionBadge({ conviction }: { conviction: Conviction }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
      <span className="text-ink-faint">Conviction</span>
      <span className="font-medium capitalize text-ink">{conviction}</span>
    </span>
  );
}

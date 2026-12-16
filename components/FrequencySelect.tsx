"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Frequency = "OFF" | "DAILY" | "WEEKLY";

/** How often Veritas checks this thesis on its own. */
export function FrequencySelect({ thesisId, value }: { thesisId: string; value: Frequency }) {
  const router = useRouter();
  const [current, setCurrent] = useState(value);
  const [, startRefresh] = useTransition();
  const [error, setError] = useState(false);

  async function change(next: Frequency) {
    const prev = current;
    setCurrent(next);
    setError(false);
    const res = await fetch(`/api/theses/${thesisId}/frequency`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ frequency: next }),
    });
    if (!res.ok) {
      setCurrent(prev);
      setError(true);
      return;
    }
    startRefresh(() => router.refresh());
  }

  return (
    <label className="flex w-full items-center justify-between gap-2 text-xs text-ink-faint">
      Auto-check
      <select
        value={current}
        onChange={(e) => change(e.target.value as Frequency)}
        className={`rounded border bg-surface-2 px-1.5 py-1 text-xs text-ink focus:outline-none ${error ? "border-contradicted" : "border-border focus:border-accent/50"}`}
      >
        <option value="WEEKLY">Weekly</option>
        <option value="DAILY">Daily</option>
        <option value="OFF">Off</option>
      </select>
    </label>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { AssumptionStatus } from "@/lib/types";

/**
 * Lets the analyst set an assumption's status by hand with a note, or remove
 * their override to go back to the latest automatic check.
 */
export function OverrideControl({
  thesisId,
  assumptionId,
  status,
  overridden,
}: {
  thesisId: string;
  assumptionId: string;
  status: AssumptionStatus;
  overridden: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState<AssumptionStatus>(status);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [, startRefresh] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function submit(body: object) {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/theses/${thesisId}/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assumptionId, ...body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Could not save.");
      setOpen(false);
      setNote("");
      startRefresh(() => router.refresh());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-xs text-ink-faint transition-colors hover:text-accent"
        >
          Override status
        </button>
        {overridden && (
          <button
            type="button"
            disabled={saving}
            onClick={() => submit({ status: null })}
            className="text-xs text-ink-faint transition-colors hover:text-accent disabled:opacity-50"
          >
            {saving ? "Restoring…" : "Remove override"}
          </button>
        )}
        {error && <span className="text-xs text-contradicted">{error}</span>}
      </div>
    );
  }

  return (
    <form
      className="mt-1 flex flex-col gap-2 rounded-lg border border-border bg-surface-2 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ status: next, note });
      }}
    >
      <div className="flex items-center gap-2">
        <label htmlFor={`ov-${assumptionId}`} className="text-xs text-ink-muted">
          Set status
        </label>
        <select
          id={`ov-${assumptionId}`}
          value={next}
          onChange={(e) => setNext(e.target.value as AssumptionStatus)}
          className="rounded border border-border bg-surface px-2 py-1 text-xs text-ink focus:border-accent/50 focus:outline-none"
        >
          <option value="holding">Holding</option>
          <option value="weakening">Weakening</option>
          <option value="contradicted">Contradicted</option>
        </select>
      </div>
      <textarea
        required
        maxLength={1000}
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Why? e.g. Management confirmed on the Q3 call that…"
        className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent/50 focus:outline-none"
      />
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={saving || note.trim().length === 0}
          className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save override"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs text-ink-faint hover:text-ink"
        >
          Cancel
        </button>
        {error && <span className="text-xs text-contradicted">{error}</span>}
      </div>
    </form>
  );
}

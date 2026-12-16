import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { getSettings, updateSettings } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings · Veritas" };

const form = z.object({ scoreDropThreshold: z.coerce.number().int().min(1).max(100) });

async function save(formData: FormData) {
  "use server";
  const userId = await requireUserId();
  if (!userId) redirect("/signin");
  const parsed = form.safeParse({ scoreDropThreshold: formData.get("scoreDropThreshold") });
  if (!parsed.success) return;
  await updateSettings(userId, parsed.data);
  revalidatePath("/settings");
}

export default async function SettingsPage() {
  const userId = await requireUserId();
  if (!userId) redirect("/signin");
  const s = await getSettings(userId);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Settings</h1>

      <form action={save} className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <h2 className="text-base font-semibold text-ink">Alerts</h2>
        <p className="mt-1 text-sm text-ink-muted">
          You always get an alert when a critical assumption is contradicted or any assumption gets
          worse. Score alerts fire when integrity falls by at least this many points in one check.
        </p>
        <label className="mt-5 flex items-center gap-3 text-sm text-ink-muted">
          Score drop threshold
          <input
            name="scoreDropThreshold"
            type="number"
            min={1}
            max={100}
            defaultValue={s.scoreDropThreshold}
            className="w-20 rounded-md border border-border bg-surface-2 px-2 py-1.5 text-ink focus:border-accent/50 focus:outline-none"
          />
          points
        </label>
        <button
          type="submit"
          className="mt-5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90"
        >
          Save
        </button>
        <p className="mt-4 text-xs text-ink-faint">Email alerts are coming soon. Alerts appear in the app today.</p>
      </form>
    </div>
  );
}

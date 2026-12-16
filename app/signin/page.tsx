import { redirect } from "next/navigation";
import { auth, signIn } from "@/lib/auth";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Sign in · Veritas" };

export default async function SignInPage() {
  // Already signed in? Skip the gate.
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-5xl items-center gap-12 lg:grid-cols-2">
      <div className="hidden lg:block">
        <h1 className="text-3xl font-semibold leading-tight tracking-tight text-ink">
          The monitoring layer for your investment theses.
        </h1>
        <ul className="mt-6 space-y-4 text-sm text-ink-muted">
          {[
            ["Structure", "Paste a memo. Get the claim, the load-bearing assumptions and their evidence."],
            ["Monitor", "Each assumption is checked against current sources, with every citation shown."],
            ["Record", "Integrity score, full check history and your overrides: a dated decision record."],
          ].map(([t, d]) => (
            <li key={t} className="flex gap-3">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />
              <span>
                <span className="font-medium text-ink">{t}. </span>
                {d}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="w-full rounded-2xl border border-border bg-surface p-8 shadow-2xl shadow-black/30">
        <Logo size="lg" />
        <h2 className="mt-6 text-xl font-semibold tracking-tight text-ink">Sign in to Veritas</h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Your theses are private to your account. Nothing you paste is shared.
        </p>

        <form
          className="mt-6"
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/" });
          }}
        >
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-3 rounded-lg border border-border-strong bg-surface-2 px-4 py-2.5 text-sm font-medium text-ink shadow-sm transition-colors hover:border-accent/50 hover:text-accent"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden>
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
              <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
            </svg>
            Continue with Google
          </button>
        </form>
        <p className="mt-6 text-xs leading-relaxed text-ink-faint">
          Veritas reports on the assumptions behind your decisions. It is not investment advice.
          See <a href="/privacy" className="underline hover:text-ink-muted">Privacy</a>.
        </p>
      </div>
    </div>
  );
}

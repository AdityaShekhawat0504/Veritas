import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import { auth } from "@/lib/auth";
import { unreadAlertCount } from "@/lib/db";
import { UserMenu } from "@/components/UserMenu";
import { Logo } from "@/components/Logo";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Veritas",
  description:
    "Veritas turns an investment memo into assumptions it monitors with cited sources, and tells you when the reason you invested stops being true.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const signedIn = !!session?.user;
  const unread = session?.user?.id ? await unreadAlertCount(session.user.id) : 0;

  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <header className="sticky top-0 z-20 border-b border-border/80 bg-canvas/75 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
            <Logo href="/" />
            {signedIn ? (
              <div className="flex items-center gap-3">
                <nav className="flex items-center gap-1 text-sm">
                  <Link
                    href="/"
                    className="rounded-md px-3 py-1.5 text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/alerts"
                    className="relative rounded-md px-3 py-1.5 text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    Alerts
                    {unread > 0 && (
                      <span className="ml-1.5 rounded-full bg-contradicted px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {unread}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/settings"
                    className="rounded-md px-3 py-1.5 text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    Settings
                  </Link>
                  <Link
                    href="/thesis/new"
                    className="rounded-md bg-accent px-3.5 py-1.5 font-medium text-white shadow-sm shadow-accent/20 transition-colors hover:bg-accent/90"
                  >
                    New thesis
                  </Link>
                </nav>
                <div className="h-5 w-px bg-border" />
                <UserMenu />
              </div>
            ) : (
              <Link
                href="/signin"
                className="rounded-md border border-border-strong bg-surface px-3.5 py-1.5 text-sm font-medium text-ink transition-colors hover:border-accent/50 hover:text-accent"
              >
                Sign in
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>

        <footer className="border-t border-border/80">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-6 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between">
            <span>
              Veritas reports on the assumptions behind your decisions. It is not investment advice.
            </span>
            <nav className="flex gap-4">
              <Link href="/privacy" className="hover:text-ink-muted">
                Privacy
              </Link>
              <Link href="/imprint" className="hover:text-ink-muted">
                Imprint
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}

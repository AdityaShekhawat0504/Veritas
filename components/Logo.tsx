import Link from "next/link";

/** The Veritas mark + wordmark. */
export function Logo({ href = "/", size = "md" }: { href?: string; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-9 w-9" : "h-7 w-7";
  const icon = size === "lg" ? "h-5 w-5" : "h-4 w-4";
  const text = size === "lg" ? "text-lg" : "text-[15px]";
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <span
        className={`grid ${box} place-items-center rounded-lg bg-accent-soft text-accent ring-1 ring-inset ring-accent/30`}
      >
        <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3 4 6v6c0 4.5 3.4 7.5 8 9 4.6-1.5 8-4.5 8-9V6l-8-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      </span>
      <span className={`${text} font-semibold tracking-tight text-ink`}>Veritas</span>
    </Link>
  );
}

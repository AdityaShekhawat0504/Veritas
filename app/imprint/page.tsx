export const metadata = { title: "Imprint · Veritas" };

// TODO(Aditya): the Impressum (§ 5 DDG) is written by the operator, never generated.
export default function ImprintPage() {
  return (
    <article className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Imprint</h1>
      <p className="mt-4 text-sm text-ink-faint">TODO: operator details (Impressum).</p>
    </article>
  );
}

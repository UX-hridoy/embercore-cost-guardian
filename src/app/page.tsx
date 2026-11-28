/**
 * Starter page. It exists to prove the foundation works: fonts load,
 * tokens resolve and Tailwind utilities are generated from them.
 * The Feature Engineer replaces it with the dashboard in Phase 5.
 */
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <section className="border-border bg-card w-full max-w-md rounded-2xl border p-8">
        <p className="text-muted-foreground font-mono text-xs tracking-widest uppercase">
          Embercore
        </p>
        <h1 className="mt-2 text-2xl">Cost Guardian</h1>
        <p className="text-muted-foreground mt-3 text-sm">
          The foundation is ready. Tokens, components and screens come next.
        </p>
      </section>
    </main>
  );
}

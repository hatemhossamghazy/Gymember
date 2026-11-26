"use client";

export default function Error() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md rounded-2xl border border-destructive/20 bg-card p-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-destructive">Library unavailable</p>
        <h1 className="mt-2 text-xl font-semibold">Exercises could not be loaded</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Refresh the page and try again.</p>
      </div>
    </main>
  );
}

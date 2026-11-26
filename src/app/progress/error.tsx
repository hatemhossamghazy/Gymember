"use client";

import Link from "next/link";

export default function ProgressError({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md rounded-2xl border border-white/[0.08] bg-card p-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-destructive">Progress unavailable</p>
        <h1 className="mt-2 text-xl font-semibold">Your progress could not be loaded</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Return to your workouts and try loading your local progress again.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button type="button" onClick={reset} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">
            Try again
          </button>
          <Link href="/workout" className="rounded-lg border border-border px-3 py-2 text-xs font-semibold">
            View workouts
          </Link>
        </div>
      </div>
    </main>
  );
}

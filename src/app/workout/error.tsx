"use client";

export default function WorkoutError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md rounded-2xl border border-destructive/20 bg-card p-6 text-center">
        <h1 className="text-lg font-semibold">Workout workspace unavailable</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          We could not load your plan. Try again, and we will keep your workout data separate from the UI.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
        >
          Try again
        </button>
      </div>
    </main>
  );
}

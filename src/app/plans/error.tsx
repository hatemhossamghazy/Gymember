"use client";

export default function Error() {
  return <main className="flex min-h-screen items-center justify-center bg-background px-4"><div className="rounded-2xl border border-destructive/20 bg-card p-6 text-center"><h1 className="text-xl font-semibold">Plans could not be loaded</h1><p className="mt-2 text-sm text-muted-foreground">Refresh and try again.</p></div></main>;
}

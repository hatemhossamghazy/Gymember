import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md rounded-2xl border border-white/[0.08] bg-card p-7 text-center">
        <Search className="mx-auto size-8 text-muted-foreground/60" />
        <h1 className="mt-4 text-xl font-semibold">Exercise not found</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">This exercise is not part of the current catalog.</p>
        <Link href="/exercises" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"><ArrowLeft className="size-3.5" /> Browse exercises</Link>
      </div>
    </main>
  );
}

export default function Loading() {
  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-16 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-[1280px] animate-pulse space-y-5">
        <div className="h-4 w-36 rounded bg-white/[0.08]" />
        <div className="h-12 w-72 rounded bg-white/[0.08]" />
        <div className="h-20 rounded-2xl bg-card" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><div className="h-56 rounded-2xl bg-card" /><div className="h-56 rounded-2xl bg-card" /><div className="h-56 rounded-2xl bg-card" /></div>
      </div>
    </main>
  );
}

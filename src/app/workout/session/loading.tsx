export default function WorkoutSessionLoading() {
  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
      <div className="mx-auto max-w-[1100px] animate-pulse space-y-5">
        <div className="h-4 w-32 rounded bg-white/[0.08]" />
        <div className="h-10 w-64 rounded bg-white/[0.08]" />
        <div className="h-24 rounded-2xl bg-card" />
        <div className="h-56 rounded-2xl bg-card" />
      </div>
    </main>
  );
}

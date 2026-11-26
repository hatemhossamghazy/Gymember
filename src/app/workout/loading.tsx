export default function WorkoutLoading() {
  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
      <div className="mx-auto max-w-[1280px] animate-pulse">
        <div className="h-4 w-28 rounded bg-white/[0.08]" />
        <div className="mt-8 h-10 w-64 rounded bg-white/[0.08]" />
        <div className="mt-3 h-4 w-full max-w-xl rounded bg-white/[0.06]" />
        <div className="mt-8 grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_360px]">
          <div className="h-[520px] rounded-2xl border border-white/[0.07] bg-card" />
          <div className="h-[520px] rounded-2xl border border-white/[0.07] bg-card" />
        </div>
      </div>
    </main>
  );
}

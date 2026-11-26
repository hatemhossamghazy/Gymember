import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CircleDot,
  Dumbbell,
  LayoutDashboard,
  Plus,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { AuthControls } from "@/features/auth/auth-controls";
import { GymStatusDirectory } from "@/features/workouts/gym-status-directory";
import { OverviewTraining } from "@/features/workouts/overview-training";
import { TrainingSnapshot } from "@/features/workouts/training-snapshot";

const navigation: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "#overview", label: "Overview", icon: LayoutDashboard },
  { href: "/workout", label: "Workouts", icon: Dumbbell },
  { href: "/progress", label: "Progress", icon: Activity },
  { href: "/exercises", label: "Exercises", icon: BookOpen },
  { href: "/plans", label: "Plans", icon: CalendarDays },
];

function Brand() {
  return (
    <Link href="#overview" className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_8px_24px_-10px_oklch(0.84_0.2_137/65%)]">
        <Dumbbell className="size-5" strokeWidth={2.5} />
      </span>
      <span className="text-[15px] font-black tracking-[0.16em]">
        GYM<span className="text-primary">VERSE</span>
      </span>
    </Link>
  );
}

function NavigationLinks({ mobile = false }: { mobile?: boolean }) {
  const links = navigation;

  return (
    <nav
      aria-label={mobile ? "Mobile navigation" : "Main navigation"}
      className={mobile ? "grid grid-cols-5 gap-1" : "space-y-1.5"}
    >
      {links.map(({ href, label, icon: Icon }, index) => {
        const selected = index === 0;
        return (
          <Link
            key={label}
            href={href}
            aria-current={selected ? "page" : undefined}
            className={
              mobile
                ? `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium transition-colors ${
                    selected
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                  }`
                : `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${
                    selected
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                  }`
            }
          >
            <Icon className="size-[17px]" strokeWidth={1.8} />
            <span>{label}</span>
            {!mobile && selected && (
              <span className="ml-auto size-1.5 rounded-full bg-primary" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-white/[0.06] bg-sidebar px-5 py-7 lg:flex">
      <Brand />
      <div className="mt-12">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/65">
          Workspace
        </p>
        <NavigationLinks />
      </div>
      <div className="mt-auto rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
        <div className="mb-3 flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Sparkles className="size-[18px]" />
        </div>
        <p className="text-sm font-semibold">Your progress, your pace</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Keep your training history and plans on this device.
        </p>
        <Link
          href="/progress"
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary"
        >
          View progress <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <div className="mt-5 flex items-center gap-3 border-t border-white/[0.07] pt-5">
        <div className="flex size-9 items-center justify-center rounded-full bg-[linear-gradient(135deg,#40534a,#a9bd9e)] text-xs font-bold text-white">
          G
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold">Local training data</p>
          <p className="text-[11px] text-muted-foreground">An account is optional</p>
        </div>
      </div>
    </aside>
  );
}

function ProgressOverviewCard() {
  return (
    <section
      id="progress"
      className="rounded-2xl border border-primary/15 bg-primary/[0.055] p-5 sm:p-6"
      aria-labelledby="progress-overview-title"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary/70">
            Progress
          </p>
          <h2 id="progress-overview-title" className="mt-1 text-lg font-semibold">
            Understand your training
          </h2>
        </div>
        <Activity className="size-5 text-primary" />
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        See your completed volume, exercise trends, and personal records from workouts stored in this browser.
      </p>
      <Link
        href="/progress"
        className="mt-4 flex items-center justify-between rounded-xl border border-primary/15 bg-background/30 px-3.5 py-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
      >
        Open progress dashboard <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}

function ExerciseLibraryCard() {
  return (
    <section
      className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6"
      aria-labelledby="exercise-library-title"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Training reference
          </p>
          <h2 id="exercise-library-title" className="mt-1 text-lg font-semibold">
            Find your next movement
          </h2>
        </div>
        <BookOpen className="size-5 text-primary" />
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Browse technique notes, equipment, and your history for every catalog exercise.
      </p>
      <Link
        href="/exercises"
        className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.07] px-3.5 py-3 text-xs font-semibold transition-colors hover:bg-white/[0.04]"
      >
        Open exercise library <ArrowRight className="size-4 text-primary" />
      </Link>
    </section>
  );
}

function PlansOverviewCard() {
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="plans-overview-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Training structure</p>
          <h2 id="plans-overview-title" className="mt-1 text-lg font-semibold">Build your own plan</h2>
        </div>
        <CalendarDays className="size-5 text-primary" />
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">Create custom days, configure exercises, and keep your week organized locally.</p>
      <Link href="/plans" className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.07] px-3.5 py-3 text-xs font-semibold transition-colors hover:bg-white/[0.04]">Manage workout plans <ArrowRight className="size-4 text-primary" /></Link>
    </section>
  );
}

export function AppShell() {
  return (
    <div id="overview" className="min-h-screen bg-background">
      <Sidebar />

      <div className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-background/85 px-4 py-3 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between">
            <div className="lg:hidden">
              <Brand />
            </div>
            <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex">
              <span>Workspace</span>
              <span className="text-white/20">/</span>
              <span className="text-foreground">Overview</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <AuthControls />
              <span className="rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-[10px] font-medium text-muted-foreground">Local data</span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 pb-28 pt-7 sm:px-7 sm:pt-9 lg:px-10 lg:pb-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/15 bg-primary/[0.055] px-4 py-3">
            <p className="flex items-center gap-2 text-xs text-primary/90">
              <CircleDot className="size-3.5" />
              <span className="font-semibold">Personal training</span>
              <span className="hidden text-primary/60 sm:inline">·</span>
              <span className="hidden text-primary/70 sm:inline">Workout data stays in this browser</span>
            </p>
            <span className="rounded-md border border-primary/20 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-primary/80">
              Offline first
            </span>
          </div>

          <section aria-labelledby="welcome-title" className="mb-7">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-primary" />
                  YOUR TRAINING SPACE
                </p>
                <h1 id="welcome-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Show up. Get stronger.
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                  Plan sessions, track your training, and keep your progress with you.
                </p>
              </div>
              <Link
                href="/workout"
                className={buttonVariants({
                  className: "h-10 rounded-xl px-4 text-xs font-bold",
                })}
              >
                <Plus className="size-4" />
                Plan a workout
              </Link>
            </div>
          </section>

          <TrainingSnapshot />

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]">
            <OverviewTraining />
            <div className="space-y-4">
              <GymStatusDirectory />
              <ProgressOverviewCard />
              <ExerciseLibraryCard />
              <PlansOverviewCard />
              <section
                className="relative overflow-hidden rounded-2xl border border-primary/15 bg-[linear-gradient(145deg,oklch(0.19_0.04_145),oklch(0.16_0.025_255)_72%)] p-5 sm:p-6"
                aria-labelledby="next-step-title"
              >
                <div className="absolute -right-10 -top-10 size-40 rounded-full bg-primary/[0.08] blur-3xl" />
                <div className="relative">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <CalendarDays className="size-[18px]" />
                  </span>
                  <h2 id="next-step-title" className="mt-4 text-lg font-semibold">
                    Make today count
                  </h2>
                  <p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
                    A little progress adds up. Your next workout is ready when you are.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link
                      href="/workout"
                      className={buttonVariants({ className: "h-9 rounded-xl px-3.5 text-xs font-bold" })}
                    >
                      Open workout log <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-sidebar/95 px-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden">
        <NavigationLinks mobile />
      </nav>
    </div>
  );
}

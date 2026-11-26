"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Dumbbell,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";

import {
  deleteCustomWorkoutPlan,
  getExerciseCatalog,
  getWorkoutPlans,
  saveCustomWorkoutPlan,
} from "./repository";
import type { Exercise, PlannedExercise, WorkoutDay, WorkoutPlan } from "./types";

function localId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `${prefix}-${crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createDay(index: number): WorkoutDay {
  return {
    id: localId("day"),
    name: `Day ${index + 1}`,
    description: "",
    dayType: "workout",
    durationMinutes: 45,
    exercises: [],
  };
}

function createPlan(): WorkoutPlan {
  return {
    id: localId("plan"),
    name: "",
    description: "",
    goal: "",
    weekNumber: 1,
    completedSessions: 0,
    plannedSessions: 0,
    isCustom: true,
    days: [createDay(0)],
  };
}

function toPlannedExercise(exercise: Exercise): PlannedExercise {
  return { ...exercise, targetSets: 3, repRange: "8–12 reps", restSeconds: 90 };
}

function move<T>(items: T[], index: number, direction: -1 | 1) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= items.length) return items;
  const next = [...items];
  [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
  return next;
}

function PlanEditor({
  initialPlan,
  catalog,
  onCancel,
  onSaved,
}: {
  initialPlan: WorkoutPlan;
  catalog: Exercise[];
  onCancel: () => void;
  onSaved: (plan: WorkoutPlan) => void;
}) {
  const [plan, setPlan] = useState(initialPlan);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function updatePlan(patch: Partial<WorkoutPlan>) {
    setPlan((current) => ({ ...current, ...patch }));
  }

  function updateDay(dayId: string, patch: Partial<WorkoutDay>) {
    setPlan((current) => ({ ...current, days: current.days.map((day) => day.id === dayId ? { ...day, ...patch } : day) }));
  }

  function updateDayExercises(dayId: string, exercises: PlannedExercise[]) {
    setPlan((current) => ({ ...current, days: current.days.map((day) => day.id === dayId ? { ...day, exercises } : day) }));
  }

  function addDay() {
    setPlan((current) => ({ ...current, days: [...current.days, createDay(current.days.length)] }));
  }

  function removeDay(dayId: string) {
    if (plan.days.length <= 1) return;
    setPlan((current) => ({ ...current, days: current.days.filter((day) => day.id !== dayId) }));
  }

  async function save() {
    const name = plan.name.trim();
    if (!name) {
      setError("Give your plan a name before saving.");
      return;
    }
    if (plan.days.length === 0) {
      setError("Add at least one workout day.");
      return;
    }
    if (!plan.days.some((day) => day.dayType === "workout")) {
      setError("Include at least one workout day in the plan.");
      return;
    }
    if (plan.days.some((day) => !day.name.trim())) {
      setError("Every workout day needs a name.");
      return;
    }
    setSaving(true);
    setError("");
    const nextPlan = {
      ...plan,
      name,
      description: plan.description.trim(),
      goal: plan.goal?.trim(),
      plannedSessions: plan.days.filter((day) => day.dayType === "workout").length,
      isCustom: true as const,
    };
    const saved = await saveCustomWorkoutPlan(nextPlan);
    if (saved) onSaved(nextPlan);
    else setError("The plan could not be saved in this browser.");
    setSaving(false);
  }

  return (
    <section className="rounded-2xl border border-primary/20 bg-card p-5 sm:p-6" aria-labelledby="plan-editor-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Custom plan</p>
          <h2 id="plan-editor-title" className="mt-1 text-xl font-semibold">{initialPlan.name ? "Edit plan" : "Create a plan"}</h2>
        </div>
        <button type="button" onClick={onCancel} className="rounded-lg p-2 text-muted-foreground hover:bg-white/[0.05]" aria-label="Close plan editor"><X className="size-4" /></button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <label className="text-xs sm:col-span-2">Plan name<input value={plan.name} onChange={(event) => updatePlan({ name: event.target.value })} placeholder="e.g. Stronger upper body" className="mt-1 w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none" /></label>
        <label className="text-xs">Goal or category<input value={plan.goal ?? ""} onChange={(event) => updatePlan({ goal: event.target.value })} placeholder="Strength" className="mt-1 w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none" /></label>
        <label className="text-xs sm:col-span-3">Description<textarea value={plan.description} onChange={(event) => updatePlan({ description: event.target.value })} rows={2} placeholder="What is this plan for?" className="mt-1 w-full resize-none rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none" /></label>
      </div>

      <div className="mt-7 flex items-center justify-between gap-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Workout days</p><p className="mt-1 text-xs text-muted-foreground">Order and configure each day of your plan.</p></div>
        <button type="button" onClick={addDay} className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] px-3 py-2 text-xs font-semibold hover:bg-white/[0.04]"><Plus className="size-3.5" /> Add day</button>
      </div>
      <div className="mt-4 space-y-4">
        {plan.days.map((day, dayIndex) => (
          <article key={day.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-0 flex-1 text-xs">Day name<input value={day.name} onChange={(event) => updateDay(day.id, { name: event.target.value })} className="mt-1 w-full rounded-lg border border-white/[0.1] bg-background px-3 py-2 outline-none" /></label>
              <label className="w-28 text-xs">Day type<select value={day.dayType} onChange={(event) => { const dayType = event.target.value as WorkoutDay["dayType"]; if (dayType === "rest" && day.exercises.length > 0 && !window.confirm("Switching this to a rest day removes its exercises from this unsaved draft. Continue?")) return; updateDay(day.id, { dayType, exercises: dayType === "rest" ? [] : day.exercises }); }} className="mt-1 w-full rounded-lg border border-white/[0.1] bg-background px-3 py-2 outline-none"><option value="workout">Workout</option><option value="rest">Rest</option></select></label>
              <label className="w-28 text-xs">Minutes<input type="number" min="0" value={day.durationMinutes} onChange={(event) => updateDay(day.id, { durationMinutes: Math.max(0, Number(event.target.value) || 0) })} className="mt-1 w-full rounded-lg border border-white/[0.1] bg-background px-3 py-2 outline-none" /></label>
              <div className="flex gap-1">
                <button type="button" disabled={dayIndex === 0} onClick={() => setPlan((current) => ({ ...current, days: move(current.days, dayIndex, -1) }))} className="rounded-lg border border-white/[0.1] p-2 text-muted-foreground disabled:opacity-30" aria-label="Move day up"><ArrowUp className="size-3.5" /></button>
                <button type="button" disabled={dayIndex === plan.days.length - 1} onClick={() => setPlan((current) => ({ ...current, days: move(current.days, dayIndex, 1) }))} className="rounded-lg border border-white/[0.1] p-2 text-muted-foreground disabled:opacity-30" aria-label="Move day down"><ArrowDown className="size-3.5" /></button>
                <button type="button" disabled={plan.days.length <= 1} onClick={() => removeDay(day.id)} className="rounded-lg border border-white/[0.1] p-2 text-muted-foreground hover:text-destructive disabled:opacity-30" aria-label={`Remove ${day.name}`}><Trash2 className="size-3.5" /></button>
              </div>
            </div>
            <label className="mt-2 block text-xs">Day description<input value={day.description ?? ""} onChange={(event) => updateDay(day.id, { description: event.target.value })} placeholder="Optional focus for this day" className="mt-1 w-full rounded-lg border border-white/[0.1] bg-background px-3 py-2 outline-none" /></label>
            <div className="mt-4 space-y-2">
              {day.exercises.map((exercise, exerciseIndex) => (
                <div key={exercise.id} className="grid gap-2 rounded-xl border border-white/[0.06] p-3 md:grid-cols-[minmax(160px,1fr)_90px_120px_90px_auto] md:items-end">
                  <div className="min-w-0"><p className="truncate text-xs font-semibold">{exercise.name}</p><p className="mt-1 text-[10px] text-muted-foreground">{exercise.primaryMuscle} · {exercise.equipment}</p></div>
                  <label className="text-[10px] text-muted-foreground">Sets<input type="number" min="1" value={exercise.targetSets} onChange={(event) => updateDayExercises(day.id, day.exercises.map((item) => item.id === exercise.id ? { ...item, targetSets: Math.max(1, Number(event.target.value) || 1) } : item))} className="mt-1 w-full rounded-lg border border-white/[0.1] bg-background px-2 py-2 text-xs text-foreground outline-none" /></label>
                  <label className="text-[10px] text-muted-foreground">Rep range<input value={exercise.repRange} onChange={(event) => updateDayExercises(day.id, day.exercises.map((item) => item.id === exercise.id ? { ...item, repRange: event.target.value } : item))} className="mt-1 w-full rounded-lg border border-white/[0.1] bg-background px-2 py-2 text-xs text-foreground outline-none" /></label>
                  <label className="text-[10px] text-muted-foreground">Rest sec<input type="number" min="0" value={exercise.restSeconds} onChange={(event) => updateDayExercises(day.id, day.exercises.map((item) => item.id === exercise.id ? { ...item, restSeconds: Math.max(0, Number(event.target.value) || 0) } : item))} className="mt-1 w-full rounded-lg border border-white/[0.1] bg-background px-2 py-2 text-xs text-foreground outline-none" /></label>
                  <div className="flex gap-1"><button type="button" disabled={exerciseIndex === 0} onClick={() => updateDayExercises(day.id, move(day.exercises, exerciseIndex, -1))} className="rounded-lg border border-white/[0.1] p-2 text-muted-foreground disabled:opacity-30" aria-label="Move exercise up"><ArrowUp className="size-3.5" /></button><button type="button" disabled={exerciseIndex === day.exercises.length - 1} onClick={() => updateDayExercises(day.id, move(day.exercises, exerciseIndex, 1))} className="rounded-lg border border-white/[0.1] p-2 text-muted-foreground disabled:opacity-30" aria-label="Move exercise down"><ArrowDown className="size-3.5" /></button><button type="button" onClick={() => updateDayExercises(day.id, day.exercises.filter((item) => item.id !== exercise.id))} className="rounded-lg border border-white/[0.1] p-2 text-muted-foreground hover:text-destructive" aria-label={`Remove ${exercise.name}`}><Trash2 className="size-3.5" /></button></div>
                </div>
              ))}
            </div>
            {day.dayType === "workout" ? (
              <select aria-label={`Add exercise to ${day.name}`} value="" onChange={(event) => { const exercise = catalog.find((item) => item.id === event.target.value); if (exercise && !day.exercises.some((item) => item.id === exercise.id)) updateDayExercises(day.id, [...day.exercises, toPlannedExercise(exercise)]); }} className="mt-3 w-full rounded-lg border border-dashed border-white/[0.12] bg-background px-3 py-2 text-xs outline-none">
                <option value="">+ Add exercise from catalog</option>
                {catalog.filter((exercise) => !day.exercises.some((item) => item.id === exercise.id)).map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}
              </select>
            ) : <p className="mt-3 rounded-lg border border-dashed border-white/[0.12] px-3 py-2 text-xs text-muted-foreground">Rest days cannot contain exercises.</p>}
          </article>
        ))}
      </div>
      {error && <p className="mt-4 rounded-xl border border-destructive/20 bg-destructive/[0.06] px-3 py-2 text-xs text-destructive">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-xl border border-white/[0.1] px-3 py-2 text-xs font-semibold">Cancel</button>
        <button type="button" disabled={saving} onClick={() => void save()} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"><Save className="size-3.5" /> {saving ? "Saving..." : "Save plan"}</button>
      </div>
    </section>
  );
}

function PlanCard({
  plan,
  onEdit,
  onDelete,
  onCustomize,
}: {
  plan: WorkoutPlan;
  onEdit: () => void;
  onDelete: () => void;
  onCustomize: () => void;
}) {
  const firstDay = plan.days.find((day) => day.dayType === "workout");
  return (
    <article className="rounded-2xl border border-white/[0.07] bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div><span className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] ${plan.isCustom ? "bg-primary/10 text-primary" : "bg-white/[0.06] text-muted-foreground"}`}>{plan.isCustom ? "Custom plan" : "Predefined"}</span><h2 className="mt-3 text-lg font-semibold">{plan.name}</h2></div>
        <Dumbbell className="size-5 text-primary" />
      </div>
      <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">{plan.description || "No description yet."}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-[10px] text-muted-foreground"><span className="rounded-md bg-white/[0.05] px-2 py-1">{plan.days.filter((day) => day.dayType === "workout").length} workout days</span><span className="rounded-md bg-white/[0.05] px-2 py-1">{plan.days.reduce((total, day) => total + day.exercises.length, 0)} exercises</span>{plan.goal && <span className="rounded-md bg-white/[0.05] px-2 py-1">{plan.goal}</span>}</div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <a href={`/plans/detail?plan=${encodeURIComponent(plan.id)}`} className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">View details <ArrowRight className="size-3.5" /></a>
        {firstDay && <a href={`/workout/session?plan=${encodeURIComponent(plan.id)}&day=${encodeURIComponent(firstDay.id)}`} className="inline-flex items-center gap-1 text-xs font-semibold text-primary">Start {firstDay.name} <ArrowRight className="size-3.5" /></a>}
      </div>
      {plan.isCustom ? (
        <div className="mt-4 flex gap-2 border-t border-white/[0.06] pt-4">
          <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 py-2 text-[11px] font-semibold"><Pencil className="size-3" /> Edit</button>
          <button type="button" onClick={onDelete} className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 py-2 text-[11px] font-semibold text-muted-foreground hover:text-destructive"><Trash2 className="size-3" /> Delete</button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
          <p className="text-[11px] text-muted-foreground">Predefined plan · read-only</p>
          <button type="button" onClick={onCustomize} className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 py-2 text-[11px] font-semibold"><Copy className="size-3" /> Make editable copy</button>
        </div>
      )}
    </article>
  );
}

export function PlansPage({ initialPlans, initialCatalog }: { initialPlans: WorkoutPlan[]; initialCatalog: Exercise[] }) {
  const [plans, setPlans] = useState(initialPlans);
  const [catalog, setCatalog] = useState(initialCatalog);
  const [editorPlan, setEditorPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    Promise.all([getWorkoutPlans(), getExerciseCatalog()])
      .then(([storedPlans, storedCatalog]) => { setPlans(storedPlans); setCatalog(storedCatalog); })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const customPlans = useMemo(() => plans.filter((plan) => plan.isCustom), [plans]);

  async function removePlan(plan: WorkoutPlan) {
    if (!window.confirm(`Delete "${plan.name}"? This cannot be undone.`)) return;
    const deleted = await deleteCustomWorkoutPlan(plan.id);
    if (deleted) {
      setPlans((current) => current.filter((item) => item.id !== plan.id));
      setNotice("Plan deleted.");
    } else setNotice("The plan could not be deleted.");
  }

  function customizePlan(plan: WorkoutPlan) {
    const copy: WorkoutPlan = {
      ...structuredClone(plan),
      id: localId("plan"),
      name: `${plan.name} copy`,
      isCustom: true,
      completedSessions: 0,
      plannedSessions: plan.days.filter((day) => day.dayType === "workout").length,
      days: plan.days.map((day) => ({
        ...day,
        id: localId("day"),
        exercises: day.exercises.map((exercise) => ({ ...exercise })),
      })),
    };
    setEditorPlan(copy);
    setNotice("You are editing a separate copy. The predefined plan will remain unchanged.");
  }

  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
      <div className="mx-auto max-w-[1280px]">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Back to overview</Link>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-5"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Training structure</p><h1 className="text-3xl font-semibold tracking-tight">Workout plans</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Build a repeatable week from the exercise catalog. Custom plans are stored in this browser.</p></div><button type="button" onClick={() => setEditorPlan(createPlan())} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground"><Plus className="size-3.5" /> Create custom plan</button></div>
        {notice && <div className="mt-5 flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/[0.055] px-3 py-2 text-xs text-primary"><Check className="size-3.5" /> {notice}</div>}
        {editorPlan && <div className="mt-6"><PlanEditor initialPlan={editorPlan} catalog={catalog} onCancel={() => setEditorPlan(null)} onSaved={(plan) => { setPlans((current) => [...current.filter((item) => item.id !== plan.id), plan]); setEditorPlan(null); setNotice("Plan saved locally."); }} /></div>}
        {loading ? <div className="mt-7 grid gap-3 md:grid-cols-2 xl:grid-cols-3"><div className="h-64 animate-pulse rounded-2xl bg-card" /><div className="h-64 animate-pulse rounded-2xl bg-card" /></div> : error ? <div className="mt-7 rounded-2xl border border-destructive/20 bg-destructive/[0.06] px-6 py-10 text-center text-sm text-muted-foreground">Plans could not be loaded. Refresh and try again.</div> : <div className="mt-7 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{plans.map((plan) => <PlanCard key={plan.id} plan={plan} onEdit={() => setEditorPlan(structuredClone(plan))} onDelete={() => void removePlan(plan)} onCustomize={() => customizePlan(plan)} />)}</div>}
        {!loading && !error && customPlans.length === 0 && !editorPlan && <div className="mt-5 rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center"><Copy className="mx-auto size-7 text-muted-foreground/60" /><p className="mt-3 text-sm font-semibold">No custom plans yet</p><p className="mt-1 text-xs text-muted-foreground">Create one to organize your own weekly training.</p></div>}
        <p className="mt-6 text-center text-[11px] text-muted-foreground">Custom plans are stored locally in this browser only. They are not synced to an account or server.</p>
      </div>
    </main>
  );
}

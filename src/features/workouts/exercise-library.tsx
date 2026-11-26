"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Dumbbell, Filter, Plus, Search, Save, X } from "lucide-react";

import { createCustomExercise, getExerciseCatalog } from "./repository";
import type { Exercise } from "./types";

const difficulties = ["All difficulties", "Beginner", "Intermediate", "Advanced"] as const;
const categories: Exercise["category"][] = ["Strength", "Hypertrophy", "Conditioning", "Mobility"];

function CustomExerciseForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (exercise: Exercise) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [primaryMuscle, setPrimaryMuscle] = useState("");
  const [secondaryMuscles, setSecondaryMuscles] = useState("");
  const [equipment, setEquipment] = useState("");
  const [difficulty, setDifficulty] = useState<Exercise["difficulty"]>("Beginner");
  const [category, setCategory] = useState<Exercise["category"]>("Strength");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveExercise(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !primaryMuscle.trim() || !equipment.trim()) {
      setError("Enter an exercise name, primary muscle, and equipment.");
      return;
    }

    setSaving(true);
    setError("");
    const saved = await createCustomExercise({
      name: name.trim(),
      description: description.trim() || "A custom exercise saved in this browser.",
      primaryMuscle: primaryMuscle.trim(),
      secondaryMuscles: secondaryMuscles.split(",").map((muscle) => muscle.trim()).filter(Boolean),
      equipment: equipment.trim(),
      difficulty,
      category,
      instructions: instructions.split("\n").map((instruction) => instruction.trim()).filter(Boolean),
    });
    setSaving(false);
    if (saved) onCreated(saved);
    else setError("The exercise could not be saved in this browser. Check local storage and try again.");
  }

  return (
    <form onSubmit={(event) => void saveExercise(event)} className="mt-6 rounded-2xl border border-primary/20 bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Local exercise</p>
          <h2 className="mt-1 text-xl font-semibold">Create a custom exercise</h2>
        </div>
        <button type="button" onClick={onCancel} aria-label="Close exercise form" className="rounded-lg p-2 text-muted-foreground hover:bg-white/[0.05]"><X className="size-4" /></button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="text-xs">Exercise name<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none" /></label>
        <label className="text-xs">Primary muscle<input required value={primaryMuscle} onChange={(event) => setPrimaryMuscle(event.target.value)} placeholder="e.g. Chest" className="mt-1 w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none" /></label>
        <label className="text-xs">Equipment<input required value={equipment} onChange={(event) => setEquipment(event.target.value)} placeholder="e.g. Resistance band" className="mt-1 w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none" /></label>
        <label className="text-xs">Secondary muscles<input value={secondaryMuscles} onChange={(event) => setSecondaryMuscles(event.target.value)} placeholder="Comma separated, optional" className="mt-1 w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none" /></label>
        <label className="text-xs">Difficulty<select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Exercise["difficulty"])} className="mt-1 w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none">{difficulties.slice(1).map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="text-xs">Category<select value={category} onChange={(event) => setCategory(event.target.value as Exercise["category"])} className="mt-1 w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none">{categories.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="text-xs sm:col-span-2">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={2} className="mt-1 w-full resize-none rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none" /></label>
        <label className="text-xs sm:col-span-2">Instructions<textarea value={instructions} onChange={(event) => setInstructions(event.target.value)} rows={3} placeholder="Optional; enter one cue per line." className="mt-1 w-full resize-y rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none" /></label>
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl border border-destructive/20 bg-destructive/[0.06] px-3 py-2 text-xs text-destructive">{error}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-xl border border-white/[0.1] px-3 py-2 text-xs font-semibold">Cancel</button>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"><Save className="size-3.5" /> {saving ? "Saving..." : "Save exercise"}</button>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Custom exercises are stored in this browser and included in workout data backups.</p>
    </form>
  );
}

export function ExerciseLibrary({ initialExercises }: { initialExercises: Exercise[] }) {
  const [exercises, setExercises] = useState(initialExercises);
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("All muscle groups");
  const [equipment, setEquipment] = useState("All equipment");
  const [difficulty, setDifficulty] = useState<(typeof difficulties)[number]>(difficulties[0]);
  const [showCreator, setShowCreator] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getExerciseCatalog()
      .then(setExercises)
      .catch(() => setNotice("Saved exercises could not be loaded. Refresh and try again."));
  }, []);

  const muscleGroups = useMemo(
    () => ["All muscle groups", ...new Set(exercises.map((exercise) => exercise.primaryMuscle))],
    [exercises],
  );
  const equipmentTypes = useMemo(
    () => ["All equipment", ...new Set(exercises.map((exercise) => exercise.equipment))],
    [exercises],
  );
  const filteredExercises = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return exercises.filter((exercise) => {
      const matchesQuery =
        !normalizedQuery ||
        `${exercise.name} ${exercise.description} ${exercise.primaryMuscle} ${exercise.secondaryMuscles.join(" ")}`
          .toLowerCase()
          .includes(normalizedQuery);
      const matchesMuscle = muscle === "All muscle groups" || exercise.primaryMuscle === muscle;
      const matchesEquipment = equipment === "All equipment" || exercise.equipment === equipment;
      const matchesDifficulty = difficulty === "All difficulties" || exercise.difficulty === difficulty;
      return matchesQuery && matchesMuscle && matchesEquipment && matchesDifficulty;
    });
  }, [difficulty, equipment, exercises, muscle, query]);

  const hasFilters = Boolean(query.trim()) || muscle !== "All muscle groups" || equipment !== "All equipment" || difficulty !== "All difficulties";

  function clearFilters() {
    setQuery("");
    setMuscle("All muscle groups");
    setEquipment("All equipment");
    setDifficulty("All difficulties");
  }

  return (
    <main className="min-h-screen bg-background px-4 pb-12 pt-6 sm:px-7 sm:pt-9 lg:px-10">
      <div className="mx-auto max-w-[1280px]">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" /> Back to overview
        </Link>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">Training reference</p>
            <h1 className="text-3xl font-semibold tracking-tight">Exercise library</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Explore movement details, cues, and the exercises available in your workout planner.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/[0.055] px-3 py-2 text-xs font-semibold text-primary">
              <BookOpen className="size-4" /> {filteredExercises.length} matching exercises
            </span>
            <button type="button" onClick={() => { setShowCreator((current) => !current); setNotice(""); }} className="inline-flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">
              <Plus className="size-3.5" /> Create custom exercise
            </button>
          </div>
        </div>
        {notice && <p role="status" className="mt-4 text-xs text-primary">{notice}</p>}
        {showCreator && <CustomExerciseForm onCancel={() => setShowCreator(false)} onCreated={(exercise) => { setExercises((current) => [...current, exercise]); setShowCreator(false); setNotice("Custom exercise saved locally and added to your library."); }} />}

        <section className="mt-7 rounded-2xl border border-white/[0.07] bg-card p-4 sm:p-5" aria-label="Exercise filters">
          <div className="grid gap-3 lg:grid-cols-[minmax(240px,1.5fr)_repeat(3,minmax(150px,1fr))_auto]">
            <label className="flex items-center gap-2 rounded-xl border border-white/[0.1] px-3">
              <Search className="size-4 text-muted-foreground" />
              <span className="sr-only">Search exercises</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or muscle" className="min-w-0 flex-1 bg-transparent py-2.5 text-xs outline-none placeholder:text-muted-foreground" />
              {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X className="size-3.5 text-muted-foreground" /></button>}
            </label>
            <label className="text-xs">
              <span className="sr-only">Filter by muscle group</span>
              <select value={muscle} onChange={(event) => setMuscle(event.target.value)} className="w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none">
                {muscleGroups.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="text-xs">
              <span className="sr-only">Filter by equipment</span>
              <select value={equipment} onChange={(event) => setEquipment(event.target.value)} className="w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none">
                {equipmentTypes.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="text-xs">
              <span className="sr-only">Filter by difficulty</span>
              <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as (typeof difficulties)[number])} className="w-full rounded-xl border border-white/[0.1] bg-background px-3 py-2.5 outline-none">
                {difficulties.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <button type="button" onClick={clearFilters} disabled={!hasFilters} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.1] px-3 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40">
              <Filter className="size-3.5" /> Clear
            </button>
          </div>
        </section>

        {filteredExercises.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
            <Search className="mx-auto size-8 text-muted-foreground/60" />
            <h2 className="mt-3 text-sm font-semibold">No exercises match these filters</h2>
            <p className="mt-1 text-xs text-muted-foreground">Try a broader search or clear the filters.</p>
            <button type="button" onClick={clearFilters} className="mt-5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">Clear filters</button>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredExercises.map((exercise) => {
              const detailsHref = exercise.isCustom
                ? `/exercises/detail?exercise=${encodeURIComponent(exercise.id)}`
                : `/exercises/${encodeURIComponent(exercise.id)}`;
              const cardContent = (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Dumbbell className="size-[18px]" /></span>
                    <span className="rounded-full border border-white/[0.08] px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{exercise.isCustom ? "Custom" : exercise.category}</span>
                  </div>
                  <h2 className="mt-5 text-base font-semibold">{exercise.name}</h2>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">{exercise.description}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
                    <span className="rounded-md bg-white/[0.05] px-2 py-1">{exercise.primaryMuscle}</span>
                    <span className="rounded-md bg-white/[0.05] px-2 py-1">{exercise.equipment}</span>
                    <span className="rounded-md bg-white/[0.05] px-2 py-1">{exercise.difficulty}</span>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-primary">View details <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span>
                </>
              );
              const className = "group rounded-2xl border border-white/[0.07] bg-card p-5 transition-colors hover:border-primary/30 hover:bg-white/[0.035]";
              return exercise.isCustom
                ? <a key={exercise.id} href={detailsHref} className={className}>{cardContent}</a>
                : <Link key={exercise.id} href={detailsHref} className={className}>{cardContent}</Link>;
            })}
          </div>
        )}
      </div>
    </main>
  );
}

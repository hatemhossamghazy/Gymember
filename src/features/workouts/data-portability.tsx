"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";

import { exportWorkoutData, importWorkoutData } from "./repository";

export function DataPortability() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  function downloadBackup() {
    const backup = exportWorkoutData();
    if (!backup) {
      setIsError(true);
      setMessage("Workout data is unavailable because local storage could not be read.");
      return;
    }
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gymverse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setIsError(false);
    setMessage("Backup downloaded to this device.");
  }

  async function restoreBackup(file: File | undefined) {
    if (!file) return;
    if (!window.confirm("Importing replaces this browser's saved custom exercises, plans, and sessions. Export a backup first if you may need the current data. Continue?")) {
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    try {
      const contents: unknown = JSON.parse(await file.text());
      const result = importWorkoutData(contents);
      setIsError(!result.success);
      setMessage(result.message);
      if (result.success) window.location.reload();
    } catch {
      setIsError(true);
      setMessage("The selected file is not valid JSON.");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <section id="backup" className="mt-5 rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6" aria-labelledby="backup-title">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Your data</p>
        <h2 id="backup-title" className="mt-1 text-lg font-semibold">Backup or restore</h2>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-muted-foreground">Export or restore custom exercises, plans, an active session, and completed workout history as JSON. Progress and exercise history are calculated from those saved sessions.</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={downloadBackup} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"><Download className="size-3.5" /> Export workout data</button>
        <button type="button" onClick={() => inputRef.current?.click()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/[0.1] px-3 py-2 text-xs font-semibold"><Upload className="size-3.5" /> Import backup</button>
        <input ref={inputRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Select Gymverse JSON backup" onChange={(event) => void restoreBackup(event.target.files?.[0])} />
      </div>
      {message && <p role="status" className={`mt-3 text-xs ${isError ? "text-destructive" : "text-primary"}`}>{message}</p>}
      <p className="mt-4 text-[10px] leading-4 text-muted-foreground">Data remains in this browser unless you manually export it. Keep backup files private; they contain personal workout history.</p>
    </section>
  );
}

"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Dumbbell, LoaderCircle } from "lucide-react";
import { z } from "zod";

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const signupSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(100, "Name must be 100 characters or fewer."),
    email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase(),
    password: z.string().min(8, "Use at least 8 characters."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }).trim().toLowerCase(),
  password: z.string().min(1, "Enter your password."),
});

type AuthMode = "signup" | "login";

export function AuthPageFrame({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 sm:px-6">
      <div className="w-full max-w-md">
        <Link href="/" className="mx-auto mb-7 flex w-fit items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Dumbbell className="size-5" strokeWidth={2.5} />
          </span>
          <span className="text-[15px] font-black tracking-[0.16em]">
            GYM<span className="text-primary">VERSE</span>
          </span>
        </Link>
        <section className="rounded-2xl border border-white/[0.08] bg-card p-5 shadow-2xl shadow-black/20 sm:p-7">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" /> Back to overview
          </Link>
          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            {eyebrow}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
          {children}
        </section>
        <p className="mt-4 text-center text-[11px] leading-5 text-muted-foreground">
          Your workouts, plans, progress, and history stay in this browser.
        </p>
      </div>
    </main>
  );
}

function getFieldErrors(issues: z.ZodIssue[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

function createRegistrationUsername() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `member_${suffix}`;
}

function getSignupErrorMessage(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("already registered") || normalized.includes("already exists")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (
    normalized.includes("invitation code") ||
    normalized.includes("registration mode") ||
    normalized.includes("invite_only")
  ) {
    return "Public signup is not enabled for this Supabase project. An administrator must set registration_mode to public; see the setup guide.";
  }
  return `Account creation failed: ${message}`;
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function createAccount(values: z.infer<typeof signupSchema>) {
    if (!isSupabaseConfigured()) {
      setErrorMessage("Authentication is unavailable until NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are configured.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: {
            username: createRegistrationUsername(),
            display_name: values.fullName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback/`,
        },
      });

      if (error) {
        setErrorMessage(getSignupErrorMessage(error.message));
        return;
      }
      if (data.user?.identities?.length === 0) {
        setErrorMessage("An account with this email already exists. Try signing in instead.");
        return;
      }

      setPassword("");
      setConfirmPassword("");
      if (data.session) {
        router.replace("/");
        return;
      }
      setNotice(`Account created. Check ${values.email} for a confirmation link, then return here to sign in.`);
    } catch {
      setErrorMessage("Account creation could not reach Supabase. Check your connection and project configuration.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function signIn(values: z.infer<typeof loginSchema>) {
    if (!isSupabaseConfigured()) {
      setErrorMessage("Authentication is unavailable until NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are configured.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (error) {
        const message = error.message.toLowerCase().includes("invalid login credentials")
          ? "Email or password is incorrect."
          : `Sign-in failed: ${error.message}`;
        setErrorMessage(message);
        return;
      }

      setPassword("");
      router.replace("/");
    } catch {
      setErrorMessage("Sign-in could not reach Supabase. Check your connection and project configuration.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setErrorMessage("");
    setNotice("");

    if (isSignup) {
      const parsed = signupSchema.safeParse({ fullName, email, password, confirmPassword });
      if (!parsed.success) {
        setFieldErrors(getFieldErrors(parsed.error.issues));
        return;
      }
      await createAccount(parsed.data);
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(getFieldErrors(parsed.error.issues));
      return;
    }
    await signIn(parsed.data);
  }

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-white/[0.1] bg-background px-3.5 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary/50 focus:ring-2 focus:ring-primary/15 aria-invalid:border-destructive/70";

  return (
    <AuthPageFrame
      eyebrow={isSignup ? "Create your account" : "Welcome back"}
      title={isSignup ? "Join Gymverse" : "Sign in"}
      description={
        isSignup
          ? "Create an account to join the shared member directory. Your workout data remains local to this device."
          : "Sign in to view the shared member directory and manage your gym status."
      }
    >
      {!isSupabaseConfigured() && (
        <p role="status" className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3 text-xs leading-5 text-muted-foreground">
          Supabase is not configured. Add the public project URL and anon key to .env.local, then rebuild the static app.
        </p>
      )}
      {notice && (
        <p role="status" className="mt-5 rounded-xl border border-primary/20 bg-primary/[0.06] px-3.5 py-3 text-xs leading-5 text-primary">
          {notice}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="mt-5 rounded-xl border border-destructive/20 bg-destructive/[0.06] px-3.5 py-3 text-xs leading-5 text-destructive">
          {errorMessage}
        </p>
      )}
      <form onSubmit={(event) => void submit(event)} noValidate className="mt-5 space-y-4">
        {isSignup && (
          <label htmlFor="full-name" className="block text-xs font-medium">
            Full name
            <input
              id="full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              maxLength={100}
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              aria-invalid={Boolean(fieldErrors.fullName)}
              aria-describedby={fieldErrors.fullName ? "full-name-error" : undefined}
              className={inputClass}
              placeholder="Your name"
            />
            {fieldErrors.fullName && <span id="full-name-error" className="mt-1 block text-[11px] text-destructive">{fieldErrors.fullName}</span>}
          </label>
        )}
        <label htmlFor="email" className="block text-xs font-medium">
          Email
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            className={inputClass}
            placeholder="you@example.com"
          />
          {fieldErrors.email && <span id="email-error" className="mt-1 block text-[11px] text-destructive">{fieldErrors.email}</span>}
        </label>
        <label htmlFor="password" className="block text-xs font-medium">
          Password
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
            className={inputClass}
            placeholder={isSignup ? "At least 8 characters" : "Your password"}
          />
          {fieldErrors.password && <span id="password-error" className="mt-1 block text-[11px] text-destructive">{fieldErrors.password}</span>}
        </label>
        {isSignup && (
          <label htmlFor="confirm-password" className="block text-xs font-medium">
            Confirm password
            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={fieldErrors.confirmPassword ? "confirm-password-error" : undefined}
              className={inputClass}
              placeholder="Re-enter your password"
            />
            {fieldErrors.confirmPassword && <span id="confirm-password-error" className="mt-1 block text-[11px] text-destructive">{fieldErrors.confirmPassword}</span>}
          </label>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting && <LoaderCircle className="size-4 animate-spin" />}
          {isSubmitting ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-muted-foreground">
        {isSignup ? "Already have an account?" : "New to Gymverse?"}{" "}
        <Link href={isSignup ? "/login" : "/signup"} className="font-semibold text-primary hover:underline">
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </AuthPageFrame>
  );
}

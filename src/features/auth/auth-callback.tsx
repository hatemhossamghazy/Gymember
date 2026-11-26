"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import { AuthPageFrame } from "@/features/auth/auth-form";
import { createClient } from "@/lib/supabase/client";

export function AuthCallback() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function completeSignIn() {
      try {
        const supabase = createClient();
        const parameters = new URLSearchParams(window.location.search);
        if (parameters.has("error")) {
          setErrorMessage("This confirmation link is invalid or expired. Request a new link and try again.");
          return;
        }

        const code = parameters.get("code");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            if (active) setErrorMessage("This confirmation link is invalid or expired. Request a new link and try again.");
            return;
          }
        } else {
          const { data, error } = await supabase.auth.getSession();
          if (error || !data.session) {
            if (active) setErrorMessage("No active confirmation session was found. Sign in or request a new confirmation email.");
            return;
          }
        }

        if (!active) return;
        window.history.replaceState({}, "", "/auth/callback/");
        router.replace("/");
      } catch {
        if (active) setErrorMessage("Email confirmation could not be completed. Check your Supabase configuration and try again.");
      }
    }

    void completeSignIn();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <AuthPageFrame
      eyebrow="Email confirmation"
      title={errorMessage ? "Confirmation link issue" : "Confirming your account"}
      description={
        errorMessage
          ? "The link could not be used to finish signing in."
          : "Please wait while we securely complete your sign-in."
      }
    >
      {errorMessage ? (
        <div className="mt-5">
          <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/[0.06] px-3.5 py-3 text-xs leading-5 text-destructive">
            {errorMessage}
          </p>
          <a href="/login/" className="mt-4 inline-flex text-xs font-semibold text-primary hover:underline">
            Return to sign in
          </a>
        </div>
      ) : (
        <div role="status" className="mt-5 flex items-center gap-2 rounded-xl bg-white/[0.03] px-3.5 py-3 text-xs text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" /> Confirming…
        </div>
      )}
    </AuthPageFrame>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogOut } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type AccountState = "loading" | "signed-in" | "signed-out" | "unavailable" | "error";

export function AuthControls() {
  const router = useRouter();
  const clientRef = useRef<ReturnType<typeof createClient> | null>(null);
  const [accountState, setAccountState] = useState<AccountState>(() =>
    isSupabaseConfigured() ? "loading" : "unavailable",
  );
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    clientRef.current = supabase;
    let active = true;

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setAccountState(session?.user ? "signed-in" : "signed-out");
      setErrorMessage("");
    });

    void supabase.auth.getSession().then(({ data: sessionData, error }) => {
      if (!active) return;
      if (error) {
        setAccountState("error");
        setErrorMessage("Account status could not be loaded.");
        return;
      }
      setAccountState(sessionData.session ? "signed-in" : "signed-out");
    }).catch(() => {
      if (!active) return;
      setAccountState("error");
      setErrorMessage("Account status could not be loaded.");
    });

    return () => {
      active = false;
      clientRef.current = null;
      data.subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    const supabase = clientRef.current;
    if (!supabase || isSigningOut) return;
    setIsSigningOut(true);
    setErrorMessage("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setErrorMessage(`Sign-out failed: ${error.message}`);
        return;
      }
      router.replace("/");
    } catch {
      setErrorMessage("Sign-out could not reach Supabase. Check your connection and try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {accountState === "signed-in" ? (
        <>
          <span className="hidden text-[10px] font-medium text-muted-foreground sm:inline">Signed in</span>
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={isSigningOut}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] px-2.5 text-[10px] font-semibold transition-colors hover:bg-white/[0.05] disabled:opacity-60 sm:px-3"
          >
            {isSigningOut ? <LoaderCircle className="size-3.5 animate-spin" /> : <LogOut className="size-3.5" />}
            {isSigningOut ? "Signing out" : "Sign out"}
          </button>
        </>
      ) : (
        <>
          {accountState === "loading" ? (
            <span role="status" className="inline-flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <LoaderCircle className="size-3 animate-spin" /> Account
            </span>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-2 py-2 text-[10px] font-semibold text-muted-foreground hover:text-foreground">
                Sign in
              </Link>
              <Link href="/signup" className="rounded-lg bg-primary px-2.5 py-2 text-[10px] font-bold text-primary-foreground hover:bg-primary/85 sm:px-3">
                Sign up
              </Link>
            </>
          )}
        </>
      )}
      {errorMessage && <span role="alert" className="sr-only">{errorMessage}</span>}
    </div>
  );
}

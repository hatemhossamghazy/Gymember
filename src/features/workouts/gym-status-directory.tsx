"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CircleDot, LoaderCircle, Wifi, WifiOff } from "lucide-react";
import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type GymMember = {
  userId: string;
  displayName: string;
  onGym: boolean;
};

type ProfileVisibility = "private" | "groups" | "members";

type DirectoryState = "loading" | "signed-out" | "ready" | "unavailable" | "error";
type RealtimeState = "connecting" | "connected" | "error";

function isProfileVisibility(value: unknown): value is ProfileVisibility {
  return value === "private" || value === "groups" || value === "members";
}

function isGymMember(value: unknown): value is {
  user_id: string;
  display_name: string;
  on_gym: boolean;
} {
  return Boolean(
    value &&
      typeof value === "object" &&
      "user_id" in value &&
      typeof value.user_id === "string" &&
      "display_name" in value &&
      typeof value.display_name === "string" &&
      value.display_name.trim() &&
      "on_gym" in value &&
      typeof value.on_gym === "boolean",
  );
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toLocaleUpperCase();
}

function sortMembers(members: GymMember[]) {
  return members.sort(
    (left, right) =>
      Number(right.onGym) - Number(left.onGym) ||
      left.displayName.localeCompare(right.displayName) ||
      left.userId.localeCompare(right.userId),
  );
}

function MemberRow({ member, isCurrentUser }: { member: GymMember; isCurrentUser: boolean }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.025] px-3 py-2.5">
      <span
        aria-hidden="true"
        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
          member.onGym
            ? "bg-emerald-400/10 text-emerald-300"
            : "bg-white/[0.06] text-muted-foreground"
        }`}
      >
        {getInitials(member.displayName)}
      </span>
      <span className="min-w-0 flex-1 truncate text-xs font-semibold">
        {member.displayName}
        {isCurrentUser && <span className="ml-1.5 font-normal text-muted-foreground">You</span>}
      </span>
      <span
        className={`inline-flex shrink-0 items-center gap-1.5 text-[10px] font-semibold ${
          member.onGym ? "text-emerald-300" : "text-muted-foreground"
        }`}
      >
        <span
          aria-hidden="true"
          className={`size-1.5 rounded-full ${member.onGym ? "bg-emerald-400" : "bg-white/25"}`}
        />
        {member.onGym ? "On Gym" : "Off Gym"}
      </span>
    </li>
  );
}

export function GymStatusDirectory() {
  const clientRef = useRef<ReturnType<typeof createClient> | null>(null);
  const [members, setMembers] = useState<GymMember[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility | null>(null);
  const [directoryState, setDirectoryState] = useState<DirectoryState>(() =>
    isSupabaseConfigured() ? "loading" : "unavailable",
  );
  const [realtimeState, setRealtimeState] = useState<RealtimeState>("connecting");
  const [networkAvailable, setNetworkAvailable] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingVisibility, setIsSavingVisibility] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    let activeUserId: string | null = null;
    let requestId = 0;
    let channel: ReturnType<ReturnType<typeof createClient>["channel"]> | null = null;

    if (!isSupabaseConfigured()) {
      return () => {
        active = false;
      };
    }

    const supabase = createClient();
    clientRef.current = supabase;

    async function refreshDirectory(userId: string) {
      const request = ++requestId;
      const { data, error } = await supabase.rpc("get_gym_directory");
      if (!active || activeUserId !== userId || request !== requestId) return;
      if (error) {
        setDirectoryState("error");
        setErrorMessage("The member directory could not be loaded. Please try again.");
        return;
      }

      const nextMembers = Array.isArray(data)
        ? data.filter(isGymMember).map((member) => ({
            userId: member.user_id,
            displayName: member.display_name.trim(),
            onGym: member.on_gym,
          }))
        : [];
      setMembers(sortMembers(nextMembers));
      setErrorMessage("");
      setDirectoryState("ready");
    }

    async function refreshProfileVisibility(userId: string) {
      const { data, error } = await supabase
        .from("profiles")
        .select("profile_visibility")
        .eq("id", userId)
        .single();
      if (!active || activeUserId !== userId) return;
      if (error || !isProfileVisibility(data?.profile_visibility)) {
        setErrorMessage("Your profile visibility could not be loaded.");
        return;
      }

      setProfileVisibility(data.profile_visibility);
    }

    function removeRealtimeChannel() {
      if (!channel) return;
      const previousChannel = channel;
      channel = null;
      void supabase.removeChannel(previousChannel);
    }

    function connectRealtime(userId: string) {
      if (!navigator.onLine) return;
      if (channel) removeRealtimeChannel();
      setRealtimeState("connecting");
      channel = supabase
        .channel("gymverse-gym-status")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "gym_status" },
          () => void refreshDirectory(userId),
        )
        .subscribe((status) => {
          if (!active || activeUserId !== userId) return;
          if (status === "SUBSCRIBED") {
            setRealtimeState("connected");
            void refreshDirectory(userId);
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            setRealtimeState("error");
          }
        });
    }

    function handleAuthenticatedUser(user: User | null) {
      if (!user) {
        activeUserId = null;
        requestId += 1;
        removeRealtimeChannel();
        setCurrentUserId(null);
        setProfileVisibility(null);
        setMembers([]);
        setDirectoryState("signed-out");
        setRealtimeState("connecting");
        setErrorMessage("");
        return;
      }
      if (activeUserId === user.id) return;

      activeUserId = user.id;
      setCurrentUserId(user.id);
      setDirectoryState("loading");
      setMembers([]);
      setErrorMessage("");
      setProfileVisibility(null);
      void refreshDirectory(user.id);
      void refreshProfileVisibility(user.id);
      connectRealtime(user.id);
    }

    const authListener = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => {
        if (active) handleAuthenticatedUser(session?.user ?? null);
      }, 0);
    });

    const updateNetworkState = () => {
      const online = navigator.onLine;
      setNetworkAvailable(online);
      if (!online) {
        setRealtimeState("error");
      } else if (activeUserId) {
        connectRealtime(activeUserId);
        void refreshDirectory(activeUserId);
      }
    };
    window.addEventListener("online", updateNetworkState);
    window.addEventListener("offline", updateNetworkState);

    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error && error.name !== "AuthSessionMissingError") {
        setDirectoryState("error");
        setErrorMessage("Your account status could not be checked. Please try again.");
        return;
      }
      handleAuthenticatedUser(data.user);
    }).catch(() => {
      if (!active) return;
      setDirectoryState("error");
      setErrorMessage("Your account status could not be checked. Please try again.");
    });

    return () => {
      active = false;
      requestId += 1;
      clientRef.current = null;
      window.removeEventListener("online", updateNetworkState);
      window.removeEventListener("offline", updateNetworkState);
      authListener.data.subscription.unsubscribe();
      removeRealtimeChannel();
    };
  }, []);

  const currentMember = members.find((member) => member.userId === currentUserId);
  const onGymMembers = members.filter((member) => member.onGym);
  const offGymMembers = members.filter((member) => !member.onGym);

  async function toggleGymStatus() {
    if (!currentUserId || !currentMember || !networkAvailable || isSaving) return;
    const supabase = clientRef.current;
    if (!supabase) {
      setErrorMessage("Supabase is not configured for online gym status.");
      return;
    }

    const nextStatus = !currentMember.onGym;
    setIsSaving(true);
    setErrorMessage("");
    try {
      const { error } = await supabase.rpc("set_my_gym_status", {
        p_is_on_gym: nextStatus,
      });
      if (error) {
        setErrorMessage("Your gym status could not be saved. Please try again.");
        return;
      }
      setMembers((previous) =>
        sortMembers(
          previous.map((member) =>
            member.userId === currentUserId ? { ...member, onGym: nextStatus } : member,
          ),
        ),
      );
    } catch {
      setErrorMessage("Your gym status could not be saved. Check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function updateProfileVisibility(nextVisibility: "private" | "members") {
    if (!currentUserId || !networkAvailable || isSavingVisibility) return;
    const supabase = clientRef.current;
    if (!supabase) {
      setErrorMessage("Supabase is not configured for profile visibility.");
      return;
    }

    setIsSavingVisibility(true);
    setErrorMessage("");
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ profile_visibility: nextVisibility })
        .eq("id", currentUserId)
        .select("id")
        .maybeSingle();
      if (error || !data) {
        setErrorMessage("Your profile visibility could not be saved. Please try again.");
        return;
      }

      setProfileVisibility(nextVisibility);
      const { data: directoryData, error: directoryError } = await supabase.rpc("get_gym_directory");
      if (directoryError) {
        setErrorMessage("Your visibility was saved, but the member directory could not be refreshed.");
        return;
      }
      const nextMembers = Array.isArray(directoryData)
        ? directoryData.filter(isGymMember).map((member) => ({
            userId: member.user_id,
            displayName: member.display_name.trim(),
            onGym: member.on_gym,
          }))
        : [];
      setMembers(sortMembers(nextMembers));
    } catch {
      setErrorMessage("Your profile visibility could not be saved. Check your connection and try again.");
    } finally {
      setIsSavingVisibility(false);
    }
  }

  const connectionLabel = !isSupabaseConfigured()
    ? "Unavailable"
    : !networkAvailable
      ? "Offline"
      : realtimeState === "connected"
        ? "Live"
        : realtimeState === "error"
          ? "Updates paused"
          : "Connecting";

  return (
    <section
      id="gym-status"
      className="rounded-2xl border border-white/[0.07] bg-card p-5 sm:p-6"
      aria-labelledby="gym-status-title"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Member directory
          </p>
          <h2 id="gym-status-title" className="mt-1 text-lg font-semibold">
            Online at the Gym
          </h2>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
            realtimeState === "connected" && networkAvailable
              ? "bg-emerald-400/10 text-emerald-300"
              : "bg-white/[0.05] text-muted-foreground"
          }`}
          aria-live="polite"
        >
          {realtimeState === "connected" && networkAvailable ? (
            <Wifi className="size-3" />
          ) : (
            <WifiOff className="size-3" />
          )}
          {connectionLabel}
        </span>
      </div>

      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Private profiles are visible only to their owner. Profiles shared with all members include the registered name and gym status.
      </p>

      {directoryState === "loading" && (
        <div role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-white/[0.03] px-3 py-3 text-xs text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" />
          Checking your account and loading members…
        </div>
      )}

      {directoryState === "unavailable" && (
        <p role="status" className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-3 text-xs leading-5 text-muted-foreground">
          The shared member directory is unavailable until Supabase is configured. Local workouts remain available.
        </p>
      )}

      {directoryState === "signed-out" && (
        <div role="status" className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-3">
          <p className="text-xs leading-5 text-muted-foreground">
            Sign in to view registered members or update your status. Workouts remain available without an account.
          </p>
          <div className="mt-3 flex gap-2">
            <Link href="/login" className="rounded-lg border border-white/[0.1] px-3 py-2 text-[11px] font-semibold hover:bg-white/[0.05]">
              Sign in
            </Link>
            <Link href="/signup" className="rounded-lg bg-primary px-3 py-2 text-[11px] font-bold text-primary-foreground hover:bg-primary/85">
              Create account
            </Link>
          </div>
        </div>
      )}

      {directoryState === "error" && (
        <p role="alert" className="mt-4 rounded-xl border border-destructive/20 bg-destructive/[0.06] px-3 py-3 text-xs leading-5 text-destructive">
          {errorMessage}
        </p>
      )}

      {directoryState === "ready" && (
        <>
          {currentMember && profileVisibility && (
            <label
              htmlFor="gym-profile-visibility"
              className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-3"
            >
              <span className="min-w-0">
                <span className="block text-xs font-semibold">Profile visibility</span>
                <span className="mt-0.5 block text-[10px] text-muted-foreground">
                  Members visibility shares your name and gym status with signed-in members.
                </span>
              </span>
              <select
                id="gym-profile-visibility"
                value={profileVisibility}
                disabled={!networkAvailable || isSavingVisibility}
                onChange={(event) => {
                  const visibility = event.target.value;
                  if (visibility === "private" || visibility === "members") {
                    void updateProfileVisibility(visibility);
                  }
                }}
                className="max-w-40 shrink-0 rounded-lg border border-white/[0.1] bg-background px-2.5 py-2 text-[11px] font-semibold text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="private">Private</option>
                <option value="members">All members</option>
                {profileVisibility === "groups" && (
                  <option value="groups" disabled>
                    Groups (unavailable)
                  </option>
                )}
              </select>
            </label>
          )}

          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold">Your gym status</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {currentMember
                  ? `Your registered profile name is shown to members.`
                  : "Your profile is still being prepared for the member directory."}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={currentMember?.onGym ?? false}
              aria-label={`Set gym status to ${currentMember?.onGym ? "Off Gym" : "On Gym"}`}
              disabled={!currentMember || !networkAvailable || isSaving}
              onClick={() => void toggleGymStatus()}
              className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                currentMember?.onGym
                  ? "bg-emerald-400/10 text-emerald-300"
                  : "border border-white/[0.1] text-foreground"
              }`}
            >
              {isSaving ? <LoaderCircle className="size-3.5 animate-spin" /> : <CircleDot className="size-3.5" />}
              {currentMember?.onGym ? "On Gym" : "Off Gym"}
            </button>
          </div>

          {!networkAvailable && (
            <p role="status" className="mt-3 text-[11px] leading-5 text-muted-foreground">
              Status changes are paused while offline. Your saved status will remain unchanged.
            </p>
          )}
          {realtimeState === "error" && networkAvailable && (
            <p role="status" className="mt-3 text-[11px] leading-5 text-muted-foreground">
              Live updates are temporarily paused. The displayed directory may be out of date.
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="mt-3 text-[11px] leading-5 text-destructive">
              {errorMessage}
            </p>
          )}

          {members.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-6 text-center">
              <p className="text-xs font-semibold">No members to show yet</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Registered members will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-4 max-h-72 space-y-4 overflow-y-auto pr-1" aria-live="polite">
              {onGymMembers.length > 0 && (
                <section aria-label="On Gym members">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-300">
                      On Gym
                    </h3>
                    <span className="text-[10px] text-muted-foreground">{onGymMembers.length}</span>
                  </div>
                  <ul className="space-y-2">
                    {onGymMembers.map((member) => (
                      <MemberRow
                        key={member.userId}
                        member={member}
                        isCurrentUser={member.userId === currentUserId}
                      />
                    ))}
                  </ul>
                </section>
              )}
              {offGymMembers.length > 0 && (
                <section aria-label="Off Gym members">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                      Off Gym
                    </h3>
                    <span className="text-[10px] text-muted-foreground">{offGymMembers.length}</span>
                  </div>
                  <ul className="space-y-2">
                    {offGymMembers.map((member) => (
                      <MemberRow
                        key={member.userId}
                        member={member}
                        isCurrentUser={member.userId === currentUserId}
                      />
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

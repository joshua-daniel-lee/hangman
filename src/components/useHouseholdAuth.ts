"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AuthDialogMode } from "@/components/AuthDialog";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { HouseholdSessionUser } from "@/server/auth";
import type { MatchView } from "@/types/domain";

export type PendingAuthIntent =
  | { type: "lobby-single" }
  | { type: "lobby-multi" }
  | { type: "add-word" }
  | { type: "badges" }
  | null;

interface UseHouseholdAuthOptions {
  onAuthenticated: () => Promise<void>;
  onClearSessionData: () => void;
  onInitialMatchFound: (match: MatchView) => void;
  onFulfillIntent: (intent: Exclude<PendingAuthIntent, null>) => void;
  onSignedOut: () => void;
  onAnnounce: (message: string) => void;
}

/**
 * Manages the Household Supabase auth session, auth modal state, and deferred
 * navigation/modal intents that require an authenticated session.
 */
export function useHouseholdAuth(options: UseHouseholdAuthOptions) {
  const [authUser, setAuthUser] = useState<HouseholdSessionUser | null>(null);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authDialogMode, setAuthDialogMode] =
    useState<AuthDialogMode>("authenticate");
  const pendingIntentRef = useRef<PendingAuthIntent>(null);

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const syncAuthSession =
    useCallback(async (): Promise<HouseholdSessionUser | null> => {
      try {
        const res = await fetch("/api/auth/session");
        if (!res.ok) return null;
        const data = await res.json();
        setSupabaseConfigured(Boolean(data.supabaseConfigured));
        const nextUser: HouseholdSessionUser | null = data.user ?? null;
        setAuthUser(nextUser);
        if (nextUser) {
          await optionsRef.current.onAuthenticated();
        } else {
          optionsRef.current.onClearSessionData();
        }
        return nextUser;
      } catch {
        return null;
      }
    }, []);

  useEffect(() => {
    void syncAuthSession().then(async (user) => {
      if (!user) return;
      const res = await fetch("/api/matches").catch(() => null);
      if (res?.ok) {
        const data = await res.json();
        if (data?.match) {
          optionsRef.current.onInitialMatchFound(data.match);
        }
      }
    });

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void syncAuthSession();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [syncAuthSession]);

  const gateWithAuth = useCallback(
    (intent: PendingAuthIntent, action: () => void) => {
      if (authUser) {
        action();
        return;
      }
      pendingIntentRef.current = intent;
      setAuthDialogMode("authenticate");
      setAuthDialogOpen(true);
    },
    [authUser]
  );

  const openAuthDialog = useCallback((mode: AuthDialogMode) => {
    pendingIntentRef.current = null;
    setAuthDialogMode(mode);
    setAuthDialogOpen(true);
  }, []);

  const closeAuthDialog = useCallback(() => {
    setAuthDialogOpen(false);
  }, []);

  const handleAuthComplete = useCallback(
    async (message: string) => {
      optionsRef.current.onAnnounce(message);
      const user = await syncAuthSession();
      if (!user) return;

      const intent = pendingIntentRef.current;
      pendingIntentRef.current = null;
      if (intent) {
        optionsRef.current.onFulfillIntent(intent);
      }
    },
    [syncAuthSession]
  );

  const handleSignOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    optionsRef.current.onSignedOut();
  }, []);

  return {
    authUser,
    supabaseConfigured,
    authDialogOpen,
    authDialogMode,
    gateWithAuth,
    openAuthDialog,
    closeAuthDialog,
    handleAuthComplete,
    handleSignOut,
  };
}

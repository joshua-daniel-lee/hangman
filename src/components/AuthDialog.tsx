"use client";

import { useCallback, useId, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useModalDialog } from "./useModalDialog";
import { useTablistNavigation } from "./useTablistNavigation";

export type AuthDialogMode = "authenticate" | "upgrade-guest";
type AuthTabId = "signin" | "signup" | "magic";
type SupabaseBrowserClient = NonNullable<
  ReturnType<typeof getSupabaseBrowserClient>
>;

const AUTH_TABS: ReadonlyArray<{ id: AuthTabId; label: string }> = [
  { id: "signin", label: "Sign In" },
  { id: "signup", label: "Create Account" },
  { id: "magic", label: "Magic Link" },
];

const CLOUD_SETUP_MESSAGE =
  "Household cloud sign-in isn't connected right now. Please ask a grown-up to finish setting up cloud sign-in!";

interface AuthDialogProps {
  open: boolean;
  mode: AuthDialogMode;
  supabaseConfigured: boolean;
  onClose: () => void;
  onAuthComplete: (message: string) => Promise<void> | void;
}

export function AuthDialog({
  open,
  mode,
  supabaseConfigured,
  onClose,
  onAuthComplete,
}: AuthDialogProps) {
  const [activeTab, setActiveTab] = useState<AuthTabId>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const handleSelectTab = useCallback((nextTab: AuthTabId) => {
    setActiveTab(nextTab);
    setErrorText(null);
    setStatusMessage(null);
  }, []);

  const { tabRefs, panelRefs, handleTabKeyDown } = useTablistNavigation(
    AUTH_TABS,
    handleSelectTab
  );

  const handleClosed = useCallback(() => {
    setErrorText(null);
    setStatusMessage(null);
    setShowPassword(false);
    onClose();
  }, [onClose]);

  const dialogRef = useModalDialog(open, handleClosed);
  const titleId = useId();
  const tabIdPrefix = useId();

  const runAuthAction = async (
    action: (supabase: SupabaseBrowserClient) => Promise<void>
  ) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorText(CLOUD_SETUP_MESSAGE);
      return;
    }

    setIsBusy(true);
    setErrorText(null);
    setStatusMessage(null);
    try {
      await action(supabase);
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handlePlayAsGuest = async () => {
    await runAuthAction(async (supabase) => {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) {
        setErrorText(error.message);
        return;
      }
      await onAuthComplete("Started Guest session! Have fun building Snowmen!");
      dialogRef.current?.close("guest");
    });
  };

  const handleSignInSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runAuthAction(async (supabase) => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorText(error.message);
        return;
      }
      setPassword("");
      await onAuthComplete("Signed in to your Household account!");
      dialogRef.current?.close("signin");
    });
  };

  const handleSignUpSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runAuthAction(async (supabase) => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setErrorText(error.message);
        return;
      }
      setPassword("");
      if (data.session) {
        await onAuthComplete("Household account created! Let's play!");
        dialogRef.current?.close("signup");
      } else {
        setStatusMessage(
          "Check your email inbox for the confirmation link to activate your Household account!"
        );
      }
    });
  };

  const handleMagicLinkSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runAuthAction(async (supabase) => {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setErrorText(error.message);
        return;
      }
      setStatusMessage(
        "Magic Sign-In Link sent! Tap the link in your email to jump right in."
      );
    });
  };

  const handleUpgradeGuestSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    await runAuthAction(async (supabase) => {
      const { data, error } = await supabase.auth.updateUser(
        {
          email: email.trim(),
          password,
        },
        {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        }
      );
      if (error) {
        setErrorText(error.message);
        return;
      }
      setPassword("");
      const awaitingConfirmation = Boolean(
        data.user?.new_email || data.user?.is_anonymous
      );
      if (awaitingConfirmation) {
        setStatusMessage(
          "Almost done! Tap the confirmation link sent to your email to finish saving your Guest progress."
        );
      } else {
        await onAuthComplete(
          "Saved your Guest progress! Every Player, Score, and Badge is now linked to your account."
        );
        dialogRef.current?.close("upgraded");
      }
    });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="dialog-inner">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginBlockEnd: "8px",
          }}
        >
          <h1
            id={titleId}
            style={{ margin: 0, fontSize: "22px", fontWeight: 700 }}
          >
            {mode === "upgrade-guest"
              ? "Save Guest Progress"
              : "Household Sign In & Guest Play"}
          </h1>
          <button
            type="button"
            className="btn-pill btn-outline"
            onClick={() => dialogRef.current?.close("cancel")}
          >
            Close
          </button>
        </div>

        {!supabaseConfigured ? (
          <div className="field-error visible" style={{ marginBlockEnd: "14px" }}>
            {CLOUD_SETUP_MESSAGE}
          </div>
        ) : null}

        {mode === "upgrade-guest" ? (
          <form onSubmit={handleUpgradeGuestSubmit}>
            <p style={{ marginTop: 0, color: "var(--slate)", fontSize: "14px" }}>
              Attach an email and password to keep all of your Household&apos;s
              Players, Scores, Badges, and custom Words across devices!
            </p>

            <EmailPasswordFields
              idPrefix="auth-upgrade"
              email={email}
              onEmailChange={setEmail}
              password={password}
              onPasswordChange={setPassword}
              showPassword={showPassword}
              onToggleShowPassword={() => setShowPassword((prev) => !prev)}
              passwordLabel="New Password *"
              passwordName="new-password"
              passwordAutoComplete="new-password"
              passwordMinLength={6}
              passwordHint="At least 6 characters."
              emailAutoFocus
            />

            <AuthFeedbackBanner
              errorText={errorText}
              statusMessage={statusMessage}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginBlockStart: "18px",
              }}
            >
              <button
                type="submit"
                className="btn-pill btn-pink"
                disabled={isBusy}
              >
                {isBusy ? "Saving..." : "Save Guest Progress"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div
              className="card-featured"
              style={{
                padding: "14px 18px",
                marginBlockEnd: "16px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div style={{ flex: "1 1 200px" }}>
                <strong style={{ display: "block", fontSize: "15px" }}>
                  Want to jump straight in?
                </strong>
                <span style={{ fontSize: "13px", color: "var(--slate)" }}>
                  Play immediately as a Guest and save your progress later!
                </span>
              </div>
              <button
                type="button"
                autoFocus
                className="btn-pill btn-teal"
                disabled={isBusy}
                onClick={() => void handlePlayAsGuest()}
              >
                ⛄ Play as Guest
              </button>
            </div>

            <div
              className="ui-tablist"
              role="tablist"
              aria-label="Household Account Sign-In Options"
            >
              {AUTH_TABS.map((tab, idx) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    id={`${tabIdPrefix}-${tab.id}`}
                    type="button"
                    role="tab"
                    className="ui-tab"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => handleSelectTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="ui-tabpanels-stack">
              <div
                ref={(el) => {
                  panelRefs.current.signin = el;
                }}
                role="tabpanel"
                aria-labelledby={`${tabIdPrefix}-signin`}
                {...(activeTab !== "signin"
                  ? ({ hidden: "until-found" } as Record<string, unknown>)
                  : {})}
              >
                <div>
                  <form onSubmit={handleSignInSubmit}>
                    <EmailPasswordFields
                      idPrefix="auth-signin"
                      email={email}
                      onEmailChange={setEmail}
                      password={password}
                      onPasswordChange={setPassword}
                      showPassword={showPassword}
                      onToggleShowPassword={() =>
                        setShowPassword((prev) => !prev)
                      }
                      passwordLabel="Password *"
                      passwordName="password"
                      passwordAutoComplete="current-password"
                    />
                    <button
                      type="submit"
                      className="btn-pill btn-pink"
                      style={{ inlineSize: "100%" }}
                      disabled={isBusy}
                    >
                      {isBusy ? "Signing In..." : "Sign In"}
                    </button>
                  </form>
                </div>
              </div>

              <div
                ref={(el) => {
                  panelRefs.current.signup = el;
                }}
                role="tabpanel"
                aria-labelledby={`${tabIdPrefix}-signup`}
                {...(activeTab !== "signup"
                  ? ({ hidden: "until-found" } as Record<string, unknown>)
                  : {})}
              >
                <div>
                  <form onSubmit={handleSignUpSubmit}>
                    <EmailPasswordFields
                      idPrefix="auth-signup"
                      email={email}
                      onEmailChange={setEmail}
                      password={password}
                      onPasswordChange={setPassword}
                      showPassword={showPassword}
                      onToggleShowPassword={() =>
                        setShowPassword((prev) => !prev)
                      }
                      passwordLabel="Create Password *"
                      passwordName="new-password"
                      passwordAutoComplete="new-password"
                      passwordMinLength={6}
                      passwordHint="At least 6 characters. One Household login manages all of your family's Players!"
                    />
                    <button
                      type="submit"
                      className="btn-pill btn-pink"
                      style={{ inlineSize: "100%" }}
                      disabled={isBusy}
                    >
                      {isBusy ? "Creating Account..." : "Create Account"}
                    </button>
                  </form>
                </div>
              </div>

              <div
                ref={(el) => {
                  panelRefs.current.magic = el;
                }}
                role="tabpanel"
                aria-labelledby={`${tabIdPrefix}-magic`}
                {...(activeTab !== "magic"
                  ? ({ hidden: "until-found" } as Record<string, unknown>)
                  : {})}
              >
                <div>
                  <form onSubmit={handleMagicLinkSubmit}>
                    <div className="form-field">
                      <label htmlFor="auth-magic-email">Email Address *</label>
                      <span id="auth-magic-hint" className="field-hint">
                        We&apos;ll email a one-click sign-in link—no password
                        needed!
                      </span>
                      <input
                        id="auth-magic-email"
                        name="email"
                        type="email"
                        required
                        spellCheck={false}
                        autoComplete="username"
                        enterKeyHint="done"
                        aria-describedby="auth-magic-hint"
                        className="text-input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn-pill btn-pink"
                      style={{ inlineSize: "100%" }}
                      disabled={isBusy}
                    >
                      {isBusy ? "Sending Link..." : "Send Magic Link"}
                    </button>
                  </form>
                </div>
              </div>
            </div>

            <AuthFeedbackBanner
              errorText={errorText}
              statusMessage={statusMessage}
              errorMarginBlockStart="12px"
            />
          </>
        )}
      </div>
    </dialog>
  );
}

interface AuthFeedbackBannerProps {
  errorText: string | null;
  statusMessage: string | null;
  errorMarginBlockStart?: string;
}

function AuthFeedbackBanner({
  errorText,
  statusMessage,
  errorMarginBlockStart,
}: AuthFeedbackBannerProps) {
  return (
    <>
      {errorText ? (
        <div
          className="field-error visible"
          role="alert"
          style={
            errorMarginBlockStart
              ? { marginBlockStart: errorMarginBlockStart }
              : undefined
          }
        >
          ⚠️ {errorText}
        </div>
      ) : null}

      {statusMessage ? (
        <div
          className="badge-pill badge-teal"
          role="status"
          style={{
            display: "block",
            borderRadius: "var(--rounded-md)",
            padding: "10px 14px",
            marginBlockStart: "12px",
          }}
        >
          ✨ {statusMessage}
        </div>
      ) : null}
    </>
  );
}

interface EmailPasswordFieldsProps {
  idPrefix: string;
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  passwordLabel: string;
  passwordName: "password" | "new-password";
  passwordAutoComplete: "current-password" | "new-password";
  passwordMinLength?: number;
  passwordHint?: string;
  emailAutoFocus?: boolean;
}

function EmailPasswordFields({
  idPrefix,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  showPassword,
  onToggleShowPassword,
  passwordLabel,
  passwordName,
  passwordAutoComplete,
  passwordMinLength,
  passwordHint,
  emailAutoFocus,
}: EmailPasswordFieldsProps) {
  const emailId = `${idPrefix}-email`;
  const passwordId = `${idPrefix}-password`;
  const hintId = `${idPrefix}-pwd-hint`;

  return (
    <>
      <div className="form-field">
        <label htmlFor={emailId}>Email Address *</label>
        <input
          id={emailId}
          name="email"
          type="email"
          autoFocus={emailAutoFocus}
          required
          spellCheck={false}
          autoComplete="username"
          enterKeyHint="next"
          className="text-input"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
        />
      </div>

      <div className="form-field">
        <label htmlFor={passwordId}>{passwordLabel}</label>
        {passwordHint ? (
          <span id={hintId} className="field-hint">
            {passwordHint}
          </span>
        ) : null}
        <div className="password-input-row">
          <input
            id={passwordId}
            name={passwordName}
            type={showPassword ? "text" : "password"}
            required
            minLength={passwordMinLength}
            autoComplete={passwordAutoComplete}
            enterKeyHint="done"
            aria-describedby={passwordHint ? hintId : undefined}
            className="text-input"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
          />
          <button
            type="button"
            className="btn-pill btn-outline"
            aria-pressed={showPassword}
            onClick={onToggleShowPassword}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>
    </>
  );
}

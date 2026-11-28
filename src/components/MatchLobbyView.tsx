"use client";

import { useEffect, useId, useRef, useState } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import { ANIMAL_AVATARS, type AnimalAvatarId } from "@/shared/avatars";
import { getPlayerNameError } from "@/shared/validation";
import type { DifficultyPlan, MatchMode, Player } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";

export interface LobbyPreviewState {
  name: string;
  avatar: AnimalAvatarId;
  difficultyPlan: DifficultyPlan;
  roster: Player[];
}

interface MatchLobbyViewProps {
  mode: MatchMode;
  existingPlayers: Player[];
  isBusy: boolean;
  onPreviewChange: (preview: LobbyPreviewState) => void;
  onUpsertPlayer: (
    name: string,
    avatar?: AnimalAvatarId
  ) => Promise<{ player?: Player; error?: string }>;
  onStartMatch: (
    playerIds: number[],
    difficultyPlan: DifficultyPlan
  ) => Promise<string | null>;
}

const SINGLE_DIFFICULTY_OPTIONS: Array<{
  plan: DifficultyPlan;
  label: string;
}> = [
  { plan: "tier_1", label: "🟢 Low (5–6 Letters)" },
  { plan: "tier_2", label: "🟡 Med (7–8 · +15 pts)" },
  { plan: "tier_3", label: "🔥 Hard (9–10 · +30 pts)" },
];

const MULTI_DIFFICULTY_OPTIONS: Array<{
  plan: DifficultyPlan;
  label: string;
}> = [
  { plan: "escalating", label: "📈 Escalating (Low → Med → Hard)" },
  { plan: "tier_1", label: "🟢 All Low (5–6)" },
  { plan: "tier_2", label: "🟡 All Med (7–8)" },
  { plan: "tier_3", label: "🔥 All Hard (9–10)" },
];

export function MatchLobbyView({
  mode,
  existingPlayers,
  isBusy,
  onPreviewChange,
  onUpsertPlayer,
  onStartMatch,
}: MatchLobbyViewProps) {
  const [nameInput, setNameInput] = useState("");
  const [selectedAvatar, setSelectedAvatar] =
    useState<AnimalAvatarId>("panda");
  const [avatarTouched, setAvatarTouched] = useState(false);
  const [difficultyPlan, setDifficultyPlan] = useState<DifficultyPlan>(
    mode === "single" ? "tier_1" : "escalating"
  );
  const [roster, setRoster] = useState<Player[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const headingId = useId();
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const avatarRadioName = useId();
  const difficultyRadioName = useId();

  useEffect(() => {
    onPreviewChange({
      name: nameInput,
      avatar: selectedAvatar,
      difficultyPlan,
      roster,
    });
  }, [nameInput, selectedAvatar, difficultyPlan, roster, onPreviewChange]);

  const findExistingByName = (raw: string): Player | undefined => {
    const normalized = raw.trim().replace(/\s+/g, " ").toLowerCase();
    if (!normalized) return undefined;
    return existingPlayers.find((p) => p.name.toLowerCase() === normalized);
  };

  const matchedExisting = findExistingByName(nameInput);

  const handleNameChange = (value: string) => {
    setNameInput(value);
    if (errorText) setErrorText(null);
    if (!avatarTouched) {
      const matched = findExistingByName(value);
      if (matched) {
        setSelectedAvatar(matched.avatar);
      }
    }
  };

  const handleSelectSavedPlayer = (existing: Player) => {
    gameAudio.playButtonPop();
    setErrorText(null);
    setNameInput(existing.name);
    setSelectedAvatar(existing.avatar);
    setAvatarTouched(false);
  };

  const handleAddOrPlay = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const localErr = getPlayerNameError(nameInput);
    if (localErr) {
      setErrorText(localErr);
      inputRef.current?.focus();
      return;
    }

    gameAudio.playButtonPop();
    const avatarToSend =
      avatarTouched || !matchedExisting ? selectedAvatar : undefined;

    const { player, error } = await onUpsertPlayer(nameInput, avatarToSend);
    if (error || !player) {
      setErrorText(error ?? "Could not save Player.");
      inputRef.current?.focus();
      return;
    }

    setErrorText(null);
    setNameInput("");
    setAvatarTouched(false);

    if (mode === "single") {
      const startErr = await onStartMatch([player.id], difficultyPlan);
      if (startErr) setErrorText(startErr);
      return;
    }

    if (roster.some((p) => p.id === player.id)) {
      setRoster((prev) =>
        prev.map((p) => (p.id === player.id ? player : p))
      );
      return;
    }
    if (roster.length >= 6) {
      setErrorText("Up to 6 Players can join one Multiplayer Match!");
      return;
    }

    const nextRoster = [...roster, player];
    setRoster(nextRoster);
    const nextAnimal =
      ANIMAL_AVATARS[nextRoster.length % ANIMAL_AVATARS.length].id;
    setSelectedAvatar(nextAnimal);
    inputRef.current?.focus();
  };

  const handleLaunchMultiplayer = async () => {
    if (roster.length < 2) {
      setErrorText("Add at least 2 Players to start a Multiplayer Match!");
      inputRef.current?.focus();
      return;
    }
    gameAudio.playTurnHandoff();
    const err = await onStartMatch(
      roster.map((p) => p.id),
      difficultyPlan
    );
    if (err) setErrorText(err);
  };

  const isSwitchingSavedAvatar = Boolean(
    matchedExisting && selectedAvatar !== matchedExisting.avatar
  );
  const difficultyOptions =
    mode === "single" ? SINGLE_DIFFICULTY_OPTIONS : MULTI_DIFFICULTY_OPTIONS;

  return (
    <section className="stage-card" aria-labelledby={headingId}>
      <span className="badge-pill badge-teal" style={{ marginBlockEnd: "8px" }}>
        {mode === "single"
          ? "Single Player Adventure"
          : "Pass & Play Multiplayer (2–6 Players)"}
      </span>
      <h1
        id={headingId}
        style={{ margin: "0 0 6px", fontSize: "24px", fontWeight: 700 }}
      >
        {mode === "single"
          ? "Who's Playing Today?"
          : "Sign Up Your Players & Animal Avatars!"}
      </h1>
      <p style={{ margin: "0 0 12px", color: "var(--slate)", fontSize: "14px" }}>
        {mode === "single"
          ? "Pick Low, Medium, or Hard, choose your Animal Avatar, and keep 100% of your points whenever you swap!"
          : "Sign up 2 to 6 Players, choose your Round difficulty, and swap Animal Avatars anytime with points kept!"}
      </p>

      {existingPlayers.length > 0 ? (
        <div style={{ marginBlockEnd: "14px" }}>
          <span
            style={{
              display: "block",
              fontSize: "13px",
              fontWeight: 700,
              color: "var(--slate)",
              marginBlockEnd: "6px",
            }}
          >
            Saved Players (tap to load &amp; swap Avatar with points kept!):
          </span>
          <ul className="player-chip-list" role="list">
            {existingPlayers.map((p) => {
              const isLoaded = matchedExisting?.id === p.id;
              const inRoster = roster.some((r) => r.id === p.id);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className="btn-pill btn-outline"
                    aria-pressed={isLoaded}
                    disabled={isBusy}
                    onClick={() => handleSelectSavedPlayer(p)}
                  >
                    <AnimalAvatarIllustration avatar={p.avatar} size={24} />
                    <span>
                      {p.name} ({p.score} pts){inRoster ? " ✓" : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <form onSubmit={handleAddOrPlay} noValidate aria-labelledby={headingId}>
        <fieldset className="choice-fieldset">
          <legend className="choice-legend">
            {mode === "single"
              ? "Pick Starting Round Difficulty:"
              : "Pick Match Round Difficulty:"}
          </legend>
          <div className="difficulty-picker-row">
            {difficultyOptions.map((opt) => (
              <label key={opt.plan} className="difficulty-pill-option">
                <input
                  type="radio"
                  name={difficultyRadioName}
                  value={opt.plan}
                  checked={difficultyPlan === opt.plan}
                  className="visually-hidden"
                  onChange={() => {
                    gameAudio.playButtonPop();
                    setDifficultyPlan(opt.plan);
                  }}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="form-field">
          <label htmlFor={inputId}>Player Name *</label>
          <span id={hintId} className="field-hint">
            1 to 20 letters, numbers, or spaces — automatically capitalized!
          </span>
          <input
            ref={inputRef}
            id={inputId}
            name="playerName"
            type="text"
            className={`text-input${errorText ? " user-invalid-fallback" : ""}`}
            value={nameInput}
            required
            minLength={1}
            maxLength={20}
            pattern="[A-Za-z0-9 ]{1,20}"
            autoComplete="nickname"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            aria-invalid={errorText ? "true" : "false"}
            aria-describedby={errorText ? `${hintId} ${errorId}` : hintId}
            onChange={(e) => handleNameChange(e.target.value)}
            onBlur={() => {
              if (nameInput.length > 0) {
                setErrorText(getPlayerNameError(nameInput));
              }
            }}
          />
          {matchedExisting ? (
            <div
              className="badge-pill badge-pink"
              style={{ alignSelf: "flex-start", marginBlockStart: "4px" }}
            >
              ✨ {matchedExisting.name} loaded · {matchedExisting.score} Career
              Points &amp; {matchedExisting.wins}{" "}
              {matchedExisting.wins === 1 ? "Win" : "Wins"} kept!
            </div>
          ) : null}
          <div
            id={errorId}
            className={`field-error${errorText ? " visible" : ""}`}
          >
            <span role="img" aria-label="Error">
              ⚠️
            </span>{" "}
            {errorText}
          </div>
        </div>

        <fieldset className="choice-fieldset">
          <legend className="choice-legend">
            Pick Your Animal Avatar (3 × 3 Winter Zoo Crew)
          </legend>
          <div className="avatar-picker-grid">
            {ANIMAL_AVATARS.map((animal) => (
              <label key={animal.id} className="avatar-option-btn">
                <input
                  type="radio"
                  name={avatarRadioName}
                  value={animal.id}
                  checked={selectedAvatar === animal.id}
                  className="visually-hidden"
                  onChange={() => {
                    gameAudio.playButtonPop();
                    setSelectedAvatar(animal.id);
                    setAvatarTouched(true);
                  }}
                />
                <AnimalAvatarIllustration avatar={animal.id} size={46} />
                <span>{animal.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <button
          type="submit"
          className={
            mode === "single"
              ? "btn-pill btn-lg btn-pink"
              : "btn-pill btn-teal"
          }
          disabled={isBusy}
        >
          {mode === "single"
            ? isBusy
              ? "Starting..."
              : isSwitchingSavedAvatar
                ? "Save New Avatar & Start →"
                : "Start Solo Adventure →"
            : isSwitchingSavedAvatar
              ? "Save New Avatar & Add to Turn Order"
              : "+ Add Player to Turn Order"}
        </button>
      </form>

      {mode === "multiplayer" ? (
        <div
          style={{
            marginBlockStart: "18px",
            paddingBlockStart: "14px",
            borderBlockStart: "2px solid var(--hairline)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBlockEnd: "10px",
            }}
          >
            <strong style={{ fontSize: "15px" }}>
              Turn Order ({roster.length} / 6 Players)
            </strong>
          </div>

          {roster.length > 0 ? (
            <ol
              style={{
                listStyle: "none",
                padding: 0,
                margin: "0 0 14px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              {roster.map((p, idx) => (
                <li
                  key={p.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "8px 14px",
                    borderRadius: "var(--rounded-full)",
                    background:
                      idx % 2 === 0
                        ? "var(--brand-teal-soft)"
                        : "var(--brand-pink-soft)",
                    border: "1.5px solid var(--hairline-strong)",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      fontWeight: 700,
                    }}
                  >
                    <span>#{idx + 1}</span>
                    <AnimalAvatarIllustration avatar={p.avatar} size={28} />
                    <span>
                      {p.name} ({p.score} pts)
                    </span>
                  </span>
                  <button
                    type="button"
                    className="btn-pill btn-outline"
                    aria-label={`Remove ${p.name} from Match`}
                    onClick={() =>
                      setRoster((prev) => prev.filter((x) => x.id !== p.id))
                    }
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ol>
          ) : null}

          <button
            type="button"
            className="btn-pill btn-lg btn-pink"
            style={{ inlineSize: "100%" }}
            disabled={isBusy || roster.length < 2}
            onClick={() => void handleLaunchMultiplayer()}
          >
            {isBusy
              ? "Launching Match..."
              : `Launch 3-Round Match (${roster.length} Players) →`}
          </button>
        </div>
      ) : null}
    </section>
  );
}

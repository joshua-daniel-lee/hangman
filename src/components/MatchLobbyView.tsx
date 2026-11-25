"use client";

import { useId, useRef, useState } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import { ANIMAL_AVATARS, type AnimalAvatarId } from "@/shared/avatars";
import { getPlayerNameError } from "@/shared/validation";
import type { MatchMode, Player } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";

interface MatchLobbyViewProps {
  mode: MatchMode;
  existingPlayers: Player[];
  isBusy: boolean;
  onUpsertPlayer: (
    name: string,
    avatar: AnimalAvatarId
  ) => Promise<{ player?: Player; error?: string }>;
  onStartMatch: (playerIds: number[]) => Promise<string | null>;
}

export function MatchLobbyView({
  mode,
  existingPlayers,
  isBusy,
  onUpsertPlayer,
  onStartMatch,
}: MatchLobbyViewProps) {
  const [nameInput, setNameInput] = useState("");
  const [selectedAvatar, setSelectedAvatar] =
    useState<AnimalAvatarId>("panda");
  const [roster, setRoster] = useState<Player[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const headingId = useId();
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const avatarGroupLabelId = useId();

  const handleAddOrPlay = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const localErr = getPlayerNameError(nameInput);
    if (localErr) {
      setErrorText(localErr);
      inputRef.current?.focus();
      return;
    }

    gameAudio.playButtonPop();
    const { player, error } = await onUpsertPlayer(nameInput, selectedAvatar);
    if (error || !player) {
      setErrorText(error ?? "Could not save Player.");
      inputRef.current?.focus();
      return;
    }

    setErrorText(null);
    setNameInput("");

    if (mode === "single") {
      const startErr = await onStartMatch([player.id]);
      if (startErr) setErrorText(startErr);
      return;
    }

    // Multiplayer: add to turn order (up to 6 distinct Players)
    if (roster.some((p) => p.id === player.id)) {
      // Update avatar if they re-added themselves with a new avatar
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
    // Pre-select next animal avatar for convenience!
    const nextAnimal =
      ANIMAL_AVATARS[nextRoster.length % ANIMAL_AVATARS.length].id;
    setSelectedAvatar(nextAnimal);
    inputRef.current?.focus();
  };

  const handleQuickPick = async (existing: Player) => {
    gameAudio.playButtonPop();
    if (mode === "single") {
      const startErr = await onStartMatch([existing.id]);
      if (startErr) setErrorText(startErr);
      return;
    }

    if (roster.some((p) => p.id === existing.id)) {
      return;
    }
    if (roster.length >= 6) {
      setErrorText("Up to 6 Players can join one Multiplayer Match!");
      return;
    }
    setErrorText(null);
    setRoster((prev) => [...prev, existing]);
  };

  const handleLaunchMultiplayer = async () => {
    if (roster.length < 2) {
      setErrorText("Add at least 2 Players to start a Multiplayer Match!");
      inputRef.current?.focus();
      return;
    }
    gameAudio.playTurnHandoff();
    const err = await onStartMatch(roster.map((p) => p.id));
    if (err) setErrorText(err);
  };

  return (
    <div className={mode === "multiplayer" ? "lobby-grid" : undefined}>
      <section className="stage-card" aria-labelledby={headingId}>
        <span className="badge-pill badge-teal" style={{ marginBlockEnd: "10px" }}>
          {mode === "single"
            ? "Single Player Adventure"
            : "Pass & Play Multiplayer (2–6 Players)"}
        </span>
        <h2
          id={headingId}
          style={{ margin: "0 0 6px", fontSize: "26px", fontWeight: 700 }}
        >
          {mode === "single"
            ? "Who's Playing Today?"
            : "Sign Up Your Players & Animal Avatars!"}
        </h2>
        <p style={{ margin: "0 0 20px", color: "var(--slate)" }}>
          {mode === "single"
            ? "Type your first name (auto-capitalized!) and pick your Animal Avatar."
            : "Each Player picks an Animal Avatar. You'll take turns across 3 Rounds that get harder each Round!"}
        </p>

        <form onSubmit={handleAddOrPlay} noValidate aria-labelledby={headingId}>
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
              onChange={(e) => {
                setNameInput(e.target.value);
                if (errorText) setErrorText(null);
              }}
              onBlur={() => {
                if (nameInput.length > 0) {
                  setErrorText(getPlayerNameError(nameInput));
                }
              }}
            />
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

          <div className="form-field">
            <span
              id={avatarGroupLabelId}
              style={{ fontSize: "14px", fontWeight: 700, color: "var(--ink)" }}
            >
              Pick Your Animal Avatar
            </span>
            <div
              role="radiogroup"
              aria-labelledby={avatarGroupLabelId}
              className="avatar-picker-grid"
            >
              {ANIMAL_AVATARS.map((animal) => {
                const checked = selectedAvatar === animal.id;
                return (
                  <button
                    key={animal.id}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    className="avatar-option-btn"
                    onClick={() => {
                      gameAudio.playButtonPop();
                      setSelectedAvatar(animal.id);
                    }}
                  >
                    <AnimalAvatarIllustration avatar={animal.id} size={46} />
                    <span>{animal.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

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
                : "Start Solo Adventure →"
              : "+ Add Player to Turn Order"}
          </button>
        </form>

        {existingPlayers.length > 0 ? (
          <div style={{ marginBlockStart: "24px" }}>
            <p
              style={{
                fontSize: "13px",
                fontWeight: 700,
                color: "var(--slate)",
                margin: "0 0 8px",
              }}
            >
              {mode === "single"
                ? "Or tap an existing Player to jump right in:"
                : "Or tap existing Players to add them to the roster:"}
            </p>
            <ul className="player-chip-list" role="list">
              {existingPlayers.map((p) => {
                const alreadyAdded = roster.some((r) => r.id === p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="btn-pill btn-outline"
                      disabled={isBusy || alreadyAdded}
                      onClick={() => void handleQuickPick(p)}
                    >
                      <AnimalAvatarIllustration avatar={p.avatar} size={24} />
                      <span>
                        {p.name}
                        {alreadyAdded ? " ✓" : ""}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </section>

      {mode === "multiplayer" ? (
        <section className="stage-card" aria-label="Multiplayer Turn Order">
          <h3 style={{ margin: "0 0 8px", fontSize: "22px", fontWeight: 700 }}>
            Turn Order ({roster.length} / 6 Players)
          </h3>
          <p style={{ margin: "0 0 18px", fontSize: "14px", color: "var(--slate)" }}>
            Round 1: Warm-Up (5–6 letters) · Round 2: Challenge (7–8 letters) ·
            Round 3: Master (9–10 letters)!
          </p>

          {roster.length === 0 ? (
            <div
              style={{
                padding: "24px",
                borderRadius: "var(--rounded-lg)",
                background: "var(--surface-aqua)",
                border: "2px dashed var(--hairline-strong)",
                textAlign: "center",
                color: "var(--slate)",
              }}
            >
              Add at least 2 Players on the left to start your Match!
            </div>
          ) : (
            <ol
              style={{
                listStyle: "none",
                padding: 0,
                margin: "0 0 20px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              {roster.map((p, idx) => (
                <li
                  key={p.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    padding: "10px 14px",
                    borderRadius: "var(--rounded-lg)",
                    background:
                      idx % 2 === 0
                        ? "var(--brand-teal-soft)"
                        : "var(--brand-pink-soft)",
                    border: "1.5px solid var(--hairline-strong)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      fontWeight: 700,
                    }}
                  >
                    <span>#{idx + 1}</span>
                    <AnimalAvatarIllustration avatar={p.avatar} size={36} />
                    <span>{p.name}</span>
                  </div>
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
          )}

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
        </section>
      ) : null}
    </div>
  );
}

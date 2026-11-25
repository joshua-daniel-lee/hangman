"use client";

import { useEffect, useId, useRef, useState } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import { ANIMAL_AVATARS, type AnimalAvatarId } from "@/shared/avatars";
import { getPlayerNameError } from "@/shared/validation";
import type { MatchMode, Player } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";

export interface LobbyPreviewState {
  name: string;
  avatar: AnimalAvatarId;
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
  onStartMatch: (playerIds: number[]) => Promise<string | null>;
}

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
  const [roster, setRoster] = useState<Player[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const headingId = useId();
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const avatarGroupLabelId = useId();

  useEffect(() => {
    onPreviewChange({
      name: nameInput,
      avatar: selectedAvatar,
      roster,
    });
  }, [nameInput, selectedAvatar, roster, onPreviewChange]);

  const findExistingByName = (raw: string): Player | undefined => {
    const normalized = raw.trim().replace(/\s+/g, " ").toLowerCase();
    if (!normalized) return undefined;
    return existingPlayers.find((p) => p.name.toLowerCase() === normalized);
  };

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

  const handleAddOrPlay = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const localErr = getPlayerNameError(nameInput);
    if (localErr) {
      setErrorText(localErr);
      inputRef.current?.focus();
      return;
    }

    gameAudio.playButtonPop();
    const matchedExisting = findExistingByName(nameInput);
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
      const startErr = await onStartMatch([player.id]);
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

  const handleQuickPick = async (existing: Player) => {
    gameAudio.playButtonPop();

    let resolvedPlayer = existing;
    if (avatarTouched && selectedAvatar !== existing.avatar) {
      const { player, error } = await onUpsertPlayer(
        existing.name,
        selectedAvatar
      );
      if (error || !player) {
        setErrorText(error ?? "Could not update Animal Avatar.");
        return;
      }
      resolvedPlayer = player;
      setAvatarTouched(false);
    }

    if (mode === "single") {
      const startErr = await onStartMatch([resolvedPlayer.id]);
      if (startErr) setErrorText(startErr);
      return;
    }

    if (roster.some((p) => p.id === resolvedPlayer.id)) {
      setRoster((prev) =>
        prev.map((p) => (p.id === resolvedPlayer.id ? resolvedPlayer : p))
      );
      return;
    }
    if (roster.length >= 6) {
      setErrorText("Up to 6 Players can join one Multiplayer Match!");
      return;
    }

    setErrorText(null);
    setRoster((prev) => [...prev, resolvedPlayer]);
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
    <section className="stage-card" aria-labelledby={headingId}>
      <span className="badge-pill badge-teal" style={{ marginBlockEnd: "10px" }}>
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
      <p style={{ margin: "0 0 18px", color: "var(--slate)", fontSize: "14px" }}>
        {mode === "single"
          ? "Type your name (auto-capitalized!) and pick your Animal Avatar."
          : "Sign up 2 to 6 Players! Returning Players keep their favorite Animal Avatar unless you pick a new one."}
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
            onChange={(e) => handleNameChange(e.target.value)}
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
                    setAvatarTouched(true);
                  }}
                >
                  <AnimalAvatarIllustration avatar={animal.id} size={40} />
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
        <div style={{ marginBlockStart: "20px" }}>
          <p
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: "var(--slate)",
              margin: "0 0 8px",
            }}
          >
            {mode === "single"
              ? "Or tap a saved Player (pick an Animal Avatar above first if you want to switch!):"
              : "Or tap saved Players to add them to the roster:"}
          </p>
          <ul className="player-chip-list" role="list">
            {existingPlayers.map((p) => {
              const alreadyAdded = roster.some((r) => r.id === p.id);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className="btn-pill btn-outline"
                    disabled={isBusy || (alreadyAdded && !avatarTouched)}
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

      {mode === "multiplayer" ? (
        <div
          style={{
            marginBlockStart: "22px",
            paddingBlockStart: "18px",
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
                    <span>{p.name}</span>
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

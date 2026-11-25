"use client";

import { useId, useRef, useState } from "react";
import { getPlayerNameError } from "@/shared/validation";
import type { Player } from "@/types/domain";
import { ScoreboardCard } from "./ScoreboardCard";

interface PlayerPickerScoreboardProps {
  scoreboard: Player[];
  activePlayerId: number | null;
  isSubmitting: boolean;
  onSelectPlayerName: (name: string) => Promise<string | null>;
}

export function PlayerPickerScoreboard({
  scoreboard,
  activePlayerId,
  isSubmitting,
  onSelectPlayerName,
}: PlayerPickerScoreboardProps) {
  const [nameInput, setNameInput] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const headingId = useId();
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const localError = getPlayerNameError(nameInput);
    if (localError) {
      setErrorText(localError);
      inputRef.current?.focus();
      return;
    }
    const serverError = await onSelectPlayerName(nameInput);
    if (serverError) {
      setErrorText(serverError);
      inputRef.current?.focus();
    } else {
      setErrorText(null);
      setNameInput("");
    }
  };

  return (
    <div className="picker-grid">
      <section className="card-elevated" aria-labelledby={headingId}>
        <h2
          id={headingId}
          style={{ marginTop: 0, fontSize: "24px", fontWeight: 500 }}
        >
          Choose or Create a Player
        </h2>
        <p style={{ color: "var(--slate)", marginTop: 0 }}>
          No password needed! Pick your name below or type a new display name to
          track your Score.
        </p>

        <form onSubmit={handleSubmit} noValidate aria-labelledby={headingId}>
          <div className="form-field">
            <label htmlFor={inputId}>Player Display Name *</label>
            <span id={hintId} className="field-hint">
              1 to 20 letters, numbers, or spaces (for example: Maya or Uncle
              Josh).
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
              enterKeyHint="go"
              aria-invalid={errorText ? "true" : "false"}
              aria-describedby={errorText ? `${hintId} ${errorId}` : hintId}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (errorText) {
                  setErrorText(null);
                }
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

          <button
            type="submit"
            className="btn-pill btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Joining..." : "Start Playing →"}
          </button>
        </form>

        {scoreboard.length > 0 ? (
          <div style={{ marginTop: "24px" }}>
            <p
              style={{
                fontSize: "13px",
                fontWeight: 600,
                color: "var(--steel)",
                marginBottom: "8px",
              }}
            >
              Quick-pick an existing Player:
            </p>
            <ul className="player-chip-list" role="list">
              {scoreboard.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    className="btn-pill btn-secondary"
                    disabled={isSubmitting}
                    onClick={() => {
                      void onSelectPlayerName(p.name);
                    }}
                  >
                    {p.name} ({p.score} pts)
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <ScoreboardCard
        scoreboard={scoreboard}
        activePlayerId={activePlayerId}
      />
    </div>
  );
}

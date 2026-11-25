"use client";

import { useId, useRef, useState } from "react";
import type { Player } from "@/types/domain";

interface PlayerPickerScoreboardProps {
  scoreboard: Player[];
  activePlayerId?: number | null;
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
  const captionId = useId();

  const validateDraft = (value: string): string | null => {
    const trimmed = value.trim().replace(/\s+/g, " ");
    if (trimmed.length === 0) {
      return "Please type a Player name (at least 1 letter or number).";
    }
    if (trimmed.length > 20) {
      return "Player names must be 20 characters or fewer.";
    }
    if (!/^[A-Za-z0-9 ]+$/.test(trimmed)) {
      return "Use letters, numbers, and spaces only (no punctuation or symbols).";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const localError = validateDraft(nameInput);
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

  const topLeaderId = scoreboard.length > 0 ? scoreboard[0].id : null;

  return (
    <div className="picker-grid">
      <section className="card-elevated" aria-labelledby={headingId}>
        <h2 id={headingId} style={{ marginTop: 0, fontSize: "24px", fontWeight: 500 }}>
          Choose or Create a Player
        </h2>
        <p style={{ color: "var(--slate)", marginTop: 0 }}>
          No password needed! Pick your name below or type a new display name to track your Score.
        </p>

        <form onSubmit={handleSubmit} noValidate aria-labelledby={headingId}>
          <div className="form-field">
            <label htmlFor={inputId}>Player Display Name *</label>
            <span id={hintId} className="field-hint">
              1 to 20 letters, numbers, or spaces (for example: Maya or Uncle Josh).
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
                  setErrorText(validateDraft(nameInput));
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

      <section className="card-elevated" aria-label="Family Scoreboard">
        {scoreboard.length > 0 ? (
          <div className="card-featured" style={{ marginBottom: "20px" }}>
            <span className="badge-pill badge-pink-soft">
              #1 Scoreboard Leader
            </span>
            <h3 style={{ margin: "8px 0 4px", fontSize: "22px", fontWeight: 500 }}>
              {scoreboard[0].name} — {scoreboard[0].score} points
            </h3>
            <p style={{ margin: 0, fontSize: "14px", color: "var(--slate)" }}>
              {scoreboard[0].wins} won{" "}
              {scoreboard[0].wins === 1 ? "Round" : "Rounds"} out of{" "}
              {scoreboard[0].roundsPlayed} played
            </p>
          </div>
        ) : null}

        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="table-wrapper"
        >
          <table className="scoreboard-table">
            <caption id={captionId}>Family Scoreboard</caption>
            <thead>
              <tr>
                <th scope="col">Player</th>
                <th scope="col">Score</th>
                <th scope="col">Wins</th>
                <th scope="col">Rounds Played</th>
              </tr>
            </thead>
            <tbody>
              {scoreboard.length === 0 ? (
                <tr>
                  <th scope="row">No Players yet</th>
                  <td colSpan={3}>
                    Enter your name on the left to add the very first row to the{" "}
                    <code>players</code> table!
                  </td>
                </tr>
              ) : (
                scoreboard.map((entry, idx) => {
                  const isFeatured =
                    entry.id === activePlayerId ||
                    (activePlayerId == null && entry.id === topLeaderId);
                  return (
                    <tr
                      key={entry.id}
                      className={isFeatured ? "row-featured" : undefined}
                    >
                      <th scope="row">
                        #{idx + 1} {entry.name}
                      </th>
                      <td>{entry.score} pts</td>
                      <td>{entry.wins}</td>
                      <td>{entry.roundsPlayed}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  getCandidateWordError,
  getCategoryNameError,
} from "@/shared/validation";
import type { Player } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";
import { useModalDialog } from "./useModalDialog";

const STARTER_CATEGORIES = [
  "Animals",
  "Space",
  "Nature",
  "Food",
  "School",
  "Ocean",
  "Winter",
  "Mythology",
];

interface AddWordDialogProps {
  open: boolean;
  players: Player[];
  activePlayer: Player | null;
  onClose: () => void;
  onSubmitWord: (payload: {
    word: string;
    category: string;
    playerId: number | null;
  }) => Promise<string | null>;
}

export function AddWordDialog({
  open,
  players,
  activePlayer,
  onClose,
  onSubmitWord,
}: AddWordDialogProps) {
  const wordInputRef = useRef<HTMLInputElement>(null);
  const categoryInputRef = useRef<HTMLInputElement>(null);

  const [wordDraft, setWordDraft] = useState("");
  const [categoryDraft, setCategoryDraft] = useState("Winter");
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(
    activePlayer?.id ?? players[0]?.id ?? null
  );
  const [wordError, setWordError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (activePlayer) {
      setSelectedPlayerId(activePlayer.id);
    } else if (players.length > 0) {
      setSelectedPlayerId((prev) =>
        prev && players.some((p) => p.id === prev) ? prev : players[0].id
      );
    } else {
      setSelectedPlayerId(null);
    }
  }, [open, activePlayer, players]);

  const handleDialogClosed = useCallback(() => {
    setWordError(null);
    setCategoryError(null);
    onClose();
  }, [onClose]);

  const dialogRef = useModalDialog(open, handleDialogClosed);

  const titleId = useId();
  const wordId = useId();
  const wordHintId = useId();
  const wordErrorId = useId();
  const categoryId = useId();
  const categoryHintId = useId();
  const categoryErrorId = useId();
  const datalistId = useId();
  const authorRadioName = useId();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const wErr = getCandidateWordError(wordDraft);
    const cErr = getCategoryNameError(categoryDraft);
    setWordError(wErr);
    setCategoryError(cErr);

    if (wErr) {
      wordInputRef.current?.focus();
      return;
    }
    if (cErr) {
      categoryInputRef.current?.focus();
      return;
    }

    setIsSaving(true);
    try {
      const serverErr = await onSubmitWord({
        word: wordDraft,
        category: categoryDraft,
        playerId: selectedPlayerId,
      });
      if (serverErr) {
        setWordError(serverErr);
        wordInputRef.current?.focus();
      } else {
        setWordDraft("");
        setWordError(null);
        setCategoryError(null);
        dialogRef.current?.close("saved");
      }
    } finally {
      setIsSaving(false);
    }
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
            style={{ margin: 0, fontSize: "22px", fontWeight: 600 }}
          >
            Add a Word to Your Household Word Bank
          </h1>
          <button
            type="button"
            className="btn-pill btn-outline"
            onClick={() => dialogRef.current?.close("cancel")}
          >
            Close
          </button>
        </div>

        <p style={{ marginTop: 0, color: "var(--slate)", fontSize: "14px" }}>
          Add a 5-to-10-letter 3rd–5th grade Word for future Rounds (and unlock
          the <strong>Hephaestus</strong> Badge!).
        </p>

        <form onSubmit={handleSubmit} noValidate>
          {players.length > 0 ? (
            <fieldset className="choice-fieldset">
              <legend className="choice-legend">
                Who&apos;s adding this Word?
              </legend>
              <div className="difficulty-picker-row">
                {players.map((p) => (
                  <label key={p.id} className="difficulty-pill-option">
                    <input
                      type="radio"
                      name={authorRadioName}
                      value={String(p.id)}
                      checked={selectedPlayerId === p.id}
                      className="visually-hidden"
                      onChange={() => setSelectedPlayerId(p.id)}
                    />
                    <AnimalAvatarIllustration avatar={p.avatar} size={22} />
                    <span>{p.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className="form-field">
            <label htmlFor={wordId}>New Word (5–10 Letters) *</label>
            <span id={wordHintId} className="field-hint">
              Letters A–Z only (no spaces, numbers, or symbols). Lowercase will
              auto-convert to UPPERCASE.
            </span>
            <input
              ref={wordInputRef}
              id={wordId}
              name="word"
              type="text"
              autoFocus
              required
              minLength={5}
              maxLength={10}
              pattern="[A-Za-z]{5,10}"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              className={`text-input${wordError ? " user-invalid-fallback" : ""}`}
              value={wordDraft}
              aria-invalid={wordError ? "true" : "false"}
              aria-describedby={
                wordError ? `${wordHintId} ${wordErrorId}` : wordHintId
              }
              onChange={(e) => {
                setWordDraft(e.target.value);
                if (wordError) setWordError(null);
              }}
              onBlur={() => {
                if (wordDraft.length > 0) {
                  setWordError(getCandidateWordError(wordDraft));
                }
              }}
            />
            <div
              id={wordErrorId}
              className={`field-error${wordError ? " visible" : ""}`}
            >
              <span role="img" aria-label="Error">
                ⚠️
              </span>{" "}
              {wordError}
            </div>
          </div>

          <div className="form-field">
            <label htmlFor={categoryId}>Category *</label>
            <span id={categoryHintId} className="field-hint">
              Shown on the signpost during the Round (for example: Winter,
              Mythology, Animals, Space, Food).
            </span>
            <input
              ref={categoryInputRef}
              id={categoryId}
              name="category"
              type="text"
              list={datalistId}
              required
              className={`text-input${categoryError ? " user-invalid-fallback" : ""}`}
              value={categoryDraft}
              aria-invalid={categoryError ? "true" : "false"}
              aria-describedby={
                categoryError
                  ? `${categoryHintId} ${categoryErrorId}`
                  : categoryHintId
              }
              onChange={(e) => {
                setCategoryDraft(e.target.value);
                if (categoryError) setCategoryError(null);
              }}
              onBlur={() => {
                if (categoryDraft.length > 0) {
                  setCategoryError(getCategoryNameError(categoryDraft));
                }
              }}
            />
            <datalist id={datalistId}>
              {STARTER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
            <div
              id={categoryErrorId}
              className={`field-error${categoryError ? " visible" : ""}`}
            >
              <span role="img" aria-label="Error">
                ⚠️
              </span>{" "}
              {categoryError}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "12px",
              marginBlockStart: "20px",
            }}
          >
            <button
              type="button"
              className="btn-pill btn-outline"
              onClick={() => dialogRef.current?.close("cancel")}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-pill btn-pink"
              disabled={isSaving}
            >
              {isSaving ? "Saving Word..." : "Save Word to Bank"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  getCandidateWordError,
  getCategoryNameError,
} from "@/shared/validation";
import type { Player } from "@/types/domain";

const STARTER_CATEGORIES = [
  "Animals",
  "Space",
  "Nature",
  "Food",
  "School",
  "Ocean",
];

interface AddWordDialogProps {
  open: boolean;
  activePlayer: Player | null;
  onClose: () => void;
  onSubmitWord: (payload: {
    word: string;
    category: string;
  }) => Promise<string | null>;
}

export function AddWordDialog({
  open,
  activePlayer,
  onClose,
  onSubmitWord,
}: AddWordDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const wordInputRef = useRef<HTMLInputElement>(null);
  const categoryInputRef = useRef<HTMLInputElement>(null);

  const [wordDraft, setWordDraft] = useState("");
  const [categoryDraft, setCategoryDraft] = useState("Animals");
  const [wordError, setWordError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const titleId = useId();
  const wordId = useId();
  const wordHintId = useId();
  const wordErrorId = useId();
  const categoryId = useId();
  const categoryHintId = useId();
  const categoryErrorId = useId();
  const datalistId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      setWordError(null);
      setCategoryError(null);
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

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
            style={{ margin: 0, fontSize: "24px", fontWeight: 500 }}
          >
            Add a Word to the Word Bank
          </h1>
          <button
            type="button"
            className="btn-pill btn-secondary"
            onClick={() => dialogRef.current?.close("cancel")}
          >
            Close
          </button>
        </div>

        <p style={{ marginTop: 0, color: "var(--slate)", fontSize: "14px" }}>
          {activePlayer
            ? `Adding as ${activePlayer.name} — PostgreSQL will save your Player ID as the author!`
            : "Add a new 5 to 10 letter Word for future Rounds."}
        </p>

        <form onSubmit={handleSubmit} noValidate>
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
              Shown as a colorful clue badge during the Round (for example:
              Space, Animals, Food).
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
              gap: "10px",
              marginBlockStart: "20px",
            }}
          >
            <button
              type="button"
              className="btn-pill btn-secondary"
              onClick={() => dialogRef.current?.close("cancel")}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-pill btn-primary"
              disabled={isSaving}
            >
              {isSaving ? "Saving to PostgreSQL..." : "Save Word to Bank"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

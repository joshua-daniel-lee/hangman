"use client";

import { useEffect, useId, useRef, useState } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import { ANIMAL_AVATARS, type AnimalAvatarId } from "@/shared/avatars";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";

interface ChangeAvatarDialogProps {
  open: boolean;
  playerName: string;
  currentAvatar: AnimalAvatarId;
  careerScore: number;
  matchScore?: number | null;
  onClose: () => void;
  onSaveAvatar: (nextAvatar: AnimalAvatarId) => Promise<string | null>;
}

export function ChangeAvatarDialog({
  open,
  playerName,
  currentAvatar,
  careerScore,
  matchScore,
  onClose,
  onSaveAvatar,
}: ChangeAvatarDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedAvatar, setSelectedAvatar] =
    useState<AnimalAvatarId>(currentAvatar);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const titleId = useId();
  const groupName = useId();

  useEffect(() => {
    if (open) {
      setSelectedAvatar(currentAvatar);
      setErrorText(null);
    }
  }, [open, currentAvatar]);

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
      setErrorText(null);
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
    setIsSaving(true);
    try {
      const err = await onSaveAvatar(selectedAvatar);
      if (err) {
        setErrorText(err);
      } else {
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
            style={{ margin: 0, fontSize: "23px", fontWeight: 700 }}
          >
            Change {playerName}&apos;s Avatar
          </h1>
          <button
            type="button"
            className="btn-pill btn-outline"
            onClick={() => dialogRef.current?.close("cancel")}
          >
            Close
          </button>
        </div>

        <p
          className="badge-pill badge-teal"
          style={{ marginBlock: "0 16px", display: "inline-flex" }}
        >
          ✨ All Points Safe: {careerScore} Career pts
          {matchScore != null ? ` · ${matchScore} Match pts` : ""} kept!
        </p>

        <form onSubmit={handleSubmit}>
          <fieldset className="choice-fieldset">
            <legend className="choice-legend">
              Pick any of the 9 Winter Zoo Animal Avatars:
            </legend>
            <div className="avatar-picker-grid">
              {ANIMAL_AVATARS.map((animal) => (
                <label key={animal.id} className="avatar-option-btn">
                  <input
                    type="radio"
                    name={groupName}
                    value={animal.id}
                    checked={selectedAvatar === animal.id}
                    className="visually-hidden"
                    onChange={() => {
                      gameAudio.playButtonPop();
                      setSelectedAvatar(animal.id);
                    }}
                  />
                  <AnimalAvatarIllustration avatar={animal.id} size={56} />
                  <span>{animal.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {errorText ? (
            <div className="field-error visible" role="status">
              ⚠️ {errorText}
            </div>
          ) : null}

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
              {isSaving ? "Saving Avatar..." : "Save New Avatar"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

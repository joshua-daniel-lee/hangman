"use client";

import { useCallback, useEffect, useId, useState } from "react";
import type { AnimalAvatarId } from "@/shared/avatars";
import { AvatarRadioFieldset } from "./AvatarRadioFieldset";
import { useModalDialog } from "./useModalDialog";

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
  const [selectedAvatar, setSelectedAvatar] =
    useState<AnimalAvatarId>(currentAvatar);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const titleId = useId();

  useEffect(() => {
    if (open) {
      setSelectedAvatar(currentAvatar);
      setErrorText(null);
    }
  }, [open, currentAvatar]);

  const handleDialogClosed = useCallback(() => {
    setErrorText(null);
    onClose();
  }, [onClose]);

  const dialogRef = useModalDialog(open, handleDialogClosed);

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
            style={{ margin: 0, fontSize: "22px", fontWeight: 600 }}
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
          <AvatarRadioFieldset
            legend="Pick any of the 9 Winter Zoo Animal Avatars:"
            selectedAvatar={selectedAvatar}
            avatarSize={56}
            onSelect={setSelectedAvatar}
          />

          {errorText ? (
            <div className="field-error visible" role="status">
              ⚠️ {errorText}
            </div>
          ) : null}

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
              {isSaving ? "Saving Avatar..." : "Save New Avatar"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

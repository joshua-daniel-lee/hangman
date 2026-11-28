"use client";

import { useId } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import { ANIMAL_AVATARS, type AnimalAvatarId } from "@/shared/avatars";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";

interface AvatarRadioFieldsetProps {
  legend: string;
  selectedAvatar: AnimalAvatarId;
  avatarSize?: number;
  onSelect: (avatar: AnimalAvatarId) => void;
}

export function AvatarRadioFieldset({
  legend,
  selectedAvatar,
  avatarSize = 48,
  onSelect,
}: AvatarRadioFieldsetProps) {
  const radioName = useId();

  return (
    <fieldset className="choice-fieldset">
      <legend className="choice-legend">{legend}</legend>
      <div className="avatar-picker-grid">
        {ANIMAL_AVATARS.map((animal) => (
          <label key={animal.id} className="avatar-option-btn">
            <input
              type="radio"
              name={radioName}
              value={animal.id}
              checked={selectedAvatar === animal.id}
              className="visually-hidden"
              onChange={() => {
                gameAudio.playButtonPop();
                onSelect(animal.id);
              }}
            />
            <AnimalAvatarIllustration avatar={animal.id} size={avatarSize} />
            <span>{animal.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

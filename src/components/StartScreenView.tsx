"use client";

import { gameAudio } from "@/game/audio/GameAudioManager";
import { ANIMAL_AVATARS } from "@/shared/avatars";
import type { Player } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";
import { ScoreboardCard } from "./ScoreboardCard";

interface StartScreenViewProps {
  scoreboard: Player[];
  onChooseSinglePlayer: () => void;
  onChooseMultiplayer: () => void;
  onOpenAddWord: () => void;
}

export function StartScreenView({
  scoreboard,
  onChooseSinglePlayer,
  onChooseMultiplayer,
  onOpenAddWord,
}: StartScreenViewProps) {
  return (
    <div>
      <section className="start-hero" aria-label="Start Screen">
        <span className="start-eyebrow">
          Sunny Zoo Word Adventure · 3rd–5th Grade Edition
        </span>
        <h1 className="start-title" tabIndex={-1}>
          Zookeeper <span className="start-title-accent">Hangman!</span>
        </h1>
        <p className="start-subtitle">
          Pick your favorite Animal Avatar and solve the secret Word before all 6
          parts of the friendly Zookeeper arrive! Play solo or take turns with
          friends across 3 escalating Rounds.
        </p>

        <div className="avatar-parade" aria-hidden="true">
          {ANIMAL_AVATARS.map((animal) => (
            <AnimalAvatarIllustration
              key={animal.id}
              avatar={animal.id}
              size={54}
            />
          ))}
        </div>

        <div className="mode-cta-row">
          <button
            type="button"
            className="btn-pill btn-lg btn-teal"
            onClick={() => {
              gameAudio.playButtonPop();
              onChooseSinglePlayer();
            }}
          >
            🐾 Single Player
          </button>

          <button
            type="button"
            className="btn-pill btn-lg btn-pink"
            onClick={() => {
              gameAudio.playButtonPop();
              onChooseMultiplayer();
            }}
          >
            🎉 Multiplayer (Pass &amp; Play)
          </button>

          <button
            type="button"
            className="btn-pill btn-lg btn-outline"
            onClick={() => {
              gameAudio.playButtonPop();
              onOpenAddWord();
            }}
          >
            + Add Word
          </button>
        </div>
      </section>

      <ScoreboardCard scoreboard={scoreboard} activePlayerId={null} />
    </div>
  );
}

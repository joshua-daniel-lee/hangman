"use client";

import { useEffect, useMemo, useRef } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import { EventBus } from "@/game/EventBus";
import type { AnimalAvatarId } from "@/shared/avatars";
import type { MatchView, RoundView } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";
import { PhaserGame, type IRefPhaserGame } from "./PhaserGame";

interface RoundStageCardProps {
  match: MatchView;
  round: RoundView | null;
  autoHintLetter: string | null;
  isBusy: boolean;
  onSubmitLetter: (letter: string) => Promise<void>;
  onAdvanceNext: () => Promise<void>;
  onRevealWord: () => Promise<void>;
}

export function RoundStageCard({
  match,
  round,
  autoHintLetter,
  isBusy,
  onSubmitLetter,
  onAdvanceNext,
  onRevealWord,
}: RoundStageCardProps) {
  const phaserRef = useRef<IRefPhaserGame | null>(null);
  const currentPlayer = match.currentPlayer;

  const isFinalTurnOfMultiplayer =
    match.mode === "multiplayer" &&
    match.currentRotation >= match.totalRotations &&
    match.currentTurnIndex >= match.participants.length - 1;

  const nextActionLabel =
    match.mode === "single"
      ? "Play Next Round →"
      : isFinalTurnOfMultiplayer
        ? "See Match Winner! 🏆"
        : "Next Player's Turn →";

  useEffect(() => {
    const offGuess = EventBus.on("letter-guess-requested", ({ letter }) => {
      void onSubmitLetter(letter);
    });
    const offNext = EventBus.on("next-round-requested", () => {
      void onAdvanceNext();
    });
    return () => {
      offGuess();
      offNext();
    };
  }, [onSubmitLetter, onAdvanceNext]);

  const stageState = useMemo(
    () => ({
      round,
      playerName: currentPlayer.name,
      playerAvatar: currentPlayer.avatar as AnimalAvatarId,
      autoHintLetter,
      nextActionLabel,
    }),
    [
      round,
      currentPlayer.name,
      currentPlayer.avatar,
      autoHintLetter,
      nextActionLabel,
    ]
  );

  return (
    <section className="stage-card" aria-label="Zookeeper Hangman Stage">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          marginBlockEnd: "12px",
          paddingBlockEnd: "12px",
          borderBlockEnd: "2px solid var(--hairline)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            alignItems: "center",
          }}
        >
          {match.mode === "multiplayer" ? (
            match.participants.map((p) => (
              <span
                key={p.playerId}
                className={`badge-pill ${
                  p.playerId === currentPlayer.playerId
                    ? "badge-pink"
                    : "badge-teal"
                }`}
              >
                <AnimalAvatarIllustration avatar={p.avatar} size={20} />
                {p.name}: {p.matchScore} pts
              </span>
            ))
          ) : (
            <>
              <span className="badge-pill badge-teal">
                Round #{match.currentRotation}
              </span>
              <span className="badge-pill badge-pink">
                Career Score: {currentPlayer.careerScore} pts
              </span>
            </>
          )}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {round && round.status === "in_progress" ? (
            <button
              type="button"
              className="btn-pill btn-outline"
              disabled={isBusy}
              onClick={() => {
                gameAudio.playButtonPop();
                void onRevealWord();
              }}
            >
              Reveal Word (End Turn)
            </button>
          ) : null}

          {round && round.status !== "in_progress" ? (
            <button
              type="button"
              className="btn-pill btn-pink"
              disabled={isBusy}
              onClick={() => {
                gameAudio.playButtonPop();
                void onAdvanceNext();
              }}
            >
              {nextActionLabel}
            </button>
          ) : null}
        </div>
      </div>

      <PhaserGame ref={phaserRef} stageState={stageState} />
    </section>
  );
}

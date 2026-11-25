"use client";

import { useEffect, useRef } from "react";
import { EventBus } from "@/game/EventBus";
import type { Player, RoundView } from "@/types/domain";
import { PhaserGame, type IRefPhaserGame } from "./PhaserGame";

interface RoundStageCardProps {
  player: Player;
  round: RoundView | null;
  isBusy: boolean;
  onSubmitLetter: (letter: string) => Promise<void>;
  onStartNextRound: () => Promise<void>;
  onRevealWord: () => Promise<void>;
  onGallowsMissAnimated?: () => void;
}

export function RoundStageCard({
  player,
  round,
  isBusy,
  onSubmitLetter,
  onStartNextRound,
  onRevealWord,
  onGallowsMissAnimated,
}: RoundStageCardProps) {
  const phaserRef = useRef<IRefPhaserGame | null>(null);

  useEffect(() => {
    const offGuess = EventBus.on("letter-guess-requested", ({ letter }) => {
      void onSubmitLetter(letter);
    });
    const offMiss = EventBus.on("gallows-miss-animated", () => {
      onGallowsMissAnimated?.();
    });
    const offNext = EventBus.on("next-round-requested", () => {
      void onStartNextRound();
    });
    return () => {
      offGuess();
      offMiss();
      offNext();
    };
  }, [onSubmitLetter, onGallowsMissAnimated, onStartNextRound]);

  return (
    <section className="card-elevated" aria-label="Hangman Round Stage">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          marginBlockEnd: "12px",
          paddingBlockEnd: "12px",
          borderBlockEnd: "1px solid var(--hairline)",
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
          <span className="badge-pill badge-teal-soft">
            Score: {player.score} pts
          </span>
          <span className="badge-pill badge-pink-soft">
            Wins: {player.wins} / {player.roundsPlayed} Rounds
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {round && round.status === "in_progress" ? (
            <button
              type="button"
              className="btn-pill btn-secondary"
              disabled={isBusy}
              onClick={() => void onRevealWord()}
            >
              Reveal Word (End Round)
            </button>
          ) : null}

          {round && round.status !== "in_progress" ? (
            <button
              type="button"
              className="btn-pill btn-primary"
              disabled={isBusy}
              onClick={() => void onStartNextRound()}
            >
              Play Next Round →
            </button>
          ) : null}
        </div>
      </div>

      <PhaserGame ref={phaserRef} round={round} />
    </section>
  );
}

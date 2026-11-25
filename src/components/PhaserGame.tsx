"use client";

import { forwardRef, useEffect, useLayoutEffect, useRef } from "react";
import type Phaser from "phaser";
import { EventBus } from "@/game/EventBus";
import type { RoundView } from "@/types/domain";

export interface IRefPhaserGame {
  game: Phaser.Game | null;
  scene: Phaser.Scene | null;
}

interface PhaserGameProps {
  round: RoundView | null;
  currentActiveScene?: (sceneInstance: Phaser.Scene) => void;
}

export const PhaserGame = forwardRef<IRefPhaserGame, PhaserGameProps>(
  function PhaserGame({ round, currentActiveScene }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const gameRef = useRef<Phaser.Game | null>(null);
    const latestRoundRef = useRef<RoundView | null>(round);
    latestRoundRef.current = round;

    useLayoutEffect(() => {
      let mounted = true;

      const unsubscribeReady = EventBus.on(
        "current-scene-ready",
        (sceneInstance) => {
          const typedScene = sceneInstance as Phaser.Scene;
          if (typeof ref === "function") {
            ref({ game: gameRef.current, scene: typedScene });
          } else if (ref) {
            ref.current = { game: gameRef.current, scene: typedScene };
          }
          currentActiveScene?.(typedScene);
          EventBus.emit("round-state-updated", latestRoundRef.current);
        }
      );

      void import("@/game/main").then(({ startHangmanPhaserGame }) => {
        if (!mounted || !containerRef.current || gameRef.current) return;
        gameRef.current = startHangmanPhaserGame(containerRef.current);
      });

      return () => {
        mounted = false;
        unsubscribeReady();
        if (gameRef.current) {
          gameRef.current.destroy(true);
          gameRef.current = null;
        }
      };
    }, [currentActiveScene, ref]);

    useEffect(() => {
      EventBus.emit("round-state-updated", round);
    }, [round]);

    return (
      <div
        ref={containerRef}
        aria-label="Interactive Phaser Hangman Stage"
        style={{
          inlineSize: "100%",
          maxInlineSize: "820px",
          marginInline: "auto",
        }}
      />
    );
  }
);

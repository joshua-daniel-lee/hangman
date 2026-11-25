"use client";

import { forwardRef, useEffect, useLayoutEffect, useRef } from "react";
import type Phaser from "phaser";
import { EventBus, type StageStatePayload } from "@/game/EventBus";

export interface IRefPhaserGame {
  game: Phaser.Game | null;
  scene: Phaser.Scene | null;
}

interface PhaserGameProps {
  stageState: StageStatePayload;
  currentActiveScene?: (sceneInstance: Phaser.Scene) => void;
}

export const PhaserGame = forwardRef<IRefPhaserGame, PhaserGameProps>(
  function PhaserGame({ stageState, currentActiveScene }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const gameRef = useRef<Phaser.Game | null>(null);
    const latestStateRef = useRef<StageStatePayload>(stageState);
    latestStateRef.current = stageState;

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
          EventBus.emit("stage-state-updated", latestStateRef.current);
        }
      );

      void import("@/game/main").then(async ({ startHangmanPhaserGame }) => {
        if (!mounted || !containerRef.current || gameRef.current) return;
        const instance = await startHangmanPhaserGame(containerRef.current);
        if (!mounted) {
          instance.destroy(true);
          return;
        }
        gameRef.current = instance;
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
      EventBus.emit("stage-state-updated", stageState);
    }, [stageState]);

    return (
      <div
        ref={containerRef}
        aria-label="Interactive Zookeeper Hangman Stage"
        style={{
          inlineSize: "100%",
          maxInlineSize: "840px",
          marginInline: "auto",
        }}
      />
    );
  }
);

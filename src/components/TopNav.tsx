"use client";

import { useEffect, useState } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import type { MatchView } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";

interface TopNavProps {
  activeMatch: MatchView | null;
  isOnStartScreen: boolean;
  onGoHome: () => void;
}

export function TopNav({
  activeMatch,
  isOnStartScreen,
  onGoHome,
}: TopNavProps) {
  const [audioState, setAudioState] = useState({
    musicMuted: false,
    sfxMuted: false,
  });

  useEffect(() => {
    setAudioState(gameAudio.getState());
    return gameAudio.subscribe(setAudioState);
  }, []);

  const currentPlayer = activeMatch?.currentPlayer ?? null;

  return (
    <header className="top-nav-header">
      <div className="container-inner top-nav-bar">
        <div className="brand-lockup">
          <span className="brand-badge-duo" aria-hidden="true">
            <span className="dot-teal" />
            <span className="dot-pink" />
          </span>
          <span>Zookeeper Hangman</span>

          {activeMatch && activeMatch.status === "in_progress" && currentPlayer ? (
            <span className="badge-pill badge-pink">
              <AnimalAvatarIllustration avatar={currentPlayer.avatar} size={22} />
              {activeMatch.mode === "multiplayer"
                ? `Round ${activeMatch.currentRotation}/${activeMatch.totalRotations} · ${currentPlayer.name} (${currentPlayer.matchScore} pts)`
                : `${currentPlayer.name} · ${currentPlayer.careerScore} pts`}
            </span>
          ) : null}
        </div>

        <nav aria-label="Primary" className="nav-actions">
          {/* Stable labels + aria-pressed per modern-web-guidance motion/accessibility */}
          <button
            type="button"
            className="btn-pill btn-outline"
            aria-pressed={!audioState.musicMuted}
            onClick={() => {
              gameAudio.setMusicMuted(!audioState.musicMuted);
            }}
          >
            <span aria-hidden="true">
              {audioState.musicMuted ? "🔇" : "🎵"}
            </span>{" "}
            Music
          </button>

          <button
            type="button"
            className="btn-pill btn-outline"
            aria-pressed={!audioState.sfxMuted}
            onClick={() => {
              const nextMuted = !audioState.sfxMuted;
              gameAudio.setSfxMuted(nextMuted);
              if (!nextMuted) {
                gameAudio.playButtonPop();
              }
            }}
          >
            <span aria-hidden="true">
              {audioState.sfxMuted ? "🔕" : "🔊"}
            </span>{" "}
            Sound Effects
          </button>

          {!isOnStartScreen ? (
            <button
              type="button"
              className="btn-pill btn-outline"
              onClick={() => {
                gameAudio.playButtonPop();
                onGoHome();
              }}
            >
              ← Start Screen
            </button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

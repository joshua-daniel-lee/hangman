"use client";

import { useEffect, useState } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import type { MatchView } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";

interface TopNavProps {
  activeMatch: MatchView | null;
  isOnStartScreen: boolean;
  onOpenAddWord: () => void;
  onOpenChangeAvatar: () => void;
  onGoHome: () => void;
}

export function TopNav({
  activeMatch,
  isOnStartScreen,
  onOpenAddWord,
  onOpenChangeAvatar,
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
  const canSwapActiveAvatar = Boolean(
    activeMatch &&
      activeMatch.status === "in_progress" &&
      currentPlayer &&
      !isOnStartScreen
  );

  return (
    <header className="top-nav-header">
      <div className="container-inner top-nav-bar">
        <div className="brand-lockup">
          <span aria-hidden="true" style={{ fontSize: "22px" }}>
            ⛄
          </span>
          <span>Snowman Hangman</span>

          {canSwapActiveAvatar && currentPlayer ? (
            activeMatch!.mode === "multiplayer" ? (
              <div
                style={{
                  display: "inline-flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {activeMatch!.participants.map((p) => (
                  <span
                    key={p.playerId}
                    className={`badge-pill ${
                      p.playerId === currentPlayer.playerId
                        ? "badge-pink"
                        : "badge-teal"
                    }`}
                  >
                    <AnimalAvatarIllustration avatar={p.avatar} size={22} />
                    {p.name}: {p.matchScore} pts
                  </span>
                ))}
              </div>
            ) : (
              <span className="badge-pill badge-pink">
                <AnimalAvatarIllustration
                  avatar={currentPlayer.avatar}
                  size={24}
                />
                {currentPlayer.name} · Round #{activeMatch!.currentRotation} ·{" "}
                {currentPlayer.careerScore} pts
              </span>
            )
          ) : null}
        </div>

        <nav aria-label="Primary" className="nav-actions">
          {canSwapActiveAvatar && currentPlayer ? (
            <button
              type="button"
              className="btn-pill btn-outline"
              onClick={() => {
                gameAudio.playButtonPop();
                onOpenChangeAvatar();
              }}
            >
              <AnimalAvatarIllustration
                avatar={currentPlayer.avatar}
                size={22}
              />
              Change Avatar
            </button>
          ) : null}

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

          <button
            type="button"
            className="btn-pill btn-outline"
            onClick={() => {
              gameAudio.playButtonPop();
              onOpenAddWord();
            }}
          >
            + Add Word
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

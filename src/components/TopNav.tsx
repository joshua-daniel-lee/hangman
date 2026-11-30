"use client";

import { useEffect, useState } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import type { HouseholdSessionUser } from "@/server/auth";
import type { MatchView } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";
import { BadgeMedallion } from "./BadgeMedallion";

interface TopNavProps {
  activeMatch: MatchView | null;
  isOnStartScreen: boolean;
  authUser: HouseholdSessionUser | null;
  onOpenBadges: () => void;
  onOpenAddWord: () => void;
  onOpenChangeAvatar: () => void;
  onOpenSignIn: () => void;
  onOpenUpgradeGuest: () => void;
  onSignOut: () => void;
  onGoHome: () => void;
}

export function TopNav({
  activeMatch,
  isOnStartScreen,
  authUser,
  onOpenBadges,
  onOpenAddWord,
  onOpenChangeAvatar,
  onOpenSignIn,
  onOpenUpgradeGuest,
  onSignOut,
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
          <span aria-hidden="true" style={{ fontSize: "24px" }}>
            ⛄
          </span>
          <span className="visually-hidden">
            Aella &amp; Meara Build a Snowman
          </span>
          <span className="brand-title-stack" aria-hidden="true">
            <span className="brand-title-eyebrow">Aella &amp; Meara</span>
            <span className="brand-title-main">
              <span>Build a</span>
              <span className="brand-crossed-word">
                <span className="brand-snow-hand">Snow</span>
                <span className="brand-hang-struck">Hang</span>
              </span>
              <span>man</span>
            </span>
          </span>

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
                    {p.pinnedBadgeId ? (
                      <BadgeMedallion
                        badgeId={p.pinnedBadgeId}
                        size={20}
                        decorative
                      />
                    ) : null}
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
                {currentPlayer.pinnedBadgeId ? (
                  <BadgeMedallion
                    badgeId={currentPlayer.pinnedBadgeId}
                    size={22}
                    decorative
                  />
                ) : null}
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
              onOpenBadges();
            }}
          >
            🏅 Badges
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

          {!authUser ? (
            <button
              type="button"
              className="btn-pill btn-teal"
              onClick={() => {
                gameAudio.playButtonPop();
                onOpenSignIn();
              }}
            >
              Sign In
            </button>
          ) : authUser.isAnonymous ? (
            <button
              type="button"
              className="btn-pill btn-pink"
              onClick={() => {
                gameAudio.playButtonPop();
                onOpenUpgradeGuest();
              }}
            >
              ✨ Guest Mode · Save Progress
            </button>
          ) : !authUser.isDevBypass ? (
            <button
              type="button"
              className="btn-pill btn-outline"
              onClick={() => {
                gameAudio.playButtonPop();
                onSignOut();
              }}
            >
              Sign Out
            </button>
          ) : null}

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

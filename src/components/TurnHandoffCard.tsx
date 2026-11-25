"use client";

import { gameAudio } from "@/game/audio/GameAudioManager";
import { getAnimalAvatarMeta } from "@/shared/avatars";
import type { MatchView } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";

interface TurnHandoffCardProps {
  match: MatchView;
  onReady: () => void;
}

export function TurnHandoffCard({ match, onReady }: TurnHandoffCardProps) {
  const player = match.currentPlayer;
  const animalMeta = getAnimalAvatarMeta(player.avatar);

  const tierDescription =
    match.difficultyTier === 3
      ? "Master Round · 9 to 10 Letters (+30 Bonus Points!)"
      : match.difficultyTier === 2
        ? "Challenge Round · 7 to 8 Letters (+15 Bonus Points!)"
        : "Warm-Up Round · 5 to 6 Letters";

  return (
    <section
      className="stage-card"
      aria-label="Next Player Turn Handoff"
      style={{
        textAlign: "center",
        maxInlineSize: "680px",
        marginInline: "auto",
        background:
          "linear-gradient(180deg, #ffffff 0%, var(--brand-pink-soft) 100%)",
        borderColor: "var(--brand-pink)",
      }}
    >
      <span className="badge-pill badge-teal" style={{ marginBlockEnd: "14px" }}>
        Round {match.currentRotation} of {match.totalRotations} · {tierDescription}
      </span>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginBlock: "12px",
        }}
      >
        <AnimalAvatarIllustration avatar={player.avatar} size={96} />
      </div>

      <h2 style={{ margin: "8px 0 6px", fontSize: "32px", fontWeight: 700 }}>
        Up Next: {player.name}!
      </h2>
      <p style={{ margin: "0 0 22px", color: "var(--slate)", fontSize: "16px" }}>
        Pass the controls to <strong>{player.name}</strong> ({animalMeta.label}
        )! Miss 3 in a row and the Zookeeper will give you a free Auto-Hint.
      </p>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "8px",
          marginBlockEnd: "24px",
        }}
      >
        {match.participants.map((p) => (
          <span
            key={p.playerId}
            className={`badge-pill ${
              p.playerId === player.playerId ? "badge-pink" : "badge-teal"
            }`}
          >
            {p.name}: {p.matchScore} Match pts
          </span>
        ))}
      </div>

      <button
        type="button"
        className="btn-pill btn-lg btn-pink"
        onClick={() => {
          gameAudio.playButtonPop();
          onReady();
        }}
      >
        I&apos;m Ready — Show My Word! →
      </button>
    </section>
  );
}

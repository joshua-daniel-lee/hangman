"use client";

import { gameAudio } from "@/game/audio/GameAudioManager";
import type { MatchView, Player } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";
import { ScoreboardCard } from "./ScoreboardCard";

interface MatchWinnerViewProps {
  match: MatchView;
  scoreboard: Player[];
  isBusy: boolean;
  onPlayAgainSamePlayers: () => Promise<void>;
  onBackToStart: () => void;
}

export function MatchWinnerView({
  match,
  scoreboard,
  isBusy,
  onPlayAgainSamePlayers,
  onBackToStart,
}: MatchWinnerViewProps) {
  const rankedParticipants = [...match.participants].sort(
    (a, b) => b.matchScore - a.matchScore || b.roundsWon - a.roundsWon
  );
  const winners = rankedParticipants.filter((p) =>
    match.winnerPlayerIds.includes(p.playerId)
  );
  const isTie = winners.length > 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <section
        className="start-hero"
        aria-label="Match Winner Celebration"
        style={{ marginBlockEnd: 0 }}
      >
        <span className="badge-pill badge-pink" style={{ marginBlockEnd: "12px" }}>
          🏆 3-Round Multiplayer Match Complete!
        </span>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "16px",
            marginBlock: "12px",
          }}
        >
          {winners.map((w) => (
            <AnimalAvatarIllustration
              key={w.playerId}
              avatar={w.avatar}
              size={88}
            />
          ))}
        </div>

        <h2 style={{ margin: "8px 0 6px", fontSize: "36px", fontWeight: 700 }}>
          {isTie
            ? `Tie Crown! ${winners.map((w) => w.name).join(" & ")} Win!`
            : `${winners[0]?.name} Wins the Match!`}
        </h2>
        <p style={{ margin: "0 0 22px", fontSize: "17px", color: "var(--slate)" }}>
          Winning Match Score: <strong>{winners[0]?.matchScore ?? 0} points</strong>
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: "12px",
            maxInlineSize: "760px",
            margin: "0 auto 26px",
          }}
        >
          {rankedParticipants.map((p, idx) => {
            const isWinner = match.winnerPlayerIds.includes(p.playerId);
            return (
              <div
                key={p.playerId}
                className={isWinner ? "card-featured" : "stage-card"}
                style={{ padding: "16px", textAlign: "center" }}
              >
                <div style={{ display: "flex", justifyContent: "center", marginBlockEnd: "8px" }}>
                  <AnimalAvatarIllustration avatar={p.avatar} size={48} />
                </div>
                <div style={{ fontWeight: 700, fontSize: "17px" }}>
                  {isWinner ? "👑 " : `#${idx + 1} `}
                  {p.name}
                </div>
                <div
                  style={{
                    fontSize: "20px",
                    fontWeight: 700,
                    color: "var(--brand-teal)",
                    marginBlock: "4px",
                  }}
                >
                  {p.matchScore} Match pts
                </div>
                <div style={{ fontSize: "13px", color: "var(--slate)" }}>
                  {p.roundsWon} / {match.totalRotations} Words solved
                </div>
              </div>
            );
          })}
        </div>

        <div className="mode-cta-row">
          <button
            type="button"
            className="btn-pill btn-lg btn-pink"
            disabled={isBusy}
            onClick={() => {
              gameAudio.playButtonPop();
              void onPlayAgainSamePlayers();
            }}
          >
            🔄 Play Again (Same Players)
          </button>

          <button
            type="button"
            className="btn-pill btn-lg btn-outline"
            onClick={() => {
              gameAudio.playButtonPop();
              onBackToStart();
            }}
          >
            ← Back to Start Screen
          </button>
        </div>
      </section>

      <ScoreboardCard
        scoreboard={scoreboard}
        activePlayerId={winners[0]?.playerId ?? null}
      />
    </div>
  );
}

"use client";

import { useId } from "react";
import type { Player } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";

interface ScoreboardCardProps {
  scoreboard: Player[];
  activePlayerId: number | null;
}

export function ScoreboardCard({
  scoreboard,
  activePlayerId,
}: ScoreboardCardProps) {
  const captionId = useId();
  const topLeaderId = scoreboard.length > 0 ? scoreboard[0].id : null;
  const featuredPlayer =
    scoreboard.find((p) => p.id === activePlayerId) ?? scoreboard[0] ?? null;

  return (
    <section className="stage-card" aria-label="All-Time Family Scoreboard">
      {featuredPlayer ? (
        <div
          className="card-featured"
          style={{
            marginBlockEnd: "20px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <AnimalAvatarIllustration avatar={featuredPlayer.avatar} size={58} />
          <div>
            <span className="badge-pill badge-pink">
              {featuredPlayer.id === activePlayerId
                ? "Active Player"
                : "#1 All-Time Leader"}
            </span>
            <h3 style={{ margin: "6px 0 2px", fontSize: "22px", fontWeight: 700 }}>
              {featuredPlayer.name} — {featuredPlayer.score} Career Points
            </h3>
            <p style={{ margin: 0, fontSize: "14px", color: "var(--slate)" }}>
              {featuredPlayer.wins} won{" "}
              {featuredPlayer.wins === 1 ? "Round" : "Rounds"} out of{" "}
              {featuredPlayer.roundsPlayed} played
            </p>
          </div>
        </div>
      ) : null}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="table-wrapper"
      >
        <table className="scoreboard-table">
          <caption id={captionId}>All-Time Zoo Scoreboard</caption>
          <thead>
            <tr>
              <th scope="col">Player</th>
              <th scope="col">Score</th>
              <th scope="col">Wins</th>
              <th scope="col">Rounds Played</th>
            </tr>
          </thead>
          <tbody>
            {scoreboard.length === 0 ? (
              <tr>
                <th scope="row">No Players yet</th>
                <td colSpan={3}>
                  Pick Single Player or Multiplayer above to start the fun!
                </td>
              </tr>
            ) : (
              scoreboard.map((entry, idx) => {
                const isFeatured =
                  entry.id === activePlayerId ||
                  (activePlayerId == null && entry.id === topLeaderId);
                return (
                  <tr
                    key={entry.id}
                    className={isFeatured ? "row-featured" : undefined}
                  >
                    <th scope="row">
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <AnimalAvatarIllustration
                          avatar={entry.avatar}
                          size={30}
                        />
                        <span>
                          #{idx + 1} {entry.name}
                          {entry.id === activePlayerId ? " (Playing)" : ""}
                        </span>
                      </span>
                    </th>
                    <td>{entry.score} pts</td>
                    <td>{entry.wins}</td>
                    <td>{entry.roundsPlayed}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

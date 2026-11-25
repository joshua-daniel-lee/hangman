"use client";

import { useId } from "react";
import type { Player } from "@/types/domain";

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
    <section className="card-elevated" aria-label="Family Scoreboard">
      {featuredPlayer ? (
        <div className="card-featured" style={{ marginBlockEnd: "20px" }}>
          <span className="badge-pill badge-pink-soft">
            {featuredPlayer.id === activePlayerId
              ? "Active Player"
              : "#1 Scoreboard Leader"}
          </span>
          <h3 style={{ margin: "8px 0 4px", fontSize: "22px", fontWeight: 500 }}>
            {featuredPlayer.name} — {featuredPlayer.score} points
          </h3>
          <p style={{ margin: 0, fontSize: "14px", color: "var(--slate)" }}>
            {featuredPlayer.wins} won{" "}
            {featuredPlayer.wins === 1 ? "Round" : "Rounds"} out of{" "}
            {featuredPlayer.roundsPlayed} played
          </p>
        </div>
      ) : null}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="table-wrapper"
      >
        <table className="scoreboard-table">
          <caption id={captionId}>Family Scoreboard</caption>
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
                  Enter a display name to add the very first row to the{" "}
                  <code>players</code> table!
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
                      #{idx + 1} {entry.name}
                      {entry.id === activePlayerId ? " (You)" : ""}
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

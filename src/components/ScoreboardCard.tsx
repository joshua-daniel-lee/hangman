"use client";

import { useId } from "react";
import type { Player } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";
import { BadgeMedallion } from "./BadgeMedallion";

interface ScoreboardCardProps {
  scoreboard: Player[];
  activePlayerId: number | null;
  onOpenPlayerBadges?: (playerId: number) => void;
}

export function ScoreboardCard({
  scoreboard,
  activePlayerId,
  onOpenPlayerBadges,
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
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <AnimalAvatarIllustration avatar={featuredPlayer.avatar} size={58} />
            {featuredPlayer.pinnedBadgeId ? (
              <BadgeMedallion
                badgeId={featuredPlayer.pinnedBadgeId}
                size={52}
              />
            ) : null}
            <div>
              <span className="badge-pill badge-pink">
                {featuredPlayer.id === activePlayerId
                  ? "Active Player"
                  : "#1 All-Time Leader"}
              </span>
              <h3
                style={{ margin: "6px 0 2px", fontSize: "22px", fontWeight: 700 }}
              >
                {featuredPlayer.name} — {featuredPlayer.score} Career Points
              </h3>
              <p style={{ margin: 0, fontSize: "14px", color: "var(--slate)" }}>
                {featuredPlayer.wins} won{" "}
                {featuredPlayer.wins === 1 ? "Round" : "Rounds"} ·{" "}
                {featuredPlayer.badgeCount} / 24 Badges
              </p>
            </div>
          </div>

          {onOpenPlayerBadges ? (
            <button
              type="button"
              className="btn-pill btn-teal"
              onClick={() => onOpenPlayerBadges(featuredPlayer.id)}
            >
              🏅 View {featuredPlayer.name}&apos;s Badges
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="table-wrapper"
      >
        <table className="scoreboard-table">
          <caption id={captionId}>All-Time Household Scoreboard</caption>
          <thead>
            <tr>
              <th scope="col">Player</th>
              <th scope="col">Score</th>
              <th scope="col">Wins</th>
              <th scope="col">Badges</th>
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
                          gap: "8px",
                        }}
                      >
                        <AnimalAvatarIllustration
                          avatar={entry.avatar}
                          size={30}
                        />
                        {entry.pinnedBadgeId ? (
                          <BadgeMedallion
                            badgeId={entry.pinnedBadgeId}
                            size={26}
                          />
                        ) : null}
                        <span>
                          #{idx + 1} {entry.name}
                          {entry.id === activePlayerId ? " (Playing)" : ""}
                        </span>
                      </span>
                    </th>
                    <td>{entry.score} pts</td>
                    <td>
                      {entry.wins} / {entry.roundsPlayed}
                    </td>
                    <td>
                      {onOpenPlayerBadges ? (
                        <button
                          type="button"
                          className="btn-pill btn-outline"
                          style={{
                            minBlockSize: "32px",
                            padding: "4px 12px",
                            fontSize: "13px",
                          }}
                          aria-label={`Open ${entry.name}'s Badges (${entry.badgeCount} of 24)`}
                          onClick={() => onOpenPlayerBadges(entry.id)}
                        >
                          🏅 {entry.badgeCount}/24
                        </button>
                      ) : (
                        `🏅 ${entry.badgeCount}/24`
                      )}
                    </td>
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

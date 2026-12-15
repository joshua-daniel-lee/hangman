"use client";

import type { BadgeMeta } from "@/shared/badges";
import { BadgeMedallion } from "./BadgeMedallion";

interface BadgeUnlockBannerProps {
  badges: BadgeMeta[];
  playerName: string;
  onOpenTrophyCase: () => void;
  onDismiss: () => void;
}

export function BadgeUnlockBanner({
  badges,
  playerName,
  onOpenTrophyCase,
  onDismiss,
}: BadgeUnlockBannerProps) {
  if (badges.length === 0) return null;

  return (
    <div className="badge-unlock-banner" role="status">
      <div className="badge-unlock-confetti" aria-hidden="true">
        <span className="badge-confetti-piece badge-confetti-piece--1" />
        <span className="badge-confetti-piece badge-confetti-piece--2" />
        <span className="badge-confetti-piece badge-confetti-piece--3" />
        <span className="badge-confetti-piece badge-confetti-piece--4" />
        <span className="badge-confetti-piece badge-confetti-piece--5" />
        <span className="badge-confetti-piece badge-confetti-piece--6" />
        <span className="badge-confetti-piece badge-confetti-piece--7" />
        <span className="badge-confetti-piece badge-confetti-piece--8" />
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <div style={{ display: "inline-flex", gap: "6px" }}>
          {badges.map((b) => (
            <BadgeMedallion key={b.id} badgeId={b.id} size={54} decorative />
          ))}
        </div>
        <div>
          <span className="badge-pill badge-pink" style={{ marginBlockEnd: "4px" }}>
            🏅 {badges.length === 1 ? "New Badge Unlocked!" : `${badges.length} Badges Unlocked!`}
          </span>
          <div style={{ fontSize: "17px", fontWeight: 700, color: "var(--ink)" }}>
            {playerName} earned{" "}
            {badges.map((b) => b.title).join(" & ")}!
          </div>
        </div>
      </div>

      <div style={{ display: "inline-flex", gap: "8px", flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn-pill btn-teal"
          onClick={onOpenTrophyCase}
        >
          🏅 Open Trophy Case
        </button>
        <button
          type="button"
          className="btn-pill btn-outline"
          onClick={onDismiss}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

"use client";

import type { Player } from "@/types/domain";

interface TopNavProps {
  activePlayer: Player | null;
  pgwebUrl?: string;
  onSwitchPlayer: () => void;
  onOpenAddWord?: () => void;
  showPseudocode?: boolean;
  onTogglePseudocode?: () => void;
  showXray?: boolean;
  onToggleXray?: () => void;
}

export function TopNav({
  activePlayer,
  pgwebUrl,
  onSwitchPlayer,
  onOpenAddWord,
  showPseudocode,
  onTogglePseudocode,
  showXray,
  onToggleXray,
}: TopNavProps) {
  return (
    <header className="top-nav-header">
      <div className="container-inner top-nav-bar">
        <div className="brand-lockup">
          <span className="brand-dot" aria-hidden="true" />
          <span>Hangman Studio</span>
          {activePlayer ? (
            <span className="badge-pill badge-pink-soft">
              Player: {activePlayer.name} · {activePlayer.score} pts
            </span>
          ) : null}
        </div>

        <nav aria-label="Primary" className="nav-actions">
          {onTogglePseudocode ? (
            <button
              type="button"
              className="btn-pill btn-secondary"
              aria-pressed={Boolean(showPseudocode)}
              onClick={onTogglePseudocode}
            >
              Pseudocode
            </button>
          ) : null}

          {onToggleXray ? (
            <button
              type="button"
              className="btn-pill btn-secondary"
              aria-pressed={Boolean(showXray)}
              onClick={onToggleXray}
            >
              Database X-Ray
            </button>
          ) : null}

          {activePlayer && onOpenAddWord ? (
            <button
              type="button"
              className="btn-pill btn-primary"
              onClick={onOpenAddWord}
            >
              + Add Word
            </button>
          ) : null}

          {activePlayer ? (
            <button
              type="button"
              className="btn-pill btn-secondary"
              onClick={onSwitchPlayer}
            >
              Switch Player
            </button>
          ) : null}

          {pgwebUrl ? (
            <a
              href={pgwebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pill btn-secondary"
            >
              Open Database GUI (pgweb) ↗
            </a>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

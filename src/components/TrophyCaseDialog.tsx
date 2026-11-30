"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { gameAudio } from "@/game/audio/GameAudioManager";
import {
  BADGE_CATALOG,
  type BadgeCollection,
  type BadgeId,
} from "@/shared/badges";
import type { Player, PlayerBadgeRecord } from "@/types/domain";
import { AnimalAvatarIllustration } from "./AnimalAvatarIllustration";
import { BadgeMedallion } from "./BadgeMedallion";
import { useModalDialog } from "./useModalDialog";
import { useTablistNavigation } from "./useTablistNavigation";

interface TrophyCaseDialogProps {
  open: boolean;
  players: Player[];
  initialPlayerId: number | null;
  onClose: () => void;
  onPlayerUpdated: (updatedPlayer: Player, scoreboard: Player[]) => void;
}

const COLLECTION_TABS: ReadonlyArray<{
  id: BadgeCollection;
  label: string;
}> = [
  { id: "christmas", label: "🎄 12 Days of Christmas" },
  { id: "greek_gods", label: "⚡ 12 Greek Gods" },
];

export function TrophyCaseDialog({
  open,
  players,
  initialPlayerId,
  onClose,
  onPlayerUpdated,
}: TrophyCaseDialogProps) {
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(
    initialPlayerId
  );
  const [activeTab, setActiveTab] = useState<BadgeCollection>("christmas");
  const [unlockedRecords, setUnlockedRecords] = useState<PlayerBadgeRecord[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const { tabRefs, panelRefs, handleTabKeyDown } = useTablistNavigation(
    COLLECTION_TABS,
    setActiveTab
  );

  useEffect(() => {
    if (!open) return;
    if (
      initialPlayerId &&
      players.some((p) => p.id === initialPlayerId)
    ) {
      setSelectedPlayerId(initialPlayerId);
    } else if (players.length > 0) {
      setSelectedPlayerId((prev) =>
        prev && players.some((p) => p.id === prev) ? prev : players[0].id
      );
    } else {
      setSelectedPlayerId(null);
    }
  }, [open, initialPlayerId, players]);

  const loadBadgesForPlayer = useCallback(async (playerId: number) => {
    setIsLoading(true);
    setErrorText(null);
    try {
      const res = await fetch(`/api/players/${playerId}/badges`);
      const data = await res.json();
      if (!res.ok) {
        setErrorText(data.error ?? "Could not load Badges.");
        return;
      }
      setUnlockedRecords(
        Array.isArray(data.unlockedBadges) ? data.unlockedBadges : []
      );
    } catch {
      setErrorText("Network error loading Trophy Case.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && selectedPlayerId != null) {
      void loadBadgesForPlayer(selectedPlayerId);
    }
  }, [open, selectedPlayerId, loadBadgesForPlayer]);

  const handleClosed = useCallback(() => {
    setErrorText(null);
    onClose();
  }, [onClose]);

  const dialogRef = useModalDialog(open, handleClosed);
  const titleId = useId();
  const tabIdPrefix = useId();

  const selectedPlayer = useMemo(
    () => players.find((p) => p.id === selectedPlayerId) ?? null,
    [players, selectedPlayerId]
  );

  const unlockedMap = useMemo(() => {
    const map = new Map<BadgeId, PlayerBadgeRecord>();
    for (const rec of unlockedRecords) {
      map.set(rec.badgeId, rec);
    }
    return map;
  }, [unlockedRecords]);

  const christmasBadges = useMemo(
    () => BADGE_CATALOG.filter((b) => b.collection === "christmas"),
    []
  );
  const greekBadges = useMemo(
    () => BADGE_CATALOG.filter((b) => b.collection === "greek_gods"),
    []
  );

  const christmasUnlockedCount = christmasBadges.filter((b) =>
    unlockedMap.has(b.id)
  ).length;
  const greekUnlockedCount = greekBadges.filter((b) =>
    unlockedMap.has(b.id)
  ).length;

  const handleTogglePin = async (badgeId: BadgeId) => {
    if (!selectedPlayer) return;
    const isCurrentlyPinned = selectedPlayer.pinnedBadgeId === badgeId;
    const nextPin = isCurrentlyPinned ? null : badgeId;

    setIsPinning(true);
    setErrorText(null);
    try {
      const res = await fetch(`/api/players/${selectedPlayer.id}/badges`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinnedBadgeId: nextPin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorText(data.error ?? "Could not update Pinned Badge.");
        return;
      }
      gameAudio.playButtonPop();
      if (data.player && Array.isArray(data.scoreboard)) {
        onPlayerUpdated(data.player, data.scoreboard);
      }
    } catch {
      setErrorText("Network error saving Pinned Badge.");
    } finally {
      setIsPinning(false);
    }
  };

  const renderCollectionGrid = (collection: BadgeCollection) => {
    const list =
      collection === "christmas" ? christmasBadges : greekBadges;
    return (
      <div className="trophy-badge-grid">
        {list.map((badge) => {
          const unlocked = unlockedMap.get(badge.id);
          const isPinned = selectedPlayer?.pinnedBadgeId === badge.id;
          return (
            <div
              key={badge.id}
              className={`trophy-badge-card${
                unlocked ? " unlocked" : ""
              }${isPinned ? " pinned" : ""}`}
            >
              <BadgeMedallion
                badgeId={badge.id}
                size={82}
                locked={!unlocked}
                decorative
              />
              <div>
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    color: "var(--ink)",
                    lineHeight: 1.25,
                  }}
                >
                  {badge.title}
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    color: "var(--slate)",
                    marginBlockStart: "4px",
                  }}
                >
                  {unlocked
                    ? `Unlocked ${new Date(unlocked.unlockedAt).toLocaleDateString()}`
                    : badge.unlockHint}
                </div>
              </div>

              {unlocked ? (
                <button
                  type="button"
                  className={`btn-pill ${
                    isPinned ? "btn-pink" : "btn-outline"
                  }`}
                  style={{
                    minBlockSize: "34px",
                    padding: "5px 12px",
                    fontSize: "13px",
                  }}
                  aria-pressed={isPinned}
                  disabled={isPinning}
                  onClick={() => void handleTogglePin(badge.id)}
                >
                  {isPinned ? "📌 Pinned ✓" : "Pin Badge"}
                </button>
              ) : (
                <span
                  className="badge-pill badge-teal"
                  style={{ fontSize: "12px", padding: "3px 10px" }}
                >
                  Locked
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <dialog
      ref={dialogRef}
      className="dialog-wide"
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
    >
      <div className="dialog-inner">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginBlockEnd: "12px",
          }}
        >
          <h1
            id={titleId}
            style={{ margin: 0, fontSize: "24px", fontWeight: 700 }}
          >
            🏅 Household Badge Trophy Case
          </h1>
          <button
            type="button"
            autoFocus
            className="btn-pill btn-outline"
            onClick={() => dialogRef.current?.close("cancel")}
          >
            Close
          </button>
        </div>

        {players.length === 0 ? (
          <p style={{ color: "var(--slate)", fontSize: "15px" }}>
            No Players created yet! Start a Single Player or Multiplayer Match
            to create your first Player and start unlocking all 24 Badges!
          </p>
        ) : (
          <>
            <div style={{ marginBlockEnd: "14px" }}>
              <span
                style={{
                  display: "block",
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "var(--slate)",
                  marginBlockEnd: "6px",
                }}
              >
                Viewing Badges for Player (pin 1 favorite Badge beside your
                name!):
              </span>
              <ul className="player-chip-list" role="list">
                {players.map((p) => {
                  const active = p.id === selectedPlayer?.id;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        className="btn-pill btn-outline"
                        aria-pressed={active}
                        onClick={() => {
                          gameAudio.playButtonPop();
                          setSelectedPlayerId(p.id);
                        }}
                      >
                        <AnimalAvatarIllustration avatar={p.avatar} size={24} />
                        {p.pinnedBadgeId ? (
                          <BadgeMedallion
                            badgeId={p.pinnedBadgeId}
                            size={22}
                            decorative
                          />
                        ) : null}
                        <span>
                          {p.name} ({p.badgeCount}/24)
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div
              className="ui-tablist"
              role="tablist"
              aria-label="Badge Collections"
            >
              {COLLECTION_TABS.map((tab, idx) => {
                const selected = activeTab === tab.id;
                const count =
                  tab.id === "christmas"
                    ? christmasUnlockedCount
                    : greekUnlockedCount;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    id={`${tabIdPrefix}-${tab.id}`}
                    type="button"
                    role="tab"
                    className="ui-tab"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    <span>{tab.label}</span>
                    <span className="badge-pill badge-teal">
                      {count} / 12
                    </span>
                  </button>
                );
              })}
            </div>

            {errorText ? (
              <div
                className="field-error visible"
                role="alert"
                style={{ marginBlockEnd: "12px" }}
              >
                ⚠️ {errorText}
              </div>
            ) : null}

            {isLoading ? (
              <progress aria-label="Loading Badges" style={{ inlineSize: "100%" }} />
            ) : null}

            <div className="ui-tabpanels-stack">
              <div
                ref={(el) => {
                  panelRefs.current.christmas = el;
                }}
                role="tabpanel"
                aria-labelledby={`${tabIdPrefix}-christmas`}
                {...(activeTab !== "christmas"
                  ? ({ hidden: "until-found" } as Record<string, unknown>)
                  : {})}
              >
                <div>{renderCollectionGrid("christmas")}</div>
              </div>

              <div
                ref={(el) => {
                  panelRefs.current.greek_gods = el;
                }}
                role="tabpanel"
                aria-labelledby={`${tabIdPrefix}-greek_gods`}
                {...(activeTab !== "greek_gods"
                  ? ({ hidden: "until-found" } as Record<string, unknown>)
                  : {})}
              >
                <div>{renderCollectionGrid("greek_gods")}</div>
              </div>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

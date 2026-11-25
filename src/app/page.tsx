"use client";

import { useCallback, useEffect, useState } from "react";
import { AddWordDialog } from "@/components/AddWordDialog";
import { DatabaseXRayDrawer } from "@/components/DatabaseXRayDrawer";
import { PlayerPickerScoreboard } from "@/components/PlayerPickerScoreboard";
import { PseudocodeDrawer } from "@/components/PseudocodeDrawer";
import { RoundStageCard } from "@/components/RoundStageCard";
import { ScoreboardCard } from "@/components/ScoreboardCard";
import { TopNav } from "@/components/TopNav";
import { EventBus } from "@/game/EventBus";
import type { PseudocodeRecipeId } from "@/learning/pseudocode-recipes";
import type {
  DatabaseXRayEntry,
  Player,
  RoundView,
  TelemetryEnvelope,
} from "@/types/domain";

const PGWEB_URL =
  process.env.NEXT_PUBLIC_PGWEB_URL ??
  (process.env.NODE_ENV === "development"
    ? "http://localhost:8081"
    : undefined);

const ACTIVE_PLAYER_STORAGE_KEY = "hangman:activePlayerName";

export default function HomePage() {
  const [scoreboard, setScoreboard] = useState<Player[]>([]);
  const [activePlayer, setActivePlayer] = useState<Player | null>(null);
  const [currentRound, setCurrentRound] = useState<RoundView | null>(null);

  const [showPseudocode, setShowPseudocode] = useState(true);
  const [showXray, setShowXray] = useState(true);
  const [addWordOpen, setAddWordOpen] = useState(false);

  const [activeRecipeId, setActiveRecipeId] = useState<PseudocodeRecipeId>(
    "select-or-create-player"
  );
  const [xrayEntries, setXrayEntries] = useState<DatabaseXRayEntry[]>([]);

  const [isBusy, setIsBusy] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const applyTelemetry = useCallback(
    (
      payload: Partial<TelemetryEnvelope>,
      options?: { preserveRecipeHighlight?: boolean }
    ) => {
      if (Array.isArray(payload.xrayEntries) && payload.xrayEntries.length > 0) {
        setXrayEntries((prev) => [...prev, ...payload.xrayEntries!]);
      }
      if (!options?.preserveRecipeHighlight && payload.activeRecipeId) {
        setActiveRecipeId(payload.activeRecipeId);
      }
    },
    []
  );

  const startOrResumeRoundFor = useCallback(
    async (
      playerId: number,
      options?: { preserveRecipeHighlight?: boolean }
    ) => {
      setIsBusy(true);
      try {
        const res = await fetch("/api/rounds", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ playerId }),
        });
        const data = await res.json();
        if (res.ok && data.round) {
          setCurrentRound(data.round);
          applyTelemetry(data, options);
          setAnnouncement(
            data.resumed
              ? `Resumed your Round in category ${data.round.category}.`
              : `Started a new ${data.round.letterCount}-letter Round in category ${data.round.category}.`
          );
        }
      } finally {
        setIsBusy(false);
      }
    },
    [applyTelemetry]
  );

  const selectPlayerByName = useCallback(
    async (
      name: string,
      options?: { isAutoRestore?: boolean }
    ): Promise<string | null> => {
      setIsBusy(true);
      try {
        const res = await fetch("/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        });
        const data = await res.json();
        if (!res.ok) {
          return data.error ?? "Could not select Player.";
        }

        setActivePlayer(data.player);
        setScoreboard(data.scoreboard);
        applyTelemetry(data);

        try {
          window.sessionStorage.setItem(
            ACTIVE_PLAYER_STORAGE_KEY,
            data.player.name
          );
        } catch {
          // Ignore storage restrictions
        }

        if (data.activeRound) {
          setCurrentRound(data.activeRound);
          setAnnouncement(
            `Welcome back ${data.player.name}! Resumed your unfinished Round.`
          );
        } else {
          // Keep "select-or-create-player" highlighted when the Player just picked their name!
          await startOrResumeRoundFor(data.player.id, {
            preserveRecipeHighlight: !options?.isAutoRestore,
          });
        }
        return null;
      } catch {
        return "Network error while connecting to Hangman server.";
      } finally {
        setIsBusy(false);
      }
    },
    [applyTelemetry, startOrResumeRoundFor]
  );

  // Initial load: restore active Player across browser refresh if present, else fetch Scoreboard
  useEffect(() => {
    let savedName: string | null = null;
    try {
      savedName = window.sessionStorage.getItem(ACTIVE_PLAYER_STORAGE_KEY);
    } catch {
      savedName = null;
    }

    if (savedName) {
      void selectPlayerByName(savedName, { isAutoRestore: true });
      return;
    }

    void fetch("/api/players")
      .then((r) => r.json())
      .then((playerData) => {
        if (Array.isArray(playerData.scoreboard)) {
          setScoreboard(playerData.scoreboard);
        }
        applyTelemetry(playerData);
      })
      .catch(() => undefined);
  }, [applyTelemetry, selectPlayerByName]);

  const handleSubmitLetter = useCallback(
    async (letter: string) => {
      if (!currentRound || currentRound.status !== "in_progress") return;
      setIsBusy(true);
      try {
        const res = await fetch(`/api/rounds/${currentRound.id}/guesses`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ letter }),
        });
        const data = await res.json();
        if (!res.ok) return;

        applyTelemetry(data);

        if (data.duplicate) {
          EventBus.emit("duplicate-letter-pressed", { letter });
          return;
        }

        setCurrentRound(data.round);
        setActivePlayer(data.player);
        setScoreboard(data.scoreboard);

        if (data.round.status === "won") {
          setAnnouncement(
            `You won! The Word was ${data.round.revealedWord}. Plus ${data.round.pointsEarned} points!`
          );
        } else if (data.round.status === "lost") {
          setAnnouncement(
            `Round over! The Word was ${data.round.revealedWord}.`
          );
        }
      } finally {
        setIsBusy(false);
      }
    },
    [applyTelemetry, currentRound]
  );

  const handleRevealWord = useCallback(async () => {
    if (!currentRound || currentRound.status !== "in_progress") return;
    setIsBusy(true);
    try {
      const res = await fetch(`/api/rounds/${currentRound.id}/reveal`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentRound(data.round);
        setActivePlayer(data.player);
        setScoreboard(data.scoreboard);
        applyTelemetry(data);
        setAnnouncement(
          `Word revealed: ${data.round.revealedWord}. Ready for a new Round!`
        );
      }
    } finally {
      setIsBusy(false);
    }
  }, [applyTelemetry, currentRound]);

  const handleAddWord = async (payload: {
    word: string;
    category: string;
  }): Promise<string | null> => {
    const res = await fetch("/api/words", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        word: payload.word,
        category: payload.category,
        playerId: activePlayer?.id ?? null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return data.error ?? "Could not save Word.";
    }

    applyTelemetry(data);
    setAnnouncement(
      `Added "${data.word.word}" (${data.word.category}) to the Word Bank!`
    );
    return null;
  };

  const handleSwitchPlayer = () => {
    try {
      window.sessionStorage.removeItem(ACTIVE_PLAYER_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setActivePlayer(null);
    setCurrentRound(null);
  };

  const hasLearningSidebar = showPseudocode || showXray;
  const learningSidebar = hasLearningSidebar ? (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {showPseudocode ? (
        <PseudocodeDrawer activeRecipeId={activeRecipeId} />
      ) : null}
      {showXray ? (
        <DatabaseXRayDrawer entries={xrayEntries} pgwebUrl={PGWEB_URL} />
      ) : null}
    </div>
  ) : null;

  return (
    <>
      <div aria-live="polite" className="visually-hidden">
        {announcement}
      </div>

      <TopNav
        activePlayer={activePlayer}
        pgwebUrl={PGWEB_URL}
        onSwitchPlayer={handleSwitchPlayer}
        onOpenAddWord={() => setAddWordOpen(true)}
        showPseudocode={showPseudocode}
        onTogglePseudocode={() => setShowPseudocode((v) => !v)}
        showXray={showXray}
        onToggleXray={() => setShowXray((v) => !v)}
      />

      <main id="main-content">
        <section className="hero-band-dark">
          <div className="container-inner">
            <p className="hero-eyebrow">Phaser 3 · PostgreSQL · Pseudocode</p>
            <h1 className="hero-headline" tabIndex={-1}>
              {activePlayer
                ? `Playing as ${activePlayer.name}`
                : "Guess the Secret Word. Peek Inside the Code & Database."}
            </h1>
            <p className="hero-subtitle">
              Every secret Word has 5 to 10 letters (A–Z, zero symbols). Watch
              real SQL queries and fourth-grade Pseudocode run side-by-side with
              your game!
            </p>

            <div
              className={
                hasLearningSidebar
                  ? "workspace-grid"
                  : "workspace-grid single-col"
              }
            >
              {!activePlayer ? (
                <PlayerPickerScoreboard
                  scoreboard={scoreboard}
                  activePlayerId={null}
                  isSubmitting={isBusy}
                  onSelectPlayerName={(name) => selectPlayerByName(name)}
                />
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "24px",
                  }}
                >
                  <RoundStageCard
                    player={activePlayer}
                    round={currentRound}
                    isBusy={isBusy}
                    onSubmitLetter={handleSubmitLetter}
                    onStartNextRound={() =>
                      startOrResumeRoundFor(activePlayer.id)
                    }
                    onRevealWord={handleRevealWord}
                    onGallowsMissAnimated={() =>
                      setActiveRecipeId("draw-stick-figure-gallows")
                    }
                  />
                  <ScoreboardCard
                    scoreboard={scoreboard}
                    activePlayerId={activePlayer.id}
                  />
                </div>
              )}

              {learningSidebar}
            </div>
          </div>
        </section>
      </main>

      <AddWordDialog
        open={addWordOpen}
        activePlayer={activePlayer}
        onClose={() => setAddWordOpen(false)}
        onSubmitWord={handleAddWord}
      />

      <footer className="site-footer">
        <div className="container-inner">
          Built with Phaser 3, Next.js, and PostgreSQL — edit rows directly in{" "}
          <code>pgweb</code> to test your database superpowers!
        </div>
      </footer>
    </>
  );
}

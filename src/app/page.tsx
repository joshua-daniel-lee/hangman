"use client";

import { useCallback, useEffect, useState } from "react";
import { AddWordDialog } from "@/components/AddWordDialog";
import { DatabaseXRayDrawer } from "@/components/DatabaseXRayDrawer";
import { PlayerPickerScoreboard } from "@/components/PlayerPickerScoreboard";
import { PseudocodeDrawer } from "@/components/PseudocodeDrawer";
import { RoundStageCard } from "@/components/RoundStageCard";
import { TopNav } from "@/components/TopNav";
import { EventBus } from "@/game/EventBus";
import type { PseudocodeRecipeId } from "@/learning/pseudocode-recipes";
import type { DatabaseXRayEntry, Player, RoundView } from "@/types/domain";

const PGWEB_URL = process.env.NEXT_PUBLIC_PGWEB_URL || undefined;

export default function HomePage() {
  const [scoreboard, setScoreboard] = useState<Player[]>([]);
  const [activePlayer, setActivePlayer] = useState<Player | null>(null);
  const [currentRound, setCurrentRound] = useState<RoundView | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [totalWords, setTotalWords] = useState<number | null>(null);

  const [showPseudocode, setShowPseudocode] = useState(true);
  const [showXray, setShowXray] = useState(true);
  const [addWordOpen, setAddWordOpen] = useState(false);

  const [activeRecipeId, setActiveRecipeId] = useState<PseudocodeRecipeId>(
    "select-or-create-player"
  );
  const [xrayEntries, setXrayEntries] = useState<DatabaseXRayEntry[]>([]);

  const [isBusy, setIsBusy] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const appendXray = useCallback((incoming?: DatabaseXRayEntry[]) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    setXrayEntries((prev) => [...prev, ...incoming].slice(-40));
  }, []);

  useEffect(() => {
    void Promise.all([
      fetch("/api/players").then((r) => r.json()),
      fetch("/api/words").then((r) => r.json()),
    ])
      .then(([playerData, wordData]) => {
        if (Array.isArray(playerData.scoreboard)) {
          setScoreboard(playerData.scoreboard);
        }
        appendXray(playerData.xrayEntries);
        if (typeof wordData.totalWords === "number") {
          setTotalWords(wordData.totalWords);
        }
        if (Array.isArray(wordData.categories)) {
          setCategories(wordData.categories);
        }
        appendXray(wordData.xrayEntries);
      })
      .catch(() => undefined);
  }, [appendXray]);

  const startOrResumeRoundFor = useCallback(
    async (playerId: number) => {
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
          appendXray(data.xrayEntries);
          if (data.activeRecipeId) {
            setActiveRecipeId(data.activeRecipeId);
          }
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
    [appendXray]
  );

  const handleSelectPlayerName = async (name: string): Promise<string | null> => {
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
      appendXray(data.xrayEntries);
      if (data.activeRecipeId) {
        setActiveRecipeId(data.activeRecipeId);
      }

      if (data.activeRound) {
        setCurrentRound(data.activeRound);
        setAnnouncement(
          `Welcome back ${data.player.name}! Resumed your unfinished Round.`
        );
      } else {
        await startOrResumeRoundFor(data.player.id);
      }
      return null;
    } catch {
      return "Network error while connecting to Hangman server.";
    } finally {
      setIsBusy(false);
    }
  };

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

        appendXray(data.xrayEntries);
        if (data.activeRecipeId) {
          setActiveRecipeId(data.activeRecipeId);
        }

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
    [appendXray, currentRound]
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
        appendXray(data.xrayEntries);
        if (data.activeRecipeId) {
          setActiveRecipeId(data.activeRecipeId);
        }
        setAnnouncement(
          `Word revealed: ${data.round.revealedWord}. Ready for a new Round!`
        );
      }
    } finally {
      setIsBusy(false);
    }
  }, [appendXray, currentRound]);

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

    appendXray(data.xrayEntries);
    if (data.activeRecipeId) {
      setActiveRecipeId(data.activeRecipeId);
    }
    if (typeof data.totalWords === "number") {
      setTotalWords(data.totalWords);
    }
    if (data.word?.category) {
      setCategories((prev) =>
        Array.from(new Set([...prev, data.word.category])).sort()
      );
    }
    setAnnouncement(
      `Added "${data.word.word}" (${data.word.category}) to the Word Bank!`
    );
    return null;
  };

  const hasLearningSidebar = showPseudocode || showXray;

  return (
    <>
      <div aria-live="polite" className="visually-hidden">
        {announcement}
      </div>

      <TopNav
        activePlayer={activePlayer}
        pgwebUrl={PGWEB_URL}
        onSwitchPlayer={() => {
          setActivePlayer(null);
          setCurrentRound(null);
        }}
        onOpenAddWord={() => setAddWordOpen(true)}
        showPseudocode={showPseudocode}
        onTogglePseudocode={() => setShowPseudocode((v) => !v)}
        showXray={showXray}
        onToggleXray={() => setShowXray((v) => !v)}
      />

      <main id="main-content">
        <section className="hero-band-dark">
          <div className="container-inner">
            <p className="hero-eyebrow">
              Phaser 3 · PostgreSQL · Pseudocode
              {totalWords !== null ? ` · ${totalWords} Words in Bank` : ""}
            </p>
            <h1 className="hero-headline" tabIndex={-1}>
              {activePlayer
                ? `Playing as ${activePlayer.name}`
                : "Guess the Secret Word. Peek Inside the Code & Database."}
            </h1>
            <p className="hero-subtitle">
              Every secret Word has 5 to 10 letters (A–Z, zero symbols). Watch real SQL queries and
              fourth-grade Pseudocode run side-by-side with your game!
            </p>

            {!activePlayer ? (
              <div className={hasLearningSidebar ? "workspace-grid" : "workspace-grid single-col"}>
                <PlayerPickerScoreboard
                  scoreboard={scoreboard}
                  activePlayerId={null}
                  isSubmitting={isBusy}
                  onSelectPlayerName={handleSelectPlayerName}
                />
                {hasLearningSidebar ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                    {showPseudocode ? (
                      <PseudocodeDrawer activeRecipeId={activeRecipeId} />
                    ) : null}
                    {showXray ? (
                      <DatabaseXRayDrawer
                        entries={xrayEntries}
                        pgwebUrl={PGWEB_URL}
                        onClear={() => setXrayEntries([])}
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className={hasLearningSidebar ? "workspace-grid" : "workspace-grid single-col"}>
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  <RoundStageCard
                    player={activePlayer}
                    round={currentRound}
                    isBusy={isBusy}
                    onSubmitLetter={handleSubmitLetter}
                    onStartNextRound={() => startOrResumeRoundFor(activePlayer.id)}
                    onRevealWord={handleRevealWord}
                    onGallowsMissAnimated={() =>
                      setActiveRecipeId("draw-stick-figure-gallows")
                    }
                  />
                </div>

                {hasLearningSidebar ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                    {showPseudocode ? (
                      <PseudocodeDrawer activeRecipeId={activeRecipeId} />
                    ) : null}
                    {showXray ? (
                      <DatabaseXRayDrawer
                        entries={xrayEntries}
                        pgwebUrl={PGWEB_URL}
                        onClear={() => setXrayEntries([])}
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>
      </main>

      <AddWordDialog
        open={addWordOpen}
        activePlayer={activePlayer}
        categories={categories}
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

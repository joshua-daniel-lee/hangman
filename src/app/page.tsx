"use client";

import { useCallback, useEffect, useState } from "react";
import { AddWordDialog } from "@/components/AddWordDialog";
import { MatchLobbyView } from "@/components/MatchLobbyView";
import { MatchWinnerView } from "@/components/MatchWinnerView";
import { RoundStageCard } from "@/components/RoundStageCard";
import { ScoreboardCard } from "@/components/ScoreboardCard";
import { StartScreenView } from "@/components/StartScreenView";
import { TopNav } from "@/components/TopNav";
import { TurnHandoffCard } from "@/components/TurnHandoffCard";
import { gameAudio } from "@/game/audio/GameAudioManager";
import { EventBus } from "@/game/EventBus";
import type { AnimalAvatarId } from "@/shared/avatars";
import type { MatchMode, MatchView, Player } from "@/types/domain";

const ACTIVE_MATCH_STORAGE_KEY = "hangman:activeMatchId";

type ScreenState = "start" | "lobby-single" | "lobby-multi" | "match";

export default function HomePage() {
  const [screen, setScreen] = useState<ScreenState>("start");
  const [scoreboard, setScoreboard] = useState<Player[]>([]);
  const [activeMatch, setActiveMatch] = useState<MatchView | null>(null);
  const [showTurnHandoff, setShowTurnHandoff] = useState(false);
  const [lastAutoHintLetter, setLastAutoHintLetter] = useState<string | null>(
    null
  );
  const [addWordOpen, setAddWordOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const refreshScoreboard = useCallback(async () => {
    const res = await fetch("/api/players");
    const data = await res.json();
    if (Array.isArray(data.scoreboard)) {
      setScoreboard(data.scoreboard);
    }
  }, []);

  // Restore in-progress Match on refresh if saved, and load family Scoreboard
  useEffect(() => {
    void refreshScoreboard().catch(() => undefined);

    let savedMatchId: string | null = null;
    try {
      savedMatchId = window.sessionStorage.getItem(ACTIVE_MATCH_STORAGE_KEY);
    } catch {
      savedMatchId = null;
    }

    if (savedMatchId) {
      void fetch(`/api/matches/${savedMatchId}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.match) {
            setActiveMatch(data.match);
            setScreen("match");
            setAnnouncement(
              `Resumed ${data.match.currentPlayer.name}'s turn!`
            );
          }
        })
        .catch(() => undefined);
    }
  }, [refreshScoreboard]);

  const handleUpsertPlayer = async (
    name: string,
    avatar: AnimalAvatarId
  ): Promise<{ player?: Player; error?: string }> => {
    setIsBusy(true);
    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, avatar }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { error: data.error ?? "Could not save Player." };
      }
      if (Array.isArray(data.scoreboard)) {
        setScoreboard(data.scoreboard);
      }
      return { player: data.player };
    } catch {
      return { error: "Network error connecting to server." };
    } finally {
      setIsBusy(false);
    }
  };

  const launchMatch = async (
    mode: MatchMode,
    playerIds: number[]
  ): Promise<string | null> => {
    setIsBusy(true);
    try {
      const res = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, playerIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        return data.error ?? "Could not launch Match.";
      }

      setActiveMatch(data.match);
      if (Array.isArray(data.scoreboard)) {
        setScoreboard(data.scoreboard);
      }
      setLastAutoHintLetter(null);
      setShowTurnHandoff(mode === "multiplayer");
      setScreen("match");

      try {
        window.sessionStorage.setItem(
          ACTIVE_MATCH_STORAGE_KEY,
          String(data.match.id)
        );
      } catch {
        // Ignore storage errors
      }

      setAnnouncement(
        mode === "multiplayer"
          ? `Multiplayer Match started! Up first: ${data.match.currentPlayer.name}.`
          : `Started Round 1 for ${data.match.currentPlayer.name}!`
      );
      return null;
    } catch {
      return "Network error while starting Match.";
    } finally {
      setIsBusy(false);
    }
  };

  const syncMatchSnapshot = useCallback(async (matchId: number) => {
    const res = await fetch(`/api/matches/${matchId}`);
    if (res.ok) {
      const data = await res.json();
      if (data.match) {
        setActiveMatch(data.match);
      }
    }
  }, []);

  const handleSubmitLetter = useCallback(
    async (letter: string) => {
      const round = activeMatch?.activeRound;
      if (!activeMatch || !round || round.status !== "in_progress") return;

      setIsBusy(true);
      try {
        const res = await fetch(`/api/rounds/${round.id}/guesses`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ letter }),
        });
        const data = await res.json();
        if (!res.ok) return;

        if (data.duplicate) {
          EventBus.emit("duplicate-letter-pressed", { letter });
          return;
        }

        const updatedRound = data.round;
        setLastAutoHintLetter(data.autoHintLetter ?? null);
        if (Array.isArray(data.scoreboard)) {
          setScoreboard(data.scoreboard);
        }

        // Play responsive audio feedback!
        if (updatedRound.status === "won") {
          gameAudio.playRoundWin();
          setAnnouncement(
            `Woohoo! ${activeMatch.currentPlayer.name} solved ${updatedRound.revealedWord} for ${updatedRound.pointsEarned} points!`
          );
        } else if (updatedRound.status === "lost") {
          gameAudio.playRoundLoss();
          setAnnouncement(
            `Round over! The secret Word was ${updatedRound.revealedWord}.`
          );
        } else if (data.autoHintLetter) {
          gameAudio.playAutoHint();
          setAnnouncement(
            `Zookeeper Auto-Hint revealed letter ${data.autoHintLetter}!`
          );
        } else {
          const latest =
            updatedRound.guessedLetters[updatedRound.guessedLetters.length - 1];
          if (latest?.isCorrect) {
            const hitsSoFar = updatedRound.guessedLetters.filter(
              (g: { isCorrect: boolean }) => g.isCorrect
            ).length;
            gameAudio.playLetterHit(hitsSoFar);
          } else {
            gameAudio.playLetterMiss();
          }
        }

        await syncMatchSnapshot(activeMatch.id);
      } finally {
        setIsBusy(false);
      }
    },
    [activeMatch, syncMatchSnapshot]
  );

  const handleRevealWord = useCallback(async () => {
    const round = activeMatch?.activeRound;
    if (!activeMatch || !round || round.status !== "in_progress") return;

    setIsBusy(true);
    try {
      const res = await fetch(`/api/rounds/${round.id}/reveal`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        gameAudio.playRoundLoss();
        setLastAutoHintLetter(null);
        if (Array.isArray(data.scoreboard)) {
          setScoreboard(data.scoreboard);
        }
        await syncMatchSnapshot(activeMatch.id);
        setAnnouncement(`Revealed Word: ${data.round.revealedWord}.`);
      }
    } finally {
      setIsBusy(false);
    }
  }, [activeMatch, syncMatchSnapshot]);

  const handleAdvanceNext = useCallback(async () => {
    if (!activeMatch) return;
    setIsBusy(true);
    try {
      const res = await fetch(`/api/matches/${activeMatch.id}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) return;

      setLastAutoHintLetter(null);
      setActiveMatch(data.match);
      if (Array.isArray(data.scoreboard)) {
        setScoreboard(data.scoreboard);
      }

      if (data.match.status === "completed") {
        gameAudio.playMatchWinner();
        setShowTurnHandoff(false);
        setAnnouncement("Multiplayer Match complete! Check out the winners!");
      } else if (data.match.mode === "multiplayer") {
        gameAudio.playTurnHandoff();
        setShowTurnHandoff(true);
        setAnnouncement(`Up next: ${data.match.currentPlayer.name}!`);
      } else {
        setShowTurnHandoff(false);
        setAnnouncement(
          `Started Round ${data.match.currentRotation} in category ${data.match.activeRound?.category ?? ""}!`
        );
      }
    } finally {
      setIsBusy(false);
    }
  }, [activeMatch]);

  const handleGoHome = () => {
    try {
      window.sessionStorage.removeItem(ACTIVE_MATCH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setActiveMatch(null);
    setShowTurnHandoff(false);
    setLastAutoHintLetter(null);
    setScreen("start");
    void refreshScoreboard();
  };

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
        playerId: activeMatch?.currentPlayer?.playerId ?? null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return data.error ?? "Could not save Word.";
    }
    gameAudio.playRoundWin();
    setAnnouncement(
      `Added "${data.word.word}" (${data.word.category}) to the Word Bank!`
    );
    return null;
  };

  const activePlayerForDialog: Player | null = activeMatch?.currentPlayer
    ? scoreboard.find((p) => p.id === activeMatch.currentPlayer.playerId) ??
      null
    : null;

  return (
    <>
      <div aria-live="polite" className="visually-hidden">
        {announcement}
      </div>

      <TopNav
        activeMatch={activeMatch}
        isOnStartScreen={screen === "start"}
        onGoHome={handleGoHome}
      />

      <main id="main-content" className="game-arena">
        <div className="container-inner">
          {screen === "start" ? (
            <StartScreenView
              scoreboard={scoreboard}
              onChooseSinglePlayer={() => setScreen("lobby-single")}
              onChooseMultiplayer={() => setScreen("lobby-multi")}
              onOpenAddWord={() => setAddWordOpen(true)}
            />
          ) : null}

          {screen === "lobby-single" ? (
            <MatchLobbyView
              mode="single"
              existingPlayers={scoreboard}
              isBusy={isBusy}
              onUpsertPlayer={handleUpsertPlayer}
              onStartMatch={(ids) => launchMatch("single", ids)}
            />
          ) : null}

          {screen === "lobby-multi" ? (
            <MatchLobbyView
              mode="multiplayer"
              existingPlayers={scoreboard}
              isBusy={isBusy}
              onUpsertPlayer={handleUpsertPlayer}
              onStartMatch={(ids) => launchMatch("multiplayer", ids)}
            />
          ) : null}

          {screen === "match" && activeMatch ? (
            activeMatch.status === "completed" ? (
              <MatchWinnerView
                match={activeMatch}
                scoreboard={scoreboard}
                isBusy={isBusy}
                onPlayAgainSamePlayers={async () => {
                  await launchMatch(
                    "multiplayer",
                    activeMatch.participants.map((p) => p.playerId)
                  );
                }}
                onBackToStart={handleGoHome}
              />
            ) : showTurnHandoff ? (
              <TurnHandoffCard
                match={activeMatch}
                onReady={() => setShowTurnHandoff(false)}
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
                  match={activeMatch}
                  round={activeMatch.activeRound}
                  autoHintLetter={lastAutoHintLetter}
                  isBusy={isBusy}
                  onSubmitLetter={handleSubmitLetter}
                  onAdvanceNext={handleAdvanceNext}
                  onRevealWord={handleRevealWord}
                />

                <ScoreboardCard
                  scoreboard={scoreboard}
                  activePlayerId={activeMatch.currentPlayer.playerId}
                />
              </div>
            )
          ) : null}
        </div>
      </main>

      <AddWordDialog
        open={addWordOpen}
        activePlayer={activePlayerForDialog}
        onClose={() => setAddWordOpen(false)}
        onSubmitWord={handleAddWord}
      />

      <footer className="site-footer">
        <div className="container-inner">
          Zookeeper Hangman · 3rd–5th Grade Word Adventure!
        </div>
      </footer>
    </>
  );
}

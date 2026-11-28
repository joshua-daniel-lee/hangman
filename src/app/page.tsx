"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AddWordDialog } from "@/components/AddWordDialog";
import { ChangeAvatarDialog } from "@/components/ChangeAvatarDialog";
import {
  MatchLobbyView,
  type LobbyPreviewState,
} from "@/components/MatchLobbyView";
import { PhaserGame, type IRefPhaserGame } from "@/components/PhaserGame";
import { ScoreboardCard } from "@/components/ScoreboardCard";
import { TopNav } from "@/components/TopNav";
import { gameAudio } from "@/game/audio/GameAudioManager";
import {
  EventBus,
  type PhaserSceneMode,
  type StageStatePayload,
} from "@/game/EventBus";
import type { AnimalAvatarId } from "@/shared/avatars";
import type {
  DifficultyPlan,
  DifficultyTier,
  MatchMode,
  MatchView,
  Player,
} from "@/types/domain";

type ScreenState = "start" | "lobby-single" | "lobby-multi" | "match";

export default function HomePage() {
  const phaserRef = useRef<IRefPhaserGame | null>(null);

  const [screen, setScreen] = useState<ScreenState>("start");
  const [scoreboard, setScoreboard] = useState<Player[]>([]);
  const [activeMatch, setActiveMatch] = useState<MatchView | null>(null);
  const [showTurnHandoff, setShowTurnHandoff] = useState(false);
  const [lastAutoHintLetter, setLastAutoHintLetter] = useState<string | null>(
    null
  );
  const [lobbyPreview, setLobbyPreview] = useState<LobbyPreviewState>({
    name: "",
    avatar: "panda",
    difficultyPlan: "tier_1",
    roster: [],
  });
  const [addWordOpen, setAddWordOpen] = useState(false);
  const [changeAvatarOpen, setChangeAvatarOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const refreshScoreboard = useCallback(async () => {
    const res = await fetch("/api/players");
    const data = await res.json();
    if (Array.isArray(data.scoreboard)) {
      setScoreboard(data.scoreboard);
    }
  }, []);

  useEffect(() => {
    void refreshScoreboard().catch(() => undefined);

    void fetch("/api/matches")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.match) {
          setActiveMatch(data.match);
          setScreen("match");
          setAnnouncement(`Resumed ${data.match.currentPlayer.name}'s turn!`);
        }
      })
      .catch(() => undefined);
  }, [refreshScoreboard]);

  const handleUpsertPlayer = useCallback(
    async (
      name: string,
      avatar?: AnimalAvatarId
    ): Promise<{ player?: Player; error?: string }> => {
      setIsBusy(true);
      try {
        const res = await fetch("/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(avatar ? { name, avatar } : { name }),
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
    },
    []
  );

  const launchMatch = useCallback(
    async (
      mode: MatchMode,
      playerIds: number[],
      difficultyPlan?: DifficultyPlan
    ): Promise<string | null> => {
      setIsBusy(true);
      try {
        const res = await fetch("/api/matches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode, playerIds, difficultyPlan }),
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
    },
    []
  );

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
            `Snowman Auto-Hint revealed letter ${data.autoHintLetter}!`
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

  const handleAdvanceNext = useCallback(
    async (difficultyTier?: DifficultyTier) => {
      if (!activeMatch) return;
      setIsBusy(true);
      try {
        const res = await fetch(`/api/matches/${activeMatch.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            difficultyTier ? { difficultyTier } : {}
          ),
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
          setAnnouncement("Match complete! Check out the final scores!");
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
    },
    [activeMatch]
  );

  const handleFinishMatch = useCallback(async () => {
    if (!activeMatch) return;
    setIsBusy(true);
    try {
      const res = await fetch(`/api/matches/${activeMatch.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "finish" }),
      });
      const data = await res.json();
      if (!res.ok) return;

      setLastAutoHintLetter(null);
      setActiveMatch(data.match);
      if (Array.isArray(data.scoreboard)) {
        setScoreboard(data.scoreboard);
      }
      setShowTurnHandoff(false);
      gameAudio.playMatchWinner();
      setAnnouncement("Game over! Viewing final scores and Scoreboard.");
    } finally {
      setIsBusy(false);
    }
  }, [activeMatch]);

  const handleGoHome = useCallback(() => {
    setShowTurnHandoff(false);
    setLastAutoHintLetter(null);
    setScreen("start");
    void refreshScoreboard();
  }, [refreshScoreboard]);

  useEffect(() => {
    const unsubs = [
      EventBus.on("start-single-requested", () => setScreen("lobby-single")),
      EventBus.on("start-multi-requested", () => setScreen("lobby-multi")),
      EventBus.on("resume-match-requested", () => {
        if (activeMatch) setScreen("match");
      }),
      EventBus.on("open-add-word-requested", () => setAddWordOpen(true)),
      EventBus.on("turn-handoff-ready", () => setShowTurnHandoff(false)),
      EventBus.on("letter-guess-requested", ({ letter }) => {
        void handleSubmitLetter(letter);
      }),
      EventBus.on("reveal-word-requested", () => {
        void handleRevealWord();
      }),
      EventBus.on("next-round-requested", ({ difficultyTier }) => {
        void handleAdvanceNext(difficultyTier);
      }),
      EventBus.on("finish-match-requested", () => {
        void handleFinishMatch();
      }),
      EventBus.on("play-again-requested", ({ difficultyPlan }) => {
        if (activeMatch) {
          void launchMatch(
            activeMatch.mode,
            activeMatch.participants.map((p) => p.playerId),
            difficultyPlan ?? activeMatch.difficultyPlan
          );
        }
      }),
      EventBus.on("go-home-requested", () => handleGoHome()),
    ];
    return () => {
      for (const off of unsubs) off();
    };
  }, [
    activeMatch,
    handleAdvanceNext,
    handleFinishMatch,
    handleGoHome,
    handleRevealWord,
    handleSubmitLetter,
    launchMatch,
  ]);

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

  const sceneMode: PhaserSceneMode = useMemo(() => {
    if (screen === "start") return "start";
    if (screen === "lobby-single" || screen === "lobby-multi") return "lobby";
    if (activeMatch?.status === "completed") return "winner";
    if (showTurnHandoff) return "handoff";
    return "round";
  }, [screen, activeMatch?.status, showTurnHandoff]);

  const isFinalTurnOfMultiplayer = Boolean(
    activeMatch &&
      activeMatch.mode === "multiplayer" &&
      activeMatch.currentRotation >= activeMatch.totalRotations &&
      activeMatch.currentTurnIndex >= activeMatch.participants.length - 1
  );

  const nextActionLabel =
    activeMatch?.mode === "single"
      ? "Play Next Round →"
      : isFinalTurnOfMultiplayer
        ? "See Match Winner! 🏆"
        : "Next Player's Turn →";

  const hasResumableMatch = Boolean(
    activeMatch && activeMatch.status === "in_progress"
  );

  const stageState: StageStatePayload = useMemo(
    () => ({
      sceneMode,
      hasResumableMatch,
      lobbyMode: screen === "lobby-multi" ? "multiplayer" : "single",
      lobbyPreviewName: lobbyPreview.name,
      lobbyPreviewAvatar: lobbyPreview.avatar,
      lobbyDifficultyPlan: lobbyPreview.difficultyPlan,
      lobbyRoster: lobbyPreview.roster,
      match: activeMatch,
      round: activeMatch?.activeRound ?? null,
      playerName: activeMatch?.currentPlayer.name ?? "Player",
      playerAvatar:
        (activeMatch?.currentPlayer.avatar as AnimalAvatarId) ?? "panda",
      autoHintLetter: lastAutoHintLetter,
      nextActionLabel,
    }),
    [
      sceneMode,
      hasResumableMatch,
      screen,
      lobbyPreview,
      activeMatch,
      lastAutoHintLetter,
      nextActionLabel,
    ]
  );

  const activePlayerForDialog: Player | null = activeMatch?.currentPlayer
    ? scoreboard.find((p) => p.id === activeMatch.currentPlayer.playerId) ??
      null
    : null;

  const featuredScoreboardPlayerId =
    activeMatch?.winnerPlayerIds[0] ??
    activeMatch?.currentPlayer?.playerId ??
    null;

  const arenaShellClass =
    sceneMode === "lobby"
      ? "arena-shell lobby-split"
      : sceneMode === "winner"
        ? "arena-shell winner-split"
        : "arena-shell";

  return (
    <>
      <div aria-live="polite" className="visually-hidden">
        {announcement}
      </div>

      <TopNav
        activeMatch={activeMatch}
        isOnStartScreen={screen === "start"}
        onOpenAddWord={() => setAddWordOpen(true)}
        onOpenChangeAvatar={() => setChangeAvatarOpen(true)}
        onGoHome={handleGoHome}
      />

      <main id="main-content" className="game-arena">
        <div className="container-inner">
          <div className={arenaShellClass}>
            {/* Child 0: Accessible Lobby Form when in Lobby mode */}
            {sceneMode === "lobby" ? (
              <MatchLobbyView
                key={screen}
                mode={screen === "lobby-multi" ? "multiplayer" : "single"}
                existingPlayers={scoreboard}
                isBusy={isBusy}
                onPreviewChange={setLobbyPreview}
                onUpsertPlayer={handleUpsertPlayer}
                onStartMatch={(ids, plan) =>
                  launchMatch(
                    screen === "lobby-multi" ? "multiplayer" : "single",
                    ids,
                    plan
                  )
                }
              />
            ) : null}

            {/* Child 1: Continuously mounted 16:9 Widescreen Phaser Stage */}
            <PhaserGame ref={phaserRef} stageState={stageState} />

            {/* Focus-revealed keyboard / VoiceOver companion controls for canvas scenes */}
            <div className="sr-focus-bar" aria-label="Stage Keyboard Controls">
              {sceneMode === "start" ? (
                <>
                  <button
                    type="button"
                    className="btn-pill btn-teal"
                    onClick={() => setScreen("lobby-single")}
                  >
                    Single Player
                  </button>
                  <button
                    type="button"
                    className="btn-pill btn-pink"
                    onClick={() => setScreen("lobby-multi")}
                  >
                    Multiplayer (Pass &amp; Play)
                  </button>
                  <button
                    type="button"
                    className="btn-pill btn-outline"
                    onClick={() => setAddWordOpen(true)}
                  >
                    Add Word
                  </button>
                  {hasResumableMatch ? (
                    <button
                      type="button"
                      className="btn-pill btn-outline"
                      onClick={() => setScreen("match")}
                    >
                      Resume Active Match
                    </button>
                  ) : null}
                </>
              ) : null}

              {sceneMode === "handoff" ? (
                <button
                  type="button"
                  className="btn-pill btn-pink"
                  onClick={() => setShowTurnHandoff(false)}
                >
                  Ready! Start Turn
                </button>
              ) : null}

              {sceneMode === "round" && activeMatch ? (
                <>
                  {activeMatch.activeRound?.status === "in_progress" ? (
                    <button
                      type="button"
                      className="btn-pill btn-outline"
                      disabled={isBusy}
                      onClick={() => void handleRevealWord()}
                    >
                      Reveal Word
                    </button>
                  ) : null}
                  {activeMatch.activeRound &&
                  activeMatch.activeRound.status !== "in_progress" ? (
                    activeMatch.mode === "single" &&
                    activeMatch.activeRound.status === "lost" ? (
                      <button
                        type="button"
                        className="btn-pill btn-pink"
                        disabled={isBusy}
                        onClick={() => void handleFinishMatch()}
                      >
                        See Game Over &amp; Scores
                      </button>
                    ) : activeMatch.mode === "single" ? (
                      <>
                        <button
                          type="button"
                          className="btn-pill btn-teal"
                          disabled={isBusy}
                          onClick={() => void handleAdvanceNext(1)}
                        >
                          Next Round: Low
                        </button>
                        <button
                          type="button"
                          className="btn-pill btn-teal"
                          disabled={isBusy}
                          onClick={() => void handleAdvanceNext(2)}
                        >
                          Next Round: Med
                        </button>
                        <button
                          type="button"
                          className="btn-pill btn-pink"
                          disabled={isBusy}
                          onClick={() => void handleAdvanceNext(3)}
                        >
                          Next Round: Hard
                        </button>
                        <button
                          type="button"
                          className="btn-pill btn-outline"
                          disabled={isBusy}
                          onClick={() => void handleFinishMatch()}
                        >
                          Finish &amp; See Scores
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn-pill btn-pink"
                        disabled={isBusy}
                        onClick={() => void handleAdvanceNext()}
                      >
                        {nextActionLabel}
                      </button>
                    )
                  ) : null}
                </>
              ) : null}

              {sceneMode === "winner" && activeMatch ? (
                <>
                  {activeMatch.mode === "single" ? (
                    <>
                      <button
                        type="button"
                        className="btn-pill btn-teal"
                        disabled={isBusy}
                        onClick={() =>
                          void launchMatch(
                            "single",
                            activeMatch.participants.map((p) => p.playerId),
                            "tier_1"
                          )
                        }
                      >
                        Play Again (Low)
                      </button>
                      <button
                        type="button"
                        className="btn-pill btn-teal"
                        disabled={isBusy}
                        onClick={() =>
                          void launchMatch(
                            "single",
                            activeMatch.participants.map((p) => p.playerId),
                            "tier_2"
                          )
                        }
                      >
                        Play Again (Med)
                      </button>
                      <button
                        type="button"
                        className="btn-pill btn-pink"
                        disabled={isBusy}
                        onClick={() =>
                          void launchMatch(
                            "single",
                            activeMatch.participants.map((p) => p.playerId),
                            "tier_3"
                          )
                        }
                      >
                        Play Again (Hard)
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn-pill btn-pink"
                      disabled={isBusy}
                      onClick={() =>
                        void launchMatch(
                          "multiplayer",
                          activeMatch.participants.map((p) => p.playerId),
                          activeMatch.difficultyPlan
                        )
                      }
                    >
                      Play Again (Same Players)
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-pill btn-outline"
                    onClick={handleGoHome}
                  >
                    Back to Start Screen
                  </button>
                </>
              ) : null}
            </div>

            {sceneMode === "winner" ? (
              <ScoreboardCard
                scoreboard={scoreboard}
                activePlayerId={featuredScoreboardPlayerId}
              />
            ) : null}
          </div>
        </div>
      </main>

      <AddWordDialog
        open={addWordOpen}
        activePlayer={activePlayerForDialog}
        onClose={() => setAddWordOpen(false)}
        onSubmitWord={handleAddWord}
      />

      {activeMatch?.currentPlayer ? (
        <ChangeAvatarDialog
          open={changeAvatarOpen}
          playerName={activeMatch.currentPlayer.name}
          currentAvatar={activeMatch.currentPlayer.avatar}
          careerScore={activeMatch.currentPlayer.careerScore}
          matchScore={
            activeMatch.mode === "multiplayer"
              ? activeMatch.currentPlayer.matchScore
              : null
          }
          onClose={() => setChangeAvatarOpen(false)}
          onSaveAvatar={async (nextAvatar) => {
            const { error } = await handleUpsertPlayer(
              activeMatch.currentPlayer.name,
              nextAvatar
            );
            if (error) return error;
            await syncMatchSnapshot(activeMatch.id);
            setAnnouncement(
              `Switched ${activeMatch.currentPlayer.name}'s Animal Avatar to ${nextAvatar}! All points kept.`
            );
            return null;
          }}
        />
      ) : null}
    </>
  );
}

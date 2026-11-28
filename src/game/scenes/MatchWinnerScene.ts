import * as Phaser from "phaser";
import { tierToDifficultyPlan } from "@/shared/tiers";
import type { DifficultyPlan, DifficultyTier } from "@/types/domain";
import { gameAudio } from "../audio/GameAudioManager";
import { EventBus, type StageStatePayload } from "../EventBus";
import {
  addWinterZooBackdrop,
  buildPhaserPillButton,
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from "../character/PhaserAvatarRenderer";
import { SnowmanDisplay } from "../character/SnowmanDisplay";
import { computeBuiltSnowmanParts } from "./RoundScene";

export class MatchWinnerScene extends Phaser.Scene {
  private podiumGroup?: Phaser.GameObjects.Container;
  private soloDifficultyGroup?: Phaser.GameObjects.Container;
  private snowmanDisplay?: SnowmanDisplay;
  private confettiTimer?: Phaser.Time.TimerEvent;
  private hasWinners = false;
  private selectedPlayAgainPlan: DifficultyPlan = "tier_1";
  private soloTierBgs = new Map<DifficultyTier, Phaser.GameObjects.Graphics>();

  constructor() {
    super("MatchWinnerScene");
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#e6f8fa");
    addWinterZooBackdrop(this, STAGE_WIDTH, STAGE_HEIGHT, 0.14);
    this.ensureConfettiTextures();

    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.93);
    card.lineStyle(3.5, 0xff4d8d, 1);
    card.fillRoundedRect(46, 30, 1188, 660, 28);
    card.strokeRoundedRect(46, 30, 1188, 660, 28);

    this.podiumGroup = this.add.container(640, 286);
    this.buildSoloDifficultySelector();

    buildPhaserPillButton(this, {
      x: 472,
      y: 626,
      width: 320,
      height: 56,
      label: "🔄 Play Again",
      variant: "pink",
      fontSize: "20px",
      onClick: () =>
        EventBus.emit("play-again-requested", {
          difficultyPlan: this.selectedPlayAgainPlan,
        }),
    });

    buildPhaserPillButton(this, {
      x: 826,
      y: 626,
      width: 292,
      height: 56,
      label: "← Start Screen",
      variant: "outline",
      fontSize: "20px",
      onClick: () => EventBus.emit("go-home-requested", {}),
    });

    if (!prefersReducedMotion()) {
      this.confettiTimer = this.time.addEvent({
        delay: 1900,
        loop: true,
        callback: () => {
          if (this.hasWinners) {
            this.spawnConfettiWave();
          }
        },
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.confettiTimer?.remove(false);
      this.snowmanDisplay?.destroy();
    });

    if (data?.stageState) {
      this.applyStageState(data.stageState);
    }
  }

  private buildSoloDifficultySelector(): void {
    const group = this.add.container(640, 548);
    this.soloTierBgs.clear();

    const label = this.add
      .text(-210, 0, "Next Run Difficulty:", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "17px",
        fontStyle: "700",
        color: "#2b636b",
      })
      .setOrigin(0.5, 0.5);
    group.add(label);

    const opts: Array<{ tier: DifficultyTier; text: string; x: number }> = [
      { tier: 1, text: "Low (5–6)", x: -30 },
      { tier: 2, text: "Med (7–8)", x: 112 },
      { tier: 3, text: "Hard (9–10)", x: 256 },
    ];

    for (const opt of opts) {
      const btn = this.add.container(opt.x, 0);
      const bg = this.add.graphics();
      const txt = this.add
        .text(0, 0, opt.text, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "16px",
          fontStyle: "700",
          color: "#003b44",
        })
        .setOrigin(0.5, 0.5);
      btn.add([bg, txt]);
      btn.setSize(128, 42);
      btn.setInteractive({ useHandCursor: true });
      btn.on("pointerup", () => {
        gameAudio.playButtonPop();
        this.selectedPlayAgainPlan = tierToDifficultyPlan(opt.tier);
        this.refreshSoloTierButtons();
      });
      this.soloTierBgs.set(opt.tier, bg);
      group.add(btn);
    }

    group.setVisible(false);
    this.soloDifficultyGroup = group;
    this.refreshSoloTierButtons();
  }

  private refreshSoloTierButtons(): void {
    for (const [tier, bg] of this.soloTierBgs.entries()) {
      const plan = tierToDifficultyPlan(tier);
      const active = this.selectedPlayAgainPlan === plan;
      bg.clear();
      bg.fillStyle(active ? 0xd9f7fa : 0xffffff, 1);
      bg.lineStyle(2.5, active ? 0x008b99 : 0x67b7c1, 1);
      bg.fillRoundedRect(-64, -21, 128, 42, 21);
      bg.strokeRoundedRect(-64, -21, 128, 42, 21);
    }
  }

  private ensureConfettiTextures(): void {
    if (!this.textures.exists("winner-pink-confetti")) {
      const g1 = this.make.graphics({ x: 0, y: 0 });
      g1.fillStyle(0xff4d8d, 1);
      g1.fillRoundedRect(0, 0, 14, 9, 3);
      g1.generateTexture("winner-pink-confetti", 14, 9);
      g1.destroy();
    }
    if (!this.textures.exists("winner-teal-star")) {
      const g2 = this.make.graphics({ x: 0, y: 0 });
      g2.fillStyle(0x00b4c5, 1);
      g2.fillCircle(7, 7, 7);
      g2.generateTexture("winner-teal-star", 14, 14);
      g2.destroy();
    }
  }

  private spawnConfettiWave(): void {
    for (const [idx, x] of [240, 500, 780, 1040].entries()) {
      const key =
        idx % 2 === 0 ? "winner-pink-confetti" : "winner-teal-star";
      const emitter = this.add.particles(x, 52, key, {
        speed: { min: 70, max: 210 },
        angle: { min: 45, max: 135 },
        gravityY: 200,
        scale: { start: 1.1, end: 0.1 },
        lifespan: 1300,
        emitting: false,
      });
      emitter.explode(14);
      this.time.delayedCall(1400, () => emitter.destroy());
    }
  }

  private drawGoldCrown(x: number, y: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.fillStyle(0xffc857, 1);
    g.lineStyle(2.5, 0x003b44, 1);
    g.beginPath();
    g.moveTo(x - 20, y + 9);
    g.lineTo(x - 23, y - 10);
    g.lineTo(x - 9, y);
    g.lineTo(x, y - 15);
    g.lineTo(x + 9, y);
    g.lineTo(x + 23, y - 10);
    g.lineTo(x + 20, y + 9);
    g.closePath();
    g.fillPath();
    g.strokePath();
    return g;
  }

  applyStageState(payload: StageStatePayload): void {
    if (!this.podiumGroup || !payload.match) return;
    this.snowmanDisplay?.destroy();
    this.snowmanDisplay = undefined;
    this.podiumGroup.removeAll(true);

    const match = payload.match;
    this.selectedPlayAgainPlan = match.difficultyPlan;
    this.refreshSoloTierButtons();

    if (match.mode === "single") {
      this.soloDifficultyGroup?.setVisible(true);
      this.renderSinglePlayerSummary(payload);
      return;
    }

    this.soloDifficultyGroup?.setVisible(false);
    this.renderMultiplayerSummary(payload);
  }

  private renderSinglePlayerSummary(payload: StageStatePayload): void {
    if (!this.podiumGroup || !payload.match) return;
    const match = payload.match;
    const player = match.participants[0] ?? match.currentPlayer;
    const lastRound = match.activeRound;
    const endedOnLoss = lastRound?.status === "lost";
    this.hasWinners = player.roundsWon > 0;

    if (this.hasWinners && !prefersReducedMotion()) {
      this.spawnConfettiWave();
    }

    const badge = this.add
      .text(
        0,
        -216,
        endedOnLoss
          ? "❄️ WINTER ZOO SOLO ADVENTURE · GAME OVER"
          : "🏆 WINTER ZOO SOLO ADVENTURE COMPLETE!",
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "16px",
          fontStyle: "700",
          color: "#b81d58",
        }
      )
      .setOrigin(0.5, 0.5);

    const headlineText =
      endedOnLoss && lastRound?.revealedWord
        ? `Nice Try, ${player.name}! Word: ${lastRound.revealedWord}`
        : `Awesome Spelling, ${player.name}!`;

    const headline = this.add
      .text(0, -166, headlineText, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "38px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);
    if (headline.width > 1060) {
      headline.setFontSize(30);
    }

    const statsLine = this.add
      .text(
        0,
        -112,
        `Words Solved This Run: ${player.roundsWon}   ·   Session Score: +${player.matchScore} pts   ·   Career Total: ${player.careerScore} pts`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "20px",
          fontStyle: "700",
          color: "#006b76",
        }
      )
      .setOrigin(0.5, 0.5);

    // Center showcase card with Player Avatar + Built Snowman
    const card = this.add.graphics();
    card.fillStyle(0xf2fbfb, 0.96);
    card.lineStyle(2.5, 0x67b7c1, 1);
    card.fillRoundedRect(-310, -72, 620, 276, 22);
    card.strokeRoundedRect(-310, -72, 620, 276, 22);

    const avatarNode = renderPhaserAvatar(this, -135, 66, player.avatar, 68);
    if (!prefersReducedMotion()) {
      this.tweens.add({
        targets: avatarNode,
        y: 56,
        duration: 480,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }

    this.snowmanDisplay = new SnowmanDisplay(220);
    this.snowmanDisplay.mount(this, 640 + 125, 286 + 68);
    this.snowmanDisplay.setBuiltParts(
      player.roundsWon > 0
        ? 6
        : lastRound
          ? computeBuiltSnowmanParts(lastRound)
          : 0
    );

    this.podiumGroup.add([badge, headline, statsLine, card, avatarNode]);
  }

  private renderMultiplayerSummary(payload: StageStatePayload): void {
    if (!this.podiumGroup || !payload.match) return;
    const match = payload.match;
    const ranked = [...match.participants].sort(
      (a, b) => b.matchScore - a.matchScore || b.roundsWon - a.roundsWon
    );
    const winners = ranked.filter((p) =>
      match.winnerPlayerIds.includes(p.playerId)
    );
    this.hasWinners = winners.length > 0;
    const isTie = winners.length > 1;

    if (this.hasWinners && !prefersReducedMotion()) {
      this.spawnConfettiWave();
    }

    const badge = this.add
      .text(
        0,
        -216,
        this.hasWinners
          ? "🏆 3-ROTATION WINTER ZOO MATCH COMPLETE!"
          : "❄️ 3-ROTATION WINTER ZOO MATCH COMPLETE!",
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "16px",
          fontStyle: "700",
          color: "#b81d58",
        }
      )
      .setOrigin(0.5, 0.5);

    const rawHeadline = !this.hasWinners
      ? "Snow Day Effort! Ready for a Rematch?"
      : isTie
        ? `Shared Crown! ${winners.map((w) => w.name).join(" & ")} Tie!`
        : `${winners[0]?.name ?? "Champion"} Wins the Match!`;

    const headline = this.add
      .text(0, -166, rawHeadline, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "38px",
        fontStyle: "700",
        color: "#003b44",
      })
      .setOrigin(0.5, 0.5);
    if (headline.width > 1080) {
      headline.setFontSize(
        Math.max(24, Math.floor((38 * 1080) / headline.width))
      );
    }

    const topScoreSub = this.add
      .text(
        0,
        -112,
        this.hasWinners
          ? `Winning Match Score: ${winners[0]?.matchScore ?? 0} points`
          : "0 Match Points scored this round — every Career Score stays safe!",
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "20px",
          fontStyle: "600",
          color: "#2b636b",
        }
      )
      .setOrigin(0.5, 0.5);

    this.podiumGroup.add([badge, headline, topScoreSub]);

    const count = ranked.length;
    const gap = 14;
    const cardW = Math.min(226, Math.floor((1100 - (count - 1) * gap) / count));
    const cardH = 272;
    const startX = -((count * cardW + (count - 1) * gap) / 2) + cardW / 2;

    ranked.forEach((p, idx) => {
      const cx = startX + idx * (cardW + gap);
      const cy = 90;
      const isWinner = match.winnerPlayerIds.includes(p.playerId);

      const box = this.add.graphics();
      box.fillStyle(isWinner ? 0xfff0f6 : 0xf2fbfb, 0.96);
      box.lineStyle(isWinner ? 3 : 2, isWinner ? 0xff4d8d : 0x67b7c1, 1);
      box.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 20);
      box.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 20);
      this.podiumGroup?.add(box);

      const avatarRadius = count >= 5 ? 38 : 46;
      const avatarNode = renderPhaserAvatar(
        this,
        cx,
        cy - 36,
        p.avatar,
        avatarRadius
      );
      this.podiumGroup?.add(avatarNode);

      if (isWinner) {
        const crown = this.drawGoldCrown(cx, cy - 36 - avatarRadius - 10);
        this.podiumGroup?.add(crown);
        if (!prefersReducedMotion()) {
          this.tweens.add({
            targets: avatarNode,
            y: cy - 44,
            duration: 440,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut",
          });
        }
      }

      const pName = this.add
        .text(cx, cy + 32, `${isWinner ? "👑 " : `#${idx + 1} `}${p.name}`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "19px",
          fontStyle: "700",
          color: "#003b44",
          align: "center",
        })
        .setOrigin(0.5, 0.5);

      // Fit long names cleanly inside narrow 5- or 6-player podium cards!
      const maxNameWidth = cardW - 16;
      if (pName.width > maxNameWidth) {
        const scaled = Math.max(
          12,
          Math.floor((19 * maxNameWidth) / pName.width)
        );
        pName.setFontSize(scaled);
      }

      const pScore = this.add
        .text(cx, cy + 70, `${p.matchScore} pts`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "23px",
          fontStyle: "700",
          color: "#008b99",
        })
        .setOrigin(0.5, 0.5);

      const pSolved = this.add
        .text(cx, cy + 106, `${p.roundsWon}/${match.totalRotations} solved`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "14px",
          fontStyle: "600",
          color: "#2b636b",
        })
        .setOrigin(0.5, 0.5);

      this.podiumGroup?.add([pName, pScore, pSolved]);
    });
  }
}

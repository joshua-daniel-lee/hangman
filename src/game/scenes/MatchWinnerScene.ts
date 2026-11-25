import * as Phaser from "phaser";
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

export class MatchWinnerScene extends Phaser.Scene {
  private podiumGroup?: Phaser.GameObjects.Container;
  private confettiTimer?: Phaser.Time.TimerEvent;

  constructor() {
    super("MatchWinnerScene");
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#e6f8fa");
    addWinterZooBackdrop(this, STAGE_WIDTH, STAGE_HEIGHT, 0.14);
    this.ensureConfettiTextures();

    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.92);
    card.lineStyle(3.5, 0xff4d8d, 1);
    card.fillRoundedRect(54, 34, 1172, 652, 28);
    card.strokeRoundedRect(54, 34, 1172, 652, 28);

    this.podiumGroup = this.add.container(640, 290);

    buildPhaserPillButton(this, {
      x: 454,
      y: 622,
      width: 348,
      height: 58,
      label: "🔄 Play Again (Same Players)",
      variant: "pink",
      fontSize: "20px",
      onClick: () => EventBus.emit("play-again-requested", {}),
    });

    buildPhaserPillButton(this, {
      x: 832,
      y: 622,
      width: 304,
      height: 58,
      label: "← Back to Start Screen",
      variant: "outline",
      fontSize: "20px",
      onClick: () => EventBus.emit("go-home-requested", {}),
    });

    if (!prefersReducedMotion()) {
      this.spawnConfettiWave();
      this.confettiTimer = this.time.addEvent({
        delay: 1800,
        loop: true,
        callback: () => this.spawnConfettiWave(),
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.confettiTimer?.remove(false);
    });

    if (data?.stageState) {
      this.applyStageState(data.stageState);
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
    g.moveTo(x - 22, y + 10);
    g.lineTo(x - 25, y - 11);
    g.lineTo(x - 10, y);
    g.lineTo(x, y - 16);
    g.lineTo(x + 10, y);
    g.lineTo(x + 25, y - 11);
    g.lineTo(x + 22, y + 10);
    g.closePath();
    g.fillPath();
    g.strokePath();
    return g;
  }

  applyStageState(payload: StageStatePayload): void {
    if (!this.podiumGroup || !payload.match) return;
    this.podiumGroup.removeAll(true);

    const match = payload.match;
    const ranked = [...match.participants].sort(
      (a, b) => b.matchScore - a.matchScore || b.roundsWon - a.roundsWon
    );
    const winners = ranked.filter((p) =>
      match.winnerPlayerIds.includes(p.playerId)
    );
    const isTie = winners.length > 1;

    const badge = this.add
      .text(0, -212, "🏆 3-ROTATION WINTER ZOO MATCH COMPLETE!", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "16px",
        fontStyle: "700",
        color: "#b81d58",
      })
      .setOrigin(0.5, 0.5);

    const headline = this.add
      .text(
        0,
        -162,
        isTie
          ? `Shared Crown! ${winners.map((w) => w.name).join(" & ")} Tie for 1st!`
          : `${winners[0]?.name ?? "Champion"} Wins the Match!`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "42px",
          fontStyle: "700",
          color: "#003b44",
          wordWrap: { width: 1060 },
          align: "center",
        }
      )
      .setOrigin(0.5, 0.5);

    const topScoreSub = this.add
      .text(
        0,
        -108,
        `Winning Match Score: ${winners[0]?.matchScore ?? 0} points`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "21px",
          fontStyle: "600",
          color: "#2b636b",
        }
      )
      .setOrigin(0.5, 0.5);

    this.podiumGroup.add([badge, headline, topScoreSub]);

    const count = ranked.length;
    const gap = 16;
    const cardW = Math.min(230, Math.floor((1080 - (count - 1) * gap) / count));
    const cardH = 276;
    const startX = -((count * cardW + (count - 1) * gap) / 2) + cardW / 2;

    ranked.forEach((p, idx) => {
      const cx = startX + idx * (cardW + gap);
      const cy = 92;
      const isWinner = match.winnerPlayerIds.includes(p.playerId);

      const box = this.add.graphics();
      box.fillStyle(isWinner ? 0xfff0f6 : 0xf2fbfb, 0.96);
      box.lineStyle(isWinner ? 3 : 2, isWinner ? 0xff4d8d : 0x67b7c1, 1);
      box.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 20);
      box.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 20);
      this.podiumGroup?.add(box);

      const avatarNode = renderPhaserAvatar(this, cx, cy - 36, p.avatar, 48);
      this.podiumGroup?.add(avatarNode);

      if (isWinner) {
        const crown = this.drawGoldCrown(cx, cy - 94);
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
        .text(cx, cy + 34, `${isWinner ? "👑 " : `#${idx + 1} `}${p.name}`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "20px",
          fontStyle: "700",
          color: "#003b44",
        })
        .setOrigin(0.5, 0.5);

      const pScore = this.add
        .text(cx, cy + 72, `${p.matchScore} pts`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "25px",
          fontStyle: "700",
          color: "#008b99",
        })
        .setOrigin(0.5, 0.5);

      const pSolved = this.add
        .text(cx, cy + 108, `${p.roundsWon}/${match.totalRotations} solved`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "15px",
          fontStyle: "600",
          color: "#2b636b",
        })
        .setOrigin(0.5, 0.5);

      this.podiumGroup?.add([pName, pScore, pSolved]);
    });
  }
}

import * as Phaser from "phaser";
import { EventBus, type StageStatePayload } from "../EventBus";
import {
  addSunlitSkyAndClouds,
  buildPhaserPillButton,
  PHASER_UI_FONT,
  prefersReducedMotion,
  renderPhaserAvatar,
} from "../character/PhaserAvatarRenderer";

export class MatchWinnerScene extends Phaser.Scene {
  private podiumGroup?: Phaser.GameObjects.Container;
  private confettiTimer?: Phaser.Time.TimerEvent;

  constructor() {
    super("MatchWinnerScene");
  }

  create(data?: { stageState?: StageStatePayload }): void {
    this.cameras.main.setBackgroundColor("#ffffff");
    addSunlitSkyAndClouds(this, 840, 525);
    this.ensureConfettiTextures();

    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.94);
    card.lineStyle(3, 0xff4d8d, 1);
    card.fillRoundedRect(32, 28, 776, 468, 24);
    card.strokeRoundedRect(32, 28, 776, 468, 24);

    this.podiumGroup = this.add.container(420, 210);

    buildPhaserPillButton(this, {
      x: 282,
      y: 446,
      width: 268,
      height: 48,
      label: "🔄 Play Again (Same Players)",
      variant: "pink",
      fontSize: "15px",
      onClick: () => EventBus.emit("play-again-requested", {}),
    });

    buildPhaserPillButton(this, {
      x: 566,
      y: 446,
      width: 224,
      height: 48,
      label: "← Back to Start Screen",
      variant: "outline",
      fontSize: "15px",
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
      g1.fillRoundedRect(0, 0, 12, 8, 3);
      g1.generateTexture("winner-pink-confetti", 12, 8);
      g1.destroy();
    }
    if (!this.textures.exists("winner-teal-star")) {
      const g2 = this.make.graphics({ x: 0, y: 0 });
      g2.fillStyle(0x00b4c5, 1);
      g2.fillCircle(6, 6, 6);
      g2.generateTexture("winner-teal-star", 12, 12);
      g2.destroy();
    }
  }

  private spawnConfettiWave(): void {
    for (const [idx, x] of [150, 330, 510, 690].entries()) {
      const key =
        idx % 2 === 0 ? "winner-pink-confetti" : "winner-teal-star";
      const emitter = this.add.particles(x, 42, key, {
        speed: { min: 55, max: 165 },
        angle: { min: 45, max: 135 },
        gravityY: 180,
        scale: { start: 1, end: 0.1 },
        lifespan: 1200,
        emitting: false,
      });
      emitter.explode(12);
      this.time.delayedCall(1300, () => emitter.destroy());
    }
  }

  private drawGoldCrown(x: number, y: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.fillStyle(0xffc857, 1);
    g.lineStyle(2, 0x003b44, 1);
    g.beginPath();
    g.moveTo(x - 16, y + 8);
    g.lineTo(x - 18, y - 8);
    g.lineTo(x - 7, y);
    g.lineTo(x, y - 12);
    g.lineTo(x + 7, y);
    g.lineTo(x + 18, y - 8);
    g.lineTo(x + 16, y + 8);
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
      .text(0, -152, "🏆 3-ROTATION MULTIPLAYER MATCH COMPLETE!", {
        fontFamily: PHASER_UI_FONT,
        fontSize: "13px",
        fontStyle: "700",
        color: "#b81d58",
      })
      .setOrigin(0.5, 0.5);

    const headline = this.add
      .text(
        0,
        -114,
        isTie
          ? `Shared Crown! ${winners.map((w) => w.name).join(" & ")} Tie for 1st!`
          : `${winners[0]?.name ?? "Champion"} Wins the Match!`,
        {
          fontFamily: PHASER_UI_FONT,
          fontSize: "30px",
          fontStyle: "700",
          color: "#003b44",
          wordWrap: { width: 720 },
          align: "center",
        }
      )
      .setOrigin(0.5, 0.5);

    const topScoreSub = this.add
      .text(0, -76, `Winning Match Score: ${winners[0]?.matchScore ?? 0} points`, {
        fontFamily: PHASER_UI_FONT,
        fontSize: "16px",
        fontStyle: "600",
        color: "#2b636b",
      })
      .setOrigin(0.5, 0.5);

    this.podiumGroup.add([badge, headline, topScoreSub]);

    // Podium cards for all participants (2..6)
    const count = ranked.length;
    const cardW = Math.min(168, Math.floor((716 - (count - 1) * 10) / count));
    const cardH = 196;
    const startX = -((count * cardW + (count - 1) * 10) / 2) + cardW / 2;

    ranked.forEach((p, idx) => {
      const cx = startX + idx * (cardW + 10);
      const cy = 58;
      const isWinner = match.winnerPlayerIds.includes(p.playerId);

      const box = this.add.graphics();
      box.fillStyle(isWinner ? 0xfff0f6 : 0xf2fbfb, 1);
      box.lineStyle(isWinner ? 2.5 : 1.5, isWinner ? 0xff4d8d : 0x67b7c1, 1);
      box.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
      box.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
      this.podiumGroup?.add(box);

      const avatarNode = renderPhaserAvatar(this, cx, cy - 28, p.avatar, 28);
      this.podiumGroup?.add(avatarNode);

      if (isWinner) {
        const crown = this.drawGoldCrown(cx, cy - 66);
        this.podiumGroup?.add(crown);
        if (!prefersReducedMotion()) {
          this.tweens.add({
            targets: avatarNode,
            y: cy - 34,
            duration: 420,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut",
          });
        }
      }

      const pName = this.add
        .text(cx, cy + 20, `${isWinner ? "👑 " : `#${idx + 1} `}${p.name}`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "14px",
          fontStyle: "700",
          color: "#003b44",
        })
        .setOrigin(0.5, 0.5);

      const pScore = this.add
        .text(cx, cy + 48, `${p.matchScore} pts`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "18px",
          fontStyle: "700",
          color: "#008b99",
        })
        .setOrigin(0.5, 0.5);

      const pSolved = this.add
        .text(cx, cy + 74, `${p.roundsWon}/${match.totalRotations} solved`, {
          fontFamily: PHASER_UI_FONT,
          fontSize: "12px",
          fontStyle: "600",
          color: "#2b636b",
        })
        .setOrigin(0.5, 0.5);

      this.podiumGroup?.add([pName, pScore, pSolved]);
    });
  }
}

import type { PoolClient } from "pg";
import {
  BADGE_CATALOG,
  CHRISTMAS_BADGE_IDS,
  getBadgeMeta,
  isBadgeId,
  type BadgeId,
  type BadgeMeta,
} from "@/shared/badges";
import { ValidationError } from "@/shared/validation";
import type { Player, PlayerBadgeRecord } from "@/types/domain";
import { DEFAULT_DEV_HOUSEHOLD_ID } from "./auth";
import { getPool } from "./db/pool";
import { getPlayerById, listScoreboard } from "./players";

export class NotFoundError extends ValidationError {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export async function awardBadgesInTransaction(
  client: PoolClient,
  params: {
    userId: string;
    playerId: number;
    badgeIds: readonly BadgeId[];
    roundId?: number | null;
  }
): Promise<BadgeMeta[]> {
  if (params.badgeIds.length === 0) {
    return [];
  }

  const newlyUnlocked = new Set<BadgeId>();
  for (const badgeId of params.badgeIds) {
    const res = await client.query<{ badge_id: string }>(
      `INSERT INTO player_badges (user_id, player_id, badge_id, round_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (player_id, badge_id) DO NOTHING
       RETURNING badge_id`,
      [params.userId, params.playerId, badgeId, params.roundId ?? null]
    );
    if (res.rows.length > 0 && isBadgeId(res.rows[0].badge_id)) {
      newlyUnlocked.add(res.rows[0].badge_id);
    }
  }

  if (newlyUnlocked.size === 0) {
    return [];
  }

  return BADGE_CATALOG.filter((b) => newlyUnlocked.has(b.id));
}

export async function evaluateRoundWinBadgesInTransaction(
  client: PoolClient,
  params: {
    userId: string;
    playerId: number;
    roundId: number;
  }
): Promise<BadgeMeta[]> {
  const playerWinsRes = await client.query<{ wins: number }>(
    `SELECT wins
     FROM players
     WHERE id = $1 AND user_id = $2
     LIMIT 1`,
    [params.playerId, params.userId]
  );

  const currentRoundRes = await client.query<{
    wrong_guesses: number;
    hints_used: number;
    elapsed_seconds: number;
  }>(
    `SELECT wrong_guesses,
            hints_used,
            EXTRACT(EPOCH FROM (finished_at - started_at))::float8 AS elapsed_seconds
     FROM rounds
     WHERE id = $1 AND user_id = $2
     LIMIT 1`,
    [params.roundId, params.userId]
  );

  const aggRes = await client.query<{
    hard_wins: number;
    ocean_wins: number;
    harvest_wins: number;
    animal_wins: number;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE r.difficulty_tier = 3)::int AS hard_wins,
       COUNT(*) FILTER (WHERE LOWER(w.category) = 'ocean')::int AS ocean_wins,
       COUNT(*) FILTER (WHERE LOWER(w.category) IN ('nature', 'food'))::int AS harvest_wins,
       COUNT(*) FILTER (WHERE LOWER(w.category) = 'animals')::int AS animal_wins
     FROM rounds r
     JOIN words w ON w.id = r.word_id
     WHERE r.player_id = $1
       AND r.user_id = $2
       AND r.status = 'won'`,
    [params.playerId, params.userId]
  );

  const recentHistoryRes = await client.query<{ id: number; status: string }>(
    `SELECT id, status
     FROM rounds
     WHERE player_id = $1
       AND user_id = $2
       AND status IN ('won', 'lost')
     ORDER BY finished_at DESC NULLS LAST, id DESC
     LIMIT 3`,
    [params.playerId, params.userId]
  );

  const careerWins = Number(playerWinsRes.rows[0]?.wins ?? 0);
  const eligibleIds: BadgeId[] = [];

  // 1. 12 Days of Christmas (Sequential Career Wins 1..12)
  const unlockedDaysCount = Math.min(CHRISTMAS_BADGE_IDS.length, careerWins);
  for (let i = 0; i < unlockedDaysCount; i++) {
    eligibleIds.push(CHRISTMAS_BADGE_IDS[i]);
  }

  // 2. Single-Round Greek Gods (Athena, Ares, Aphrodite, Hermes)
  const currentRound = currentRoundRes.rows[0];
  if (currentRound) {
    const wrongGuesses = Number(currentRound.wrong_guesses);
    const hintsUsed = Number(currentRound.hints_used);
    const elapsedSeconds = Number(currentRound.elapsed_seconds);

    if (wrongGuesses === 0) {
      eligibleIds.push("god-athena");
    }
    if (wrongGuesses === 5) {
      eligibleIds.push("god-ares");
    }
    if (hintsUsed >= 1) {
      eligibleIds.push("god-aphrodite");
    }
    if (Number.isFinite(elapsedSeconds) && elapsedSeconds <= 30) {
      eligibleIds.push("god-hermes");
    }
  }

  // 3. Cumulative Tier & Category Greek Gods (Zeus, Poseidon, Demeter, Artemis)
  const agg = aggRes.rows[0];
  if (agg) {
    if (Number(agg.hard_wins) >= 3) {
      eligibleIds.push("god-zeus");
    }
    if (Number(agg.ocean_wins) >= 3) {
      eligibleIds.push("god-poseidon");
    }
    if (Number(agg.harvest_wins) >= 3) {
      eligibleIds.push("god-demeter");
    }
    if (Number(agg.animal_wins) >= 3) {
      eligibleIds.push("god-artemis");
    }
  }

  // 4. Streak & Comeback Greek Gods (Apollo, Dionysus)
  const recent = recentHistoryRes.rows;
  if (
    recent.length >= 3 &&
    recent[0]?.status === "won" &&
    recent[1]?.status === "won" &&
    recent[2]?.status === "won"
  ) {
    eligibleIds.push("god-apollo");
  }
  if (
    recent.length >= 2 &&
    recent[0]?.status === "won" &&
    recent[1]?.status === "lost"
  ) {
    eligibleIds.push("god-dionysus");
  }

  return awardBadgesInTransaction(client, {
    userId: params.userId,
    playerId: params.playerId,
    badgeIds: eligibleIds,
    roundId: params.roundId,
  });
}

export async function evaluateMultiplayerWinnerBadgesInTransaction(
  client: PoolClient,
  params: {
    userId: string;
    matchId: number;
  }
): Promise<{
  newlyUnlockedBadges: BadgeMeta[];
  unlockedWinnerPlayerIds: number[];
}> {
  const partRes = await client.query<{
    player_id: number;
    match_score: number;
  }>(
    `SELECT player_id, match_score
     FROM match_players
     WHERE match_id = $1`,
    [params.matchId]
  );

  if (partRes.rows.length === 0) {
    return { newlyUnlockedBadges: [], unlockedWinnerPlayerIds: [] };
  }

  const topScore = Math.max(
    ...partRes.rows.map((r) => Number(r.match_score))
  );
  if (topScore <= 0) {
    return { newlyUnlockedBadges: [], unlockedWinnerPlayerIds: [] };
  }

  const winnerIds = partRes.rows
    .filter((r) => Number(r.match_score) === topScore)
    .map((r) => r.player_id);

  const newlyUnlockedMap = new Map<BadgeId, BadgeMeta>();
  const unlockedWinnerPlayerIds: number[] = [];
  for (const winnerId of winnerIds) {
    const unlocked = await awardBadgesInTransaction(client, {
      userId: params.userId,
      playerId: winnerId,
      badgeIds: ["god-hera"],
    });
    if (unlocked.length > 0) {
      unlockedWinnerPlayerIds.push(winnerId);
    }
    for (const meta of unlocked) {
      newlyUnlockedMap.set(meta.id, meta);
    }
  }

  return {
    newlyUnlockedBadges: Array.from(newlyUnlockedMap.values()),
    unlockedWinnerPlayerIds,
  };
}

export async function listPlayerBadges(
  rawPlayerId: unknown,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{
  player: Player;
  unlockedBadges: PlayerBadgeRecord[];
}> {
  const playerId = Number(rawPlayerId);
  if (!Number.isInteger(playerId) || playerId <= 0) {
    throw new NotFoundError("Player not found.");
  }

  const player = await getPlayerById(playerId, userId);
  if (!player) {
    throw new NotFoundError("Player not found.");
  }

  const pool = getPool();
  const res = await pool.query<{
    badge_id: string;
    round_id: number | null;
    unlocked_at: Date | string;
  }>(
    `SELECT badge_id, round_id, unlocked_at
     FROM player_badges
     WHERE player_id = $1 AND user_id = $2
     ORDER BY id ASC`,
    [playerId, userId]
  );

  const unlockedBadges: PlayerBadgeRecord[] = res.rows
    .filter((r) => isBadgeId(r.badge_id))
    .map((r) => ({
      badgeId: r.badge_id as BadgeId,
      roundId: r.round_id ?? null,
      unlockedAt:
        r.unlocked_at instanceof Date
          ? r.unlocked_at.toISOString()
          : String(r.unlocked_at),
    }));

  return { player, unlockedBadges };
}

export async function setPlayerPinnedBadge(
  rawPlayerId: unknown,
  rawPinnedBadgeId: unknown,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{
  player: Player;
  scoreboard: Player[];
}> {
  const playerId = Number(rawPlayerId);
  if (!Number.isInteger(playerId) || playerId <= 0) {
    throw new NotFoundError("Player not found.");
  }

  const existingPlayer = await getPlayerById(playerId, userId);
  if (!existingPlayer) {
    throw new NotFoundError("Player not found.");
  }

  let nextPin: BadgeId | null = null;
  if (rawPinnedBadgeId !== null && rawPinnedBadgeId !== undefined && rawPinnedBadgeId !== "") {
    if (!isBadgeId(rawPinnedBadgeId)) {
      throw new ValidationError("Unknown Badge selected.");
    }
    nextPin = rawPinnedBadgeId;

    const pool = getPool();
    const earnedCheck = await pool.query<{ id: number }>(
      `SELECT id
       FROM player_badges
       WHERE player_id = $1 AND user_id = $2 AND badge_id = $3
       LIMIT 1`,
      [playerId, userId, nextPin]
    );
    if (earnedCheck.rows.length === 0) {
      const meta = getBadgeMeta(nextPin);
      throw new ValidationError(
        `Unlock "${meta.title}" first before pinning it!`
      );
    }
  }

  const pool = getPool();
  await pool.query(
    `UPDATE players
     SET pinned_badge_id = $1
     WHERE id = $2 AND user_id = $3`,
    [nextPin, playerId, userId]
  );

  const [player, scoreboard] = await Promise.all([
    getPlayerById(playerId, userId),
    listScoreboard(userId),
  ]);

  return { player: player!, scoreboard };
}

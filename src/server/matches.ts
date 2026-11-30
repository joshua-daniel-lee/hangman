import { isAnimalAvatarId, type AnimalAvatarId } from "@/shared/avatars";
import { isBadgeId, type BadgeId, type BadgeMeta } from "@/shared/badges";
import {
  isDifficultyPlan,
  isDifficultyTier,
  resolveTierForPlan,
  rotationToDifficultyTier,
  tierToDifficultyPlan,
} from "@/shared/tiers";
import { ValidationError } from "@/shared/validation";
import type {
  DifficultyPlan,
  DifficultyTier,
  MatchMode,
  MatchParticipantView,
  MatchStatus,
  MatchView,
  Player,
} from "@/types/domain";
import { DEFAULT_DEV_HOUSEHOLD_ID } from "./auth";
import { evaluateMultiplayerWinnerBadgesInTransaction } from "./badges";
import { getPool } from "./db/pool";
import { listScoreboard } from "./players";
import {
  buildRoundView,
  cleanupSupersededRoundsForPlayers,
  fetchGuesses,
  getActiveRoundForPlayer,
  insertActiveRound,
  pickWordForPlayerAndTier,
  type RoundWithWordRow,
} from "./rounds";

export { rotationToDifficultyTier };

const TOTAL_MULTIPLAYER_ROTATIONS = 3;

interface MatchRow {
  id: number;
  mode: MatchMode;
  status: MatchStatus;
  difficulty_plan: string;
  total_rotations: number;
  current_rotation: number;
  current_turn_index: number;
  created_at: Date | string;
  finished_at: Date | string | null;
}

interface ParticipantRow {
  player_id: number;
  name: string;
  avatar: string;
  pinned_badge_id: string | null;
  badge_count: number;
  turn_order: number;
  match_score: number;
  rounds_won: number;
  career_score: number;
}

function computeWinnerIds(
  status: MatchStatus,
  participants: MatchParticipantView[]
): number[] {
  if (status !== "completed" || participants.length === 0) {
    return [];
  }
  const topScore = Math.max(...participants.map((p) => p.matchScore));
  if (topScore <= 0) {
    return [];
  }
  return participants
    .filter((p) => p.matchScore === topScore)
    .map((p) => p.playerId);
}

export async function getLatestActiveMatch(
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<MatchView | null> {
  const pool = getPool();
  const latest = await pool.query<{ id: number }>(
    `SELECT id
     FROM matches
     WHERE user_id = $1 AND status = 'in_progress'
     ORDER BY id DESC
     LIMIT 1`,
    [userId]
  );
  if (latest.rows.length === 0) {
    return null;
  }
  return getMatchById(latest.rows[0].id, userId);
}

export async function getMatchById(
  rawMatchId: unknown,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<MatchView> {
  const matchId = Number(rawMatchId);
  if (!Number.isInteger(matchId) || matchId <= 0) {
    throw new ValidationError("A valid Match ID is required.");
  }

  const pool = getPool();
  const matchRes = await pool.query<MatchRow>(
    `SELECT id, mode, status, difficulty_plan, total_rotations, current_rotation,
            current_turn_index, created_at, finished_at
     FROM matches
     WHERE id = $1 AND user_id = $2
     LIMIT 1`,
    [matchId, userId]
  );

  if (matchRes.rows.length === 0) {
    throw new ValidationError("Match not found.");
  }

  const matchRow = matchRes.rows[0];
  const difficultyPlan: DifficultyPlan = isDifficultyPlan(
    matchRow.difficulty_plan
  )
    ? matchRow.difficulty_plan
    : "escalating";

  const partRes = await pool.query<ParticipantRow>(
    `SELECT mp.player_id, p.name, p.avatar, p.pinned_badge_id,
            (SELECT COUNT(*)::int FROM player_badges pb WHERE pb.player_id = p.id) AS badge_count,
            mp.turn_order, mp.match_score, mp.rounds_won, p.score AS career_score
     FROM match_players mp
     JOIN players p ON p.id = mp.player_id
     WHERE mp.match_id = $1
     ORDER BY mp.turn_order ASC`,
    [matchId]
  );

  const participants: MatchParticipantView[] = partRes.rows.map((r) => {
    const avatar: AnimalAvatarId = isAnimalAvatarId(r.avatar)
      ? r.avatar
      : "panda";
    const pinnedBadgeId: BadgeId | null = isBadgeId(r.pinned_badge_id)
      ? r.pinned_badge_id
      : null;
    return {
      playerId: r.player_id,
      name: r.name,
      avatar,
      pinnedBadgeId,
      badgeCount: Number(r.badge_count ?? 0),
      turnOrder: Number(r.turn_order),
      matchScore: Number(r.match_score),
      roundsWon: Number(r.rounds_won),
      careerScore: Number(r.career_score),
    };
  });

  const safeTurnIndex = Math.min(
    Math.max(0, Number(matchRow.current_turn_index)),
    Math.max(0, participants.length - 1)
  );
  const currentPlayer = participants[safeTurnIndex];

  let activeRound = null;
  if (currentPlayer) {
    const latestRoundRes = await pool.query<RoundWithWordRow>(
      `SELECT r.id, r.player_id, r.word_id, r.match_id, r.rotation_number,
              r.difficulty_tier, r.status, r.wrong_guesses,
              r.consecutive_misses, r.hints_used,
              r.points_earned, r.started_at, r.finished_at,
              w.word, w.category, w.letter_count
       FROM rounds r
       JOIN words w ON w.id = r.word_id
       WHERE r.match_id = $1
         AND r.user_id = $4
         AND r.player_id = $2
         AND r.rotation_number = $3
       ORDER BY r.id DESC
       LIMIT 1`,
      [matchId, currentPlayer.playerId, matchRow.current_rotation, userId]
    );

    if (latestRoundRes.rows.length > 0) {
      const guesses = await fetchGuesses(pool, latestRoundRes.rows[0].id);
      activeRound = buildRoundView(latestRoundRes.rows[0], guesses);
    } else if (matchRow.status === "in_progress") {
      activeRound = await getActiveRoundForPlayer(currentPlayer.playerId, userId);
    }
  }

  const difficultyTier: DifficultyTier =
    activeRound?.difficultyTier ??
    resolveTierForPlan(difficultyPlan, Number(matchRow.current_rotation));

  return {
    id: matchRow.id,
    mode: matchRow.mode,
    status: matchRow.status,
    difficultyPlan,
    totalRotations: Number(matchRow.total_rotations),
    currentRotation: Number(matchRow.current_rotation),
    difficultyTier,
    currentTurnIndex: safeTurnIndex,
    currentPlayer,
    participants,
    winnerPlayerIds: computeWinnerIds(matchRow.status, participants),
    activeRound,
  };
}

export async function createMatch(
  input: {
    mode: unknown;
    playerIds: unknown;
    difficultyPlan?: unknown;
  },
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{ match: MatchView; scoreboard: Player[] }> {
  if (input.mode !== "single" && input.mode !== "multiplayer") {
    throw new ValidationError(
      "Match mode must be either 'single' or 'multiplayer'."
    );
  }
  const mode: MatchMode = input.mode;

  let difficultyPlan: DifficultyPlan;
  if (input.difficultyPlan === undefined || input.difficultyPlan === null) {
    difficultyPlan = mode === "single" ? "tier_1" : "escalating";
  } else if (isDifficultyPlan(input.difficultyPlan)) {
    difficultyPlan = input.difficultyPlan;
  } else {
    throw new ValidationError(
      "Difficulty must be 'tier_1' (Low), 'tier_2' (Medium), 'tier_3' (Hard), or 'escalating'."
    );
  }

  if (!Array.isArray(input.playerIds)) {
    throw new ValidationError("Please select at least one Player.");
  }

  const parsedIds = input.playerIds.map((id) => Number(id));
  if (parsedIds.some((id) => !Number.isInteger(id) || id <= 0)) {
    throw new ValidationError("All selected Players must have valid IDs.");
  }

  const uniqueIds = new Set(parsedIds);
  if (uniqueIds.size !== parsedIds.length) {
    throw new ValidationError(
      "Each Player in a Multiplayer Match must be distinct!"
    );
  }

  if (mode === "single" && parsedIds.length !== 1) {
    throw new ValidationError("Single Player mode requires exactly 1 Player.");
  }

  if (
    mode === "multiplayer" &&
    (parsedIds.length < 2 || parsedIds.length > 6)
  ) {
    throw new ValidationError(
      "Multiplayer mode requires between 2 and 6 Players!"
    );
  }

  const pool = getPool();
  const client = await pool.connect();
  let matchId = 0;
  const openingTier = resolveTierForPlan(difficultyPlan, 1);

  try {
    await client.query("BEGIN");

    const checkPlayers = await client.query<{ id: number }>(
      `SELECT id FROM players WHERE id = ANY($1::int[]) AND user_id = $2`,
      [parsedIds, userId]
    );
    if (checkPlayers.rows.length !== parsedIds.length) {
      throw new ValidationError("One or more selected Players were not found.");
    }

    await client.query(
      `UPDATE matches
       SET status = 'completed',
           finished_at = NOW()
       WHERE user_id = $1 AND status = 'in_progress'`,
      [userId]
    );

    const insertedMatch = await client.query<{ id: number }>(
      `INSERT INTO matches (
         user_id, mode, status, difficulty_plan, total_rotations, current_rotation, current_turn_index
       )
       VALUES ($1, $2, 'in_progress', $3, $4, 1, 0)
       RETURNING id`,
      [userId, mode, difficultyPlan, TOTAL_MULTIPLAYER_ROTATIONS]
    );
    matchId = insertedMatch.rows[0].id;

    for (let idx = 0; idx < parsedIds.length; idx++) {
      await client.query(
        `INSERT INTO match_players (match_id, player_id, turn_order, match_score, rounds_won)
         VALUES ($1, $2, $3, 0, 0)`,
        [matchId, parsedIds[idx], idx]
      );
    }

    const firstPlayerId = parsedIds[0];

    let resumedRoundId: number | undefined;
    if (mode === "single") {
      const existingSoloRound = await client.query<{
        id: number;
        difficulty_tier: number;
      }>(
        `SELECT id, difficulty_tier
         FROM rounds
         WHERE player_id = $1
           AND user_id = $2
           AND status = 'in_progress'
           AND match_id IS NULL
         ORDER BY id DESC
         LIMIT 1`,
        [firstPlayerId, userId]
      );
      if (
        existingSoloRound.rows.length > 0 &&
        (input.difficultyPlan == null ||
          Number(existingSoloRound.rows[0].difficulty_tier) === openingTier)
      ) {
        resumedRoundId = existingSoloRound.rows[0].id;
        await client.query(
          `UPDATE rounds
           SET match_id = $1,
               rotation_number = 1
           WHERE id = $2`,
          [matchId, resumedRoundId]
        );
      }
    }

    await cleanupSupersededRoundsForPlayers(client, parsedIds, resumedRoundId);

    if (resumedRoundId == null) {
      const pickedWord = await pickWordForPlayerAndTier(
        client,
        firstPlayerId,
        openingTier,
        userId
      );
      await insertActiveRound(client, {
        userId,
        playerId: firstPlayerId,
        wordId: pickedWord.id,
        matchId,
        rotationNumber: 1,
        difficultyTier: openingTier,
      });
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const [match, scoreboard] = await Promise.all([
    getMatchById(matchId, userId),
    listScoreboard(userId),
  ]);

  return { match, scoreboard };
}

export async function finishMatch(
  rawMatchId: unknown,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{
  match: MatchView;
  scoreboard: Player[];
  newlyUnlockedBadges: BadgeMeta[];
  unlockedWinnerPlayerIds: number[];
}> {
  const matchId = Number(rawMatchId);
  if (!Number.isInteger(matchId) || matchId <= 0) {
    throw new ValidationError("A valid Match ID is required.");
  }

  const pool = getPool();
  const client = await pool.connect();
  let newlyUnlockedBadges: BadgeMeta[] = [];
  let unlockedWinnerPlayerIds: number[] = [];

  try {
    await client.query("BEGIN");

    const matchRes = await client.query<MatchRow>(
      `SELECT id, mode, status, difficulty_plan, total_rotations, current_rotation,
              current_turn_index, created_at, finished_at
       FROM matches
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [matchId, userId]
    );
    if (matchRes.rows.length === 0) {
      throw new ValidationError("Match not found.");
    }

    const matchRow = matchRes.rows[0];
    if (matchRow.status !== "completed") {
      const openCheck = await client.query<{ id: number }>(
        `SELECT id FROM rounds
         WHERE match_id = $1 AND user_id = $2 AND status = 'in_progress'
         LIMIT 1`,
        [matchId, userId]
      );
      if (openCheck.rows.length > 0) {
        throw new ValidationError(
          "Finish or reveal the current Round before completing the Match!"
        );
      }

      await client.query(
        `UPDATE matches
         SET status = 'completed',
             finished_at = NOW()
         WHERE id = $1 AND user_id = $2`,
        [matchId, userId]
      );

      if (matchRow.mode === "multiplayer") {
        const awardResult = await evaluateMultiplayerWinnerBadgesInTransaction(
          client,
          { userId, matchId }
        );
        newlyUnlockedBadges = awardResult.newlyUnlockedBadges;
        unlockedWinnerPlayerIds = awardResult.unlockedWinnerPlayerIds;
      }
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const [match, scoreboard] = await Promise.all([
    getMatchById(matchId, userId),
    listScoreboard(userId),
  ]);

  return { match, scoreboard, newlyUnlockedBadges, unlockedWinnerPlayerIds };
}

export async function advanceMatchTurn(
  rawMatchId: unknown,
  options?: {
    difficultyTier?: unknown;
  },
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{
  match: MatchView;
  scoreboard: Player[];
  newlyUnlockedBadges: BadgeMeta[];
  unlockedWinnerPlayerIds: number[];
}> {
  const matchId = Number(rawMatchId);
  if (!Number.isInteger(matchId) || matchId <= 0) {
    throw new ValidationError("A valid Match ID is required.");
  }

  let requestedTierOverride: DifficultyTier | undefined;
  if (options?.difficultyTier !== undefined && options?.difficultyTier !== null) {
    const numTier = Number(options.difficultyTier);
    if (!isDifficultyTier(numTier)) {
      throw new ValidationError(
        "Difficulty tier override must be 1 (Low), 2 (Medium), or 3 (Hard)."
      );
    }
    requestedTierOverride = numTier;
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const matchRes = await client.query<MatchRow>(
      `SELECT id, mode, status, difficulty_plan, total_rotations, current_rotation,
              current_turn_index, created_at, finished_at
       FROM matches
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [matchId, userId]
    );

    if (matchRes.rows.length === 0) {
      throw new ValidationError("Match not found.");
    }

    const matchRow = matchRes.rows[0];
    if (matchRow.status === "completed") {
      await client.query("COMMIT");
      const [match, scoreboard] = await Promise.all([
        getMatchById(matchId, userId),
        listScoreboard(userId),
      ]);
      return {
        match,
        scoreboard,
        newlyUnlockedBadges: [],
        unlockedWinnerPlayerIds: [],
      };
    }

    const partRes = await client.query<{ player_id: number; turn_order: number }>(
      `SELECT player_id, turn_order
       FROM match_players
       WHERE match_id = $1
       ORDER BY turn_order ASC`,
      [matchId]
    );

    const playerCount = partRes.rows.length;
    const currentTurn = Number(matchRow.current_turn_index);
    const currentPlayerId = partRes.rows[currentTurn]?.player_id;

    const openCheck = await client.query<{ id: number }>(
      `SELECT id FROM rounds
       WHERE match_id = $1 AND player_id = $2 AND status = 'in_progress'
       LIMIT 1`,
      [matchId, currentPlayerId]
    );
    if (openCheck.rows.length > 0) {
      throw new ValidationError(
        "Finish or reveal the current Round before advancing!"
      );
    }

    let nextTurn = currentTurn + 1;
    let nextRotation = Number(matchRow.current_rotation);

    if (nextTurn >= playerCount) {
      if (
        matchRow.mode === "multiplayer" &&
        nextRotation >= Number(matchRow.total_rotations)
      ) {
        await client.query(
          `UPDATE matches
           SET status = 'completed',
               finished_at = NOW()
           WHERE id = $1 AND user_id = $2`,
          [matchId, userId]
        );
        const { newlyUnlockedBadges, unlockedWinnerPlayerIds } =
          await evaluateMultiplayerWinnerBadgesInTransaction(client, {
            userId,
            matchId,
          });
        await client.query("COMMIT");
        const [match, scoreboard] = await Promise.all([
          getMatchById(matchId, userId),
          listScoreboard(userId),
        ]);
        return {
          match,
          scoreboard,
          newlyUnlockedBadges,
          unlockedWinnerPlayerIds,
        };
      }

      nextTurn = 0;
      nextRotation += 1;
    }

    let nextPlan: DifficultyPlan = isDifficultyPlan(matchRow.difficulty_plan)
      ? matchRow.difficulty_plan
      : "escalating";

    let nextTier: DifficultyTier;
    if (matchRow.mode === "single" && requestedTierOverride) {
      nextPlan = tierToDifficultyPlan(requestedTierOverride);
      nextTier = requestedTierOverride;
    } else {
      nextTier = resolveTierForPlan(nextPlan, nextRotation);
    }

    const nextPlayerId = partRes.rows[nextTurn].player_id;

    await cleanupSupersededRoundsForPlayers(client, [nextPlayerId]);

    const pickedWord = await pickWordForPlayerAndTier(
      client,
      nextPlayerId,
      nextTier,
      userId
    );

    await client.query(
      `UPDATE matches
       SET current_rotation = $1,
           current_turn_index = $2,
           difficulty_plan = $3
       WHERE id = $4 AND user_id = $5`,
      [nextRotation, nextTurn, nextPlan, matchId, userId]
    );

    await insertActiveRound(client, {
      userId,
      playerId: nextPlayerId,
      wordId: pickedWord.id,
      matchId,
      rotationNumber: nextRotation,
      difficultyTier: nextTier,
    });

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  const [match, scoreboard] = await Promise.all([
    getMatchById(matchId, userId),
    listScoreboard(userId),
  ]);

  return {
    match,
    scoreboard,
    newlyUnlockedBadges: [],
    unlockedWinnerPlayerIds: [],
  };
}

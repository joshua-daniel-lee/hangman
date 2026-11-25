import { isAnimalAvatarId, type AnimalAvatarId } from "@/shared/avatars";
import { rotationToDifficultyTier } from "@/shared/tiers";
import { ValidationError } from "@/shared/validation";
import type {
  MatchMode,
  MatchParticipantView,
  MatchStatus,
  MatchView,
  Player,
} from "@/types/domain";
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
  return participants
    .filter((p) => p.matchScore === topScore)
    .map((p) => p.playerId);
}

export async function getLatestActiveMatch(): Promise<MatchView | null> {
  const pool = getPool();
  const latest = await pool.query<{ id: number }>(
    `SELECT id
     FROM matches
     WHERE status = 'in_progress'
     ORDER BY id DESC
     LIMIT 1`
  );
  if (latest.rows.length === 0) {
    return null;
  }
  return getMatchById(latest.rows[0].id);
}

export async function getMatchById(rawMatchId: unknown): Promise<MatchView> {
  const matchId = Number(rawMatchId);
  if (!Number.isInteger(matchId) || matchId <= 0) {
    throw new ValidationError("A valid Match ID is required.");
  }

  const pool = getPool();
  const matchRes = await pool.query<MatchRow>(
    `SELECT id, mode, status, total_rotations, current_rotation,
            current_turn_index, created_at, finished_at
     FROM matches
     WHERE id = $1
     LIMIT 1`,
    [matchId]
  );

  if (matchRes.rows.length === 0) {
    throw new ValidationError("Match not found.");
  }

  const matchRow = matchRes.rows[0];
  const partRes = await pool.query<ParticipantRow>(
    `SELECT mp.player_id, p.name, p.avatar, mp.turn_order,
            mp.match_score, mp.rounds_won, p.score AS career_score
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
    return {
      playerId: r.player_id,
      name: r.name,
      avatar,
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
  const difficultyTier = rotationToDifficultyTier(
    Number(matchRow.current_rotation)
  );

  let activeRound = null;
  if (matchRow.status === "in_progress" && currentPlayer) {
    const latestRoundRes = await pool.query<RoundWithWordRow>(
      `SELECT r.id, r.player_id, r.word_id, r.match_id, r.rotation_number,
              r.difficulty_tier, r.status, r.wrong_guesses,
              r.consecutive_misses, r.hints_used,
              r.points_earned, r.started_at, r.finished_at,
              w.word, w.category, w.letter_count
       FROM rounds r
       JOIN words w ON w.id = r.word_id
       WHERE r.match_id = $1
         AND r.player_id = $2
         AND r.rotation_number = $3
       ORDER BY r.id DESC
       LIMIT 1`,
      [matchId, currentPlayer.playerId, matchRow.current_rotation]
    );

    if (latestRoundRes.rows.length > 0) {
      const guesses = await fetchGuesses(pool, latestRoundRes.rows[0].id);
      activeRound = buildRoundView(latestRoundRes.rows[0], guesses);
    } else {
      activeRound = await getActiveRoundForPlayer(currentPlayer.playerId);
    }
  }

  return {
    id: matchRow.id,
    mode: matchRow.mode,
    status: matchRow.status,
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

export async function createMatch(input: {
  mode: unknown;
  playerIds: unknown;
}): Promise<{ match: MatchView; scoreboard: Player[] }> {
  if (input.mode !== "single" && input.mode !== "multiplayer") {
    throw new ValidationError(
      "Match mode must be either 'single' or 'multiplayer'."
    );
  }
  const mode: MatchMode = input.mode;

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

  try {
    await client.query("BEGIN");

    const checkPlayers = await client.query<{ id: number }>(
      `SELECT id FROM players WHERE id = ANY($1::int[])`,
      [parsedIds]
    );
    if (checkPlayers.rows.length !== parsedIds.length) {
      throw new ValidationError("One or more selected Players were not found.");
    }

    // Close any prior unfinished Matches so GET /api/matches points to this new Match
    await client.query(
      `UPDATE matches
       SET status = 'completed',
           finished_at = NOW()
       WHERE status = 'in_progress'`
    );

    const insertedMatch = await client.query<{ id: number }>(
      `INSERT INTO matches (mode, status, total_rotations, current_rotation, current_turn_index)
       VALUES ($1, 'in_progress', $2, 1, 0)
       RETURNING id`,
      [mode, TOTAL_MULTIPLAYER_ROTATIONS]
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

    // In Single Player, resume an existing standalone in_progress Round if one is open!
    let resumedRoundId: number | undefined;
    if (mode === "single") {
      const existingSoloRound = await client.query<{ id: number }>(
        `SELECT id
         FROM rounds
         WHERE player_id = $1
           AND status = 'in_progress'
           AND match_id IS NULL
         ORDER BY id DESC
         LIMIT 1`,
        [firstPlayerId]
      );
      if (existingSoloRound.rows.length > 0) {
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
        1
      );
      await insertActiveRound(client, {
        playerId: firstPlayerId,
        wordId: pickedWord.id,
        matchId,
        rotationNumber: 1,
        difficultyTier: 1,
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
    getMatchById(matchId),
    listScoreboard(),
  ]);

  return { match, scoreboard };
}

export async function advanceMatchTurn(rawMatchId: unknown): Promise<{
  match: MatchView;
  scoreboard: Player[];
}> {
  const matchId = Number(rawMatchId);
  if (!Number.isInteger(matchId) || matchId <= 0) {
    throw new ValidationError("A valid Match ID is required.");
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const matchRes = await client.query<MatchRow>(
      `SELECT id, mode, status, total_rotations, current_rotation,
              current_turn_index, created_at, finished_at
       FROM matches
       WHERE id = $1
       FOR UPDATE`,
      [matchId]
    );

    if (matchRes.rows.length === 0) {
      throw new ValidationError("Match not found.");
    }

    const matchRow = matchRes.rows[0];
    if (matchRow.status === "completed") {
      await client.query("COMMIT");
      const [match, scoreboard] = await Promise.all([
        getMatchById(matchId),
        listScoreboard(),
      ]);
      return { match, scoreboard };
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
        "Finish or reveal the current Round before advancing to the next turn!"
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
           WHERE id = $1`,
          [matchId]
        );
        await client.query("COMMIT");
        const [match, scoreboard] = await Promise.all([
          getMatchById(matchId),
          listScoreboard(),
        ]);
        return { match, scoreboard };
      }

      nextTurn = 0;
      nextRotation += 1;
    }

    const nextPlayerId = partRes.rows[nextTurn].player_id;
    const nextTier = rotationToDifficultyTier(nextRotation);

    await cleanupSupersededRoundsForPlayers(client, [nextPlayerId]);

    const pickedWord = await pickWordForPlayerAndTier(
      client,
      nextPlayerId,
      nextTier
    );

    await client.query(
      `UPDATE matches
       SET current_rotation = $1,
           current_turn_index = $2
       WHERE id = $3`,
      [nextRotation, nextTurn, matchId]
    );

    await insertActiveRound(client, {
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
    getMatchById(matchId),
    listScoreboard(),
  ]);

  return { match, scoreboard };
}

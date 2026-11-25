import { isAnimalAvatarId, type AnimalAvatarId } from "@/shared/avatars";
import { ValidationError } from "@/shared/validation";
import type {
  DifficultyTier,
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
  fetchGuesses,
  getActiveRoundForPlayer,
  pickWordForPlayerAndTier,
  type RoundWithWordRow,
} from "./rounds";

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

export function rotationToDifficultyTier(rotation: number): DifficultyTier {
  if (rotation <= 1) return 1;
  if (rotation === 2) return 2;
  return 3;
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
    // Load the latest Round created for this Match & turn (may be in_progress or just finished awaiting advance)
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
  totalRotations?: unknown;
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

  const totalRotations =
    input.totalRotations != null ? Number(input.totalRotations) : 3;
  if (!Number.isInteger(totalRotations) || totalRotations < 1 || totalRotations > 10) {
    throw new ValidationError("Total rotations must be between 1 and 10.");
  }

  const pool = getPool();
  const client = await pool.connect();
  let matchId = 0;

  try {
    await client.query("BEGIN");

    // Verify all players exist
    const checkPlayers = await client.query<{ id: number }>(
      `SELECT id FROM players WHERE id = ANY($1::int[])`,
      [parsedIds]
    );
    if (checkPlayers.rows.length !== parsedIds.length) {
      throw new ValidationError("One or more selected Players were not found.");
    }

    // Close any stale unfinished Rounds for participating Players so the new Match starts cleanly
    await client.query(
      `UPDATE rounds
       SET status = 'lost',
           points_earned = 0,
           finished_at = NOW()
       WHERE player_id = ANY($1::int[])
         AND status = 'in_progress'`,
      [parsedIds]
    );

    const insertedMatch = await client.query<{ id: number }>(
      `INSERT INTO matches (mode, status, total_rotations, current_rotation, current_turn_index)
       VALUES ($1, 'in_progress', $2, 1, 0)
       RETURNING id`,
      [mode, totalRotations]
    );
    matchId = insertedMatch.rows[0].id;

    for (let idx = 0; idx < parsedIds.length; idx++) {
      await client.query(
        `INSERT INTO match_players (match_id, player_id, turn_order, match_score, rounds_won)
         VALUES ($1, $2, $3, 0, 0)`,
        [matchId, parsedIds[idx], idx]
      );
    }

    // Create the opening Round (Rotation 1 -> Difficulty Tier 1: 5-6 letters) for Turn 0
    const firstPlayerId = parsedIds[0];
    const pickedWord = await pickWordForPlayerAndTier(client, firstPlayerId, 1);

    await client.query(
      `INSERT INTO rounds (
         player_id, word_id, match_id, rotation_number, difficulty_tier,
         status, wrong_guesses, consecutive_misses, hints_used, points_earned
       )
       VALUES ($1, $2, $3, 1, 1, 'in_progress', 0, 0, 0, 0)`,
      [firstPlayerId, pickedWord.id, matchId]
    );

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

    // Ensure current Player's Round is finished before advancing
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
        // Multiplayer Match finished all rotations!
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

    // Clear any stray in_progress round for nextPlayerId if any
    await client.query(
      `UPDATE rounds
       SET status = 'lost', points_earned = 0, finished_at = NOW()
       WHERE player_id = $1 AND status = 'in_progress'`,
      [nextPlayerId]
    );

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

    await client.query(
      `INSERT INTO rounds (
         player_id, word_id, match_id, rotation_number, difficulty_tier,
         status, wrong_guesses, consecutive_misses, hints_used, points_earned
       )
       VALUES ($1, $2, $3, $4, $5, 'in_progress', 0, 0, 0, 0)`,
      [nextPlayerId, pickedWord.id, matchId, nextRotation, nextTier]
    );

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

import { isAnimalAvatarId, type AnimalAvatarId } from "@/shared/avatars";
import { isBadgeId, type BadgeId } from "@/shared/badges";
import {
  ValidationError,
  validateOptionalAvatar,
  validatePlayerName,
} from "@/shared/validation";
import type { Player, RoundView } from "@/types/domain";
import { DEFAULT_DEV_HOUSEHOLD_ID } from "./auth";
import { getPool } from "./db/pool";
import { getActiveRoundForPlayer } from "./rounds";

export { ValidationError, validatePlayerName };

const SELECT_PLAYER_COLUMNS = `
  SELECT p.id, p.name, p.avatar, p.pinned_badge_id, p.score, p.wins, p.rounds_played, p.created_at,
         (SELECT COUNT(*)::int FROM player_badges pb WHERE pb.player_id = p.id) AS badge_count
  FROM players p
`;

interface PlayerRow {
  id: number;
  name: string;
  avatar: string;
  pinned_badge_id: string | null;
  badge_count: number;
  score: number;
  wins: number;
  rounds_played: number;
  created_at: Date | string;
}

function mapPlayerRow(row: PlayerRow): Player {
  const avatar: AnimalAvatarId = isAnimalAvatarId(row.avatar)
    ? row.avatar
    : "panda";
  const pinnedBadgeId: BadgeId | null = isBadgeId(row.pinned_badge_id)
    ? row.pinned_badge_id
    : null;
  return {
    id: row.id,
    name: row.name,
    avatar,
    pinnedBadgeId,
    badgeCount: Number(row.badge_count ?? 0),
    score: Number(row.score),
    wins: Number(row.wins),
    roundsPlayed: Number(row.rounds_played),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function getPlayerById(
  id: number,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<Player | null> {
  const pool = getPool();
  const res = await pool.query<PlayerRow>(
    `${SELECT_PLAYER_COLUMNS}
     WHERE p.id = $1 AND p.user_id = $2
     LIMIT 1`,
    [id, userId]
  );
  return res.rows.length > 0 ? mapPlayerRow(res.rows[0]) : null;
}

export async function listScoreboard(
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<Player[]> {
  const pool = getPool();
  const result = await pool.query<PlayerRow>(
    `${SELECT_PLAYER_COLUMNS}
     WHERE p.user_id = $1
     ORDER BY p.score DESC, p.wins DESC, p.name ASC`,
    [userId]
  );
  return result.rows.map(mapPlayerRow);
}

export async function selectOrCreatePlayer(
  rawName: unknown,
  rawAvatar?: unknown,
  userId: string = DEFAULT_DEV_HOUSEHOLD_ID
): Promise<{
  player: Player;
  isNewPlayer: boolean;
  activeRound: RoundView | null;
  scoreboard: Player[];
}> {
  const name = validatePlayerName(rawName);
  const requestedAvatar = validateOptionalAvatar(rawAvatar);
  const pool = getPool();

  const existing = await pool.query<PlayerRow>(
    `${SELECT_PLAYER_COLUMNS}
     WHERE p.user_id = $1 AND LOWER(p.name) = LOWER($2)
     LIMIT 1`,
    [userId, name]
  );

  let playerId: number;
  let isNewPlayer = false;

  if (existing.rows.length > 0) {
    playerId = existing.rows[0].id;
    if (requestedAvatar && requestedAvatar !== existing.rows[0].avatar) {
      await pool.query(
        `UPDATE players
         SET avatar = $1
         WHERE id = $2 AND user_id = $3`,
        [requestedAvatar, playerId, userId]
      );
    }
  } else {
    const avatarToSave: AnimalAvatarId = requestedAvatar ?? "panda";
    try {
      const inserted = await pool.query<{ id: number }>(
        `INSERT INTO players (user_id, name, avatar)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [userId, name, avatarToSave]
      );
      playerId = inserted.rows[0].id;
      isNewPlayer = true;
    } catch (err: unknown) {
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === "23505") {
        const retry = await pool.query<{ id: number }>(
          `SELECT id
           FROM players
           WHERE user_id = $1 AND LOWER(name) = LOWER($2)
           LIMIT 1`,
          [userId, name]
        );
        playerId = retry.rows[0].id;
      } else {
        throw err;
      }
    }
  }

  const [player, activeRound, scoreboard] = await Promise.all([
    getPlayerById(playerId, userId),
    getActiveRoundForPlayer(playerId, userId),
    listScoreboard(userId),
  ]);

  return {
    player: player!,
    isNewPlayer,
    activeRound,
    scoreboard,
  };
}

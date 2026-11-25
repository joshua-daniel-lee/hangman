import { isAnimalAvatarId, type AnimalAvatarId } from "@/shared/avatars";
import {
  ValidationError,
  validateOptionalAvatar,
  validatePlayerName,
} from "@/shared/validation";
import type { Player, RoundView } from "@/types/domain";
import { getPool } from "./db/pool";
import { getActiveRoundForPlayer } from "./rounds";

export { ValidationError, validatePlayerName };

interface PlayerRow {
  id: number;
  name: string;
  avatar: string;
  score: number;
  wins: number;
  rounds_played: number;
  created_at: Date | string;
}

function mapPlayerRow(row: PlayerRow): Player {
  const avatar: AnimalAvatarId = isAnimalAvatarId(row.avatar)
    ? row.avatar
    : "panda";
  return {
    id: row.id,
    name: row.name,
    avatar,
    score: Number(row.score),
    wins: Number(row.wins),
    roundsPlayed: Number(row.rounds_played),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function getPlayerById(id: number): Promise<Player | null> {
  const pool = getPool();
  const res = await pool.query<PlayerRow>(
    `SELECT id, name, avatar, score, wins, rounds_played, created_at
     FROM players
     WHERE id = $1
     LIMIT 1`,
    [id]
  );
  return res.rows.length > 0 ? mapPlayerRow(res.rows[0]) : null;
}

export async function listScoreboard(): Promise<Player[]> {
  const pool = getPool();
  const result = await pool.query<PlayerRow>(
    `SELECT id, name, avatar, score, wins, rounds_played, created_at
     FROM players
     ORDER BY score DESC, wins DESC, name ASC`
  );
  return result.rows.map(mapPlayerRow);
}

export async function selectOrCreatePlayer(
  rawName: unknown,
  rawAvatar?: unknown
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
    `SELECT id, name, avatar, score, wins, rounds_played, created_at
     FROM players
     WHERE LOWER(name) = LOWER($1)
     LIMIT 1`,
    [name]
  );

  let player: Player;
  let isNewPlayer = false;

  if (existing.rows.length > 0) {
    if (requestedAvatar && requestedAvatar !== existing.rows[0].avatar) {
      const updated = await pool.query<PlayerRow>(
        `UPDATE players
         SET avatar = $1
         WHERE id = $2
         RETURNING id, name, avatar, score, wins, rounds_played, created_at`,
        [requestedAvatar, existing.rows[0].id]
      );
      player = mapPlayerRow(updated.rows[0]);
    } else {
      player = mapPlayerRow(existing.rows[0]);
    }
  } else {
    const avatarToSave: AnimalAvatarId = requestedAvatar ?? "panda";
    try {
      const inserted = await pool.query<PlayerRow>(
        `INSERT INTO players (name, avatar)
         VALUES ($1, $2)
         RETURNING id, name, avatar, score, wins, rounds_played, created_at`,
        [name, avatarToSave]
      );
      player = mapPlayerRow(inserted.rows[0]);
      isNewPlayer = true;
    } catch (err: unknown) {
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === "23505") {
        const retry = await pool.query<PlayerRow>(
          `SELECT id, name, avatar, score, wins, rounds_played, created_at
           FROM players
           WHERE LOWER(name) = LOWER($1)
           LIMIT 1`,
          [name]
        );
        player = mapPlayerRow(retry.rows[0]);
      } else {
        throw err;
      }
    }
  }

  const [activeRound, scoreboard] = await Promise.all([
    getActiveRoundForPlayer(player.id),
    listScoreboard(),
  ]);

  return {
    player,
    isNewPlayer,
    activeRound,
    scoreboard,
  };
}

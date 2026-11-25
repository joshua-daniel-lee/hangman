import type { PseudocodeRecipeId } from "@/learning/pseudocode-recipes";
import { ValidationError, validatePlayerName } from "@/shared/validation";
import type {
  DatabaseXRayEntry,
  Player,
  RoundView,
  TelemetryEnvelope,
} from "@/types/domain";
import { getPool } from "./db/pool";
import { XRayCollector } from "./db/xray";
import { getActiveRoundForPlayer } from "./rounds";

export { ValidationError, validatePlayerName };

interface PlayerRow {
  id: number;
  name: string;
  score: number;
  wins: number;
  rounds_played: number;
  created_at: Date | string;
}

function mapPlayerRow(row: PlayerRow): Player {
  return {
    id: row.id,
    name: row.name,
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
  xray?: XRayCollector
): Promise<Player | null> {
  const pool = getPool();
  const sql = `SELECT id, name, score, wins, rounds_played, created_at
               FROM players
               WHERE id = $1
               LIMIT 1`;
  const res = xray
    ? await xray.query<PlayerRow>(pool, {
        summary: `Looked up Player #${id} in the players table to get their updated Score and Wins.`,
        tables: ["players"],
        sql,
        params: [id],
      })
    : await pool.query<PlayerRow>(sql, [id]);

  return res.rows.length > 0 ? mapPlayerRow(res.rows[0]) : null;
}

export async function listScoreboard(xray?: XRayCollector): Promise<Player[]> {
  const pool = getPool();
  const sql = `SELECT id, name, score, wins, rounds_played, created_at
               FROM players
               ORDER BY score DESC, wins DESC, name ASC`;
  const result = xray
    ? await xray.query<PlayerRow>(pool, {
        summary:
          "Read all Players from the players table sorted from highest Score to lowest for the family Scoreboard.",
        tables: ["players"],
        sql,
      })
    : await pool.query<PlayerRow>(sql);

  return result.rows.map(mapPlayerRow);
}

export async function getScoreboardWithXRay(): Promise<
  { scoreboard: Player[] } & TelemetryEnvelope
> {
  const xray = new XRayCollector();
  const scoreboard = await listScoreboard(xray);
  const activeRecipeId: PseudocodeRecipeId = "select-or-create-player";
  return {
    scoreboard,
    xrayEntries: xray.getEntries(),
    activeRecipeId,
  };
}

export async function selectOrCreatePlayer(
  rawName: unknown
): Promise<
  {
    player: Player;
    isNewPlayer: boolean;
    activeRound: RoundView | null;
    scoreboard: Player[];
  } & TelemetryEnvelope
> {
  const name = validatePlayerName(rawName);
  const pool = getPool();
  const xray = new XRayCollector();

  const existing = await xray.query<PlayerRow>(pool, {
    summary: `Checked if a Player named "${name}" already exists (ignoring uppercase vs. lowercase).`,
    tables: ["players"],
    sql: `SELECT id, name, score, wins, rounds_played, created_at
          FROM players
          WHERE LOWER(name) = LOWER($1)
          LIMIT 1`,
    params: [name],
  });

  let player: Player;
  let isNewPlayer = false;

  if (existing.rows.length > 0) {
    player = mapPlayerRow(existing.rows[0]);
  } else {
    try {
      const inserted = await xray.query<PlayerRow>(pool, {
        summary: `Added brand-new Player "${name}" to the players table starting at 0 points!`,
        tables: ["players"],
        sql: `INSERT INTO players (name)
              VALUES ($1)
              RETURNING id, name, score, wins, rounds_played, created_at`,
        params: [name],
      });
      player = mapPlayerRow(inserted.rows[0]);
      isNewPlayer = true;
    } catch (err: unknown) {
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === "23505") {
        const retry = await xray.query<PlayerRow>(pool, {
          summary: `Found existing Player "${name}" after concurrent check.`,
          tables: ["players"],
          sql: `SELECT id, name, score, wins, rounds_played, created_at
                FROM players
                WHERE LOWER(name) = LOWER($1)
                LIMIT 1`,
          params: [name],
        });
        player = mapPlayerRow(retry.rows[0]);
      } else {
        throw err;
      }
    }
  }

  const activeRound = await getActiveRoundForPlayer(player.id, xray);
  const scoreboard = await listScoreboard(xray);

  return {
    player,
    isNewPlayer,
    activeRound,
    scoreboard,
    xrayEntries: xray.getEntries(),
    activeRecipeId: "select-or-create-player",
  };
}

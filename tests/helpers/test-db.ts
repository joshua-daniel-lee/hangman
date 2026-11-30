import { Client } from "pg";
import { closePool, getPool } from "@/server/db/pool";
import { initializeDatabase } from "@/server/db/init";

const ADMIN_URL =
  process.env.TEST_ADMIN_DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/postgres";

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/hangman_test";

let createdTestDb = false;

export async function setupTestDatabase(options?: {
  seedWords?: boolean;
}): Promise<void> {
  process.env.DATABASE_URL = TEST_DATABASE_URL;

  if (!createdTestDb) {
    const adminClient = new Client({ connectionString: ADMIN_URL });
    await adminClient.connect();
    try {
      const exists = await adminClient.query(
        "SELECT 1 FROM pg_database WHERE datname = 'hangman_test'"
      );
      if (exists.rowCount === 0) {
        await adminClient.query("CREATE DATABASE hangman_test");
      }
    } finally {
      await adminClient.end();
    }
    createdTestDb = true;
  }

  await initializeDatabase({ seedWords: options?.seedWords ?? false });
}

export async function clearTestTables(options?: {
  seedWords?: boolean;
}): Promise<void> {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  const pool = getPool();
  await pool.query(
    "TRUNCATE TABLE player_badges, guesses, rounds, match_players, matches, words, players RESTART IDENTITY CASCADE"
  );
  if (options?.seedWords) {
    await initializeDatabase({ seedWords: true });
  }
}

export async function teardownTestDatabase(): Promise<void> {
  await closePool();
}

import fs from "node:fs/promises";
import path from "node:path";
import { getPool } from "./pool";
import { seedWordBank } from "./seed";

let readyForUrl: string | null = null;

export async function initializeDatabase(options?: {
  seedWords?: boolean;
}): Promise<void> {
  const currentUrl = process.env.DATABASE_URL ?? "default";
  const pool = getPool();
  const schemaPath = path.join(process.cwd(), "src/server/db/schema.sql");
  const schemaSql = await fs.readFile(schemaPath, "utf8");
  await pool.query(schemaSql);

  if (options?.seedWords !== false) {
    const existing = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM words"
    );
    if (Number(existing.rows[0]?.count ?? 0) === 0) {
      await seedWordBank();
    }
  }

  readyForUrl = currentUrl;
}

export async function ensureDatabaseReady(): Promise<void> {
  const currentUrl = process.env.DATABASE_URL ?? "default";
  if (readyForUrl === currentUrl) {
    return;
  }
  await initializeDatabase({ seedWords: true });
}

export function resetDatabaseReadyCache(): void {
  readyForUrl = null;
}

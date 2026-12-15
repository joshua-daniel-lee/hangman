import fs from "node:fs/promises";
import path from "node:path";
import { getPool } from "./pool";
import { seedWordBank } from "./seed";

export async function initializeDatabase(options?: {
  seedWords?: boolean;
}): Promise<void> {
  const pool = getPool();
  const migrationsDir = path.join(process.cwd(), "supabase/migrations");
  const entries = await fs.readdir(migrationsDir);
  const includeSeed = options?.seedWords !== false;

  const sqlFiles = entries
    .filter((f) => f.endsWith(".sql"))
    .filter((f) => includeSeed || !f.includes("_seed_"))
    .sort((a, b) => a.localeCompare(b));

  for (const file of sqlFiles) {
    const migrationSql = await fs.readFile(
      path.join(migrationsDir, file),
      "utf8"
    );
    await pool.query(migrationSql);
  }

  const ranSeedMigration = sqlFiles.some((f) => f.includes("_seed_"));
  if (includeSeed && !ranSeedMigration) {
    await seedWordBank();
  }
}

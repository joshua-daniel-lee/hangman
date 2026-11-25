import fs from "node:fs/promises";
import path from "node:path";
import { getPool } from "./pool";
import { seedWordBank } from "./seed";

export async function initializeDatabase(options?: {
  seedWords?: boolean;
}): Promise<void> {
  const pool = getPool();
  const schemaPath = path.join(process.cwd(), "src/server/db/schema.sql");
  const schemaSql = await fs.readFile(schemaPath, "utf8");
  await pool.query(schemaSql);

  if (options?.seedWords !== false) {
    await seedWordBank();
  }
}

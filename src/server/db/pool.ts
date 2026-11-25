import { Pool } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __hangmanPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __hangmanPgPoolUrl: string | undefined;
}

const DEFAULT_LOCAL_URL = "postgresql://postgres:postgres@localhost:5432/hangman";

function requiresTls(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString);
    const sslMode = parsed.searchParams.get("sslmode");
    if (sslMode === "disable") return false;
    if (sslMode === "require" || sslMode === "verify-full") return true;
    return (
      parsed.hostname.endsWith(".supabase.co") ||
      parsed.hostname.endsWith(".supabase.com") ||
      parsed.hostname.endsWith(".pooler.supabase.com")
    );
  } catch {
    return false;
  }
}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL ?? DEFAULT_LOCAL_URL;

  if (global.__hangmanPgPool && global.__hangmanPgPoolUrl === connectionString) {
    return global.__hangmanPgPool;
  }

  if (global.__hangmanPgPool && global.__hangmanPgPoolUrl !== connectionString) {
    void global.__hangmanPgPool.end().catch(() => undefined);
  }

  const pool = new Pool({
    connectionString,
    max: 10,
    ssl: requiresTls(connectionString) ? { rejectUnauthorized: false } : false,
  });

  global.__hangmanPgPool = pool;
  global.__hangmanPgPoolUrl = connectionString;
  return pool;
}

export async function closePool(): Promise<void> {
  if (global.__hangmanPgPool) {
    const pool = global.__hangmanPgPool;
    global.__hangmanPgPool = undefined;
    global.__hangmanPgPoolUrl = undefined;
    await pool.end();
  }
}

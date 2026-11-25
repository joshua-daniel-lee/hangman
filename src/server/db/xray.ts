import crypto from "node:crypto";
import type { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import type { DatabaseXRayEntry } from "@/types/domain";

type Queryable = Pick<Pool, "query"> | Pick<PoolClient, "query">;

function formatSql(rawSql: string): string {
  const lines = rawSql
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line, idx, arr) => {
      if (idx === 0 || idx === arr.length - 1) return line.trim().length > 0;
      return true;
    });

  const indents = lines
    .filter((l) => l.trim().length > 0)
    .map((l) => l.match(/^(\s*)/)?.[1].length ?? 0);
  const minIndent = indents.length > 0 ? Math.min(...indents) : 0;

  return lines.map((l) => l.slice(minIndent).trimEnd()).join("\n");
}

function normalizeParam(value: unknown): string | number | boolean | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  return String(value);
}

export class XRayCollector {
  private recorded: DatabaseXRayEntry[] = [];

  async query<R extends QueryResultRow = QueryResultRow>(
    queryable: Queryable,
    options: {
      summary: string;
      tables: string[];
      sql: string;
      params?: unknown[];
    }
  ): Promise<QueryResult<R>> {
    const params = options.params ?? [];
    const result = await queryable.query<R>(options.sql, params);
    this.recorded.push({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      summary: options.summary,
      tables: options.tables,
      sql: formatSql(options.sql),
      params: params.map(normalizeParam),
      rowCount: result.rowCount ?? result.rows.length,
    });
    return result;
  }

  /**
   * Parameterized SQL never embeds secret Word literals. If a query parameter
   * itself equals the active secret Word while a Round is in_progress, mask
   * only that parameter value so table/SQL keywords (e.g. `FROM words` when the
   * secret Word is `WORDS`) are never corrupted or leaked.
   */
  getEntries(options?: { maskSecretWord?: string | null }): DatabaseXRayEntry[] {
    const secret = options?.maskSecretWord?.trim().toUpperCase();
    if (!secret) {
      return [...this.recorded];
    }

    const maskToken = "[SECRET WORD MASKED]";
    return this.recorded.map((entry) => ({
      ...entry,
      params: entry.params.map((p) =>
        typeof p === "string" && p.trim().toUpperCase() === secret
          ? maskToken
          : p
      ),
    }));
  }
}

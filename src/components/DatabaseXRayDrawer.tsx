"use client";

import { useId } from "react";
import type { DatabaseXRayEntry } from "@/types/domain";

const TABLE_BADGE_COLORS: Record<string, string> = {
  players: "var(--accent-pink)",
  words: "var(--accent-purple)",
  rounds: "var(--accent-blue)",
  guesses: "var(--accent-teal)",
};

interface DatabaseXRayDrawerProps {
  entries: DatabaseXRayEntry[];
  pgwebUrl?: string;
  onClear?: () => void;
}

export function DatabaseXRayDrawer({
  entries,
  pgwebUrl,
  onClear,
}: DatabaseXRayDrawerProps) {
  const headingId = useId();

  return (
    <aside className="code-mockup-card" aria-labelledby={headingId}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          marginBlockEnd: "12px",
        }}
      >
        <div>
          <p className="hero-eyebrow" style={{ marginBlockEnd: "2px" }}>
            Live PostgreSQL Feed
          </p>
          <h2
            id={headingId}
            style={{ margin: 0, fontSize: "20px", fontWeight: 500 }}
          >
            Database X-Ray ({entries.length})
          </h2>
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          {pgwebUrl ? (
            <a
              href={pgwebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-pill btn-secondary-on-dark"
            >
              Inspect Tables in pgweb ↗
            </a>
          ) : null}
          {entries.length > 0 && onClear ? (
            <button
              type="button"
              className="btn-pill btn-secondary-on-dark"
              onClick={onClear}
            >
              Clear Log
            </button>
          ) : null}
        </div>
      </div>

      <p
        style={{
          marginTop: 0,
          marginBlockEnd: "16px",
          fontSize: "14px",
          color: "var(--on-dark-muted)",
        }}
      >
        Every click runs real SQL against <code>players</code>, <code>words</code>,{" "}
        <code>rounds</code>, and <code>guesses</code>. Secret Words stay masked while a
        Round is in progress!
      </p>

      {entries.length === 0 ? (
        <p style={{ color: "var(--on-dark-muted)", fontSize: "14px", margin: 0 }}>
          Make a Guess, pick a Player, or add a Word to watch PostgreSQL run!
        </p>
      ) : (
        <ol
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            maxBlockSize: "480px",
            overflowY: "auto",
          }}
        >
          {[...entries].reverse().map((entry) => {
            const captionId = `xray-caption-${entry.id}`;
            return (
              <li
                key={entry.id}
                style={{
                  borderBlockEnd: "1px solid var(--hairline-dark)",
                  paddingBlockEnd: "14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "6px",
                    marginBlockEnd: "6px",
                  }}
                >
                  {entry.tables.map((tbl) => (
                    <span
                      key={tbl}
                      className="category-tag"
                      style={{
                        backgroundColor:
                          TABLE_BADGE_COLORS[tbl] ?? "var(--accent-purple)",
                      }}
                    >
                      {tbl}
                    </span>
                  ))}
                  <span
                    style={{
                      fontSize: "12px",
                      color: "var(--on-dark-muted)",
                    }}
                  >
                    · {entry.rowCount} {entry.rowCount === 1 ? "row" : "rows"}
                  </span>
                </div>

                <figure style={{ margin: 0 }}>
                  <figcaption
                    id={captionId}
                    style={{
                      fontSize: "14px",
                      color: "var(--on-dark)",
                      marginBlockEnd: "8px",
                    }}
                  >
                    {entry.summary}
                  </figcaption>
                  <pre role="region" aria-labelledby={captionId} tabIndex={0}>
                    <code>
                      {entry.sql}
                      {entry.params.length > 0
                        ? `\n-- Parameters: ${JSON.stringify(entry.params)}`
                        : ""}
                    </code>
                  </pre>
                </figure>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}

import { closePool } from "./pool";
import { initializeDatabase } from "./init";

async function main(): Promise<void> {
  try {
    await initializeDatabase({ seedWords: true });
    console.log("Database schema initialized.");
  } finally {
    await closePool();
  }
}

main().catch((err) => {
  console.error("Failed to initialize database:", err);
  process.exit(1);
});

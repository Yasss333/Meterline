import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { neon } from "@neondatabase/serverless";
import { config } from "../config.js";

const here = dirname(fileURLToPath(import.meta.url));
const sqlScript = readFileSync(join(here, "schema.sql"), "utf8");

async function main() {
  if (!config.databaseUrl) {
    console.error("DATABASE_URL is not set. Nothing to migrate.");
    process.exit(1);
  }
  const sql = neon(config.databaseUrl);
  // neon() http driver doesn't support multi-statement; split on semicolons.
  for (const stmt of sqlScript.split(";").map((s) => s.trim()).filter(Boolean)) {
    await sql.query(stmt);
  }
  console.log("Migration complete: reports table ready.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

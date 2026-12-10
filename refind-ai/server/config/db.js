import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

const isHttpUrl =
  typeof connectionString === "string" &&
  (connectionString.startsWith("http://") || connectionString.startsWith("https://"));

const isLocalhost =
  !connectionString ||
  connectionString.includes("localhost") ||
  connectionString.includes("127.0.0.1");

const pool = new Pool({
  connectionString: isHttpUrl ? undefined : connectionString,
  connectionTimeoutMillis: 8000,
  ssl:
    !isLocalhost && process.env.DB_SSL !== "false"
      ? { rejectUnauthorized: false }
      : undefined,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err.message || err.code);
});

export async function initDatabase() {
  if (!connectionString) {
    console.warn("Warning: DATABASE_URL is not set. Database operations will fail until configured.");
    return;
  }
  if (isHttpUrl) {
    console.error(
      "Invalid DATABASE_URL: found an http(s):// URL. Please use your PostgreSQL connection string (postgresql://...) from Supabase Database Settings."
    );
    return;
  }
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const schemaPath = path.resolve(__dirname, "../schema.sql");
  const schemaSql = fs.readFileSync(schemaPath, "utf-8");
  await pool.query(schemaSql);
}

export default pool;


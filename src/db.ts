import pg from "pg";
import { config } from "./config.js";

const pool = new pg.Pool({
  connectionString: config.database.connectionString,
});

export async function loadDocument(id: string): Promise<Uint8Array | null> {
  const result = await pool.query<{ contentBinary: Buffer | null }>(
    `SELECT "contentBinary" FROM "Doc" WHERE id = $1`,
    [id],
  );
  if (!result.rows[0]?.contentBinary) return null;
  return new Uint8Array(result.rows[0].contentBinary);
}

export async function saveDocument(
  id: string,
  data: Uint8Array,
): Promise<void> {
  await pool.query(
    `UPDATE "Doc" SET "contentBinary" = $1, "updatedAt" = NOW() WHERE id = $2`,
    [Buffer.from(data), id],
  );
}

export async function checkDatabase(): Promise<boolean> {
  try {
    await pool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

export { pool };

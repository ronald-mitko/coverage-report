import { executeQuery } from "@/lib/db";

/** Allowed table names for safe dynamic queries. */
const ALLOWED_TABLES = [
  "vw_MCC_Call_Summary_Claude",
  "vw_MCC_Call_Summary_WM",
  "vw_SL_Combined_Claude_Coverage",
  "dim_SynCalendarDates",
  "fact_COVERAGE",
  "vw_Coverage_Distribution_MerchRollup",
] as const;

type AllowedTable = (typeof ALLOWED_TABLES)[number];

/**
 * Returns full column metadata for a given table/view.
 * Run this during setup to confirm all column names and types.
 */
export async function getTableSchema(tableName: AllowedTable) {
  const query = `
    SELECT
      c.COLUMN_NAME,
      c.DATA_TYPE,
      c.CHARACTER_MAXIMUM_LENGTH,
      c.IS_NULLABLE,
      c.COLUMN_DEFAULT
    FROM INFORMATION_SCHEMA.COLUMNS c
    WHERE c.TABLE_SCHEMA = 'dbo'
      AND c.TABLE_NAME = @tableName
    ORDER BY c.ORDINAL_POSITION
  `;
  return executeQuery(query, { tableName });
}

/** Returns all tables and views in the dbo schema. */
export async function listAllTables() {
  const query = `
    SELECT TABLE_NAME, TABLE_TYPE
    FROM INFORMATION_SCHEMA.TABLES
    WHERE TABLE_SCHEMA = 'dbo'
    ORDER BY TABLE_TYPE, TABLE_NAME
  `;
  return executeQuery(query);
}

/**
 * Returns sample rows from a table for inspection.
 * Table name is validated against an allowlist to prevent injection.
 */
export async function sampleRows(tableName: string, count: number = 5) {
  if (!ALLOWED_TABLES.includes(tableName as AllowedTable)) {
    throw new Error(`Table "${tableName}" is not in the allowed list.`);
  }
  const safeCount = Math.min(Math.max(1, Math.floor(count)), 20);
  const query = `SELECT TOP (${safeCount}) * FROM dbo.[${tableName}]`;
  return executeQuery(query);
}

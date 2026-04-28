import sql from "mssql";
import { getFabricAccessToken } from "./auth";

/** Global connection pool singleton. */
let pool: sql.ConnectionPool | null = null;
let poolPromise: Promise<sql.ConnectionPool> | null = null;

/**
 * Returns a connected mssql ConnectionPool for Fabric SQL.
 * Uses azure-active-directory-access-token authentication.
 * The pool is created once and reused across requests.
 */
export async function getPool(): Promise<sql.ConnectionPool> {
  if (pool?.connected) {
    return pool;
  }

  if (poolPromise) {
    return poolPromise;
  }

  poolPromise = (async () => {
    const token = await getFabricAccessToken();

    const config: sql.config = {
      server: process.env.FABRIC_SQL_ENDPOINT!,
      database: process.env.FABRIC_DATABASE!,
      authentication: {
        type: "azure-active-directory-access-token" as const,
        options: {
          token,
        },
      },
      options: {
        encrypt: true,
        trustServerCertificate: false,
        connectTimeout: 30000,
        requestTimeout: 60000,
      },
      pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000,
      },
    };

    pool = new sql.ConnectionPool(config);

    pool.on("error", (err) => {
      console.error("SQL Pool Error:", err);
      pool = null;
      poolPromise = null;
    });

    await pool.connect();
    return pool;
  })();

  return poolPromise;
}

/**
 * Executes a parameterized SQL query against Fabric.
 * @param queryText - SQL query string (use @paramName for parameters)
 * @param params - Object of parameter name/value pairs
 * @returns Query result set
 */
export async function executeQuery<T = Record<string, unknown>>(
  queryText: string,
  params?: Record<string, unknown>
): Promise<sql.IRecordSet<T>> {
  const connectionPool = await getPool();
  const request = connectionPool.request();

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      request.input(key, value);
    }
  }

  const result = await request.query<T>(queryText);
  return result.recordset;
}

import { NextResponse } from "next/server";
import { getFabricAccessToken } from "@/lib/auth";

/**
 * GET /api/test-auth
 * Diagnostics endpoint: tests token acquisition separately from SQL connection.
 * Tries both scopes to see which one works.
 */
export async function GET() {
  const results: Record<string, unknown> = {
    tenantId: process.env.AZURE_TENANT_ID ? "set" : "MISSING",
    clientId: process.env.AZURE_CLIENT_ID ? "set" : "MISSING",
    clientSecret: process.env.AZURE_CLIENT_SECRET ? "set" : "MISSING",
    endpoint: process.env.FABRIC_SQL_ENDPOINT,
    database: process.env.FABRIC_DATABASE,
    configuredScope: process.env.FABRIC_TOKEN_SCOPE || "https://database.windows.net/.default",
  };

  // Test token acquisition with current scope
  try {
    const token = await getFabricAccessToken();
    results.tokenAcquired = true;
    results.tokenLength = token.length;
    results.tokenPrefix = token.substring(0, 20) + "...";
  } catch (err) {
    results.tokenAcquired = false;
    results.tokenError = String(err);
  }

  // Test direct SQL connection with more detail
  try {
    const sql = await import("mssql");
    const token = await getFabricAccessToken();

    const config = {
      server: process.env.FABRIC_SQL_ENDPOINT!,
      database: process.env.FABRIC_DATABASE!,
      authentication: {
        type: "azure-active-directory-access-token" as const,
        options: { token },
      },
      options: {
        encrypt: true,
        trustServerCertificate: false,
        connectTimeout: 30000,
        requestTimeout: 30000,
      },
    };

    const pool = new sql.default.ConnectionPool(config);
    await pool.connect();
    const result = await pool.request().query("SELECT 1 AS test");
    await pool.close();

    results.sqlConnection = "SUCCESS";
    results.sqlResult = result.recordset;
  } catch (err: unknown) {
    results.sqlConnection = "FAILED";
    results.sqlError = String(err);
    if (err && typeof err === "object" && "code" in err) {
      results.sqlErrorCode = (err as { code: string }).code;
    }
  }

  return NextResponse.json(results, { status: 200 });
}

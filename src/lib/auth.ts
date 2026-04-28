import { ClientSecretCredential, AccessToken } from "@azure/identity";

/** Cached credential instance (singleton). */
let credential: ClientSecretCredential | null = null;

/** Cached access token with expiry tracking. */
let cachedToken: AccessToken | null = null;

/**
 * Returns a ClientSecretCredential for Azure AD service principal auth.
 * Uses AZURE_TENANT_ID, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET from env.
 */
function getCredential(): ClientSecretCredential {
  if (!credential) {
    const tenantId = process.env.AZURE_TENANT_ID;
    const clientId = process.env.AZURE_CLIENT_ID;
    const clientSecret = process.env.AZURE_CLIENT_SECRET;

    if (!tenantId || !clientId || !clientSecret) {
      throw new Error(
        "Missing Azure AD environment variables: AZURE_TENANT_ID, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET"
      );
    }

    credential = new ClientSecretCredential(tenantId, clientId, clientSecret);
  }
  return credential;
}

/**
 * Gets an access token for Microsoft Fabric SQL endpoint.
 * Caches the token and refreshes when within 5 minutes of expiry.
 *
 * The scope https://database.windows.net/.default is the standard scope
 * for TDS connections to Azure SQL / Fabric SQL endpoints.
 * If this fails, try https://api.fabric.microsoft.com/.default instead.
 */
export async function getFabricAccessToken(): Promise<string> {
  const SCOPE =
    process.env.FABRIC_TOKEN_SCOPE || "https://database.windows.net/.default";
  const REFRESH_BUFFER_MS = 5 * 60 * 1000; // 5 minutes

  if (
    cachedToken &&
    cachedToken.expiresOnTimestamp > Date.now() + REFRESH_BUFFER_MS
  ) {
    return cachedToken.token;
  }

  const cred = getCredential();
  cachedToken = await cred.getToken(SCOPE);

  if (!cachedToken) {
    throw new Error("Failed to acquire access token for Fabric SQL");
  }

  return cachedToken.token;
}

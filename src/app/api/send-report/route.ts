import { NextRequest, NextResponse } from "next/server";
import { ClientSecretCredential } from "@azure/identity";
import { Client } from "@microsoft/microsoft-graph-client";
import { TokenCredentialAuthenticationProvider } from "@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials";

/**
 * Sends an executive summary email via Microsoft Graph API.
 * Uses the existing Azure AD service principal for authentication.
 */
export async function POST(request: NextRequest) {
  try {
    const { to, subject, htmlBody } = await request.json();

    if (!to || !subject || !htmlBody) {
      return NextResponse.json(
        { error: "Missing required fields: to, subject, htmlBody" },
        { status: 400 }
      );
    }

    const tenantId = process.env.AZURE_TENANT_ID!;
    const clientId = process.env.AZURE_CLIENT_ID!;
    const clientSecret = process.env.AZURE_CLIENT_SECRET!;
    const sender = process.env.EMAIL_SENDER || "corereports@youradv.com";

    const credential = new ClientSecretCredential(tenantId, clientId, clientSecret);
    const authProvider = new TokenCredentialAuthenticationProvider(credential, {
      scopes: ["https://graph.microsoft.com/.default"],
    });

    const graphClient = Client.initWithMiddleware({ authProvider });

    const message = {
      message: {
        subject,
        body: {
          contentType: "HTML",
          content: htmlBody,
        },
        toRecipients: [
          {
            emailAddress: {
              address: to,
            },
          },
        ],
      },
      saveToSentItems: false,
    };

    await graphClient.api(`/users/${sender}/sendMail`).post(message);

    return NextResponse.json({ success: true, message: `Email sent to ${to}` });
  } catch (error: unknown) {
    const err = error as Error & { statusCode?: number; code?: string };
    console.error("Send email error:", err);
    return NextResponse.json(
      {
        error: "Failed to send email",
        detail: err.message || String(error),
        code: err.code,
      },
      { status: err.statusCode || 500 }
    );
  }
}

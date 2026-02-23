import "dotenv/config";

interface EbayTokenResponse {
    access_token: string;
    expires_in: number;
    token_type: string;
}

interface CachedToken {
    access_token: string;
    expires_at: number;
}

let cachedToken: CachedToken | null = null;

export async function getEbayAccessToken(): Promise<string> {
    const now = Date.now();

    // Return cached token if still valid (60s buffer before expiry)
    if (cachedToken && cachedToken.expires_at > now + 60_000) {
        return cachedToken.access_token;
    }

    const clientId = process.env.EBAY_CLIENT_ID;
    const clientSecret = process.env.EBAY_CLIENT_SECRET;
    const environment = process.env.EBAY_ENVIRONMENT ?? "sandbox";

    if (!clientId || !clientSecret) {
        throw new Error("EBAY_CLIENT_ID and EBAY_CLIENT_SECRET must be set");
    }

    const baseUrl =
        environment === "production"
            ? "https://api.ebay.com"
            : "https://api.sandbox.ebay.com";

    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

    const response = await fetch(`${baseUrl}/identity/v1/oauth2/token`, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${credentials}`,
        },
        body: new URLSearchParams({
            grant_type: "client_credentials",
            scope: "https://api.ebay.com/oauth/api_scope",
        }).toString(),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(`eBay auth failed: ${error.error} - ${error.error_description}`);
    }

    const data: EbayTokenResponse = await response.json();

    cachedToken = {
        access_token: data.access_token,
        expires_at: now + data.expires_in * 1000,
    };

    return cachedToken.access_token;
}

export function getEbayBaseUrl(): string {
    const environment = process.env.EBAY_ENVIRONMENT ?? "sandbox";
    return environment === "production"
        ? "https://api.ebay.com"
        : "https://api.sandbox.ebay.com";
}

import { NextRequest, NextResponse } from "next/server";
import { getRepoContext } from "@/lib/data/repository";
import { encryptMcpToken } from "@/lib/swiggy-mcp/crypto";
import type { SwiggyMcpServer } from "@/lib/swiggy-mcp/types";

const SERVER_TOKEN_ENDPOINTS: Record<SwiggyMcpServer, string> = {
  swiggy_food: `${process.env.SWIGGY_MCP_FOOD_URL ?? "https://mcp.swiggy.com/food"}/oauth/token`,
  swiggy_instamart: `${process.env.SWIGGY_MCP_INSTAMART_URL ?? "https://mcp.swiggy.com/im"}/oauth/token`,
  swiggy_dineout: `${process.env.SWIGGY_MCP_DINEOUT_URL ?? "https://mcp.swiggy.com/dineout"}/oauth/token`,
};

export async function GET(req: NextRequest) {
  const { searchParams, origin } = req.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const pkceRaw = req.cookies.get("studbite_swiggy_pkce")?.value;

  if (!code || !state || !pkceRaw) {
    return NextResponse.redirect(`${origin}/admin?mcp=error_missing_state`);
  }

  let pkce: { codeVerifier: string; state: string; server: SwiggyMcpServer };
  try {
    pkce = JSON.parse(pkceRaw);
  } catch {
    return NextResponse.redirect(`${origin}/admin?mcp=error_invalid_cookie`);
  }

  if (pkce.state !== state) {
    return NextResponse.redirect(`${origin}/admin?mcp=error_state_mismatch`);
  }

  const clientId = process.env.SWIGGY_MCP_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(`${origin}/admin?mcp=error_unconfigured`);
  }

  const redirectUri =
    process.env.SWIGGY_MCP_REDIRECT_URI || `${origin}/api/swiggy/callback`;

  try {
    const tokenRes = await fetch(SERVER_TOKEN_ENDPOINTS[pkce.server], {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: pkce.codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/admin?mcp=error_token_exchange`);
    }

    const tokens = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };

    const ctx = await getRepoContext();
    if (ctx.mode === "live" && ctx.supabase && ctx.userId) {
      await ctx.supabase.from("mcp_connections").upsert(
        {
          user_id: ctx.userId,
          provider: pkce.server,
          access_token_encrypted: encryptMcpToken(tokens.access_token),
          refresh_token_encrypted: tokens.refresh_token
            ? encryptMcpToken(tokens.refresh_token)
            : null,
          expires_at: tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000).toISOString()
            : null,
          status: "connected",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,provider" }
      );
    }

    const response = NextResponse.redirect(
      `${origin}/admin?mcp=connected&provider=${pkce.server}`
    );
    response.cookies.delete("studbite_swiggy_pkce");
    return response;
  } catch {
    return NextResponse.redirect(`${origin}/admin?mcp=error_network`);
  }
}

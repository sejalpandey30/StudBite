import { NextRequest, NextResponse } from "next/server";
import { getRepoContext } from "@/lib/data/repository";
import {
  buildSwiggyOAuthAuthorizeUrl,
  generatePkcePair,
} from "@/lib/swiggy-mcp/oauth";
import type { SwiggyMcpServer } from "@/lib/swiggy-mcp/types";

const SERVER_URLS: Record<SwiggyMcpServer, string> = {
  swiggy_food: process.env.SWIGGY_MCP_FOOD_URL ?? "https://mcp.swiggy.com/food",
  swiggy_instamart:
    process.env.SWIGGY_MCP_INSTAMART_URL ?? "https://mcp.swiggy.com/im",
  swiggy_dineout:
    process.env.SWIGGY_MCP_DINEOUT_URL ?? "https://mcp.swiggy.com/dineout",
};

export async function GET(req: NextRequest) {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const server =
    (req.nextUrl.searchParams.get("server") as SwiggyMcpServer | null) ??
    "swiggy_food";
  const clientId = process.env.SWIGGY_MCP_CLIENT_ID;
  const redirectUri =
    process.env.SWIGGY_MCP_REDIRECT_URI ||
    `${req.nextUrl.origin}/api/swiggy/callback`;

  if (!clientId) {
    return NextResponse.json(
      {
        error:
          "SWIGGY_MCP_CLIENT_ID is not configured. Running in simulated prototype mode.",
      },
      { status: 400 }
    );
  }

  const pkce = generatePkcePair();
  const authorizeUrl = buildSwiggyOAuthAuthorizeUrl({
    serverUrl: SERVER_URLS[server],
    clientId,
    redirectUri,
    codeChallenge: pkce.codeChallenge,
    state: pkce.state,
  });

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(
    "studbite_swiggy_pkce",
    JSON.stringify({
      codeVerifier: pkce.codeVerifier,
      state: pkce.state,
      server,
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 600,
      path: "/",
    }
  );
  return response;
}

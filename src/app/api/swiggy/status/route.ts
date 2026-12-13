import { NextRequest, NextResponse } from "next/server";
import { getRepoContext } from "@/lib/data/repository";
import { swiggyMcpAdapter } from "@/lib/swiggy-mcp/adapter";
import { decryptMcpToken } from "@/lib/swiggy-mcp/crypto";
import {
  buildSwiggyOAuthAuthorizeUrl,
  generatePkcePair,
} from "@/lib/swiggy-mcp/oauth";
import type { SwiggyMcpServer } from "@/lib/swiggy-mcp/types";

async function getUserMcpTokens(): Promise<
  Partial<Record<SwiggyMcpServer, string>>
> {
  const ctx = await getRepoContext();
  if (ctx.mode !== "live" || !ctx.supabase || !ctx.userId) return {};

  const { data } = await ctx.supabase
    .from("mcp_connections")
    .select("provider, access_token_encrypted, status")
    .eq("user_id", ctx.userId)
    .eq("status", "connected");

  const tokens: Partial<Record<SwiggyMcpServer, string>> = {};
  for (const row of data ?? []) {
    if (row.access_token_encrypted) {
      const decrypted = decryptMcpToken(row.access_token_encrypted);
      if (decrypted) {
        tokens[row.provider as SwiggyMcpServer] = decrypted;
      }
    }
  }
  return tokens;
}

export async function GET() {
  const tokens = await getUserMcpTokens();
  return NextResponse.json({
    servers: swiggyMcpAdapter.getConnectionStates(tokens),
    oauthReady: Boolean(process.env.SWIGGY_MCP_CLIENT_ID),
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    server?: "swiggy_food" | "swiggy_instamart";
    query?: string;
    items?: { name: string; quantity: number; unitPrice: number }[];
  };

  const tokens = await getUserMcpTokens();

  if (body.action === "prepare_cart" && body.server) {
    const result = await swiggyMcpAdapter.prepareIndependentCartEstimate({
      server: body.server,
      items: body.items ?? [],
    });
    return NextResponse.json(result);
  }

  if (body.action === "search_restaurants") {
    const result = await swiggyMcpAdapter.searchRestaurants({
      query: body.query ?? "",
      accessToken: tokens.swiggy_food,
    });
    return NextResponse.json(result);
  }

  if (body.action === "oauth_preview") {
    const pkce = generatePkcePair();
    const clientId = process.env.SWIGGY_MCP_CLIENT_ID || "demo-client-id";
    const redirectUri =
      process.env.SWIGGY_MCP_REDIRECT_URI ||
      `${req.nextUrl.origin}/api/swiggy/callback`;
    const authorizeUrl = buildSwiggyOAuthAuthorizeUrl({
      serverUrl: process.env.SWIGGY_MCP_FOOD_URL ?? "https://mcp.swiggy.com/food",
      clientId,
      redirectUri,
      codeChallenge: pkce.codeChallenge,
      state: pkce.state,
    });
    return NextResponse.json({
      authorizeUrl,
      codeChallengeMethod: "S256",
      liveConfigured: Boolean(process.env.SWIGGY_MCP_CLIENT_ID),
      connectUrl: "/api/swiggy/connect?server=swiggy_food",
    });
  }

  return NextResponse.json({ error: "Unsupported MCP action" }, { status: 400 });
}

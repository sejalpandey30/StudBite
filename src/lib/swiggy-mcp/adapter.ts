import { getDemoDb } from "@/lib/data/demo-store";
import type { InstamartProduct, MenuItem, Restaurant } from "@/types";
import type {
  SwiggyMcpConnectionState,
  SwiggyMcpServer,
  SwiggyMcpToolCallResult,
} from "./types";

/**
 * Backend-only Swiggy MCP Adapter.
 * Coordinates Streamable HTTP JSON-RPC calls when OAuth tokens are present,
 * and falls back cleanly to explicitly-tagged simulated prototype data when unconnected.
 */
export class SwiggyMcpAdapter {
  private readonly foodUrl =
    process.env.SWIGGY_MCP_FOOD_URL ?? "https://mcp.swiggy.com/food";
  private readonly instamartUrl =
    process.env.SWIGGY_MCP_INSTAMART_URL ?? "https://mcp.swiggy.com/im";
  private readonly dineoutUrl =
    process.env.SWIGGY_MCP_DINEOUT_URL ?? "https://mcp.swiggy.com/dineout";

  getConnectionStates(
    accessTokens?: Partial<Record<SwiggyMcpServer, string>>
  ): SwiggyMcpConnectionState[] {
    const hasClient = Boolean(process.env.SWIGGY_MCP_CLIENT_ID);
    const makeState = (
      server: SwiggyMcpServer,
      endpointUrl: string
    ): SwiggyMcpConnectionState => {
      const connected = Boolean(hasClient && accessTokens?.[server]);
      return {
        server,
        connected,
        endpointUrl,
        authFlow: "oauth2_pkce",
        mode: connected ? "live_mcp" : "simulated_prototype",
        note: connected
          ? "Live OAuth 2.1 PKCE MCP session active"
          : "Prototype simulation active — connect Swiggy OAuth 2.1 PKCE for live MCP calls",
      };
    };

    return [
      makeState("swiggy_food", this.foodUrl),
      makeState("swiggy_instamart", this.instamartUrl),
      makeState("swiggy_dineout", this.dineoutUrl),
    ];
  }

  private async invokeStreamableHttpTool<T>(
    serverUrl: string,
    accessToken: string,
    toolName: string,
    args: Record<string, unknown>
  ): Promise<T | null> {
    try {
      const response = await fetch(serverUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: `studbite-${Date.now()}`,
          method: "tools/call",
          params: { name: toolName, arguments: args },
        }),
      });
      if (!response.ok) return null;
      const payload = (await response.json()) as { result?: T };
      return payload.result ?? null;
    } catch {
      return null;
    }
  }

  async searchRestaurants(params: {
    query: string;
    accessToken?: string;
  }): Promise<SwiggyMcpToolCallResult<Restaurant[]>> {
    if (params.accessToken) {
      const live = await this.invokeStreamableHttpTool<Restaurant[]>(
        this.foodUrl,
        params.accessToken,
        "search_restaurants",
        { query: params.query }
      );
      if (live) {
        return {
          ok: true,
          toolName: "search_restaurants",
          server: "swiggy_food",
          dataSource: "live_mcp",
          data: live,
          disclaimer: "Live Swiggy Food MCP response.",
        };
      }
    }

    const q = params.query.trim().toLowerCase();
    const restaurants = getDemoDb().restaurants.filter(
      (r) =>
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.cuisineTags.some((t) => t.includes(q))
    );

    return {
      ok: true,
      toolName: "search_restaurants",
      server: "swiggy_food",
      dataSource: "simulated_prototype",
      data: restaurants,
      disclaimer:
        "Illustrative prototype catalog data, not a live Swiggy offer.",
    };
  }

  async getRestaurantMenu(params: {
    restaurantId: string;
    accessToken?: string;
  }): Promise<SwiggyMcpToolCallResult<MenuItem[]>> {
    if (params.accessToken) {
      const live = await this.invokeStreamableHttpTool<MenuItem[]>(
        this.foodUrl,
        params.accessToken,
        "get_restaurant_menu",
        { restaurantId: params.restaurantId }
      );
      if (live) {
        return {
          ok: true,
          toolName: "get_restaurant_menu",
          server: "swiggy_food",
          dataSource: "live_mcp",
          data: live,
          disclaimer: "Live Swiggy Food MCP menu.",
        };
      }
    }

    const items = getDemoDb().menuItems.filter(
      (m) => m.restaurantId === params.restaurantId
    );
    return {
      ok: true,
      toolName: "get_restaurant_menu",
      server: "swiggy_food",
      dataSource: "simulated_prototype",
      data: items,
      disclaimer:
        "Illustrative prototype menu data, not a live Swiggy offer.",
    };
  }

  async searchInstamartProducts(params: {
    query: string;
    accessToken?: string;
  }): Promise<SwiggyMcpToolCallResult<InstamartProduct[]>> {
    if (params.accessToken) {
      const live = await this.invokeStreamableHttpTool<InstamartProduct[]>(
        this.instamartUrl,
        params.accessToken,
        "search_products",
        { query: params.query }
      );
      if (live) {
        return {
          ok: true,
          toolName: "search_products",
          server: "swiggy_instamart",
          dataSource: "live_mcp",
          data: live,
          disclaimer: "Live Swiggy Instamart MCP catalog.",
        };
      }
    }

    const q = params.query.trim().toLowerCase();
    const products = getDemoDb().instamartCatalog.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
    return {
      ok: true,
      toolName: "search_products",
      server: "swiggy_instamart",
      dataSource: "simulated_prototype",
      data: products,
      disclaimer:
        "Illustrative Instamart prototype catalog; Food and Instamart carts remain separate.",
    };
  }

  async prepareIndependentCartEstimate(params: {
    server: "swiggy_food" | "swiggy_instamart";
    items: { name: string; quantity: number; unitPrice: number }[];
  }): Promise<
    SwiggyMcpToolCallResult<{
      cartId: string;
      subtotal: number;
      estimatedFees: number;
      total: number;
      checkoutNotice: string;
    }>
  > {
    const subtotal = params.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    );
    const estimatedFees =
      params.server === "swiggy_food" ? 39 : 25;

    return {
      ok: true,
      toolName:
        params.server === "swiggy_food" ? "update_food_cart" : "update_cart",
      server: params.server,
      dataSource: "simulated_prototype",
      data: {
        cartId: `${params.server}-sim-${Date.now()}`,
        subtotal,
        estimatedFees,
        total: subtotal + estimatedFees,
        checkoutNotice:
          params.server === "swiggy_food"
            ? "Individual Swiggy Food cart prepared. Student pays independently."
            : "Separate Swiggy Instamart cart prepared (cannot merge with Food cart).",
      },
      disclaimer:
        "Simulated cart session. Live checkout requires user-authorized Swiggy MCP OAuth.",
    };
  }
}

export const swiggyMcpAdapter = new SwiggyMcpAdapter();

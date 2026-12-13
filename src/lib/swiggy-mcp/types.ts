import type { IntegrationSource } from "@/types";

export type SwiggyMcpServer = "swiggy_food" | "swiggy_instamart" | "swiggy_dineout";

export interface SwiggyMcpConnectionState {
  server: SwiggyMcpServer;
  connected: boolean;
  endpointUrl: string;
  authFlow: "oauth2_pkce";
  mode: IntegrationSource;
  note: string;
}

export interface SwiggyMcpToolCallResult<T> {
  ok: boolean;
  toolName: string;
  server: SwiggyMcpServer;
  dataSource: IntegrationSource;
  data: T;
  disclaimer: string;
}

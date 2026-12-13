export interface AppEnvironmentStatus {
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  swiggyMcpConfigured: boolean;
  mode: "live" | "demo";
}

export function getEnvStatus(): AppEnvironmentStatus {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const swiggyMcpConfigured = Boolean(process.env.SWIGGY_MCP_CLIENT_ID);

  return {
    supabaseConfigured,
    geminiConfigured,
    swiggyMcpConfigured,
    mode: supabaseConfigured ? "live" : "demo",
  };
}

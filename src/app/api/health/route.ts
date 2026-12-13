import { NextResponse } from "next/server";
import { getEnvStatus } from "@/lib/env";
import { swiggyMcpAdapter } from "@/lib/swiggy-mcp/adapter";

export async function GET() {
  return NextResponse.json({
    ok: true,
    env: getEnvStatus(),
    swiggyMcp: swiggyMcpAdapter.getConnectionStates(),
    timestamp: new Date().toISOString(),
  });
}

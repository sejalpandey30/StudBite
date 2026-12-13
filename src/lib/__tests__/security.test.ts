import { describe, expect, it } from "vitest";
import { checkRateLimit } from "../security/rate-limit";
import { decryptMcpToken, encryptMcpToken } from "../swiggy-mcp/crypto";

describe("Production Security & MCP Token Vault", () => {
  it("encrypts and decrypts Swiggy MCP tokens with AES-256-GCM", () => {
    const raw = "swiggy_mcp_access_token_sample_12345";
    const encrypted = encryptMcpToken(raw);
    expect(encrypted).not.toBe(raw);
    expect(encrypted.split(".")).toHaveLength(3);
    expect(decryptMcpToken(encrypted)).toBe(raw);
    expect(decryptMcpToken("tampered.token.value")).toBeNull();
  });

  it("enforces sliding-window rate limits per key", () => {
    const key = `test-key-${Date.now()}`;
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed).toBe(true);
    const blocked = checkRateLimit({ key, limit: 2, windowMs: 60_000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });
});

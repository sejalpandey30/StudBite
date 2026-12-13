import crypto from "node:crypto";

function getEncryptionKey(): Buffer {
  const secret =
    process.env.MCP_TOKEN_ENCRYPTION_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "studbite-local-dev-mcp-vault-key";
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptMcpToken(plainText: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptMcpToken(cipherText: string): string | null {
  try {
    const [ivStr, tagStr, dataStr] = cipherText.split(".");
    if (!ivStr || !tagStr || !dataStr) return null;
    const iv = Buffer.from(ivStr, "base64url");
    const tag = Buffer.from(tagStr, "base64url");
    const data = Buffer.from(dataStr, "base64url");
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getEncryptionKey(),
      iv
    );
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString(
      "utf8"
    );
  } catch {
    return null;
  }
}

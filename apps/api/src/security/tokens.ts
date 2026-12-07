import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { env } from "../config/env.js";

const scrypt = promisify(scryptCallback);
const b64 = (value: string | Buffer) => Buffer.from(value).toString("base64url");
function decodeCanonicalBase64Url(value: string): Buffer | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const decoded = Buffer.from(value, "base64url");
  return decoded.toString("base64url") === value ? decoded : null;
}

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  const salt = randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64) as Buffer;
  return { salt, hash: derived.toString("hex") };
}
export async function verifyPassword(password: string, salt: string, expected: string): Promise<boolean> {
  const actual = await scrypt(password, salt, 64) as Buffer;
  const wanted = Buffer.from(expected, "hex");
  return wanted.length === actual.length && timingSafeEqual(actual, wanted);
}
export function createAccessToken(userId: string, sessionId: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64(JSON.stringify({ sub: userId, sid: sessionId, iat: now, exp: now + env.ACCESS_TOKEN_TTL_SECONDS }));
  const content = `${header}.${payload}`;
  return `${content}.${createHmac("sha256", env.JWT_SECRET).update(content).digest("base64url")}`;
}
export function verifyAccessToken(token: string): { userId: string; sessionId: string } | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    if (!header || !payload || !signature) return null;
    const decodedHeader = decodeCanonicalBase64Url(header);
    const decodedPayload = decodeCanonicalBase64Url(payload);
    const actual = decodeCanonicalBase64Url(signature);
    if (!decodedHeader || !decodedPayload || !actual) return null;
    const headerValue = JSON.parse(decodedHeader.toString()) as { alg?: string; typ?: string };
    if (headerValue.alg !== "HS256" || headerValue.typ !== "JWT") return null;
    const content = `${header}.${payload}`;
    const expected = createHmac("sha256", env.JWT_SECRET).update(content).digest();
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const decoded = JSON.parse(decodedPayload.toString()) as { sub?: string; sid?: string; exp?: number };
    if (typeof decoded.sub !== "string" || !decoded.sub || typeof decoded.sid !== "string" || !decoded.sid) return null;
    if (typeof decoded.exp !== "number" || !Number.isFinite(decoded.exp) || decoded.exp <= Math.floor(Date.now() / 1000)) return null;
    return { userId: decoded.sub, sessionId: decoded.sid };
  } catch { return null; }
}
export function newRefreshToken(): string { return randomBytes(48).toString("base64url"); }
export function digestToken(token: string): string { return createHash("sha256").update(token).digest("hex"); }

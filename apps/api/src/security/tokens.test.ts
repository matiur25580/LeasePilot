import { describe, expect, it } from "vitest";
import { createAccessToken, digestToken, hashPassword, newRefreshToken, verifyAccessToken, verifyPassword } from "./tokens.js";

describe("identity security primitives", () => {
  it("hashes and verifies passwords using a per-password salt", async () => {
    const first = await hashPassword("correct horse battery staple");
    const second = await hashPassword("correct horse battery staple");
    expect(first.salt).not.toBe(second.salt);
    expect(await verifyPassword("correct horse battery staple", first.salt, first.hash)).toBe(true);
    expect(await verifyPassword("wrong password", first.salt, first.hash)).toBe(false);
  });
  it("signs short-lived access tokens and rejects tampering", () => {
    const token = createAccessToken("user-1", "session-1");
    expect(verifyAccessToken(token)).toEqual({ userId: "user-1", sessionId: "session-1" });
    expect(verifyAccessToken(`${token.slice(0, -1)}x`)).toBeNull();
    expect(verifyAccessToken(`${token}.extra`)).toBeNull();
  });
  it("generates opaque refresh tokens and stores only their digest", () => {
    const token = newRefreshToken();
    expect(token.length).toBeGreaterThan(40);
    expect(digestToken(token)).not.toBe(token);
    expect(digestToken(token)).toBe(digestToken(token));
  });
});

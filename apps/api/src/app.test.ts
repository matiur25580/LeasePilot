import { describe, expect, it } from "vitest";
import { app } from "./app.js";

describe("health endpoint", () => {
  it("returns service health without requiring a database connection", async () => {
    const server = app.listen(0);
    try {
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("Test server did not bind");
      const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/health`);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ status: "ok", service: "leasepilot-api" });
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });
});

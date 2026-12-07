import { describe, expect, it } from "vitest";
import { app, validationErrorBody } from "./app.js";
import { z, ZodError } from "zod";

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

describe("API validation error contract", () => {
  it("maps Zod validation failures to a stable 422 response body", () => {
    let error: ZodError | undefined;
    try {
      z.object({ name: z.string().min(2) }).parse({ name: 7 });
    } catch (caught) {
      if (caught instanceof ZodError) error = caught;
    }
    expect(error).toBeInstanceOf(ZodError);
    expect(validationErrorBody(error!)).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed.",
        issues: [{ path: ["name"] }]
      }
    });
  });
});

import { describe, expect, it } from "vitest";
import { app } from "./app.js";

async function request(path: string, method = "GET", body?: unknown, authorization?: string) {
  const server = app.listen(0);
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Test server did not bind");
    return await fetch(`http://127.0.0.1:${address.port}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(authorization ? { Authorization: authorization } : {})
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

describe("protected API authentication contract", () => {
  const org = "507f1f77bcf86cd799439011";
  const user = "507f1f77bcf86cd799439012";
  const lease = "507f1f77bcf86cd799439013";
  const reminder = "507f1f77bcf86cd799439014";

  it("rejects unauthenticated requests across all protected route families and methods", async () => {
    const cases: Array<Promise<Response>> = [
      request("/api/v1/auth/me"),
      request("/api/v1/auth/logout-all", "POST"),
      request("/api/v1/auth/organizations", "POST", { name: "Example organization" }),
      request(`/api/v1/auth/organizations/${org}/members`),
      request(`/api/v1/auth/organizations/${org}/members/${user}/role`, "PATCH", { role: "viewer" }),
      request(`/api/v1/organizations/${org}/properties`),
      request(`/api/v1/organizations/${org}/properties`, "POST", {}),
      request(`/api/v1/organizations/${org}/counterparties`),
      request(`/api/v1/organizations/${org}/counterparties`, "POST", {}),
      request(`/api/v1/organizations/${org}/leases`),
      request(`/api/v1/organizations/${org}/leases`, "POST", {}),
      request(`/api/v1/organizations/${org}/leases/${lease}`, "PATCH", { status: "active" }),
      request(`/api/v1/organizations/${org}/portfolio/summary`),
      request(`/api/v1/organizations/${org}/reminders`),
      request(`/api/v1/organizations/${org}/reminders`, "POST", {}),
      request(`/api/v1/organizations/${org}/reminders/${reminder}`, "PATCH", { status: "completed" })
    ];
    const responses = await Promise.all(cases);
    for (const response of responses) {
      expect(response.status).toBe(401);
      expect((await response.json()).error.code).toBe("UNAUTHENTICATED");
    }
  });

  it("rejects malformed bearer credentials before accessing tenant resources", async () => {
    const response = await request(
      `/api/v1/organizations/${org}/leases`,
      "GET",
      undefined,
      "Bearer definitely-not-a-valid-token"
    );
    expect(response.status).toBe(401);
  });

  it("keeps the health endpoint public and independent of database connectivity", async () => {
    const response = await request("/api/v1/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok", service: "leasepilot-api" });
  });

  it("returns a stable not-found contract for paths outside the API routers", async () => {
    const response = await request("/unknown-route");
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: "NOT_FOUND" } });
  });

  it("does not expose the Express fingerprint header", async () => {
    const response = await request("/api/v1/health");
    expect(response.headers.get("x-powered-by")).toBeNull();
  });
});

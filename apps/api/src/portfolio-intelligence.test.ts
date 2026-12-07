import { describe, expect, it } from "vitest";
import { app } from "./app.js";

async function request(path: string, method = "GET", body?: unknown) {
  const server = app.listen(0);
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Test server did not bind");
    return await fetch("http://127.0.0.1:" + address.port + path, {
      method, headers: { "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

describe("portfolio intelligence access boundaries", () => {
  const org = "507f1f77bcf86cd799439011";
  it("requires authentication for portfolio summaries", async () => {
    const response = await request("/api/v1/organizations/" + org + "/portfolio/summary");
    expect(response.status).toBe(401);
  });
  it("requires authentication for reminder listing", async () => {
    const response = await request("/api/v1/organizations/" + org + "/reminders");
    expect(response.status).toBe(401);
  });
  it("requires authentication before reminder creation", async () => {
    const response = await request("/api/v1/organizations/" + org + "/reminders", "POST", { title: "Review renewal", dueAt: new Date().toISOString() });
    expect(response.status).toBe(401);
  });
});


import { optimisticTenantUpdateFilter } from "./optimistic-update.js";

describe("reminder optimistic concurrency guard", () => {
  it("uses the tenant and previously observed update timestamp", () => {
    const observedUpdatedAt = new Date("2026-12-07T11:00:00.000Z");
    expect(optimisticTenantUpdateFilter("reminder-1", "tenant-2", observedUpdatedAt)).toEqual({
      _id: "reminder-1",
      organizationId: "tenant-2",
      updatedAt: observedUpdatedAt
    });
  });
});

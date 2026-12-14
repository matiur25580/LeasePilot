import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { app } from "./app.js";
import { User, Organization, Membership, Session } from "./models/index.js";
import { Property } from "./models/Property.js";
import { Counterparty } from "./models/Counterparty.js";
import { Lease } from "./models/Lease.js";
import { AuditEvent } from "./models/AuditEvent.js";
import { createAccessToken } from "./security/tokens.js";

const configuredUri = process.env.MONGODB_URI;
const mongoUri = configuredUri?.replace(/\/[^/?]+(?=\?|$)/, "/leasepilot_lease_atomicity_test");
const integration = mongoUri ? describe : describe.skip;

integration("lease workflow and audit atomicity", () => {
  let organizationId: string;
  let userId: string;
  let accessToken: string;
  let propertyId: string;
  let counterpartyId: string;

  const auth = () => ({ Authorization: `Bearer ${accessToken}` });

  beforeAll(async () => {
    await mongoose.connect(mongoUri!);
  });

  beforeEach(async () => {
    vi.restoreAllMocks();
    await mongoose.connection.dropDatabase();
    await Promise.all(mongoose.modelNames().map(name => mongoose.model(name).createIndexes()));

    const user = await User.create({
      email: "lease-operator@example.test",
      name: "Lease Operator",
      passwordHash: "synthetic-hash",
      passwordSalt: "synthetic-salt"
    });
    userId = String(user._id);
    const organization = await Organization.create({
      name: "Lease Workspace",
      slug: "lease-workspace",
      createdBy: user._id
    });
    organizationId = String(organization._id);
    await Membership.create({ organizationId: organization._id, userId: user._id, role: "owner", status: "active" });
    const session = await Session.create({
      userId: user._id,
      refreshTokenHash: "test-refresh-token-digest",
      expiresAt: new Date(Date.now() + 60 * 60_000),
      revokedAt: null
    });
    accessToken = createAccessToken(userId, String(session._id));

    const property = await Property.create({
      organizationId: organization._id,
      propertyCode: "PROP-001",
      name: "Example Office",
      propertyType: "office",
      address: { line1: "1 Main Street", city: "Kolkata", countryCode: "IN" },
      status: "active",
      createdBy: user._id,
      updatedBy: user._id
    });
    propertyId = String(property._id);
    const counterparty = await Counterparty.create({
      organizationId: organization._id,
      name: "Example Tenant",
      counterpartyType: "company",
      status: "active",
      createdBy: user._id,
      updatedBy: user._id
    });
    counterpartyId = String(counterparty._id);
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  const leaseBody = () => ({
    leaseReference: "LEASE-001",
    title: "Example Office Lease",
    propertyId,
    counterpartyId,
    startDate: "2026-01-01T00:00:00.000Z",
    endDate: "2027-12-31T23:59:59.000Z",
    currency: "INR",
    baseRent: 125000,
    rentFrequency: "monthly"
  });

  async function createLeaseDirectly() {
    const lease = await Lease.create({
      ...leaseBody(),
      organizationId,
      createdBy: userId,
      updatedBy: userId
    });
    return String(lease._id);
  }

  async function apiRequest(path: string, method: "POST" | "PATCH", body: unknown) {
    const server = app.listen(0);
    try {
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("Test server did not bind");
      return await fetch(`http://127.0.0.1:${address.port}${path}`, {
        method,
        headers: { "Content-Type": "application/json", ...auth() },
        body: JSON.stringify(body)
      });
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  }

  it("rolls back lease creation when its audit event cannot be persisted", async () => {
    vi.spyOn(AuditEvent, "create").mockRejectedValueOnce(new Error("synthetic audit write failure"));
    const response = await apiRequest(`/api/v1/organizations/${organizationId}/leases`, "POST", leaseBody());
    expect(response.status).toBe(500);
    expect(await Lease.countDocuments({ organizationId })).toBe(0);
    expect(await AuditEvent.countDocuments({ organizationId, action: "lease.created" })).toBe(0);
  });

  it("commits lease creation and its audit event together", async () => {
    const response = await apiRequest(`/api/v1/organizations/${organizationId}/leases`, "POST", leaseBody());
    const body = await response.json() as { lease?: { id: string }; error?: { code: string; message: string } };
    expect(response.status, JSON.stringify(body)).toBe(201);
    if (!body.lease) throw new Error("Lease response was missing the created lease");
    expect(await Lease.countDocuments({ organizationId, _id: body.lease.id })).toBe(1);
    expect(await AuditEvent.countDocuments({ organizationId, action: "lease.created", targetId: body.lease.id })).toBe(1);
  });

  it("rolls back a lease update when its audit event cannot be persisted", async () => {
    const leaseId = await createLeaseDirectly();
    vi.spyOn(AuditEvent, "create").mockRejectedValueOnce(new Error("synthetic audit write failure"));
    const response = await apiRequest(
      `/api/v1/organizations/${organizationId}/leases/${leaseId}`,
      "PATCH",
      { title: "Changed lease title" }
    );
    expect(response.status).toBe(500);
    expect((await Lease.findById(leaseId))?.title).toBe("Example Office Lease");
    expect(await AuditEvent.countDocuments({ organizationId, action: "lease.updated", targetId: leaseId })).toBe(0);
  });

  it("commits a lease update and its audit event together", async () => {
    const leaseId = await createLeaseDirectly();
    const response = await apiRequest(
      `/api/v1/organizations/${organizationId}/leases/${leaseId}`,
      "PATCH",
      { title: "Updated lease title" }
    );
    expect(response.status).toBe(200);
    expect((await Lease.findById(leaseId))?.title).toBe("Updated lease title");
    expect(await AuditEvent.countDocuments({ organizationId, action: "lease.updated", targetId: leaseId })).toBe(1);
  });
});

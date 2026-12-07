import{afterEach,describe,expect,it}from"vitest";import{app}from"./app.js";
async function request(path:string,method="GET",body?:unknown){const server=app.listen(0);try{const address=server.address();if(!address||typeof address==="string")throw new Error("Test server did not bind");return await fetch("http://127.0.0.1:"+address.port+path,{method,headers:{"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});}finally{await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}}
describe("lease operations tenant boundaries",()=>{
 const org="507f1f77bcf86cd799439011";
 it("requires authentication for property listing",async()=>{const r=await request("/api/v1/organizations/"+org+"/properties");expect(r.status).toBe(401);});
 it("requires authentication for counterparty creation",async()=>{const r=await request("/api/v1/organizations/"+org+"/counterparties","POST",{name:"Example Occupier",counterpartyType:"company"});expect(r.status).toBe(401);});
 it("requires authentication for lease listing",async()=>{const r=await request("/api/v1/organizations/"+org+"/leases");expect(r.status).toBe(401);});
 it("requires authentication before lease creation",async()=>{const r=await request("/api/v1/organizations/"+org+"/leases","POST",{leaseReference:"LEASE-001"});expect(r.status).toBe(401);});
});


import { optimisticTenantUpdateFilter } from "./optimistic-update.js";

describe("tenant-scoped optimistic update filter", () => {
  it("requires the same tenant and observed document version", () => {
    const observedUpdatedAt = new Date("2026-12-07T10:00:00.000Z");
    expect(optimisticTenantUpdateFilter("lease-1", "tenant-1", observedUpdatedAt)).toEqual({
      _id: "lease-1",
      organizationId: "tenant-1",
      updatedAt: observedUpdatedAt
    });
  });
});

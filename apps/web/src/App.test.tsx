import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { App } from "./App";

describe("LeasePilot lease operations screen", () => {
  it("renders the public landing page with accurate roadmap status", () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain("COMMERCIAL LEASE OPERATIONS");
    expect(html).toContain("Critical dates");
    expect(html).toContain("Lease operations and portfolio administration");
    expect(html).toContain("Portfolio intelligence");
    expect(html).toContain("Milestone delivered");
    expect(html).not.toContain("Coming in milestone 3");
  });
});

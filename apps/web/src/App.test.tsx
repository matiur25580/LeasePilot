import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { App } from "./App";

describe("LeasePilot lease operations screen", () => {
  it("renders the lease operations roadmap without claiming unfinished features", () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain("COMMERCIAL LEASE OPERATIONS");
    expect(html).toContain("Critical dates");
    expect(html).toContain("Lease operations and portfolio administration");\n    expect(html).toContain("Planned portfolio intelligence");
  });
});

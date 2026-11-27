import { describe, expect, it } from "vitest";
import Home from "../app/page";

describe("scaffold", () => {
  it("renders the landing page", () => {
    expect(Home().type).toBe("main");
  });
});

import { isOutsidePage, navItemForPath } from "./nav-items";

describe("navItemForPath", () => {
  it("finds the item for a page and for the pages under it", () => {
    expect(navItemForPath("/cost-guardian")?.label).toBe("Cost Guardian");
    expect(navItemForPath("/cost-guardian/findings")?.label).toBe("Cost Guardian");
    expect(navItemForPath("/not-in-prototype/usage-reports")?.label).toBe("Usage reports");
  });

  it("finds nothing for an unknown path", () => {
    expect(navItemForPath("/elsewhere")).toBeUndefined();
  });
});

describe("isOutsidePage", () => {
  it("knows the pages outside the prototype", () => {
    expect(isOutsidePage("billing")).toBe(true);
    expect(isOutsidePage("cost-guardian")).toBe(false);
    expect(isOutsidePage("toString")).toBe(false);
  });
});

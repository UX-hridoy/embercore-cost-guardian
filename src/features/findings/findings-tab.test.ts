import { tabFromParam, tabHref } from "./findings-tab";

describe("the findings tab in the address", () => {
  it("reads a known tab and falls back to All findings", () => {
    expect(tabFromParam("watching")).toBe("watching");
    expect(tabFromParam("done")).toBe("done");
    expect(tabFromParam(null)).toBe("all");
    expect(tabFromParam("nonsense")).toBe("all");
  });

  it("writes a tab into the address and keeps the scenario", () => {
    const current = new URLSearchParams("scenario=blocked-findings");
    expect(tabHref(current, "watching")).toBe("?scenario=blocked-findings&tab=watching");
    expect(tabHref(new URLSearchParams("tab=done&scenario=x"), "all")).toBe("?scenario=x");
  });
});

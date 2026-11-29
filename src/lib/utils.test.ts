import { cn } from "./utils";

describe("cn", () => {
  it("joins class names and drops falsy values", () => {
    expect(cn("flex", false, undefined, "gap-2")).toBe("flex gap-2");
  });

  it("lets a later Tailwind class win over an earlier conflicting one", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("keeps one of our text styles beside a text color", () => {
    expect(cn("text-title-md", "text-foreground")).toBe("text-title-md text-foreground");
    expect(cn("text-caption text-muted-foreground")).toBe("text-caption text-muted-foreground");
  });

  it("lets a later text style replace an earlier one", () => {
    expect(cn("text-sm", "text-title-lg")).toBe("text-title-lg");
    expect(cn("text-title-md", "text-xs")).toBe("text-xs");
  });

  it("treats our named shadows and corners like Tailwind's own", () => {
    expect(cn("shadow-xs", "shadow-overlay")).toBe("shadow-overlay");
    expect(cn("shadow-glow-primary", "shadow-none")).toBe("shadow-none");
    expect(cn("inset-shadow-raised", "inset-shadow-raised-soft")).toBe("inset-shadow-raised-soft");
    expect(cn("rounded-md", "rounded-checkbox")).toBe("rounded-checkbox");
    expect(cn("rounded-skeleton", "rounded-full")).toBe("rounded-full");
    expect(cn("rounded-status-badge", "rounded-md")).toBe("rounded-md");
    expect(cn("rounded-md", "rounded-bar")).toBe("rounded-bar");
    expect(cn("text-avatar", "text-data-secondary")).toBe("text-avatar text-data-secondary");
  });

  it("keeps the focus ring width beside a ring color", () => {
    expect(cn("focus-visible:ring-ring/55 focus-visible:ring-focus")).toBe(
      "focus-visible:ring-ring/55 focus-visible:ring-focus",
    );
    expect(cn("ring-[3px]", "ring-focus")).toBe("ring-focus");
  });
});

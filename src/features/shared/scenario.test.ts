import { currentScenario } from "@/api";

import { apiNow } from "./api-clock";
import { isKnownScenario, startScenarioFromUrl } from "./scenario";

describe("scenarios from the URL", () => {
  it("knows the mock's scenario ids", () => {
    expect(isKnownScenario("load-error")).toBe(true);
    expect(isKnownScenario("nonsense")).toBe(false);
    expect(isKnownScenario(null)).toBe(false);
  });

  it("starts the scenario the URL names, or the default", () => {
    startScenarioFromUrl("?scenario=paused");
    expect(currentScenario()).toBe("paused");
    startScenarioFromUrl("?scenario=nonsense");
    expect(currentScenario()).toBe("monday-morning");
  });

  it("ignores the URL in a build without the demo tools (decision 77)", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_DEMO_TOOLS", "");
    try {
      startScenarioFromUrl("?scenario=paused");
      expect(currentScenario()).toBe("monday-morning");
      vi.stubEnv("NEXT_PUBLIC_DEMO_TOOLS", "true");
      startScenarioFromUrl("?scenario=paused");
      expect(currentScenario()).toBe("paused");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("starts the clock at Monday 08:04 with the scenario", () => {
    startScenarioFromUrl("");
    expect(apiNow() - Date.UTC(2025, 10, 24, 8, 4)).toBeLessThan(1000);
  });
});

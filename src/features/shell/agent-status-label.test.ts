import { agentStatusView } from "./agent-status-label";

const NOW = Date.UTC(2025, 10, 24, 8, 4, 0);
const at = (secondsAgo: number) => new Date(NOW - secondsAgo * 1000).toISOString();
const status = (
  state: "live" | "stale" | "paused" | "offline",
  secondsAgo = 0,
  switchedOnSecondsAgo = 60 * 24 * 3600,
) => ({
  state: "success" as const,
  status: {
    state,
    dataUpdatedAt: at(secondsAgo),
    lastCheckAt: at(secondsAgo),
    switchedOnAt: at(switchedOnSecondsAgo),
    switchedOnBy: "sam@acme.ai",
    firstCheckAt: at(switchedOnSecondsAgo - 2 * 3600),
  },
});

describe("agentStatusView", () => {
  it("says Loading while the first answer is on its way", () => {
    expect(agentStatusView({ state: "pending" }, NOW)).toMatchObject({
      tone: "paused",
      label: "Loading",
    });
  });

  it("says Not connected when the status cannot be read", () => {
    expect(agentStatusView({ state: "error" }, NOW)).toMatchObject({
      tone: "offline",
      label: "Not connected",
    });
  });

  it("gives the age of the last check in 10-second steps, and announces only the state", () => {
    expect(agentStatusView(status("live", 43), NOW)).toEqual({
      tone: "live",
      label: "Checked 40 s ago",
      announcement: "Guardian is watching",
    });
    expect(agentStatusView(status("live", 4), NOW).label).toBe("Checked just now");
    expect(agentStatusView(status("live", 150), NOW).label).toBe("Checked 2 min ago");
    expect(agentStatusView(status("live", 150), NOW).announcement).toBe("Guardian is watching");
  });

  it("says when Guardian was switched on while it gathers its first 2 hours", () => {
    expect(agentStatusView(status("live", 0, 30 * 60), NOW)).toEqual({
      tone: "live",
      label: "Switched on 30 min ago",
      announcement: "Guardian is getting started",
    });
  });

  it("gives the age of stale data by the minute", () => {
    expect(agentStatusView(status("stale", 12 * 60 + 30), NOW)).toMatchObject({
      tone: "stale",
      label: "Data is 12 min old",
    });
  });

  it("says when Guardian is paused or offline", () => {
    expect(agentStatusView(status("paused"), NOW).label).toBe("Guardian is paused");
    expect(agentStatusView(status("offline"), NOW).tone).toBe("offline");
  });
});

import { describe, expect, it } from "vitest";
import {
  calcAvgResponseTime,
  calcUptimePercent,
  checkSiteAvailability,
} from "./checkSite";

describe("calcUptimePercent", () => {
  it("returns 100 when there are no checks", () => {
    expect(calcUptimePercent([])).toBe(100);
  });

  it("counts slow as available", () => {
    expect(
      calcUptimePercent([
        { status: "up" },
        { status: "slow" },
        { status: "down" },
      ])
    ).toBe(66.7);
  });
});

describe("calcAvgResponseTime", () => {
  it("averages response times", () => {
    expect(
      calcAvgResponseTime([{ responseTimeMs: 100 }, { responseTimeMs: 300 }])
    ).toBe(200);
  });
});

describe("checkSiteAvailability", () => {
  it("marks slow responses above threshold", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response("ok", { status: 200 }) as Response;

    const result = await checkSiteAvailability("https://example.com", 0);
    expect(result.status).toBe("slow");
    expect(result.statusCode).toBe(200);

    globalThis.fetch = originalFetch;
  });

  it("marks failed HTTP as down", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response("error", { status: 503 }) as Response;

    const result = await checkSiteAvailability("https://example.com", 3000);
    expect(result.status).toBe("down");
    expect(result.statusCode).toBe(503);

    globalThis.fetch = originalFetch;
  });
});

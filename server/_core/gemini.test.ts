import { describe, expect, it } from "vitest";
import { listGeminiModels } from "./gemini";

describe("listGeminiModels", () => {
  it("returns Gemini model list", () => {
    const models = listGeminiModels();
    expect(models.data.length).toBeGreaterThan(0);
    expect(models.data[0]?.owned_by).toBe("google");
  });
});

import { describe, it, expect, vi } from "vitest";
import * as index from "./index";

// Mock the imported modules
vi.mock("./FeedbackComponent", () => ({
  default: "FeedbackComponent",
}));
vi.mock("./FeedbackAPIcalls", () => ({
  submitFeedback: vi.fn(),
}));

describe("index.js", () => {
  it("should export FeedbackComponent as a named export", () => {
    expect(index.FeedbackComponent).toBe("FeedbackComponent");
  });

  it("should export submitFeedback as a named export", () => {
    expect(index.submitFeedback).toBeDefined();
    expect(typeof index.submitFeedback).toBe("function");
  });

  it("should export FeedbackComponent as the default export", () => {
    expect(index.default).toBe("FeedbackComponent");
  });

  it("should have all expected named exports", () => {
    const expectedExports = ["FeedbackComponent", "submitFeedback"];
    const actualExports = Object.keys(index).filter(
      (key) => key !== "default" && typeof index[key] !== "undefined"
    );
    expect(actualExports.sort()).toEqual(expectedExports.sort());
  });

  it("should not export unexpected properties", () => {
    const validExports = ["FeedbackComponent", "submitFeedback", "default"];
    const actualExports = Object.keys(index);
    expect(actualExports.every((key) => validExports.includes(key))).toBe(true);
  });
});
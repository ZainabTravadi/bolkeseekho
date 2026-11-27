import { describe, expect, it } from "vitest";
import { generateReport, type Fixture } from "../lib/eval-report";

describe("evaluation report", () => {
  it("separates sources, calculates agreement and describes real mismatches without transcripts", async () => {
    const rows: Fixture[] = [
      { id: "s", questionId: "52-38", transcript: "24", lang: "en", expected_label: "borrowing", source: "synthetic" },
      { id: "r", questionId: "52-38", transcript: "answer is 14 private-child-words", lang: "en", expected_label: "borrowing", source: "real" },
    ];
    const report = await generateReport(rows, "2026-01-01", true);
    expect(report).toContain("Overall agreement: 50.0% (1/2)");
    expect(report).toContain("## Synthetic\n\nSamples: 1\nOverall agreement: 100.0% (1/1)");
    expect(report).toContain("## Real\n\nSamples: 1\nOverall agreement: 0.0% (0/1)");
    expect(report).toContain("r / 52-38: expected borrowing; predicted mastered");
    expect(report).toContain("confidence 0.9");
    expect(report).not.toContain("private-child-words");
    expect(report).not.toContain("extracted answer");
  });
  it("explains missing real data and rejects invalid questions", async () => {
    expect(await generateReport([], "2026-01-01", false)).toContain("No real evaluation file exists");
    await expect(generateReport([{ id:"x", questionId:"unknown", transcript:"", lang:"hi", expected_label:"needs_review", source:"real" }], "2026-01-01", true)).rejects.toThrow();
  });
});

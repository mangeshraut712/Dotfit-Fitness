import { describe, expect, it } from "vitest";
import { computeBmi } from "./bmi";
import { BMI_CUTOFFS, bmiScaleGradient, bmiScalePercent } from "./bmi-scale";

/** [start, end] percent of each colour band, read back from the gradient. */
function bands(): Array<[number, number]> {
  const stops = [...bmiScaleGradient().matchAll(/#[0-9a-f]{6} ([\d.]+)%/g)].map((m) => Number(m[1]));
  return [0, 2, 4, 6].map((i) => [stops[i], stops[i + 1]] as [number, number]);
}

describe("BMI scale bar", () => {
  it("puts each category cut-off exactly on a band edge", () => {
    const edges = bands().map(([start]) => start).slice(1);
    expect(edges).toEqual(BMI_CUTOFFS.map((c) => Number(bmiScalePercent(c).toFixed(1))));
    expect(bands()[0][0]).toBe(0);
    expect(bands()[3][1]).toBe(100);
  });

  it("places a computed BMI inside the band of its own category", () => {
    const order = ["Underweight", "Normal Weight", "Overweight", "Obese"];
    for (const [weightKg, heightCm] of [
      ["50", "175"], // ~16.3 underweight
      ["56", "175"], // ~18.3 underweight, near the edge
      ["70", "175"], // ~22.9 normal
      ["80", "175"], // ~26.1 overweight
      ["98", "175"], // ~32.0 obese
    ]) {
      const outcome = computeBmi({ weightKg, heightCm, ageYears: "30", gender: "male" });
      if (!outcome.ok) throw new Error(outcome.error);
      const [start, end] = bands()[order.indexOf(outcome.result.category)];
      const marker = bmiScalePercent(outcome.result.bmi);
      expect(marker).toBeGreaterThanOrEqual(start);
      expect(marker).toBeLessThanOrEqual(end);
    }
  });

  it("clamps the marker to the bar", () => {
    expect(bmiScalePercent(5)).toBe(0);
    expect(bmiScalePercent(60)).toBe(100);
  });
});

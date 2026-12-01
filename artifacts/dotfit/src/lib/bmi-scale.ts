/**
 * The BMI scale bar: the marker position and the coloured zones come from the
 * same range and the same category cut-offs that `computeBmi` uses (18.5, 25, 30),
 * so a result always lands inside the zone that matches its category.
 */
export const BMI_SCALE_MIN = 10;
export const BMI_SCALE_MAX = 45;
export const BMI_CUTOFFS = [18.5, 25, 30] as const;

/** Position of a BMI on the bar, 0-100, clamped to the scale. */
export function bmiScalePercent(bmi: number): number {
  const percent = ((bmi - BMI_SCALE_MIN) / (BMI_SCALE_MAX - BMI_SCALE_MIN)) * 100;
  return Math.min(100, Math.max(0, percent));
}

const ZONE_COLORS = ["#3b82f6", "#86c443", "#f59e0b", "#ef4444"] as const;

/** Hard-stop gradient with one band per category (underweight, normal, overweight, obese). */
export function bmiScaleGradient(): string {
  const edges = [0, ...BMI_CUTOFFS.map(bmiScalePercent), 100].map((p) => Number(p.toFixed(1)));
  const stops = ZONE_COLORS.flatMap((color, i) => [`${color} ${edges[i]}%`, `${color} ${edges[i + 1]}%`]);
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

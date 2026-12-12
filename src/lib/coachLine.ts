export const COACH_LINE_MAX = 90;

export function clampCoachLine(value: string): string {
  const clean = value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .trim();
  if (clean.length <= COACH_LINE_MAX) return clean;
  const cut = clean.slice(0, COACH_LINE_MAX);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace >= 40 ? cut.slice(0, lastSpace) : cut).trim();
}

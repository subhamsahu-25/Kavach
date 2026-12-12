export function normalizeNumber(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 15) return null;
  return digits;
}

export function prettyNumber(digits: string): string {
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export function reportsLabel(count: number, lang: "en" | "hi"): string {
  if (lang === "hi") {
    return count === 1
      ? "इस नंबर की 1 बार शिकायत हुई है"
      : `इस नंबर की ${count} बार शिकायत हुई है`;
  }
  return count === 1 ? "This number was reported once" : `This number was reported ${count} times`;
}

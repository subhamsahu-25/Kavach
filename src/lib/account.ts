export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function passwordProblem(value: string): string | null {
  if (value.length < 8) return "Password must be at least 8 characters.";
  if (value.length > 128) return "Password must be 128 characters or fewer.";
  return null;
}

export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return "/call";
  if (value === "/call" || value.startsWith("/call?")) return value;
  return "/call";
}

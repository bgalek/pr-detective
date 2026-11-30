export function normalizePlayerName(value: string): string {
  return value.trim();
}

export function validatePlayerName(name: string): string | null {
  if (!name) return "Enter a player name.";
  if (name.length > 24) return "Player names must be 24 characters or fewer.";
  if (
    name.includes("/") ||
    name === "." ||
    name === ".." ||
    (name.startsWith("__") && name.endsWith("__"))
  ) {
    return "That name contains characters that cannot be used for a leaderboard entry.";
  }
  return null;
}

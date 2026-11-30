export function scoreSaveErrorMessage(error: unknown): string {
  const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
  switch (code) {
    case "permission-denied":
      return "The leaderboard rejected this score. Your game is still saved on this device.";
    case "auth/operation-not-allowed":
    case "auth/configuration-not-found":
      return "Score submissions are unavailable right now. Please try again later.";
    case "auth/network-request-failed":
    case "unavailable":
    case "deadline-exceeded":
      return "Couldn’t reach the leaderboard. Check your connection and try again.";
    default:
      return "Couldn’t save your score. Please try again.";
  }
}

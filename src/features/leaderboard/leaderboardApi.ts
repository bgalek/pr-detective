import { signInAnonymously, signOut } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "../../lib/firebase.ts";
import { validatePlayerName } from "./playerName.ts";

type Score = { displayName: string; score: number };
export type LeaderboardEntry = Score & { id: string };
export type ScoreSubmission = Score & { gameId: string };

const SESSION_KEY = "pr-detective-score-session:";
const scoreUsers = new Map<string, string>();
const pendingSubmissions = new Map<string, Promise<LeaderboardEntry>>();
let submissionQueue: Promise<unknown> = Promise.resolve();

function loadScoreUser(gameId: string): string | null {
  const uid = scoreUsers.get(gameId);
  if (uid) return uid;
  try {
    return window.localStorage.getItem(SESSION_KEY + gameId);
  } catch {
    return null;
  }
}

function rememberScoreUser(gameId: string, uid: string): void {
  scoreUsers.set(gameId, uid);
  try {
    window.localStorage.setItem(SESSION_KEY + gameId, uid);
  } catch {
    // The active submission can still complete when storage is unavailable.
  }
}

async function readSavedScore(uid: string): Promise<LeaderboardEntry | undefined> {
  const document = await getDoc(doc(db, "users", uid));
  if (!document.exists()) return;
  const data: unknown = document.data();
  if (!isScore(data)) throw new Error("The saved leaderboard entry could not be read.");
  return { id: uid, displayName: data.displayName, score: data.score };
}

async function submitScore(entry: ScoreSubmission): Promise<LeaderboardEntry> {
  const previousUid = loadScoreUser(entry.gameId);
  if (previousUid) {
    const saved = await readSavedScore(previousUid);
    if (saved) return saved;
  }

  await auth.authStateReady();
  let user = auth.currentUser;
  if (!user || user.uid !== previousUid) {
    if (user) await signOut(auth);
    user = (await signInAnonymously(auth)).user;
    // Remember the identity before writing so retries and refreshes reuse it.
    rememberScoreUser(entry.gameId, user.uid);
  }

  const score = { displayName: entry.displayName, score: entry.score };
  try {
    // Deployed rules require a UID document ID and the legacy best field.
    await setDoc(doc(db, "users", user.uid), { ...score, best: 0, completedAt: serverTimestamp() });
    return { id: user.uid, ...score };
  } catch (error) {
    try {
      const saved = await readSavedScore(user.uid);
      if (saved) return saved;
    } catch {
      // Preserve the original write error when checking an uncertain outcome fails.
    }
    throw error;
  }
}

/** One explicit submission per game; serialize auth changes between separate games. */
export function saveScoreOnce(entry: ScoreSubmission): Promise<LeaderboardEntry> {
  const playerNameError = validatePlayerName(entry.displayName);
  if (playerNameError) return Promise.reject(new Error(playerNameError));
  const pending = pendingSubmissions.get(entry.gameId);
  if (pending) return pending;

  const submission = submissionQueue.then(function save() {
    return submitScore(entry);
  });
  submissionQueue = submission.catch(function keepQueueAvailable() {});
  pendingSubmissions.set(entry.gameId, submission);
  function clearPending() {
    pendingSubmissions.delete(entry.gameId);
  }
  void submission.then(clearPending, clearPending);
  return submission;
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const entries = await getDocs(
    query(collection(db, "users"), orderBy("score", "desc"), limit(10)),
  );
  return entries.docs.flatMap(function readEntry(entry) {
    const data: unknown = entry.data();
    return isScore(data)
      ? [{ id: entry.id, displayName: data.displayName, score: data.score }]
      : [];
  });
}

function isScore(entry: unknown): entry is Score {
  if (!entry || typeof entry !== "object") return false;
  const data = entry as Record<string, unknown>;
  return (
    typeof data.displayName === "string" &&
    validatePlayerName(data.displayName) === null &&
    typeof data.score === "number" &&
    Number.isSafeInteger(data.score) &&
    data.score >= 0
  );
}

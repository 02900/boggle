import fs from "fs";
import path from "path";
import { debugLog } from "../../utils/debug";
import { dataPath, readJson, writeJsonAtomic } from "../../utils/dataDir";
import type { SerializedScrabbleGame } from "../../src/interfaces/scrabble";

/** One file per game in progress, in the data folder (BOGGLE_DATA_DIR). */
const sessionsDir = (): string => dataPath("scrabble-sessions");

function sanitizeGameId(gameId: string): string {
  return gameId.replace(/[^a-zA-Z0-9\-_]/g, "");
}

function sessionPath(gameId: string): string {
  const dir = sessionsDir();
  const safe = sanitizeGameId(gameId);
  const resolved = path.join(dir, `${safe}.json`);
  // Verify the resolved path is within the sessions folder
  if (!safe || !resolved.startsWith(dir + path.sep)) {
    throw new Error(`Invalid gameId: ${gameId}`);
  }
  return resolved;
}

export function saveSession(gameId: string, data: SerializedScrabbleGame): void {
  try {
    writeJsonAtomic(sessionPath(gameId), data);
    debugLog("SESSION_SAVED", { gameId });
  } catch (error) {
    console.error("Error saving scrabble session:", error);
  }
}

export function loadSession(gameId: string): SerializedScrabbleGame | null {
  try {
    return readJson<SerializedScrabbleGame | null>(sessionPath(gameId), null);
  } catch (error) {
    console.error("Error loading scrabble session:", error);
    return null;
  }
}

export function deleteSession(gameId: string): void {
  try {
    fs.unlinkSync(sessionPath(gameId));
    debugLog("SESSION_DELETED", { gameId });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    console.error("Error deleting scrabble session:", error);
  }
}

export function listSessions(): string[] {
  try {
    return fs
      .readdirSync(sessionsDir())
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.slice(0, -".json".length));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    console.error("Error listing scrabble sessions:", error);
    return [];
  }
}

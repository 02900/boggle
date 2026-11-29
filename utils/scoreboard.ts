import { SCOREBOARD_FILES, type GameType } from "../config/constants";
import { dataPath, readJson, writeJsonAtomic } from "./dataDir";
import type { ScoreboardEntry } from "../src/interfaces/server";

// In the data folder (BOGGLE_DATA_DIR), never in the code's folder or in git
const getScoreboardPath = (gameType: GameType): string => dataPath(SCOREBOARD_FILES[gameType]);

export function loadScoreboard(gameType: GameType): ScoreboardEntry[] {
  try {
    const scoreboard = readJson<unknown>(getScoreboardPath(gameType), []);
    return Array.isArray(scoreboard) ? (scoreboard as ScoreboardEntry[]) : [];
  } catch (error) {
    console.error("Error al cargar scoreboard:", error);
    return [];
  }
}

export function saveScoreboard(gameType: GameType, scoreboard: ScoreboardEntry[]): void {
  try {
    writeJsonAtomic(getScoreboardPath(gameType), scoreboard);
  } catch (error) {
    console.error("Error al guardar scoreboard:", error);
  }
}

export function updateScoreboard(
  playerScores: Array<{ name: string; score: number }>,
  playerCount: number,
  gameType: GameType
): ScoreboardEntry[] {
  const scoreboard = loadScoreboard(gameType);
  const currentDate = new Date().toISOString().split("T")[0];

  playerScores.forEach(({ name, score }) => {
    if (score > 0) {
      scoreboard.push({
        name,
        score,
        date: currentDate,
        playerCount,
      });
    }
  });

  scoreboard.sort((a, b) => b.score - a.score);
  const top50 = scoreboard.slice(0, 50);

  saveScoreboard(gameType, top50);
  return top50;
}

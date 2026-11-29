export const DEBUG_MODE = true; // cambiar a false para desactivar logs de eventos
export type GameType = "boggle" | "scrabble";

/**
 * Rooms of one game at the same time; Boggle and Scrabble count apart. When the limit is
 * reached, an empty room (waiting to be deleted) makes way for the new one; with none, the
 * new room is refused until a room empties.
 */
export const MAX_ROOMS_PER_GAME = Number(process.env.MAX_ROOMS_PER_GAME) || 5;

/**
 * One leaderboard per game: scores aren't comparable across games. Boggle keeps the
 * original file (every entry in it predates Scrabble).
 */
export const SCOREBOARD_FILES: Record<GameType, string> = {
  boggle: "scoreboard.json",
  scrabble: "scoreboard-scrabble.json",
};

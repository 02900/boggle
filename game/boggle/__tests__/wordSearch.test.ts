import { describe, it, expect, vi } from "vitest";

vi.mock("../../../utils/debug", () => ({ debugLog: vi.fn() }));
vi.mock("../../../utils/scoreboard", () => ({ updateScoreboard: vi.fn(() => []) }));
vi.mock("../../../utils/streakTracker", () => ({
  streakTracker: { recordWin: vi.fn(), getPlayersStreaks: vi.fn(() => ({})), getPlayerStreak: vi.fn(() => 0) },
}));

import { BoggleGame, hasWordWithPrefix } from "../BoggleGame";
import { BOGGLE_MAX_PLAYERS } from "../../../config/boggleConstants";

describe("hasWordWithPrefix", () => {
  const sorted = ["casa", "caso", "perro", "ñandú"].sort();

  it("finds prefixes of words, the words themselves included", () => {
    expect(hasWordWithPrefix(sorted, "ca")).toBe(true);
    expect(hasWordWithPrefix(sorted, "casa")).toBe(true);
    expect(hasWordWithPrefix(sorted, "ña")).toBe(true);
  });

  it("rejects what no word starts with", () => {
    expect(hasWordWithPrefix(sorted, "cx")).toBe(false);
    expect(hasWordWithPrefix(sorted, "casas")).toBe(false);
    expect(hasWordWithPrefix(sorted, "zz")).toBe(false);
    expect(hasWordWithPrefix([], "a")).toBe(false);
  });
});

describe("findAllPossibleWords", () => {
  // Every path of a 4x4 board is about 12 million; the search must not walk them all
  it("finds the board's words, multi-letter dice included, and only those", () => {
    const game = new BoggleGame();
    game.words = new Set(["casa", "caso", "sol", "quiso", "llama", "nada"]);
    game.board = [
      ["C", "A", "S", "O"],
      ["X", "X", "A", "L"],
      ["QU", "I", "X", "X"],
      ["X", "S", "O", "X"],
    ];

    const found = game.findAllPossibleWords().words.map((w) => w.word).sort();

    expect(found).toEqual(["casa", "caso", "quiso", "sol"]);
  });

  it("answers fast on a board with nothing to find", () => {
    const game = new BoggleGame();
    game.words = new Set(["zzz"]);
    game.board = Array.from({ length: 4 }, () => ["A", "B", "C", "D"]);

    const start = performance.now();
    expect(game.findAllPossibleWords().totalWords).toBe(0);
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe("canJoin", () => {
  it("takes players up to the room's limit", () => {
    const game = new BoggleGame();
    for (let i = 0; i < BOGGLE_MAX_PLAYERS - 1; i++) game.addPlayer(`id${i}`, `P${i}`);
    expect(game.canJoin()).toEqual({ ok: true });

    game.addPlayer("last", "Last");
    expect(game.canJoin()).toEqual({
      ok: false,
      reason: `La sala está llena (${BOGGLE_MAX_PLAYERS}/${BOGGLE_MAX_PLAYERS})`,
    });
  });
});

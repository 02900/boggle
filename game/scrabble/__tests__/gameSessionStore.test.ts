import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";

vi.mock("../../../utils/debug", () => ({ debugLog: vi.fn() }));

import { saveSession, loadSession, deleteSession, listSessions } from "../gameSessionStore";
import type { SerializedScrabbleGame } from "../../../src/interfaces/scrabble";

function makeMockSession(gameId = "test-game"): SerializedScrabbleGame {
  return {
    gameId,
    createdAt: "2026-01-01T00:00:00.000Z",
    lastUpdatedAt: "2026-01-01T00:01:00.000Z",
    board: [],
    tileBag: [],
    players: [
      { name: "Alice", score: 10, rack: [], wordsFound: ["casa"] },
      { name: "Bob", score: 5, rack: [], wordsFound: [] },
    ],
    currentTurnPlayerName: "Alice",
    turnTimeLeft: 90,
    consecutivePasses: 0,
    gameState: "playing",
    moveHistory: [],
    isFirstTurn: false,
  };
}

// A real data folder per test: sessions go to <BOGGLE_DATA_DIR>/scrabble-sessions/
let dir: string;
const sessionsDir = () => path.join(dir, "scrabble-sessions");
const sessionFile = (id: string) => path.join(sessionsDir(), `${id}.json`);

describe("gameSessionStore", () => {
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "boggle-sessions-"));
    vi.stubEnv("BOGGLE_DATA_DIR", dir);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  describe("saveSession", () => {
    it("creates the sessions folder and writes the game as JSON", () => {
      saveSession("game-1", makeMockSession("game-1"));

      const parsed = JSON.parse(fs.readFileSync(sessionFile("game-1"), "utf8"));
      expect(parsed.gameId).toBe("game-1");
      expect(parsed.players).toHaveLength(2);
    });

    it("leaves no temporary file behind", () => {
      saveSession("game-1", makeMockSession("game-1"));
      saveSession("game-1", makeMockSession("game-1"));

      expect(fs.readdirSync(sessionsDir())).toEqual(["game-1.json"]);
    });

    it("does not throw on write error", () => {
      const rename = vi.spyOn(fs, "renameSync").mockImplementationOnce(() => {
        throw new Error("disk full");
      });

      expect(() => saveSession("game-1", makeMockSession())).not.toThrow();
      rename.mockRestore();
    });

    it("keeps an id that tries to leave the folder inside it", () => {
      saveSession("../../escape", makeMockSession());

      expect(fs.existsSync(path.join(dir, "..", "escape.json"))).toBe(false);
      expect(fs.existsSync(sessionFile("escape"))).toBe(true);
    });
  });

  describe("loadSession", () => {
    it("returns the saved session", () => {
      saveSession("game-1", makeMockSession("game-1"));

      const session = loadSession("game-1");
      expect(session).not.toBeNull();
      expect(session!.gameId).toBe("game-1");
      expect(session!.players).toHaveLength(2);
    });

    it("returns null when there is no such session", () => {
      expect(loadSession("nonexistent")).toBeNull();
    });

    it("returns null for a broken file and keeps it aside", () => {
      fs.mkdirSync(sessionsDir(), { recursive: true });
      fs.writeFileSync(sessionFile("corrupt"), "not valid json{{{");

      expect(loadSession("corrupt")).toBeNull();
      expect(fs.readdirSync(sessionsDir()).some((f) => f.startsWith("corrupt.json.corrupt-"))).toBe(true);
    });

    it("returns null for an id with nothing usable in it", () => {
      expect(loadSession("../..")).toBeNull();
    });
  });

  describe("deleteSession", () => {
    it("deletes the session's file", () => {
      saveSession("game-1", makeMockSession("game-1"));

      deleteSession("game-1");

      expect(fs.existsSync(sessionFile("game-1"))).toBe(false);
    });

    it("does nothing when the session does not exist", () => {
      expect(() => deleteSession("nonexistent")).not.toThrow();
    });
  });

  describe("listSessions", () => {
    it("returns the ids of the saved sessions", () => {
      saveSession("game-1", makeMockSession("game-1"));
      saveSession("game-2", makeMockSession("game-2"));
      fs.writeFileSync(path.join(sessionsDir(), "readme.txt"), "");

      expect(listSessions().sort()).toEqual(["game-1", "game-2"]);
    });

    it("returns an empty list before any session was saved", () => {
      expect(listSessions()).toEqual([]);
    });
  });

  describe("round-trip", () => {
    it("save then load preserves data", () => {
      const original = makeMockSession("roundtrip");

      saveSession("roundtrip", original);

      expect(loadSession("roundtrip")).toEqual(original);
    });
  });
});

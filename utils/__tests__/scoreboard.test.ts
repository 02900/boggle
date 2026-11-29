import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";

vi.mock("../../config/constants", () => ({
  SCOREBOARD_FILES: { boggle: "scoreboard.json", scrabble: "scoreboard-scrabble.json" },
}));

import {
  loadScoreboard,
  saveScoreboard,
  updateScoreboard,
} from "../scoreboard";

// A real data folder per test: BOGGLE_DATA_DIR is where the scoreboards live
let dir: string;
const file = (name: string) => path.join(dir, name);
const writeBoard = (name: string, value: unknown) => fs.writeFileSync(file(name), JSON.stringify(value));
const readBoard = (name: string) => JSON.parse(fs.readFileSync(file(name), "utf8"));

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "boggle-scores-"));
  vi.stubEnv("BOGGLE_DATA_DIR", dir);
});

afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("loadScoreboard", () => {
  it("returns the saved entries", () => {
    const entries = [{ name: "Alice", score: 10, date: "2026-01-01", playerCount: 2 }];
    writeBoard("scoreboard.json", entries);

    expect(loadScoreboard("boggle")).toEqual(entries);
  });

  it("returns [] when there is no file yet, without creating one", () => {
    expect(loadScoreboard("boggle")).toEqual([]);
    expect(fs.existsSync(file("scoreboard.json"))).toBe(false);
  });

  it("returns [] for a broken file and keeps it aside", () => {
    fs.writeFileSync(file("scoreboard.json"), "not valid json{{{");

    expect(loadScoreboard("boggle")).toEqual([]);
    expect(fs.readdirSync(dir).some((f) => f.startsWith("scoreboard.json.corrupt-"))).toBe(true);
  });

  it("returns [] when the file holds something other than a list", () => {
    writeBoard("scoreboard.json", { not: "a list" });

    expect(loadScoreboard("boggle")).toEqual([]);
  });
});

describe("saveScoreboard", () => {
  it("writes the entries to the data folder", () => {
    const entries = [{ name: "Alice", score: 10, date: "2026-01-01", playerCount: 2 }];

    saveScoreboard("boggle", entries);

    expect(readBoard("scoreboard.json")).toEqual(entries);
  });

  it("creates the data folder when it is missing", () => {
    const nested = path.join(dir, "not", "yet");
    vi.stubEnv("BOGGLE_DATA_DIR", nested);

    saveScoreboard("boggle", []);

    expect(fs.existsSync(path.join(nested, "scoreboard.json"))).toBe(true);
  });

  it("does not throw on write error", () => {
    const rename = vi.spyOn(fs, "renameSync").mockImplementationOnce(() => {
      throw new Error("disk full");
    });

    expect(() => saveScoreboard("boggle", [])).not.toThrow();
    rename.mockRestore();
  });
});

describe("updateScoreboard", () => {
  it("adds scores > 0 to the existing scoreboard", () => {
    writeBoard("scoreboard.json", [{ name: "Old", score: 5, date: "2026-01-01", playerCount: 2 }]);

    const result = updateScoreboard([{ name: "New", score: 8 }], 3, "boggle");

    expect(result).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "Old", score: 5 }),
        expect.objectContaining({ name: "New", score: 8, playerCount: 3 }),
      ])
    );
    expect(readBoard("scoreboard.json")).toEqual(result);
  });

  it("skips scores where score === 0", () => {
    const result = updateScoreboard(
      [
        { name: "Winner", score: 10 },
        { name: "Loser", score: 0 },
      ],
      2, "boggle"
    );

    const names = result.map((e) => e.name);
    expect(names).toContain("Winner");
    expect(names).not.toContain("Loser");
  });

  it("sorts by score descending", () => {
    const result = updateScoreboard(
      [
        { name: "Low", score: 1 },
        { name: "High", score: 100 },
        { name: "Mid", score: 50 },
      ],
      3, "boggle"
    );

    expect(result.map((e) => e.score)).toEqual([100, 50, 1]);
  });

  it("limits to top 50 entries", () => {
    writeBoard(
      "scoreboard.json",
      Array.from({ length: 48 }, (_, i) => ({ name: `Player${i}`, score: i + 1, date: "2026-01-01", playerCount: 2 }))
    );

    const result = updateScoreboard(
      [
        { name: "Extra1", score: 200 },
        { name: "Extra2", score: 199 },
        { name: "Extra3", score: 198 },
      ],
      4, "boggle"
    );

    expect(result).toHaveLength(50);
    expect(result[0].name).toBe("Extra1");
    expect(result.some((e) => e.name === "Player0")).toBe(false);
  });

  it("adds date and playerCount fields to new entries", () => {
    const result = updateScoreboard([{ name: "Alice", score: 15 }], 4, "boggle");

    const alice = result.find((e) => e.name === "Alice");
    expect(alice).toBeDefined();
    expect(alice!.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(alice!.playerCount).toBe(4);
  });
});

describe("one scoreboard per game", () => {
  it("Scrabble reads and writes its own file, Boggle keeps scoreboard.json", () => {
    writeBoard("scoreboard.json", [{ name: "Boggler", score: 7, date: "2026-01-01", playerCount: 2 }]);

    updateScoreboard([{ name: "Ana", score: 300 }], 2, "scrabble");

    expect(readBoard("scoreboard-scrabble.json")).toEqual([expect.objectContaining({ name: "Ana" })]);
    expect(loadScoreboard("boggle")).toEqual([expect.objectContaining({ name: "Boggler" })]);
  });
});

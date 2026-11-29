import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import { dataDir, dataPath, readJson, writeJsonAtomic } from "../dataDir";

let dir: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "boggle-data-"));
});

afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("dataDir", () => {
  it("is ./data when BOGGLE_DATA_DIR is not set", () => {
    vi.stubEnv("BOGGLE_DATA_DIR", "");
    expect(dataDir()).toBe(path.resolve(process.cwd(), "data"));
  });

  it("follows BOGGLE_DATA_DIR", () => {
    vi.stubEnv("BOGGLE_DATA_DIR", dir);
    expect(dataDir()).toBe(path.resolve(dir));
    expect(dataPath("scrabble-sessions", "K7QF.json")).toBe(
      path.join(path.resolve(dir), "scrabble-sessions", "K7QF.json")
    );
  });
});

describe("writeJsonAtomic", () => {
  it("creates the folder and writes the value", () => {
    const file = path.join(dir, "nested", "scores.json");
    writeJsonAtomic(file, [{ name: "Ana", score: 3 }]);
    expect(JSON.parse(fs.readFileSync(file, "utf8"))).toEqual([{ name: "Ana", score: 3 }]);
  });

  it("replaces an existing file and leaves no temporary file behind", () => {
    const file = path.join(dir, "scores.json");
    writeJsonAtomic(file, [1]);
    writeJsonAtomic(file, [2]);
    expect(JSON.parse(fs.readFileSync(file, "utf8"))).toEqual([2]);
    expect(fs.readdirSync(dir)).toEqual(["scores.json"]);
  });

  it("keeps the old file when the write fails", () => {
    const file = path.join(dir, "scores.json");
    writeJsonAtomic(file, ["old"]);
    const rename = vi.spyOn(fs, "renameSync").mockImplementationOnce(() => {
      throw new Error("disk full");
    });
    expect(() => writeJsonAtomic(file, ["new"])).toThrow("disk full");
    rename.mockRestore();
    expect(JSON.parse(fs.readFileSync(file, "utf8"))).toEqual(["old"]);
  });
});

describe("readJson", () => {
  it("returns the fallback when the file does not exist", () => {
    expect(readJson(path.join(dir, "missing.json"), [])).toEqual([]);
  });

  it("returns the parsed file", () => {
    const file = path.join(dir, "scores.json");
    fs.writeFileSync(file, JSON.stringify({ a: 1 }));
    expect(readJson(file, {})).toEqual({ a: 1 });
  });

  it("moves a file that does not parse aside and returns the fallback", () => {
    const file = path.join(dir, "scores.json");
    fs.writeFileSync(file, "[{\"name\": \"Ana\", \"sco");
    expect(readJson(file, [])).toEqual([]);
    expect(fs.existsSync(file)).toBe(false);
    const aside = fs.readdirSync(dir).find((f) => f.startsWith("scores.json.corrupt-"));
    expect(aside).toBeDefined();
    expect(fs.readFileSync(path.join(dir, aside!), "utf8")).toBe("[{\"name\": \"Ana\", \"sco");
  });
});

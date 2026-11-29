import fs from "fs";
import path from "path";

/**
 * Everything the server writes (scoreboards, streaks, saved Scrabble games) lives in one
 * folder, outside git: BOGGLE_DATA_DIR, or ./data by default. On a server it sits outside
 * the code, so a deploy that replaces the code never touches the scores.
 */
export function dataDir(): string {
  return path.resolve(process.env.BOGGLE_DATA_DIR || path.join(process.cwd(), "data"));
}

export function dataPath(...parts: string[]): string {
  return path.join(dataDir(), ...parts);
}

/**
 * Writes JSON so a crash can't leave half a file: the text goes to a temporary file in the
 * same folder, which is then renamed over the old one (an atomic replace). The file is
 * always either the old version or the new one.
 */
export function writeJsonAtomic(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(value, null, 2));
  fs.renameSync(temporary, file);
}

/**
 * Reads a JSON file, or returns `fallback` when it doesn't exist. A file that doesn't parse
 * is moved aside (`<name>.corrupt-<time>`) before returning `fallback`, so the next write
 * can't overwrite what's left of it.
 */
export function readJson<T>(file: string, fallback: T): T {
  let text: string;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    const aside = `${file}.corrupt-${Date.now()}`;
    fs.renameSync(file, aside);
    console.error(`${file} could not be read as JSON; kept as ${aside}`);
    return fallback;
  }
}

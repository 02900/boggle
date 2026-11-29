# Configuration

## Game Constants

File: `config/constants.js`

| Constant | Value | Description |
|----------|-------|------------|
| `TIME_LIMIT` | 188s | 3 minutes of gameplay + 8 seconds of dice animation |
| `ROTATION_COOLDOWN` | 30000ms | Minimum time between board rotations |
| `DEBUG_MODE` | `true` | Enables detailed socket event logs in the console |

## Boggle Dice

File: `game/gameConfig.js`

16 authentic dice configured for Spanish. Each die has 6 faces:

```
Die  1: A  E  O  S  N  R
Die  2: A  E  I  O  U  L
Die  3: D  E  R  L  A  S
Die  4: N  C  I  O  E  T
Die  5: B  U  M  A  R  O
Die  6: QU E  I  T  A  S    <- digraph QU
Die  7: G  L  E  A  N  O
Die  8: CH A  R  E  I  S    <- digraph CH
Die  9: P  O  L  A  S  U
Die 10: V  E  R  A  I  D
Die 11: M  E  N  T  O  A
Die 12: Z  A  QU U  E  N    <- digraph QU
Die 13: H  O  S  T  I  A
Die 14: F  A  L  D  E  I
Die 15: LL A  O  R  I  S    <- digraph LL
Die 16: Ñ  C  E  A  N  O    <- letter Ñ
```

Digraphs (QU, CH, LL) occupy a single cell on the board.

## Scoring

File: `game/gameConfig.js` - function `calculateWordPoints(word)`

| Word Length | Points |
|-------------|--------|
| 3 letters | 1 |
| 4 letters | 1 |
| 5 letters | 2 |
| 6 letters | 3 |
| 7 letters | 5 |
| 8+ letters | 11 |

## Server and limits

Set as environment variables; the defaults suit a small group of friends.

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Port of the pages and the games (one port for both) |
| `HOST` | every interface | Address to listen on; `127.0.0.1` behind a reverse proxy |
| `MAX_ROOMS` | `5` | Rooms open at once, Boggle and Scrabble together. At the limit, creating a room first deletes the oldest empty one of either game; if none is empty, it is refused. Resuming a saved Scrabble game after a restart counts as creating its room |
| `BOGGLE_MAX_PLAYERS` | `12` | Players per Boggle room (Scrabble's limit is 4, `config/scrabbleConstants.ts`) |
| `NEXT_PUBLIC_INVITE_ENDPOINT` | unset | Read at **build** time. For a site behind a login that hands out invite links: the URL the room's copy button POSTs `{"path": "/boggle?sala=K7QF"}` to, with the visitor's cookies. It must answer `{"url", "expiresAt"}` (`url` on the same site, `expiresAt` in ms, optional); the button copies `url` and shows how many hours it lasts. Unset, or when the request fails, the plain room link is copied (`src/utils/share-link.ts`) |

Socket.IO accepts messages of 100 KB at most; every game message is a few hundred bytes.

## Persistence

Everything the server writes lives in one data folder: `BOGGLE_DATA_DIR`, or `./data` by
default (`utils/dataDir.ts`). It is git-ignored and is never part of a deploy: on a server,
point `BOGGLE_DATA_DIR` outside the code's folder.

| File in the data folder | Holds |
| --- | --- |
| `scoreboard.json` | Boggle's top 50 (name, score, date, player count) |
| `scoreboard-scrabble.json` | Scrabble's top 50 |
| `player-streaks.json` | Win streaks per player, in 6-hour windows; expired ones are dropped |
| `scrabble-sessions/<room>.json` | A Scrabble game in progress, to resume it after a reload or a restart |

Files are written atomically (a temporary file renamed over the old one), so a crash leaves
the old version or the new one, never half a file. A file that does not parse is renamed to
`<name>.corrupt-<time>` and the game starts from empty, so nothing overwrites what is left of
it.

The scoreboard file names are `SCOREBOARD_FILES` in `config/constants.ts`;
`utils/scoreboard.ts` takes the game type, and each game class declares its `gameType`. The
e2e server uses its own data folder, so test games never reach the real leaderboards.

## Scrabble

File: `config/scrabbleConstants.ts` (tile distribution, premium squares and scoring in
`game/scrabble/scrabbleConfig.ts`).

| Constant | Value | Description |
|----------|-------|-------------|
| `SCRABBLE_TURN_TIME_LIMIT` | 120 s | Turn clock; keeps running negative, then others may skip. Env: `SCRABBLE_TURN_TIME_LIMIT` |
| `SCRABBLE_GRACE_PERIOD` | 30 000 ms | Reconnection window before a disconnected player is removed. Env: `SCRABBLE_GRACE_PERIOD_MS` |
| `SCRABBLE_BOARD_SIZE` | 15 | 15×15 board |
| `SCRABBLE_RACK_SIZE` | 7 | Tiles per rack |
| `SCRABBLE_BINGO_BONUS` | 50 | Using all 7 tiles in one turn |
| `SCRABBLE_MIN_WORD_LENGTH` | 2 | Shortest dictionary word |
| `SCRABBLE_MAX_CONSECUTIVE_PASSES` | 6 | Scoreless turns in a row that end the game |
| `SCRABBLE_MAX_PLAYERS` | 4 | Table size |
| `SCRABBLE_MIN_BAG_FOR_EXCHANGE` | 7 | Tiles needed in the bag to exchange |

Rooms (`game/rooms/RoomManager.ts`): `ROOM_IDLE_TTL_MS` (env, default 10 min) is how long a
room with nobody connected survives; codes use `ROOM_CODE_ALPHABET` (no 0/O/1/I), length 4.

The e2e server (`e2e/playwright.config.ts`) runs with 15 s turns, a 10 s grace period and
`SCRABBLE_E2E_HOOKS=1`, which enables the test-only `e2e-set-rack` event.

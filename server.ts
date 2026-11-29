import { createServer } from "http";
import { networkInterfaces } from "os";
import next from "next";
import { Server } from "socket.io";

import { RoomManager } from "./game/rooms/RoomManager";
import { setupSocketHandlers } from "./socket/socketHandlers";
import type { TypedServer } from "./src/interfaces/server";
import type { GameEvents, ClientEvents } from "./src/interfaces/game";
import type { ScrabbleGameEvents, ScrabbleClientEvents } from "./src/interfaces/scrabble";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = Number(process.env.PORT) || 3000;
// HOST pins the address to listen on (127.0.0.1 behind a reverse proxy). Unset, the
// server listens on every interface, so other devices of the network can play.
const host = process.env.HOST || undefined;
// Every game message is a few hundred bytes; Socket.IO's default allows 1 MB per message
const MAX_MESSAGE_BYTES = 100_000;

function getLocalIPs(): string[] {
  const ips: string[] = [];
  const interfaces = networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] ?? []) {
      if (iface.family === "IPv4" && !iface.internal) {
        ips.push(iface.address);
      }
    }
  }
  return ips;
}

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(handler);
  const io: TypedServer = new Server<ClientEvents & ScrabbleClientEvents, GameEvents & ScrabbleGameEvents>(httpServer, {
    maxHttpBufferSize: MAX_MESSAGE_BYTES,
  });

  // Every game lives in a room; rooms are created on demand from each game's lobby
  const rooms = new RoomManager(io);
  setupSocketHandlers(io, rooms);

  httpServer
    .once("error", (err: Error) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, host, () => {
      console.log(`> Ready on http://${host ?? hostname}:${port}`);
      if (host) return;
      for (const ip of getLocalIPs()) {
        console.log(`> Network: http://${ip}:${port}`);
      }
    });
});

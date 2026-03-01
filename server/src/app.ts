import type { Request, Response } from "express";
import express from "express";
import { createServer } from "http";
import type { Socket } from "socket.io";
import { Server } from "socket.io";
import cors from "cors";
import type {
  ClientToServerEvents,
  Player,
  ServerToClientEvents,
  TableState,
} from "@hokm/shared";
import { SEATS } from "@hokm/shared";

export const app = express();
app.use(cors({ origin: "http://localhost:3000" }));

export const httpServer = createServer(app);

export const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: "http://localhost:3000" },
});

interface TableData {
  players: Player[];
  phase: TableState["phase"];
  turnSeat: number;
}
const tables = new Map<string, TableData>();

function roomName(tableId: string): string {
  return `table:${tableId}`;
}

function getTableState(tableId: string): TableState {
  const data = tables.get(tableId);
  if (!data)
    return { tableId, phase: "LOBBY", turnSeat: 0, players: [] };
  return {
    tableId,
    phase: data.phase,
    turnSeat: data.turnSeat,
    players: data.players,
  };
}

function broadcastTableState(tableId: string) {
  io.to(roomName(tableId)).emit("table:state", getTableState(tableId));
}

app.get("/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

io.on("connection", (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
  socket.on("table:join", (payload) => {
    const { tableId, playerName } = payload ?? {};
    if (!tableId || !playerName) return;

    let data = tables.get(tableId);
    if (!data) {
      data = { players: [], phase: "LOBBY", turnSeat: 0 };
      tables.set(tableId, data);
    }

    const existing = data.players.find((p) => p.id === socket.id);
    if (!existing) {
      if (data.players.length >= SEATS) return;
      const seat = data.players.length;
      data.players.push({ id: socket.id, name: playerName, seat });
      if (data.players.length === SEATS) {
        data.phase = "PLAYING";
        data.turnSeat = 0;
      }
      (socket as unknown as { tableId?: string }).tableId = tableId;
    }

    socket.join(roomName(tableId));
    broadcastTableState(tableId);
  });

  socket.on("disconnect", () => {
    const tableId = (socket as unknown as { tableId?: string }).tableId;
    if (!tableId) return;

    const data = tables.get(tableId);
    if (data) {
      const idx = data.players.findIndex((p) => p.id === socket.id);
      if (idx !== -1) {
        data.players.splice(idx, 1);
        for (let i = 0; i < data.players.length; i++) data.players[i].seat = i;
        if (data.players.length === 0) tables.delete(tableId);
        else {
          if (data.players.length < SEATS) {
            data.phase = "LOBBY";
            data.turnSeat = 0;
          }
          broadcastTableState(tableId);
        }
      }
    }
  });
});

export function start(port: number): Promise<number> {
  return new Promise((resolve) => {
    httpServer.listen(port, () => {
      const actual = (httpServer.address() as { port: number })?.port ?? port;
      resolve(actual);
    });
  });
}

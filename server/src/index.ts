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

const app = express();
app.use(cors({ origin: "http://localhost:3000" }));

const httpServer = createServer(app);

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: "http://localhost:3000" },
});

// In-memory: tableId -> players
const tables = new Map<string, Player[]>();

function roomName(tableId: string): string {
  return `table:${tableId}`;
}

function getTableState(tableId: string): TableState {
  return {
    tableId,
    players: tables.get(tableId) ?? [],
  };
}

function broadcastTableState(tableId: string) {
  io.to(roomName(tableId)).emit("table:state", getTableState(tableId));
}

// Health
app.get("/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

io.on("connection", (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
  socket.on("table:join", (payload) => {
    const { tableId, playerName } = payload ?? {};
    if (!tableId || !playerName) return;

    let players = tables.get(tableId);
    if (!players) {
      players = [];
      tables.set(tableId, players);
    }

    const existing = players.find((p) => p.id === socket.id);
    if (!existing) {
      players.push({ id: socket.id, name: playerName });
      (socket as unknown as { tableId?: string }).tableId = tableId;
    }

    socket.join(roomName(tableId));
    broadcastTableState(tableId);
  });

  socket.on("disconnect", () => {
    const tableId = (socket as unknown as { tableId?: string }).tableId;
    if (!tableId) return;

    const players = tables.get(tableId);
    if (players) {
      const idx = players.findIndex((p) => p.id === socket.id);
      if (idx !== -1) {
        players.splice(idx, 1);
        if (players.length === 0) tables.delete(tableId);
        else broadcastTableState(tableId);
      }
    }
  });
});

const PORT = process.env.PORT ?? 3001;
httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

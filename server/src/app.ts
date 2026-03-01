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
import { buildDeck, SEATS } from "@hokm/shared";
import type { CardId } from "@hokm/shared";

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
  hands: CardId[][]; // hands[seat] = cardIds
  currentTrick: (CardId | null)[]; // length SEATS
}
const tables = new Map<string, TableData>();

function roomName(tableId: string): string {
  return `table:${tableId}`;
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function getTableState(tableId: string): TableState {
  const data = tables.get(tableId);
  if (!data)
    return { tableId, phase: "LOBBY", turnSeat: 0, players: [], currentTrick: [null, null, null, null] };
  return {
    tableId,
    phase: data.phase,
    turnSeat: data.turnSeat,
    players: data.players,
    currentTrick: data.currentTrick,
  };
}

function broadcastTableState(tableId: string) {
  io.to(roomName(tableId)).emit("table:state", getTableState(tableId));
}

function dealAndSendHands(tableId: string, data: TableData) {
  const deck = shuffle(buildDeck());
  data.hands = [[], [], [], []];
  for (let i = 0; i < SEATS * 13; i++) {
    data.hands[i % SEATS].push(deck[i]);
  }
  data.currentTrick = [null, null, null, null];

  for (const player of data.players) {
    const socket = io.sockets.sockets.get(player.id);
    if (socket && data.hands[player.seat]?.length)
      socket.emit("game:hand", data.hands[player.seat]);
  }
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
      data = {
        players: [],
        phase: "LOBBY",
        turnSeat: 0,
        hands: [],
        currentTrick: [null, null, null, null],
      };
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
        dealAndSendHands(tableId, data);
      }
      (socket as unknown as { tableId?: string }).tableId = tableId;
    }

    socket.join(roomName(tableId));
    broadcastTableState(tableId);
  });

  socket.on("game:playCard", async (payload) => {
    const { tableId, cardId } = payload ?? {};
    if (!tableId || !cardId) return;

    const data = tables.get(tableId);
    if (!data || data.phase !== "PLAYING") return;

    const player = data.players.find((p) => p.id === socket.id);
    if (!player || player.seat !== data.turnSeat) return;

    const hand = data.hands[player.seat];
    const idx = hand?.indexOf(cardId);
    if (idx === undefined || idx === -1) return;

    hand.splice(idx, 1);
    data.currentTrick[player.seat] = cardId;
    data.turnSeat = (data.turnSeat + 1) % SEATS;

    broadcastTableState(tableId);
    socket.emit("game:hand", hand);

    if (data.currentTrick.every((c) => c != null)) {
      data.currentTrick = [null, null, null, null];
      broadcastTableState(tableId);
    }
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

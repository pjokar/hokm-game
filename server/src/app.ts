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

/** Internal: persistent id, token for reconnect, socketId null when disconnected */
interface PlayerRecord {
  id: string;
  name: string;
  seat: number;
  token: string;
  socketId: string | null;
}

interface TableData {
  players: PlayerRecord[];
  phase: TableState["phase"];
  turnSeat: number;
  hands: CardId[][];
  currentTrick: (CardId | null)[];
}

const tables = new Map<string, TableData>();
/** Key: `${tableId}:${playerId}` → timeout handle for 60s cleanup */
const disconnectTimeouts = new Map<string, NodeJS.Timeout>();

function randomId(): string {
  return Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
}
function randomToken(): string {
  return Math.random().toString(36).slice(2, 18) + Math.random().toString(36).slice(2, 18);
}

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
  const players: Player[] = data.players.map((p) => ({
    id: p.id,
    name: p.name,
    seat: p.seat,
    connected: p.socketId != null,
  }));
  return {
    tableId,
    phase: data.phase,
    turnSeat: data.turnSeat,
    players,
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
    if (!player.socketId) continue;
    const socket = io.sockets.sockets.get(player.socketId);
    if (socket && data.hands[player.seat]?.length)
      socket.emit("game:hand", data.hands[player.seat]);
  }
}

app.get("/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

function clearDisconnectTimeout(tableId: string, playerId: string) {
  const key = `${tableId}:${playerId}`;
  const t = disconnectTimeouts.get(key);
  if (t) {
    clearTimeout(t);
    disconnectTimeouts.delete(key);
  }
}

function scheduleDisconnectCleanup(tableId: string, playerId: string) {
  const key = `${tableId}:${playerId}`;
  if (disconnectTimeouts.has(key)) return;
  const t = setTimeout(() => {
    disconnectTimeouts.delete(key);
    const data = tables.get(tableId);
    if (!data) return;
    const idx = data.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;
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
  }, 60_000);
  disconnectTimeouts.set(key, t);
}

io.on("connection", (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
  socket.on("table:join", (payload) => {
    const { tableId, playerName, playerToken } = payload ?? {};
    if (!tableId) return;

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

    // Reconnect by token: only if player has no active connection
    if (playerToken && typeof playerToken === "string") {
      const player = data.players.find((p) => p.token === playerToken);
      if (player) {
        if (player.socketId != null) {
          socket.emit("table:join:error", { tableId, reason: "already_connected" });
          return;
        }
        clearDisconnectTimeout(tableId, player.id);
        player.socketId = socket.id;
        (socket as unknown as { tableId?: string }).tableId = tableId;
        (socket as unknown as { playerId?: string }).playerId = player.id;
        socket.join(roomName(tableId));
        socket.emit("table:joined", {
          tableId,
          playerToken: player.token,
          playerId: player.id,
        });
        broadcastTableState(tableId);
        if (data.phase === "PLAYING" && data.hands[player.seat]?.length) {
          socket.emit("game:hand", data.hands[player.seat]);
        }
        return;
      }
    }

    // New join: require playerName
    if (!playerName || typeof playerName !== "string" || !playerName.trim()) return;

    const existingBySocket = data.players.find((p) => p.socketId === socket.id);
    if (existingBySocket) {
      socket.join(roomName(tableId));
      broadcastTableState(tableId);
      return;
    }
    if (data.players.length >= SEATS) return;

    const id = randomId();
    const token = randomToken();
    const seat = data.players.length;
    data.players.push({
      id,
      name: playerName.trim(),
      seat,
      token,
      socketId: socket.id,
    });
    (socket as unknown as { tableId?: string }).tableId = tableId;
    (socket as unknown as { playerId?: string }).playerId = id;

    if (data.players.length === SEATS) {
      data.phase = "PLAYING";
      data.turnSeat = 0;
      dealAndSendHands(tableId, data);
    }

    socket.join(roomName(tableId));
    socket.emit("table:joined", { tableId, playerToken: token, playerId: id });
    broadcastTableState(tableId);
  });

  socket.on("game:playCard", async (payload) => {
    const { tableId, cardId } = payload ?? {};
    if (!tableId || !cardId) return;

    const data = tables.get(tableId);
    if (!data || data.phase !== "PLAYING") return;

    const player = data.players.find((p) => p.socketId === socket.id);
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
    const playerId = (socket as unknown as { playerId?: string }).playerId;
    if (!tableId) return;

    const data = tables.get(tableId);
    if (data && playerId) {
      const player = data.players.find((p) => p.id === playerId && p.socketId === socket.id);
      if (player) {
        player.socketId = null;
        broadcastTableState(tableId);
        scheduleDisconnectCleanup(tableId, playerId);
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

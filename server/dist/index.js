import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
const app = express();
app.use(cors({ origin: "http://localhost:3000" }));
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: { origin: "http://localhost:3000" },
});
// In-memory: tableId -> players
const tables = new Map();
function roomName(tableId) {
    return `table:${tableId}`;
}
function getTableState(tableId) {
    return {
        tableId,
        players: tables.get(tableId) ?? [],
    };
}
function broadcastTableState(tableId) {
    io.to(roomName(tableId)).emit("table:state", getTableState(tableId));
}
// Health
app.get("/health", (_req, res) => {
    res.json({ ok: true });
});
io.on("connection", (socket) => {
    socket.on("table:join", (payload) => {
        const { tableId, playerName } = payload ?? {};
        if (!tableId || !playerName)
            return;
        let players = tables.get(tableId);
        if (!players) {
            players = [];
            tables.set(tableId, players);
        }
        const existing = players.find((p) => p.id === socket.id);
        if (!existing) {
            players.push({ id: socket.id, name: playerName });
            socket.tableId = tableId;
        }
        socket.join(roomName(tableId));
        broadcastTableState(tableId);
    });
    socket.on("disconnect", () => {
        const tableId = socket.tableId;
        if (!tableId)
            return;
        const players = tables.get(tableId);
        if (players) {
            const idx = players.findIndex((p) => p.id === socket.id);
            if (idx !== -1) {
                players.splice(idx, 1);
                if (players.length === 0)
                    tables.delete(tableId);
                else
                    broadcastTableState(tableId);
            }
        }
    });
});
const PORT = process.env.PORT ?? 3001;
httpServer.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});

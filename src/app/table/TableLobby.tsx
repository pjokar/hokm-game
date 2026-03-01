"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { getGameServerUrl } from "@/lib/game-server";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  TableState,
} from "@hokm/shared";
import { SEATS, TEAM_A_SEATS } from "@hokm/shared";

export function TableLobby() {
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const [connected, setConnected] = useState(false);
  const [name, setName] = useState("");
  const [tableId, setTableId] = useState("");
  const [tableState, setTableState] = useState<TableState | null>(null);

  useEffect(() => {
    const url = getGameServerUrl();
    const socket = io(url, { autoConnect: true }) as Socket<ServerToClientEvents, ClientToServerEvents>;
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => {
      setConnected(false);
      setTableState(null);
    });
    socket.on("table:state", (state: TableState) => {
      setTableState(state);
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("table:state");
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const s = socketRef.current;
    const n = name.trim();
    const t = tableId.trim();
    if (!s?.connected || !n || !t) return;
    s.emit("table:join", { tableId: t, playerName: n });
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-800 min-w-[240px]">
      <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
        Lobby
      </h2>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
        {connected ? (
          <span className="text-green-600 dark:text-green-400">Connected</span>
        ) : (
          <span className="text-amber-600 dark:text-amber-400">Disconnected</span>
        )}
      </p>
      <form onSubmit={handleJoin} className="space-y-2">
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
          disabled={!connected}
        />
        <input
          type="text"
          placeholder="Table ID"
          value={tableId}
          onChange={(e) => setTableId(e.target.value)}
          className="w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
          disabled={!connected}
        />
        <button
          type="submit"
          disabled={!connected || !name.trim() || !tableId.trim()}
          className="w-full rounded bg-zinc-800 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-600 dark:hover:bg-zinc-500"
        >
          Join
        </button>
      </form>
      {tableState && (
        <div className="mt-3 border-t border-zinc-200 pt-3 dark:border-zinc-600">
          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Table &quot;{tableState.tableId}&quot; — {tableState.phase}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-1 text-xs">
            {Array.from({ length: SEATS }, (_, seat) => {
              const team = TEAM_A_SEATS.includes(seat as 0 | 2) ? "A" : "B";
              const player = tableState.players.find((p) => p.seat === seat);
              const isTurn = tableState.phase === "PLAYING" && tableState.turnSeat === seat;
              return (
                <div
                  key={seat}
                  className={`rounded border px-2 py-1 ${
                    isTurn
                      ? "border-amber-500 bg-amber-50 dark:border-amber-400 dark:bg-amber-950/40"
                      : "border-zinc-200 dark:border-zinc-600"
                  }`}
                >
                  <span className="text-zinc-500 dark:text-zinc-400">Seat {seat} (Team {team})</span>
                  <div className="font-medium text-zinc-800 dark:text-zinc-200">
                    {player ? player.name : "—"}
                    {isTurn && " ← turn"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

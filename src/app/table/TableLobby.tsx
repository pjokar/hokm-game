"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import { getGameServerUrl } from "@/lib/game-server";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  TableState,
} from "@hokm/shared";
import type { CardId } from "@hokm/shared";
import { SEATS, TEAM_A_SEATS } from "@hokm/shared";
import { getStoredPlayer, setStoredPlayer } from "@/lib/table-storage";
import { PixiTable } from "./PixiTable";

export function TableLobby() {
  const searchParams = useSearchParams();
  const tableIdFromUrl = (searchParams.get("table") ?? "").trim();
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const autoJoinDoneRef = useRef(false);
  const [connected, setConnected] = useState(false);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [tableIdInput, setTableIdInput] = useState("");
  const tableId = tableIdFromUrl || tableIdInput.trim() || "";
  const storedForTable = tableId ? getStoredPlayer(tableId) : null;
  const effectiveMyPlayerId = myPlayerId ?? storedForTable?.playerId ?? null;
  const [tableState, setTableState] = useState<TableState | null>(null);
  const [hand, setHand] = useState<CardId[]>([]);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    const url = getGameServerUrl();
    const socket = io(url, { autoConnect: true }) as Socket<ServerToClientEvents, ClientToServerEvents>;
    socketRef.current = socket;
    autoJoinDoneRef.current = false;

    socket.on("connect", () => {
      setConnected(true);
    });
    socket.on("disconnect", () => {
      setConnected(false);
      setTableState(null);
      setHand([]);
      autoJoinDoneRef.current = false;
    });
    socket.on("table:state", (state: TableState) => setTableState(state));
    socket.on("table:joined", (payload) => {
      setJoinError(null);
      setStoredPlayer(payload.tableId, { token: payload.playerToken, playerId: payload.playerId });
      setMyPlayerId(payload.playerId);
    });
    socket.on("table:join:error", (payload: { tableId: string; reason: "already_connected" }) => {
      if (payload.reason === "already_connected") {
        setJoinError("Bereits an anderem Gerät verbunden.");
      }
    });
    socket.on("game:hand", (cards: CardId[]) => setHand(cards));

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("table:state");
      socket.off("table:joined");
      socket.off("table:join:error");
      socket.off("game:hand");
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  // Auto-join with stored token when connected and tableId matches
  useEffect(() => {
    const s = socketRef.current;
    if (!s?.connected || !tableId || autoJoinDoneRef.current) return;
    const stored = getStoredPlayer(tableId);
    if (stored?.token) {
      autoJoinDoneRef.current = true;
      s.emit("table:join", { tableId, playerToken: stored.token });
    }
  }, [connected, tableId]);

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoinError(null);
    const s = socketRef.current;
    const n = name.trim();
    if (!s?.connected || !tableId) return;
    const stored = getStoredPlayer(tableId);
    if (stored?.token) {
      s.emit("table:join", { tableId, playerToken: stored.token });
    } else if (n) {
      s.emit("table:join", { tableId, playerName: n });
    }
  }

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start">
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-800 min-w-[240px] flex-shrink-0">
      <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
        Lobby
      </h2>
      {joinError && (
        <p className="text-xs text-red-600 dark:text-red-400 mb-2" role="alert">
          {joinError}
        </p>
      )}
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
          value={tableIdFromUrl || tableIdInput}
          onChange={(e) => setTableIdInput(e.target.value)}
          className="w-full rounded border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-100"
          disabled={!connected}
        />
        <button
          type="submit"
          disabled={
            !connected ||
            !tableId ||
            (!name.trim() && !storedForTable?.token)
          }
          className="w-full rounded bg-zinc-800 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-600 dark:hover:bg-zinc-500"
        >
          {storedForTable?.token ? "Rejoin" : "Join"}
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
                    {player && !player.connected && (
                      <span className="ml-1 text-zinc-400">(offline)</span>
                    )}
                    {isTurn && " ← turn"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
    {tableState && (
      <PixiTable
        hand={hand}
        tableState={tableState}
        tableId={tableId.trim()}
        mySeat={tableState.players.find((p) => p.id === effectiveMyPlayerId)?.seat ?? null}
        onPlayCard={(cardId) => {
          const t = tableId.trim();
          if (t && socketRef.current?.connected)
            socketRef.current.emit("game:playCard", { tableId: t, cardId });
        }}
      />
    )}
    </div>
  );
}

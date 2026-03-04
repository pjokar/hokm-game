"use client";

import { useMemo } from "react";
import { PixiTable } from "./PixiTable";
import { useClientTableState } from "@/lib/table/clientTableState";
import { GAME_SERVER_URL } from "@/lib/config";
import type { TableState, CardId } from "@hokm/shared";
import { SEATS } from "@hokm/shared";

export function TableDebugClient() {
  const { state, nextTurn, playCard, playRandomCard } = useClientTableState();

  const { handIds, tableStateForPixi, mySeat } = useMemo(() => {
    const handIds: CardId[] = (state.hand ?? []).map((c) => c.id as CardId);

    const players = state.players.map((p, index) => ({
      id: p.id,
      name: p.name,
      seat: p.seat ?? index,
      connected: true,
    }));

    const trickArray: (CardId | null)[] = Array(SEATS).fill(null);
    (state.currentTrick ?? []).forEach((c) => {
      if (c.seat >= 0 && c.seat < SEATS) {
        trickArray[c.seat] = c.cardId as CardId;
      }
    });

    const tableStateForPixi: TableState = {
      tableId: "debug",
      phase: state.phase,
      turnSeat: state.turnSeat ?? 0,
      players,
      currentTrick: trickArray,
    };

    const mySeat = 0;

    return { handIds, tableStateForPixi, mySeat };
  }, [state]);

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start">
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-800 min-w-[240px] flex-shrink-0">
        <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
          Debug Panel
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">
          Phase: <span className="font-medium">{state.phase}</span>
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">
          Turn seat: <span className="font-medium">{state.turnSeat ?? "—"}</span>
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2 break-all">
          GAME_SERVER_URL:{" "}
          <span className="font-mono text-[11px]">{GAME_SERVER_URL}</span>
        </p>
        <div className="flex gap-2 mb-3">
          <button
            type="button"
            onClick={nextTurn}
            className="rounded bg-zinc-800 px-3 py-1 text-xs font-medium text-white hover:bg-zinc-700 dark:bg-zinc-600 dark:hover:bg-zinc-500"
          >
            Next Turn
          </button>
          <button
            type="button"
            onClick={playRandomCard}
            className="rounded bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-600"
          >
            Play Random Card
          </button>
        </div>
        <div className="mt-2 border-t border-zinc-200 pt-2 dark:border-zinc-600">
          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
            Players
          </p>
          <ul className="space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
            {state.players.map((p) => (
              <li key={p.id}>
                Seat {p.seat ?? "—"}: <span className="font-medium">{p.name}</span>
                {p.seat === state.turnSeat && " ← turn"}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-2 border-t border-zinc-200 pt-2 dark:border-zinc-600">
          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
            Hand ({state.hand?.length ?? 0})
          </p>
          <div className="flex flex-wrap gap-1 text-[10px] text-zinc-500 dark:text-zinc-400">
            {(state.hand ?? []).map((c) => (
              <span
                key={c.id}
                className="rounded border border-zinc-300 px-1 py-0.5 dark:border-zinc-600"
              >
                {c.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <PixiTable
        hand={handIds}
        tableState={tableStateForPixi}
        tableId="debug"
        mySeat={mySeat}
        onPlayCard={(cardId) => {
          playCard(cardId);
        }}
      />
    </div>
  );
}


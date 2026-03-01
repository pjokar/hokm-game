/**
 * Shared types and constants for Hokm (Next.js client + Node server).
 */

// --- Card ---
export const RANKS = [
  "A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2",
] as const;
export const SUITS = ["♠", "♥", "♦", "♣"] as const;

export type Rank = (typeof RANKS)[number];
export type Suit = (typeof SUITS)[number];

export interface Card {
  rank: Rank;
  suit: Suit;
}

// --- Player & Table ---
export const SEATS = 4;
/** Team A: seats 0,2 — Team B: seats 1,3 */
export const TEAM_A_SEATS = [0, 2] as const;
export const TEAM_B_SEATS = [1, 3] as const;

export interface Player {
  id: string;
  name: string;
  seat: number; // 0..SEATS-1
}

export type TablePhase = "LOBBY" | "PLAYING";

export interface TableState {
  tableId: string;
  phase: TablePhase;
  turnSeat: number; // 0..SEATS-1, meaningful when phase === "PLAYING"
  players: Player[];
}

// --- Socket.IO event payloads ---
export interface TableJoinPayload {
  tableId: string;
  playerName: string;
}

/** Events the client sends → server listens */
export interface ClientToServerEvents {
  "table:join": (payload: TableJoinPayload) => void;
}

/** Events the server sends → client listens */
export interface ServerToClientEvents {
  "table:state": (state: TableState) => void;
}

/**
 * Shared types and constants for Hokm (Next.js client + Node server).
 */
export declare const RANKS: readonly ["A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2"];
export declare const SUITS: readonly ["♠", "♥", "♦", "♣"];
export type Rank = (typeof RANKS)[number];
export type Suit = (typeof SUITS)[number];
export interface Card {
    rank: Rank;
    suit: Suit;
}
export declare const SEATS = 4;
/** Team A: seats 0,2 — Team B: seats 1,3 */
export declare const TEAM_A_SEATS: readonly [0, 2];
export declare const TEAM_B_SEATS: readonly [1, 3];
export interface Player {
    id: string;
    name: string;
    seat: number;
}
export type TablePhase = "LOBBY" | "PLAYING";
export interface TableState {
    tableId: string;
    phase: TablePhase;
    turnSeat: number;
    players: Player[];
}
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
//# sourceMappingURL=index.d.ts.map
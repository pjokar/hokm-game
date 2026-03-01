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
export interface Player {
    id: string;
    name: string;
}
export interface TableState {
    tableId: string;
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
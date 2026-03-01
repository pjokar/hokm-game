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
/** Card ID for network: rank + suit letter, e.g. "AS", "10H", "2C" */
export type CardId = string;
export declare function buildDeck(): CardId[];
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
/** currentTrick[seat] = cardId played by that seat (or null). Length 4. */
export interface TableState {
    tableId: string;
    phase: TablePhase;
    turnSeat: number;
    players: Player[];
    currentTrick: (CardId | null)[];
}
export interface TableJoinPayload {
    tableId: string;
    playerName: string;
}
export interface PlayCardPayload {
    tableId: string;
    cardId: CardId;
}
/** Events the client sends → server listens */
export interface ClientToServerEvents {
    "table:join": (payload: TableJoinPayload) => void;
    "game:playCard": (payload: PlayCardPayload) => void;
}
/** Events the server sends → client listens */
export interface ServerToClientEvents {
    "table:state": (state: TableState) => void;
    "game:hand": (hand: CardId[]) => void;
}
//# sourceMappingURL=index.d.ts.map
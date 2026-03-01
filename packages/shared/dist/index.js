/**
 * Shared types and constants for Hokm (Next.js client + Node server).
 */
// --- Card ---
export const RANKS = [
    "A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2",
];
export const SUITS = ["♠", "♥", "♦", "♣"];
const SUIT_LETTERS = ["S", "H", "D", "C"]; // ♠♥♦♣
export function buildDeck() {
    const deck = [];
    for (const r of RANKS) {
        for (const s of SUIT_LETTERS) {
            deck.push(`${r}${s}`);
        }
    }
    return deck;
}
// --- Player & Table ---
export const SEATS = 4;
/** Team A: seats 0,2 — Team B: seats 1,3 */
export const TEAM_A_SEATS = [0, 2];
export const TEAM_B_SEATS = [1, 3];

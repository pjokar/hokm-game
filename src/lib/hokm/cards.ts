/** Card rank for display (A, K, Q, J, 10, 9, ...) */
export const RANKS = [
  "A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2",
] as const;

/** Suit symbols */
export const SUITS = ["♠", "♥", "♦", "♣"] as const;

export type Rank = (typeof RANKS)[number];
export type Suit = (typeof SUITS)[number];

export interface CardData {
  rank: Rank;
  suit: Suit;
}

/** Display label e.g. "A♠", "10♥" */
export function getCardLabel(card: CardData): string {
  return `${card.rank}${card.suit}`;
}

/** 13 dummy cards for the hand */
export function getDummyHand(): CardData[] {
  const hand: CardData[] = [];
  for (let i = 0; i < 13; i++) {
    hand.push({
      rank: RANKS[i % RANKS.length],
      suit: SUITS[i % 4],
    });
  }
  return hand;
}

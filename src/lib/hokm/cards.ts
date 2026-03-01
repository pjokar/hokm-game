import { RANKS, SUITS, type Card } from "@hokm/shared";

export { RANKS, SUITS };
export type { Card };
/** @deprecated Use Card from @/shared/types or cards */
export type CardData = Card;

/** Display label e.g. "A♠", "10♥" */
export function getCardLabel(card: Card): string {
  return `${card.rank}${card.suit}`;
}

/** 13 dummy cards for the hand */
export function getDummyHand(): Card[] {
  const hand: Card[] = [];
  for (let i = 0; i < 13; i++) {
    hand.push({
      rank: RANKS[i % RANKS.length],
      suit: SUITS[i % 4],
    });
  }
  return hand;
}

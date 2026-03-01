import { RANKS, SUITS, type Card } from "@hokm/shared";
import type { CardId } from "@hokm/shared";

export { RANKS, SUITS };
export type { Card };
/** @deprecated Use Card from @/shared/types or cards */
export type CardData = Card;

const SUIT_LETTERS = "SHDC"; // ♠♥♦♣

/** Parse card ID (e.g. "AS", "10H") to Card for display */
export function cardIdToCard(cardId: CardId): Card {
  const suitChar = cardId.slice(-1);
  const rankStr = cardId.slice(0, -1);
  const suit = SUITS[SUIT_LETTERS.indexOf(suitChar)] ?? SUITS[0];
  const rank = (RANKS as readonly string[]).includes(rankStr) ? (rankStr as Card["rank"]) : RANKS[0];
  return { rank, suit };
}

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

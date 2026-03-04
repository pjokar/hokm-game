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

/** 13 dummy CardIds for a demo hand */
export function getDummyHand(): CardId[] {
  const hand: CardId[] = [];
  for (let i = 0; i < 13; i++) {
    const rank = RANKS[i % RANKS.length];
    const suit = SUITS[i % 4];
    const suitIndex = SUITS.indexOf(suit);
    const suitLetter = SUIT_LETTERS[suitIndex] ?? "S";
    hand.push(`${rank}${suitLetter}` as CardId);
  }
  return hand;
}

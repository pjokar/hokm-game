import { useCallback, useMemo, useState } from "react";
import { cardIdToCard, getCardLabel, getDummyHand } from "@/lib/hokm/cards";
import type { CardId } from "@hokm/shared";

export type ClientPhase = "LOBBY" | "PLAYING";

export interface ClientPlayer {
  id: string;
  name: string;
  seat?: number;
}

export interface ClientHandCard {
  id: string;
  label: string;
}

export interface ClientTrickCard {
  seat: number;
  cardId: string;
  label: string;
}

export interface ClientTableState {
  phase: ClientPhase;
  players: ClientPlayer[];
  turnSeat?: number;
  hand?: ClientHandCard[];
  currentTrick?: ClientTrickCard[];
}

function buildInitialState(): ClientTableState {
  const dummyIds = getDummyHand();
  const hand: ClientHandCard[] = dummyIds.map((id: CardId) => {
    const card = cardIdToCard(id);
    return { id, label: getCardLabel(card) };
  });

  return {
    phase: "PLAYING",
    players: [
      { id: "p1", name: "You", seat: 0 },
      { id: "p2", name: "Alice", seat: 1 },
      { id: "p3", name: "Bob", seat: 2 },
      { id: "p4", name: "Eve", seat: 3 },
    ],
    turnSeat: 0,
    hand,
    currentTrick: [],
  };
}

export function useClientTableState() {
  const [state, setState] = useState<ClientTableState>(() => buildInitialState());

  const nextTurn = useCallback(() => {
    setState((prev) => {
      const seatsWithPlayer = prev.players
        .map((p) => p.seat)
        .filter((s): s is number => s !== undefined)
        .sort();
      if (seatsWithPlayer.length === 0) return prev;
      const currentIndex = seatsWithPlayer.indexOf(prev.turnSeat ?? seatsWithPlayer[0]);
      const nextSeat =
        currentIndex === -1 || currentIndex === seatsWithPlayer.length - 1
          ? seatsWithPlayer[0]
          : seatsWithPlayer[currentIndex + 1];
      return { ...prev, turnSeat: nextSeat };
    });
  }, []);

  const playCard = useCallback((cardId: string) => {
    setState((prev) => {
      const hand = prev.hand ?? [];
      const idx = hand.findIndex((c) => c.id === cardId);
      if (idx === -1) return prev;

      const card = hand[idx];
      const remaining = [...hand.slice(0, idx), ...hand.slice(idx + 1)];
      const trick = prev.currentTrick ?? [];
      const seat = prev.turnSeat ?? 0;
      const updatedTrick: ClientTrickCard[] = [
        ...trick.filter((c) => c.seat !== seat),
        { seat, cardId: card.id, label: card.label },
      ];

      return {
        ...prev,
        hand: remaining,
        currentTrick: updatedTrick,
      };
    });
  }, []);

  const playRandomCard = useCallback(() => {
    setState((prev) => {
      const hand = prev.hand ?? [];
      if (hand.length === 0) return prev;
      const index = Math.floor(Math.random() * hand.length);
      const card = hand[index];
      const remaining = [...hand.slice(0, index), ...hand.slice(index + 1)];
      const trick = prev.currentTrick ?? [];
      const seat = prev.turnSeat ?? 0;
      const updatedTrick: ClientTrickCard[] = [
        ...trick.filter((c) => c.seat !== seat),
        { seat, cardId: card.id, label: card.label },
      ];

      return {
        ...prev,
        hand: remaining,
        currentTrick: updatedTrick,
      };
    });
  }, []);

  const derived = useMemo(
    () => ({
      state,
      isPlaying: state.phase === "PLAYING",
    }),
    [state]
  );

  return {
    ...derived,
    nextTurn,
    playCard,
    playRandomCard,
  };
}


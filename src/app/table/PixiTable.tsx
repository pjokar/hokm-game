"use client";

import { Application, extend } from "@pixi/react";
import { Container, Graphics, Text } from "pixi.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cardIdToCard, getCardLabel } from "@/lib/hokm/cards";
import { getHandFanLayout, getTrickCardPosition } from "@/lib/hokm/tableLayout";
import type { TableState } from "@hokm/shared";
import type { CardId } from "@hokm/shared";

extend({ Container, Graphics, Text });

const WIDTH = 800;
const HEIGHT = 450;
const GREEN_TABLE = 0x228b22;
const CARD_WIDTH = 48;
const CARD_HEIGHT = 68;
const CARD_RADIUS = 6;

export interface PixiTableProps {
  hand: CardId[];
  tableState: TableState;
  tableId: string;
  mySeat: number | null;
  onPlayCard: (cardId: CardId) => void;
}

function CardView({
  cardId,
  x,
  y,
  rotation = 0,
  interactive,
  onPlay,
}: {
  cardId: CardId;
  x: number;
  y: number;
  rotation?: number;
  interactive: boolean;
  onPlay?: () => void;
}) {
  const card = cardIdToCard(cardId);
  const label = getCardLabel(card);
  const isRed = card.suit === "♥" || card.suit === "♦";

  const drawCard = useCallback(
    (g: Graphics) => {
      g.clear();
      g.setFillStyle({ color: 0xffffff });
      g.setStrokeStyle({ width: 1, color: 0x333333 });
      g.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS);
      g.fill();
      g.stroke();
    },
    []
  );

  return (
    <pixiContainer
      x={x}
      y={y}
      rotation={rotation}
      pivot={{ x: CARD_WIDTH / 2, y: CARD_HEIGHT / 2 }}
      eventMode={interactive ? "static" : "none"}
      cursor={interactive ? "pointer" : undefined}
      onPointerDown={interactive && onPlay ? onPlay : undefined}
      sortableChildren
    >
      <pixiGraphics draw={drawCard} />
      <pixiText
        text={label}
        x={6}
        y={6}
        style={{
          fontSize: 14,
          fill: isRed ? 0xcc0000 : 0x111111,
          fontFamily: "Arial",
        }}
      />
    </pixiContainer>
  );
}

export function PixiTable({ hand, tableState, mySeat, onPlayCard }: PixiTableProps) {
  const isMyTurn =
    mySeat !== null && tableState.phase === "PLAYING" && tableState.turnSeat === mySeat;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: WIDTH, height: HEIGHT });

  const resolution = useMemo(() => {
    if (typeof window === "undefined") return 1;
    const dpr = window.devicePixelRatio || 1;
    return Math.min(dpr, 2);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;

    const updateSize = () => {
      const containerWidth = container.clientWidth || WIDTH;
      const clampedWidth = Math.min(containerWidth, WIDTH);
      const aspectRatio = WIDTH / HEIGHT;
      const nextWidth = clampedWidth;
      const nextHeight = nextWidth / aspectRatio;

      setSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    };

    updateSize();

    const observer = new ResizeObserver(() => {
      updateSize();
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  const drawBackground = useCallback((g: Graphics) => {
    g.clear();
    g.setFillStyle({ color: GREEN_TABLE });
    g.rect(0, 0, WIDTH, HEIGHT);
    g.fill();
  }, []);

  const trick = tableState.currentTrick ?? [];
  const handLayouts = useMemo(() => getHandFanLayout(hand.length), [hand.length]);

  return (
    <div
      ref={containerRef}
      className="w-full max-w-full"
      style={{ maxWidth: WIDTH }}
      aria-hidden
    >
      <Application
        width={size.width}
        height={size.height}
        backgroundColor={GREEN_TABLE}
        antialias
        resolution={resolution}
        autoDensity
      >
        <pixiContainer sortableChildren>
          <pixiGraphics draw={drawBackground} />
          <pixiText
            text="Hokm Table"
            x={16}
            y={16}
            style={{ fontSize: 24, fill: 0xffffff, fontFamily: "Arial" }}
          />

          {/* Trick: 4 slots by seat */}
          {trick.map(
            (cardId, seat) =>
              cardId && (
                <CardView
                  key={`trick-${seat}-${cardId}`}
                  cardId={cardId}
                  x={getTrickCardPosition(seat).x}
                  y={getTrickCardPosition(seat).y}
                  rotation={0}
                  interactive={false}
                />
              )
          )}

          {/* Hand */}
          {hand.map((cardId, i) => {
            const layout = handLayouts[i];
            return (
              <CardView
                key={`hand-${cardId}-${i}`}
                cardId={cardId}
                x={layout.x}
                y={layout.y}
                rotation={layout.rotation}
                interactive={isMyTurn}
                onPlay={isMyTurn ? () => onPlayCard(cardId) : undefined}
              />
            );
          })}
        </pixiContainer>
      </Application>
    </div>
  );
}

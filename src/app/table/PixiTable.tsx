"use client";

import { Application, extend } from "@pixi/react";
import { Container, Graphics, Text } from "pixi.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cardIdToCard, getCardLabel, getDummyHand } from "@/lib/hokm/cards";
import { getHandFanLayout, getTrickCardPosition, TABLE_CENTER } from "@/lib/hokm/tableLayout";
import { runTween } from "@/lib/hokm/tween";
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
  x: baseX,
  y: baseY,
  rotation: baseRotation = 0,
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

  const [hoverOffset, setHoverOffset] = useState(0);
  const hoverTweenCancelRef = useRef<(() => void) | null>(null);
  const hoverTargetRef = useRef(0);

  const [animPos, setAnimPos] = useState<{
    x: number;
    y: number;
    rotation: number;
  } | null>(null);
  const animCancelRef = useRef<(() => void) | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  const currentX = animPos?.x ?? baseX;
  const currentY = (animPos?.y ?? baseY) + hoverOffset;
  const currentRotation = animPos?.rotation ?? baseRotation;

  const startHoverTween = useCallback((targetOffset: number) => {
    if (!interactive) return;
    hoverTargetRef.current = targetOffset;
    hoverTweenCancelRef.current?.();

    const startOffset = hoverOffset;
    const delta = targetOffset - startOffset;

    hoverTweenCancelRef.current = runTween(150, (t) => {
      setHoverOffset(startOffset + delta * t);
    });
  }, [hoverOffset, interactive]);

  const handlePointerOver = useCallback(() => {
    if (!interactive || isAnimating) return;
    startHoverTween(-12);
  }, [interactive, isAnimating, startHoverTween]);

  const handlePointerOut = useCallback(() => {
    if (!interactive || isAnimating) return;
    startHoverTween(0);
  }, [interactive, isAnimating, startHoverTween]);

  const handlePointerTap = useCallback(() => {
    if (!interactive || isAnimating) return;
    setIsAnimating(true);
    hoverTweenCancelRef.current?.();
    setHoverOffset(0);

    const start = {
      x: currentX,
      y: currentY,
      rotation: currentRotation,
    };
    const target = {
      x: TABLE_CENTER.x,
      y: TABLE_CENTER.y,
      rotation: 0,
    };

    animCancelRef.current?.();
    animCancelRef.current = runTween(
      300,
      (t) => {
        setAnimPos({
          x: start.x + (target.x - start.x) * t,
          y: start.y + (target.y - start.y) * t,
          rotation: start.rotation + (target.rotation - start.rotation) * t,
        });
      },
      undefined,
      () => {
        setIsAnimating(false);
        if (onPlay) onPlay();
      }
    );
  }, [interactive, isAnimating, currentX, currentY, currentRotation, onPlay]);

  useEffect(() => {
    return () => {
      hoverTweenCancelRef.current?.();
      animCancelRef.current?.();
    };
  }, []);

  return (
    <pixiContainer
      x={currentX}
      y={currentY}
      rotation={currentRotation}
      pivot={{ x: CARD_WIDTH / 2, y: CARD_HEIGHT / 2 }}
      eventMode={interactive && !isAnimating ? "static" : "none"}
      cursor={interactive && !isAnimating ? "pointer" : undefined}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerTap={handlePointerTap}
      sortableChildren
    >
      <pixiGraphics
        draw={drawCard}
        tint={isAnimating ? 0xf5f5f5 : 0xffffff}
      />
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
  const renderHand = hand.length ? hand : getDummyHand();
  const handLayouts = useMemo(
    () => getHandFanLayout(renderHand.length),
    [renderHand.length]
  );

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

          {/* Hand container with fanned cards */}
          <pixiContainer sortableChildren>
            {renderHand.map((cardId, i) => {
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
        </pixiContainer>
      </Application>
    </div>
  );
}

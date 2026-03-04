"use client";

import { Application, extend } from "@pixi/react";
import { Container, Graphics, Text, type Application as PixiApplication } from "pixi.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { TableScene } from "@/lib/gameview/TableScene";
import { getDummyHand } from "@/lib/hokm/cards";
import type { TableState } from "@hokm/shared";
import type { CardId } from "@hokm/shared";

extend({ Container, Graphics, Text });

const WIDTH = 800;
const HEIGHT = 450;
const GREEN_TABLE = 0x228b22;

export interface PixiTableProps {
  hand: CardId[];
  tableState: TableState;
  tableId: string;
  mySeat: number | null;
  onPlayCard: (cardId: CardId) => void;
}

export function PixiTable({ hand, tableState, mySeat, onPlayCard }: PixiTableProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const appRef = useRef<PixiApplication | null>(null);
  const sceneRef = useRef<TableScene | null>(null);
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
      const containerWidth = container.clientWidth;
      if (!containerWidth) {
        // Skip updates when the container is not laid out yet.
        return;
      }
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

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      sceneRef.current?.destroy();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!sceneRef.current || !appRef.current) return;
    sceneRef.current.resize(size.width, size.height);
  }, [size.width, size.height]);

  useEffect(() => {
    if (!sceneRef.current) return;
    const isMyTurn =
      mySeat !== null && tableState.phase === "PLAYING" && tableState.turnSeat === mySeat;
    const effectiveHand = hand.length ? hand : getDummyHand();
    sceneRef.current.setHand(effectiveHand, {
      interactive: isMyTurn,
      onPlayCard: isMyTurn ? onPlayCard : undefined,
    });
    sceneRef.current.setTableState(tableState);
  }, [hand, tableState, mySeat, onPlayCard]);

  return (
    <div
      ref={containerRef}
      className="w-full max-w-full"
      style={{ maxWidth: WIDTH }}
      aria-hidden
    >
      <Application
        onInit={(appInstance) => {
          const pixiApp = appInstance as PixiApplication;
          appRef.current = pixiApp;
          if (!sceneRef.current) {
            sceneRef.current = new TableScene(pixiApp, size.width, size.height);
          }
        }}
        width={size.width}
        height={size.height}
        backgroundColor={GREEN_TABLE}
        antialias
        resolution={resolution}
        autoDensity
      />
    </div>
  );
}

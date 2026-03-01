"use client";

import { useEffect, useRef } from "react";
import {
  Application,
  Container,
  Graphics,
  Text,
  type Container as IContainer,
} from "pixi.js";
import { cardIdToCard, getCardLabel } from "@/lib/hokm/cards";
import { getHandFanLayout, getTrickCardPosition } from "@/lib/hokm/tableLayout";
import type { TableState } from "@hokm/shared";
import type { CardId } from "@hokm/shared";
import { SEATS } from "@hokm/shared";

const WIDTH = 800;
const HEIGHT = 450;
const GREEN_TABLE = 0x228b22;
const CARD_WIDTH = 48;
const CARD_HEIGHT = 68;
const CARD_RADIUS = 6;
const CARD_HOVER_SCALE = 1.08;
const CARD_HOVER_LIFT = -12;

export interface PixiTableProps {
  hand: CardId[];
  tableState: TableState;
  tableId: string;
  mySeat: number | null;
  onPlayCard: (cardId: CardId) => void;
}

function createCardView(
  cardLabel: string,
  isRed: boolean,
  opts: { interactive: boolean; onClick?: () => void }
): IContainer {
  const container = new Container();
  container.eventMode = opts.interactive ? "static" : "none";
  if (opts.interactive) container.cursor = "pointer";

  const bg = new Graphics();
  bg.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS);
  bg.fill({ color: 0xffffff });
  bg.stroke({ width: 1, color: 0x333333 });
  container.addChild(bg);

  const label = new Text({
    text: cardLabel,
    style: {
      fontSize: 14,
      fill: isRed ? 0xcc0000 : 0x111111,
      fontFamily: "Arial",
    },
  });
  label.anchor.set(0, 0);
  label.x = 6;
  label.y = 6;
  container.addChild(label);

  container.pivot.set(CARD_WIDTH / 2, CARD_HEIGHT / 2);
  if (opts.onClick)
    container.on("pointerdown", opts.onClick);
  return container;
}

export function PixiTable({ hand, tableState, tableId, mySeat, onPlayCard }: PixiTableProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({ hand, tableState, mySeat, onPlayCard });
  propsRef.current = { hand, tableState, mySeat, onPlayCard };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let app: Application | null = null;

    const intervalIdRef: { current: ReturnType<typeof setInterval> | null } = { current: null };
    const init = async () => {
      app = new Application();
      await app.init({
        width: WIDTH,
        height: HEIGHT,
        backgroundColor: GREEN_TABLE,
        antialias: true,
      });

      const stage = app.stage;
      stage.sortableChildren = true;

      const bg = new Graphics();
      bg.rect(0, 0, WIDTH, HEIGHT);
      bg.fill({ color: GREEN_TABLE });
      stage.addChild(bg);

      const title = new Text({
        text: "Hokm Table",
        style: { fontSize: 24, fill: 0xffffff, fontFamily: "Arial" },
      });
      title.x = 16;
      title.y = 16;
      stage.addChild(title);

      const trickContainer = new Container();
      stage.addChild(trickContainer);

      const handContainer = new Container();
      stage.addChild(handContainer);

      function redraw() {
        const { hand: h, tableState: ts, mySeat: seat, onPlayCard: play } = propsRef.current;
        const isMyTurn = seat !== null && ts.phase === "PLAYING" && ts.turnSeat === seat;

        trickContainer.removeChildren();
        const trick = ts.currentTrick ?? [];
        for (let s = 0; s < SEATS; s++) {
          const cardId = trick[s];
          if (cardId) {
            const card = cardIdToCard(cardId);
            const pos = getTrickCardPosition(s);
            const view = createCardView(getCardLabel(card), card.suit === "♥" || card.suit === "♦", { interactive: false });
            view.x = pos.x;
            view.y = pos.y;
            view.rotation = 0;
            view.zIndex = 10;
            trickContainer.addChild(view);
          }
        }

        handContainer.removeChildren();
        const layouts = getHandFanLayout(h.length);
        h.forEach((cardId, i) => {
          const card = cardIdToCard(cardId);
          const layout = layouts[i];
          const view = createCardView(
            getCardLabel(card),
            card.suit === "♥" || card.suit === "♦",
            {
              interactive: isMyTurn,
              onClick: isMyTurn ? () => play(cardId) : undefined,
            }
          );
          view.x = layout.x;
          view.y = layout.y;
          view.rotation = layout.rotation;
          view.zIndex = i;
          view.on("pointerover", () => {
            if (!isMyTurn) return;
            view.zIndex = 100;
            view.scale.set(CARD_HOVER_SCALE);
            view.y = layout.y + CARD_HOVER_LIFT;
          });
          view.on("pointerout", () => {
            view.zIndex = i;
            view.scale.set(1);
            view.y = layout.y;
          });
          handContainer.addChild(view);
        });
      }

      redraw();
      intervalIdRef.current = setInterval(redraw, 200);

      app.canvas.style.maxWidth = "100%";
      app.canvas.style.height = "auto";
      app.canvas.style.display = "block";
      container.appendChild(app.canvas);
    };

    void init();

    return () => {
      if (intervalIdRef.current) clearInterval(intervalIdRef.current);
      if (app) {
        app.destroy(true, true);
        app = null;
      }
    };
  }, [tableId]);

  return (
    <div
      ref={containerRef}
      className="max-w-full"
      style={{ maxWidth: WIDTH }}
      aria-hidden
    />
  );
}

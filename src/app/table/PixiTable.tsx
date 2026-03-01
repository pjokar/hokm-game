"use client";

import { useEffect, useRef } from "react";
import {
  Application,
  Container,
  Graphics,
  Text,
  type Container as IContainer,
} from "pixi.js";
import { getCardLabel, getDummyHand, type CardData } from "@/lib/hokm/cards";
import { getHandFanLayout, TABLE_CENTER } from "@/lib/hokm/tableLayout";
import { runTween } from "@/lib/hokm/tween";

const WIDTH = 800;
const HEIGHT = 450;
const GREEN_TABLE = 0x228b22;
const CARD_WIDTH = 48;
const CARD_HEIGHT = 68;
const CARD_RADIUS = 6;
const CARD_HOVER_SCALE = 1.08;
const CARD_HOVER_LIFT = -12;
const TWEEN_DURATION_MS = 350;

function createCardView(card: CardData): IContainer {
  const container = new Container();
  container.eventMode = "static";
  container.cursor = "pointer";

  const bg = new Graphics();
  bg.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS);
  bg.fill({ color: 0xffffff });
  bg.stroke({ width: 1, color: 0x333333 });
  container.addChild(bg);

  const isRed = card.suit === "♥" || card.suit === "♦";
  const label = new Text({
    text: getCardLabel(card),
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
  return container;
}

export function PixiTable() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let app: Application | null = null;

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

      const handContainer = new Container();
      stage.addChild(handContainer);

      const hand = getDummyHand();
      const layouts = getHandFanLayout(hand.length);

      hand.forEach((card, i) => {
        const view = createCardView(card);
        const layout = layouts[i];
        view.x = layout.x;
        view.y = layout.y;
        view.rotation = layout.rotation;
        view.zIndex = i;

        view.on("pointerover", () => {
          view.zIndex = 100;
          view.scale.set(CARD_HOVER_SCALE);
          view.y = layout.y + CARD_HOVER_LIFT;
        });
        view.on("pointerout", () => {
          view.zIndex = i;
          view.scale.set(1);
          view.y = layout.y;
        });
        view.on("pointerdown", () => {
          view.eventMode = "none";
          view.zIndex = 5;
          const startX = view.x;
          const startY = view.y;
          const startRot = view.rotation;
          runTween(app!.ticker, TWEEN_DURATION_MS, (t) => {
            view.x = startX + (TABLE_CENTER.x - startX) * t;
            view.y = startY + (TABLE_CENTER.y - startY) * t;
            view.rotation = startRot * (1 - t);
          });
        });

        handContainer.addChild(view);
      });

      app.canvas.style.maxWidth = "100%";
      app.canvas.style.height = "auto";
      app.canvas.style.display = "block";
      container.appendChild(app.canvas);
    };

    init();
    return () => {
      if (app) {
        app.destroy(true, true);
        app = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="max-w-full"
      style={{ maxWidth: WIDTH }}
      aria-hidden
    />
  );
}

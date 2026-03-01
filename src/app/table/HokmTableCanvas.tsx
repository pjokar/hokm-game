"use client";

import { useEffect, useRef } from "react";
import { Application, Graphics, Text } from "pixi.js";

const WIDTH = 800;
const HEIGHT = 450;
const GREEN_TABLE = 0x228b22; // forest green

export function HokmTableCanvas() {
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

      // Green table background (explicit rect for clarity)
      const bg = new Graphics();
      bg.rect(0, 0, WIDTH, HEIGHT);
      bg.fill({ color: GREEN_TABLE });
      app.stage.addChild(bg);

      // Text top-left
      const label = new Text({
        text: "Hokm Table",
        style: {
          fontSize: 24,
          fill: 0xffffff,
          fontFamily: "Arial",
        },
      });
      label.x = 16;
      label.y = 16;
      app.stage.addChild(label);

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

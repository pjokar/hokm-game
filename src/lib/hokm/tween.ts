import type { Ticker } from "pixi.js";

export function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

/** Simple tween on Pixi ticker, no external libs. */
export function runTween(
  ticker: Ticker,
  durationMs: number,
  onUpdate: (t: number) => void,
  ease: (t: number) => number = easeOutQuad
): () => void {
  let elapsed = 0;
  const tick = (): void => {
    elapsed += ticker.deltaMS;
    const t = Math.min(elapsed / durationMs, 1);
    onUpdate(ease(t));
    if (t >= 1) ticker.remove(tick);
  };
  ticker.add(tick);
  return () => ticker.remove(tick);
}

export function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

/** Simple tween helper using requestAnimationFrame, no external deps. */
export function runTween(
  durationMs: number,
  onUpdate: (t: number) => void,
  ease: (t: number) => number = easeOutQuad,
  onComplete?: () => void
): () => void {
  let startTime: number | null = null;
  let frameId: number | null = null;

  const tick = (timestamp: number): void => {
    if (startTime === null) {
      startTime = timestamp;
    }
    const elapsed = timestamp - startTime;
    const rawT = Math.min(elapsed / durationMs, 1);
    const eased = ease(rawT);
    onUpdate(eased);
    if (rawT < 1) {
      frameId = window.requestAnimationFrame(tick);
    } else {
      frameId = null;
      if (onComplete) onComplete();
    }
  };

  frameId = window.requestAnimationFrame(tick);

  return () => {
    if (frameId !== null) {
      window.cancelAnimationFrame(frameId);
      frameId = null;
    }
  };
}

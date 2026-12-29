// Draws a little less sharply if the device is struggling, so walking stays smooth.
const SLOW_FRAME = 1 / 40; // seconds
const CHECK_EVERY = 90; // frames

export function createSharpness(renderer) {
  const best = Math.min(devicePixelRatio || 1, 2);
  let ratio = best, frames = 0, total = 0;
  renderer.setPixelRatio(ratio);
  return {
    frame(seconds) {
      if (seconds > 0.25) return; // the page was hidden or loading, not slow
      total += seconds;
      if (++frames < CHECK_EVERY) return;
      if (total / frames > SLOW_FRAME && ratio > 1) {
        ratio = Math.max(1, ratio - 0.35);
        renderer.setPixelRatio(ratio);
      }
      frames = total = 0;
    },
  };
}

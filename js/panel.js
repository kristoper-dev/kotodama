// Shared by the talking and reading panels at the bottom of the screen.

// Phone keyboards cover the page instead of shrinking it, so lift the panel above them.
export function keepAboveKeyboard(panel) {
  function fit() {
    const seen = window.visualViewport;
    if (!seen || panel.hidden) return;
    const covered = Math.max(0, innerHeight - seen.height - seen.offsetTop);
    panel.style.setProperty('--keyboard', `${Math.round(covered)}px`);
    panel.classList.toggle('short', seen.height < 480);
  }
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);
  return fit;
}

// How far to tilt so something at this height sits in the middle of the space above the panel.
export function tiltAbove(panel, camera, height, distance) {
  const space = panel.getBoundingClientRect().top / innerHeight; // 0 is none, 1 is the whole screen
  const upFromMiddle = Math.max(0, Math.min(0.8, 1 - space));
  const lift = Math.atan(upFromMiddle * Math.tan((camera.fov * Math.PI) / 360));
  return Math.atan2(height - camera.position.y, distance) - lift;
}

export const shortWay = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
export const isTouch = () => matchMedia('(pointer: coarse)').matches;

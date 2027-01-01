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

// A camera place in front of something flat, so that all of it shows above the panel.
// `subject` is { x, z, yaw, middle, width, height }: `yaw` is the way the camera looks, and `middle` a height.
export function filmAbove(panel, camera, { x, z, yaw, middle, width, height }) {
  const free = Math.max(0.2, panel.getBoundingClientRect().top / innerHeight); // part of the screen above the panel
  const tall = Math.tan((camera.fov * Math.PI) / 360); // half the screen's height, one metre away
  const low = Math.atan((1 - 2 * free + 0.05) * tall), high = Math.atan(0.94 * tall); // angles that may be used, from the middle of the screen
  const y = middle + 0.2;
  let away = width / 2 / (tall * camera.aspect * 0.97), pitch = 0;
  for (; away < 5; away += 0.05) {
    const most = Math.atan2(middle - height / 2 - y, away) - low, least = Math.atan2(middle + height / 2 - y, away) - high;
    pitch = (most + least) / 2;
    if (least <= most) break; // everything fits
  }
  return { x: x + Math.sin(yaw) * away, y, z: z + Math.cos(yaw) * away, yaw, pitch, alone: true };
}

// The word in tiles, one for each sound. The first `known` sounds are shown and the rest are a question mark.
export function drawTiles(box, sounds, known) {
  box.replaceChildren(...sounds.map(([text, sound], i) => {
    const tile = document.createElement('span'), jp = document.createElement('span'), say = document.createElement('span');
    tile.className = i < known ? 'tile known' : 'tile';
    jp.className = 'jp'; jp.lang = 'ja'; jp.textContent = text;
    say.className = 'say'; say.textContent = i < known ? sound : '?';
    tile.append(jp, say);
    return tile;
  }));
}

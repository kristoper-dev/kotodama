// Shows speed and position when the address ends with ?debug, and switches for the print's lines and paper.
// The address can set them too: ?debug&lines=off&grain=off. Never loaded otherwise.
export function showDebug({ player, renderer, look }, address) {
  const panel = document.createElement('div'), box = document.createElement('output');
  panel.id = 'debug';
  panel.append(box);
  for (const [name, words] of [['lines', 'Outlines'], ['grain', 'Paper']]) {
    look.print[name] = address.get(name) !== 'off';
    const label = document.createElement('label'), check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = look.print[name];
    check.addEventListener('change', () => { look.print[name] = check.checked; });
    label.append(check, ` ${words}`);
    panel.append(label);
  }
  document.body.append(panel);
  let frames = 0, last = performance.now();
  const tick = (now) => {
    frames++;
    if (now - last > 500) {
      const fps = Math.round((frames * 1000) / (now - last));
      const { calls, triangles } = renderer.info.render;
      box.textContent = `${fps} fps · sharpness ${look.sharpness.ratio.toFixed(2)} · ${calls} draws · ${triangles} triangles · x ${player.position.x.toFixed(1)} z ${player.position.z.toFixed(1)}`;
      frames = 0;
      last = now;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

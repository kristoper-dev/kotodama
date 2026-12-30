// Shows speed and position when the address ends with ?debug. Never loaded otherwise.
export function showDebug({ player, renderer }) {
  const box = document.createElement('output');
  box.id = 'debug';
  document.body.append(box);
  let frames = 0, last = performance.now();
  const tick = (now) => {
    frames++;
    if (now - last > 500) {
      const fps = Math.round((frames * 1000) / (now - last));
      const { calls, triangles } = renderer.info.render;
      box.textContent = `${fps} fps · ${calls} draws · ${triangles} triangles · x ${player.position.x.toFixed(1)} z ${player.position.z.toFixed(1)}`;
      frames = 0;
      last = now;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

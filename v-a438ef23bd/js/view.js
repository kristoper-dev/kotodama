// The camera. Two views: following behind the player, or through the player's eyes.
import { clearDistance } from './collision.js';

const EYE_HEIGHT = 1.55;
const FOLLOW_HEIGHT = 1.78; // just above the head, so the street ahead stays visible
const FOLLOW_DISTANCE = 3.3;
const HIDE_WITHIN = 1.25; // too close to a wall to see past the player, so hide them

export function createView(camera, player, hero, solids, motion) {
  let following = true;
  let distance = FOLLOW_DISTANCE;
  camera.rotation.order = 'YXZ';
  let film = null; // a fixed camera place { x, y, z, yaw, pitch }, while something is shown. With `alone` the player is left out

  function update(dt) {
    const { position, yaw, pitch } = player;
    if (film) {
      camera.position.set(film.x, film.y, film.z);
      camera.rotation.set(film.pitch, film.yaw, 0);
      hero.group.visible = !film.alone;
      return;
    }
    camera.rotation.set(pitch, yaw, 0);

    if (!following) {
      // A slight bob while walking. Off when the device asks for reduced motion.
      const bob = motion.reduced ? 0 : Math.sin(player.stride) * 0.022 * player.pace;
      camera.position.set(position.x, EYE_HEIGHT + bob, position.z);
      hero.group.visible = false;
      return;
    }

    // Straight back from where the camera looks.
    const back = { x: Math.sin(yaw) * Math.cos(pitch), y: -Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) };
    const from = { x: position.x, y: FOLLOW_HEIGHT, z: position.z };
    const room = clearDistance(from, back, FOLLOW_DISTANCE, solids);
    // Move in at once so walls never block the view, then ease back out.
    distance = room < distance ? room : distance + (room - distance) * (1 - Math.exp(-dt * 5));
    camera.position.set(from.x + back.x * distance, from.y + back.y * distance, from.z + back.z * distance);
    hero.group.visible = distance > HIDE_WITHIN;
  }

  return {
    update,
    get film() { return film; },
    setFilm(shot) { film = shot; },
    get following() { return following; },
    setFollowing(on) { following = on; distance = FOLLOW_DISTANCE; },
    toggle() { this.setFollowing(!following); return following; },
  };
}

// The player: reads the controls and walks. The camera is in view.js, the figure in world/hero.js.
import { START } from './layout.js';
import { moveWithCollisions } from './collision.js';

const RADIUS = 0.35;
const WALK_SPEED = 3.0; // metres per second
const RUN_SPEED = 5.2;
const TURN_SPEED = 1.9; // radians per second, for the arrow keys
const MAX_PITCH = 1.1;

export function createPlayer(controls, solids) {
  const position = { x: START.x, z: START.z };
  const velocity = { x: 0, z: 0 };
  const player = {
    position,
    yaw: START.yaw, // where the player looks
    pitch: -0.08,
    heading: START.yaw, // which way the body faces: the way it last walked
    stride: 0, // grows with distance walked, for the steps
    pace: 0, // 0 is standing still, 1 is walking
    guide: null, // moves the player instead of the controls, see visit.js
    seated: false,
    update,
  };

  // Steps taken, for the legs and the sound of the feet.
  function count(walked, dt) {
    player.stride += walked * 3.4;
    const pace = walked / Math.max(dt, 1e-4) / WALK_SPEED;
    player.pace += (pace - player.pace) * (1 - Math.exp(-dt * 12));
  }

  function update(dt) {
    const input = controls.read();
    if (player.guide) {
      const { x, z } = position;
      player.guide(dt);
      velocity.x = velocity.z = 0;
      count(Math.hypot(position.x - x, position.z - z), dt);
      return;
    }
    player.yaw += input.lookX - input.turn * TURN_SPEED * dt;
    player.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, player.pitch + input.lookY));

    const speed = input.run ? RUN_SPEED : WALK_SPEED;
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    const wantX = (input.strafe * cos - input.forward * sin) * speed;
    const wantZ = (-input.strafe * sin - input.forward * cos) * speed;
    const ease = 1 - Math.exp(-dt * 12);
    velocity.x += (wantX - velocity.x) * ease;
    velocity.z += (wantZ - velocity.z) * ease;
    if (!wantX && !wantZ && Math.hypot(velocity.x, velocity.z) < 0.02) velocity.x = velocity.z = 0;

    const oldX = position.x, oldZ = position.z;
    moveWithCollisions(position, velocity.x * dt, velocity.z * dt, RADIUS, solids);
    count(Math.hypot(position.x - oldX, position.z - oldZ), dt);

    // Turn the body the short way round towards where it is walking.
    if (wantX || wantZ) {
      const turn = Math.atan2(-wantX, -wantZ) - player.heading;
      player.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * ease;
    }
  }

  return player;
}

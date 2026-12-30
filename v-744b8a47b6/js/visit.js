// Walking into the café together, and out again. Moves the player, the café person, the door and the camera.
// The talks decide when this happens: `going` in conversation.js. The places come from the café in world/buildings.js.
import { shortWay } from './panel.js';

const SPEED = 1.7; // metres per second
const DOOR = { x: -5, z: 12 };
const FLOOR = 0.1, PAVEMENT = 0.08;
const HOST = 'cafe-person';

// Each place to stand is [x, z]. -x is into the café.
const OUTSIDE = [-3.5, 12], THRESHOLD = [-5.9, 12];
const HOST_SPOT = [-6.95, 10.2], CHAIR = [-6.2, 11.12];
const GOODBYE_SPOT = [-2.5, 11.4];
const AWAY = [[-1.4, 10], [-1.2, 5.5]];

// Camera places. `yaw` 0 looks north, like the player. `height` and `away` say where the middle of the picture is, for tilting.
const STREET_SHOT = { x: -0.6, y: 1.75, z: 14.2, yaw: 1.05, pitch: -0.1 };
// With swapped roles: over her shoulder, looking at the customer at the table.
const STAFF_SHOT = { x: -6.9, y: 2.0, z: 8.95, yaw: -2.72, pitch: -0.3, height: 1.2, away: 2.2 };
const TABLE_SHOT = { x: -7.3, y: 2.2, z: 13.0, yaw: -0.38, pitch: -0.32, height: 1.3, away: 2.8 };

export function createVisit({ player, people, hero, view, things, renderer, motion, onFrame }) {
  const host = people.find((p) => p.name === HOST);
  const home = { x: host.position.x, z: host.position.z, yaw: host.rotation.y };
  const legs = host.userData.legs;
  let shotInside = TABLE_SHOT;
  let inside = false, scene = null; // scene: { walks, finish, resolve }

  // One person following a list of places. `body` has x, z and yaw, read and written by get and set.
  function walk({ get, set }, places, { wait = 0, face = null, onArrive } = {}) {
    const left = [...places];
    return { done: false, step(dt) {
      if (this.done) return 0;
      if (wait > 0) { wait -= dt; return 0; }
      const now = get();
      let far = SPEED * dt, walked = 0;
      while (left.length && far > 0) {
        const dx = left[0][0] - now.x, dz = left[0][1] - now.z, gap = Math.hypot(dx, dz);
        const part = gap ? Math.min(1, far / gap) : 1;
        now.x += dx * part;
        now.z += dz * part;
        walked += gap * part;
        far -= gap;
        if (gap) now.want = Math.atan2(-dx, -dz);
        if (part < 1) break;
        left.shift();
      }
      const want = left.length || face === null ? now.want ?? now.yaw : face;
      const turn = shortWay(want - now.yaw);
      now.yaw += turn * (1 - Math.exp(-dt * 9));
      set(now);
      if (!left.length && Math.abs(turn) < 0.05) { this.done = true; onArrive?.(); }
      return walked;
    } };
  }
  const student = {
    get: () => ({ x: player.position.x, z: player.position.z, yaw: player.heading }),
    set({ x, z, yaw }) { player.position.x = x; player.position.z = z; player.heading = yaw; if (!view.film) player.yaw = yaw; },
  };
  const hostBody = {
    get: () => ({ x: host.position.x, z: host.position.z, yaw: host.rotation.y }),
    set({ x, z, yaw }) { host.position.set(x, x < DOOR.x ? FLOOR : PAVEMENT, z); host.rotation.y = yaw; },
  };

  // Runs walks at the same time. `finish` puts everything where it must end, also when skipped.
  function play(walks, finish) {
    return new Promise((resolve) => {
      scene = { walks, finish, resolve };
      player.guide = (dt) => { walks.student?.step(dt); };
      if (motion.reduced) end();
    });
  }
  function end() {
    if (!scene) return;
    const { finish, resolve } = scene;
    scene = null;
    player.guide = inside ? () => {} : null;
    for (const leg of legs) leg.rotation.x = 0;
    finish();
    player.guide = inside ? () => {} : null; // sitting still
    renderer.shadowMap.needsUpdate = true;
    resolve();
  }

  let stride = 0;
  onFrame((dt) => {
    const walking = scene?.walks;
    const near = (x, z) => Math.hypot(x - DOOR.x, z - DOOR.z) < 1.5;
    const open = walking && !walking.away && (near(host.position.x, host.position.z) || near(player.position.x, player.position.z));
    things.moveDoor(open ? 1 : 0, dt);
    if (!walking) return;
    const walked = walking.host?.step(dt) ?? 0;
    stride += walked * 3.4;
    const swing = walked ? Math.sin(stride) * 0.38 : 0;
    legs.forEach((leg, i) => { leg.rotation.x = i ? -swing : swing; });
    // Cut to the camera inside once the player is through the door, and back out the same way.
    if (walking.cut && player.position.x < DOOR.x - 0.45 === walking.cut.inside) { view.setFilm(walking.cut.shot); walking.cut = null; }
    if ((walking.host?.done ?? true) && (walking.student?.done ?? true)) end();
  });

  function settleInside() {
    inside = true;
    player.position.x = CHAIR[0]; player.position.z = CHAIR[1];
    player.yaw = player.heading = 0;
    player.seated = true;
    host.position.set(HOST_SPOT[0], FLOOR, HOST_SPOT[1]);
    host.rotation.y = Math.atan2(-(CHAIR[0] - HOST_SPOT[0]), -(CHAIR[1] - HOST_SPOT[1]));
    view.setFilm({ ...shotInside });
  }
  function settleOutside() {
    inside = false;
    player.seated = false;
    host.position.set(home.x, PAVEMENT, home.z);
    host.rotation.y = home.yaw;
    player.position.x = GOODBYE_SPOT[0]; player.position.z = GOODBYE_SPOT[1];
    player.yaw = player.heading = -Math.PI / 2; // looking at the street
    hero.setCarrying(true);
    things.setTable(null);
    view.setFilm(null);
  }

  return {
    get inside() { return inside; },
    get playing() { return scene !== null; },
    skip: end,
    // Whose side the camera inside is on.
    setStaff(on) { shotInside = on ? STAFF_SHOT : TABLE_SHOT; },

    // She slides the door open and leads the way. The player follows and sits down.
    goIn() {
      hero.setCarrying(false); // an open umbrella does not fit through the door
      view.setFilm({ ...STREET_SHOT });
      return play({
        host: walk(hostBody, [[-4, 11.6], [-4.4, 12], THRESHOLD, [-6.8, 11.6], HOST_SPOT], { face: Math.atan2(-0.75, -0.92) }),
        student: walk(student, [OUTSIDE, THRESHOLD, CHAIR], { wait: 1.1, face: 0 }),
        cut: { inside: true, shot: { ...shotInside } },
      }, settleInside);
    },
    // The player gets up and leaves. She comes to the door too, then goes back to her place.
    goOut() {
      if (!inside) return Promise.resolve();
      player.seated = false;
      return play({
        student: walk(student, [THRESHOLD, OUTSIDE, GOODBYE_SPOT], { face: -Math.PI / 2 }),
        host: walk(hostBody, [[-6.8, 11.6], THRESHOLD, [-4.4, 12], [home.x, home.z]], { wait: 0.9, face: home.yaw }),
        cut: { inside: false, shot: { ...STREET_SHOT } },
      }, settleOutside);
    },
    // "I'll come again": back to the street, towards the shrine.
    walkAway() {
      view.setFollowing(true);
      const [x, z] = AWAY.at(-1);
      return play({ away: true, student: walk(student, AWAY) }, () => {
        player.position.x = x; player.position.z = z;
        player.yaw = player.heading = 0;
      });
    },
    // Back outside at once, for when the talk is cut short.
    reset() { if (scene) end(); if (inside) { settleOutside(); player.guide = null; } },
  };
}

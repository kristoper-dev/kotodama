// The player's own character, seen in the follow view. Arms and legs swing while walking.
import * as THREE from '../three.js';
import { STREET, SHRINE } from '../layout.js';
import { Kit } from './kit.js';
import { tinted } from './paint.js';
import { keepLines } from './print.js';
import { addBody, addLeg, addArm, addLimb, makeMouth } from './people.js';

const LOOK = { coat: 0x3f6fb5, hair: 0x2b2030 };
const VISITOR = { coat: 0x5f8a4e, hair: 0x6b4426 }; // the customer the game plays when roles are swapped
const HIP = 0.72, SHOULDER = 1.24;
const SITTING = -0.08; // the hips rest on the café's chair
const HOLDING = 1.15; // how far an arm is raised when it carries something

export function makeHero() {
  const group = new THREE.Group();
  group.name = 'player';

  const body = new Kit({ close: true });
  addBody(body, LOOK);
  body.box(0.32, 0.4, 0.17, 0, 0.8, 0.25, 0xf2b63c, { look: 'evening' }); // backpack
  body.box(0.24, 0.16, 0.05, 0, 0.86, 0.35, 0xd9923a, { look: 'evening' });
  body.soft(0.33, 0.41, 0.19, 0, 0.79, 0.255, 0xf2b63c);
  body.soft(0.24, 0.16, 0.06, 0, 0.84, 0.34, 0xd9923a);
  const mine = body.build('player-body');
  const other = new Kit({ close: true });
  addBody(other, VISITOR);
  other.post(0.115, 0.15, 0.09, 0, 1.2, 0, 0xe8dcc0, { sides: 9 }); // scarf
  const theirs = other.build('visitor-body'), mouth = makeMouth();
  theirs.add(mouth);
  group.add(mine, theirs);

  // Each limb is built around the joint it swings from.
  const limb = (x, y, build) => addLimb(group, 'player-limb', x, y, build);
  const legs = [-1, 1].map((s) => limb(s * 0.1, HIP, (kit) => addLeg(kit, s)));
  const arms = [-1, 1].map((s) => limb(s * 0.18, SHOULDER, (kit) => addArm(kit, s, LOOK.coat)));
  const theirArms = [-1, 1].map((s) => limb(s * 0.18, SHOULDER, (kit) => addArm(kit, s, VISITOR.coat)));

  // The town's shadows are drawn once, so the moving player gets a simple round one.
  group.traverse((part) => { part.castShadow = false; });
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2),
    keepLines(tinted(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false }), 0x120c24)),
  );
  shadow.position.y = 0.02;
  shadow.renderOrder = 1;
  group.add(shadow);

  // Things the player was given, one in each hand. See things.js.
  const addHand = (arm) => {
    const hand = new THREE.Group();
    hand.position.set(Math.sign(arm.position.x) * 0.075, -0.5, -0.01);
    hand.rotation.x = -HOLDING; // keeps what it holds upright
    arm.add(hand);
    return hand;
  };
  const hands = arms.map(addHand), theirHands = theirArms.map(addHand);

  function update(player, dt) {
    const { x, z } = player.position;
    const onPavement = Math.abs(x) > STREET.roadHalfWidth && z > SHRINE.south;
    const y = group.position.y + ((player.seated ? SITTING : onPavement ? 0.08 : 0) - group.position.y) * (1 - Math.exp(-dt * 14));
    group.position.set(x, y, z);
    group.rotation.y = player.heading;
    const swing = Math.sin(player.stride) * 0.55 * Math.min(1.25, player.pace);
    legs[0].rotation.x = arms[1].rotation.x = swing;
    legs[1].rotation.x = arms[0].rotation.x = -swing;
    if (player.seated) for (const leg of legs) leg.rotation.x = 1.45;
    theirArms.forEach((arm, i) => { arm.rotation.x = theirHands[i].children.length ? HOLDING : (i ? swing : -swing); });
    shadow.visible = !player.seated;
    hands.forEach((hand, i) => { if (hand.visible && hand.children.length) arms[i].rotation.x = HOLDING; });
  }

  let carrying = true, visitor = false;
  function dress() {
    mine.visible = !visitor;
    theirs.visible = visitor;
    for (const arm of arms) arm.visible = !visitor;
    for (const arm of theirArms) arm.visible = visitor;
    for (const hand of hands) hand.visible = carrying && !visitor;
  }
  dress();

  return {
    group, hands, theirHands, update, mouth,
    setCarrying(on) { carrying = on; dress(); },
    // Someone else stands where the player was, while the player is the staff member.
    setVisitor(on) { visitor = on; for (const hand of theirHands) hand.clear(); dress(); },
  };
}

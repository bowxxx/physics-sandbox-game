// TUMBLEWORKS — part factory.
// One clear job: turn a tool name + a position into a physics body the player
// can build with. Every part is original: wooden blocks, steel beams, rubber
// wheels, ropes, rockets and bombs, all drawn from the same verlet points.

import {
  createPoint, createConstraint, addPointToWorld, addConstraintToWorld,
  registerBody,
} from './physics.js';

let nextBodyId = 1;

function finishBody(world, body) {
  body.id = nextBodyId++;
  for (const p of body.points) addPointToWorld(world, p);
  for (const c of body.constraints) addConstraintToWorld(world, c);
  registerBody(world, body);
  return body;
}

/** A rigid rectangle: four corner points, edges plus both diagonals. */
export function spawnBlock(world, cx, cy, w, h, angle, options = {}) {
  const hw = w / 2;
  const hh = h / 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corner = (lx, ly) => ({
    x: cx + lx * cos - ly * sin,
    y: cy + lx * sin + ly * cos,
  });
  const c = [corner(-hw, -hh), corner(hw, -hh), corner(hw, hh), corner(-hw, hh)];
  // Small corner radius: corners rest on faces through the edge collision,
  // not on each other through point pushes, or stacks creep sideways.
  const pts = c.map((p) => createPoint(p.x, p.y, 1, {
    friction: options.friction ?? 0.4,
    bounce: options.bounce ?? 0.15,
    kind: 'block',
  }));
  const cons = [];
  const link = (i, j, stiff = 1) => cons.push(createConstraint(pts[i], pts[j], stiff));
  link(0, 1); link(1, 2); link(2, 3); link(3, 0);
  link(0, 2, 1); link(1, 3, 1); // diagonals keep the rectangle rigid
  return finishBody(world, {
    kind: options.kind ?? 'block',
    label: options.label ?? 'Block',
    points: pts,
    constraints: cons,
    edges: [[pts[0], pts[1]], [pts[1], pts[2]], [pts[2], pts[3]], [pts[3], pts[0]]],
    rigid: true,
    width: w,
    height: h,
    material: options.material ?? 'wood',
    color: options.color ?? '#c98a4b',
    edgeColor: options.edgeColor ?? '#8a5a28',
    removable: true,
  });
}

/** A thin plank: a long, light rectangle, great for bridges and ramps. */
export function spawnPlank(world, cx, cy, length, angle, options = {}) {
  return spawnBlock(world, cx, cy, length, 12, angle, {
    ...options,
    kind: 'plank',
    label: 'Plank',
    material: 'wood',
    color: '#d9a05b',
    edgeColor: '#96682f',
  });
}

/** A steel beam: heavier and stiffer than wood, for load-bearing builds. */
export function spawnBeam(world, cx, cy, length, angle) {
  const body = spawnBlock(world, cx, cy, length, 14, angle, {
    kind: 'beam',
    label: 'Steel beam',
    material: 'steel',
    color: '#7d8aa0',
    edgeColor: '#4a5568',
    friction: 0.25,
  });
  for (const p of body.points) p.invMass = 0.55; // steel is heavy
  return body;
}

/** A bouncy ball: one point with a real radius, rolls and bounces. */
export function spawnBall(world, cx, cy, radius, options = {}) {
  const p = createPoint(cx, cy, radius, {
    friction: 0.25,
    bounce: 0.55,
    kind: 'ball',
  });
  return finishBody(world, {
    kind: 'ball',
    label: options.label ?? 'Ball',
    points: [p],
    constraints: [],
    edges: null,
    rigid: false,
    radius,
    color: options.color ?? '#e4572e',
    edgeColor: '#a83218',
    removable: true,
  });
}

/** A wheel: a ball with grip, made to roll under vehicles. */
export function spawnWheel(world, cx, cy, radius = 22) {
  const body = spawnBall(world, cx, cy, radius, {
    label: 'Wheel',
    color: '#2b2d42',
  });
  body.kind = 'wheel';
  body.points[0].friction = 0.55;
  body.points[0].bounce = 0.2;
  body.hubColor = '#f4d35e';
  return body;
}

/**
 * A rope: a chain of small points. `attachTo` pins the first link to a body
 * point (or the sky when null); the last link dangles free for grabbing.
 */
export function spawnRope(world, x1, y1, x2, y2, options = {}) {
  const segments = options.segments ?? 10;
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = createPoint(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3, { kind: 'rope' });
    p.invMass = 0.8;
    pts.push(p);
  }
  if (options.pinStart) {
    // A pinned link must also be weightless, or the rope drags it down.
    pts[0].pinned = true;
    pts[0].invMass = 0;
  }
  const cons = [];
  for (let i = 0; i < segments; i++) cons.push(createConstraint(pts[i], pts[i + 1], 0.9, 'rope'));
  return finishBody(world, {
    kind: 'rope',
    label: 'Rope',
    points: pts,
    constraints: cons,
    edges: null,
    rigid: false,
    color: '#e9c46a',
    removable: true,
  });
}

/** A rocket: a wooden block with a thrust motor on its tail. */
export function spawnRocket(world, cx, cy, angle = -Math.PI / 2) {
  const body = spawnBlock(world, cx, cy, 34, 52, angle, {
    kind: 'rocket',
    label: 'Rocket',
    material: 'rocket',
    color: '#ef476f',
    edgeColor: '#8f1d3a',
  });
  body.thrust = 0; // 0..1, set by the player or the demo
  body.fuel = 1;
  body.firing = false;
  return body;
}

/** A bomb: a heavy ball with a fuse. Click it (or wait) and it goes off. */
export function spawnBomb(world, cx, cy) {
  const body = spawnBall(world, cx, cy, 20, { label: 'Bomb', color: '#22223b' });
  body.kind = 'bomb';
  body.fuse = 240; // frames until it blows on its own
  body.armed = true;
  body.sparkColor = '#f4d35e';
  return body;
}

/** A pin: a fixed anchor point other parts can hang from. */
export function spawnPin(world, x, y) {
  const p = createPoint(x, y, 6, { pinned: true, kind: 'pin' });
  return finishBody(world, {
    kind: 'pin',
    label: 'Pin',
    points: [p],
    constraints: [],
    edges: null,
    rigid: false,
    color: '#f4d35e',
    removable: true,
  });
}

/** A spring between the nearest points of two different bodies. */
export function spawnSpring(world, bodyA, bodyB) {
  if (!bodyA || !bodyB || bodyA === bodyB) return null;
  let bestA = bodyA.points[0];
  let bestB = bodyB.points[0];
  let best = Infinity;
  for (const a of bodyA.points) {
    for (const b of bodyB.points) {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < best) { best = d; bestA = a; bestB = b; }
    }
  }
  const c = createConstraint(bestA, bestB, 0.35, 'spring');
  addConstraintToWorld(world, c);
  const spring = {
    kind: 'spring',
    label: 'Spring',
    points: [bestA, bestB],
    constraints: [c],
    edges: null,
    rigid: false,
    color: '#06d6a0',
    removable: true,
    id: nextBodyId++,
  };
  world.bodies.push(spring);
  return spring;
}

/** The golden crate: the payload of the Goal Rush challenge. */
export function spawnCrate(world, cx, cy) {
  return spawnBlock(world, cx, cy, 56, 56, 0, {
    kind: 'crate',
    label: 'Golden crate',
    material: 'gold',
    color: '#f4d35e',
    edgeColor: '#a67c00',
  });
}

/** A collectible star token that floats and spins. */
export function spawnStar(world, cx, cy) {
  const body = spawnBall(world, cx, cy, 16, { label: 'Star', color: '#ffd60a' });
  body.kind = 'star';
  body.points[0].pinned = true; // floats in place until collected
  body.points[0].radius = 16;
  body.collected = false;
  return body;
}

/** A static ramp wedge the player can roll things down. */
export function spawnRamp(world, cx, cy, w, angle) {
  return spawnBlock(world, cx, cy, w, 16, angle, {
    kind: 'ramp',
    label: 'Ramp',
    material: 'wood',
    color: '#b08968',
    edgeColor: '#7f5539',
  });
}

// TUMBLEWORKS — verlet physics engine.
// One clear job: move points, satisfy constraints, resolve collisions.
// Everything in the world is a point (with a radius) plus distance constraints
// between points, so boxes, planks, ropes and wheels are all the same math.

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const GROUND_Y = 640;
export const GRAVITY = 0.42;
export const AIR_DRAG = 0.999;
export const CONSTRAINT_ITERATIONS = 6;
export const SUBSTEPS = 2; // half-gravity substeps: gentler contacts, stable stacks

/** Make one verlet point. `radius` is its collision size; `pinned` never moves. */
export function createPoint(x, y, radius, options = {}) {
  return {
    x, y, px: x, py: y,
    radius,
    pinned: Boolean(options.pinned),
    invMass: options.pinned ? 0 : (options.invMass ?? 1),
    friction: options.friction ?? 0.35,
    bounce: options.bounce ?? 0.25,
    kind: options.kind ?? 'point',
    body: null, // back-reference to the body this point belongs to
    id: options.id ?? 0,
  };
}

/** Make a distance constraint between two points. `stiffness` 1 = rigid. */
export function createConstraint(a, b, stiffness = 1, kind = 'rigid') {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { a, b, rest: Math.hypot(dx, dy), stiffness, kind };
}

/** The world: every point, constraint and body, plus the step function. */
export function createPhysicsWorld() {
  return {
    points: [],
    constraints: [],
    bodies: [],
    gravity: GRAVITY,
    time: 0,
  };
}

export function addPointToWorld(world, point) {
  world.points.push(point);
  return point;
}

export function addConstraintToWorld(world, constraint) {
  world.constraints.push(constraint);
  return constraint;
}

export function registerBody(world, body) {
  world.bodies.push(body);
  for (const p of body.points) p.body = body;
  return body;
}

export function removeBodyFromWorld(world, body) {
  world.bodies = world.bodies.filter((b) => b !== body);
  const doomed = new Set(body.points);
  world.points = world.points.filter((p) => !doomed.has(p));
  world.constraints = world.constraints.filter(
    (c) => !doomed.has(c.a) && !doomed.has(c.b),
  );
}

/** One verlet integration step for every free point. `gravityScale` splits a
 *  frame's gravity across substeps so contacts stay gentle. */
export function integratePoints(world, gravityScale = 1) {
  for (const p of world.points) {
    if (p.pinned) continue;
    const vx = (p.x - p.px) * AIR_DRAG;
    const vy = (p.y - p.py) * AIR_DRAG;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + world.gravity * gravityScale;
  }
}

/**
 * Satisfy every distance constraint, a few relaxed passes. Alternate the
 * sweep direction each pass: a fixed Gauss-Seidel order creeps stacked
 * bodies sideways, and alternating cancels that bias.
 */
export function satisfyConstraints(world) {
  const list = world.constraints;
  for (let iter = 0; iter < CONSTRAINT_ITERATIONS; iter++) {
    const forward = iter % 2 === 0;
    for (let k = 0; k < list.length; k++) {
      const c = forward ? list[k] : list[list.length - 1 - k];
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = ((dist - c.rest) / dist) * c.stiffness;
      const wSum = c.a.invMass + c.b.invMass;
      if (wSum === 0) continue;
      const aShare = (c.a.invMass / wSum) * diff;
      const bShare = (c.b.invMass / wSum) * diff;
      c.a.x += dx * aShare;
      c.a.y += dy * aShare;
      c.b.x -= dx * bShare;
      c.b.y -= dy * bShare;
    }
  }
}

/** Keep points inside the arena and on top of the ground. */
export function collideWithArena(world) {
  for (const p of world.points) {
    if (p.pinned) continue;
    if (p.y + p.radius > GROUND_Y) {
      p.y = GROUND_Y - p.radius;
      // ground friction: bleed horizontal velocity on impact
      const vx = p.x - p.px;
      p.px = p.x - vx * (1 - p.friction);
    }
    if (p.x - p.radius < 0) { p.x = p.radius; }
    if (p.x + p.radius > WORLD_WIDTH) { p.x = WORLD_WIDTH - p.radius; }
    if (p.y - p.radius < 0) { p.y = p.radius; }
  }
}

/** Push two overlapping points apart, heavier one moves less.
 *  Two rigid bodies never push point-to-point: their contact runs through
 *  the edge collision, which is face-based and stable. Point pushes between
 *  two corners act like a ball balanced on a ball — any offset grows.
 */
export function collidePointPairs(world) {
  const pts = world.points;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    for (let j = i + 1; j < pts.length; j++) {
      const b = pts[j];
      if (a.pinned && b.pinned) continue;
      // Points of the same rigid body never collide with each other.
      if (a.body && a.body === b.body && a.body.rigid) continue;
      // Two rigid bodies meet face to face through the edge collision.
      if (a.body?.rigid && b.body?.rigid) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq === 0) continue;
      const dist = Math.sqrt(distSq);
      const overlap = (minDist - dist) / dist;
      const wSum = a.invMass + b.invMass;
      if (wSum === 0) continue;
      const aShare = (a.invMass / wSum) * overlap;
      const bShare = (b.invMass / wSum) * overlap;
      a.x -= dx * aShare;
      a.y -= dy * aShare;
      b.x += dx * bShare;
      b.y += dy * bShare;
    }
  }
}

/**
 * Push points out of the edges of rigid bodies: each body edge is a segment,
 * and any foreign point closer than its radius gets pushed out along the
 * normal. Only the nearest edge pushes a point: a corner shared by two edges
 * would otherwise shove a resting point sideways, and stacks creep apart.
 * Pushes are computed from one snapshot of positions and applied after the
 * pass, so a push never tilts the geometry the next push reads.
 */
export function collidePointsWithBodyEdges(world) {
  const pushes = [];
  for (const body of world.bodies) {
    if (!body.edges) continue;
    const edgeRadius = body.edgeRadius ?? 2;
    for (const p of world.points) {
      if (p.body === body) continue;
      if (p.pinned) continue;
      const minDist = p.radius + edgeRadius;
      let best = null;
      for (const [p1, p2] of body.edges) {
        const ex = p2.x - p1.x;
        const ey = p2.y - p1.y;
        const lenSq = ex * ex + ey * ey || 0.0001;
        const t = ((p.x - p1.x) * ex + (p.y - p1.y) * ey) / lenSq;
        // Face contact extends a little past each end (a rounded corner):
        // a point just past the edge is still pushed along the face normal,
        // never sideways away from the corner, or stacks creep apart.
        const margin = minDist / Math.sqrt(lenSq);
        let cx;
        let cy;
        let dist;
        if (t >= -margin && t <= 1 + margin) {
          cx = p1.x + ex * t;
          cy = p1.y + ey * t;
          dist = Math.hypot(p.x - cx, p.y - cy);
          if (dist === 0) continue;
        } else {
          const clamped = Math.max(0, Math.min(1, t));
          cx = p1.x + ex * clamped;
          cy = p1.y + ey * clamped;
          dist = Math.hypot(p.x - cx, p.y - cy);
          if (dist === 0) continue;
        }
        if (dist >= minDist) continue;
        if (!best || dist < best.dist) {
          const len = Math.sqrt(lenSq) || 1;
          best = { dist, dx: p.x - cx, dy: p.y - cy, tx: ex / len, ty: ey / len };
        }
      }
      if (!best) continue;
      // Push out most of the penetration, leaving a little slop: a hard
      // shove every substep makes the rigid solver ratchet the body sideways.
      const SLOP = 0.5;
      const depth = minDist - best.dist - SLOP;
      if (depth <= 0) continue;
      const push = (depth * 0.8) / best.dist;
      pushes.push([p, best.dx * push, best.dy * push, best.tx, best.ty]);
    }
  }
  for (const [p, dx, dy, tx, ty] of pushes) {
    p.x += dx;
    p.y += dy;
    // Contact friction: bleed the point's velocity along the edge so a
    // resting stack cannot ratchet sideways.
    const vx = p.x - p.px;
    const vy = p.y - p.py;
    const vt = vx * tx + vy * ty;
    const damp = 0.4;
    p.px = p.x - (vx - vt * damp * tx);
    p.py = p.y - (vy - vt * damp * ty);
  }
}

/** Let resting bodies sleep: a body barely moving has its velocity zeroed,
 *  so stacks settle instead of creeping. A shove wakes it up again. */
export function settleSleepingBodies(world) {
  for (const body of world.bodies) {
    let speed = 0;
    for (const p of body.points) speed += Math.hypot(p.x - p.px, p.y - p.py);
    speed /= Math.max(1, body.points.length);
    if (speed > 0.12) continue;
    for (const p of body.points) {
      p.px = p.x;
      p.py = p.y;
    }
  }
}

/** One full simulation step: two half-gravity substeps, each integrating,
 *  constraining and colliding, so resting contacts never explode. */
export function stepPhysics(world) {
  world.time += 1;
  for (let sub = 0; sub < SUBSTEPS; sub++) {
    integratePoints(world, 1 / SUBSTEPS);
    satisfyConstraints(world);
    collidePointPairs(world);
    collidePointsWithBodyEdges(world);
    collideWithArena(world);
    satisfyConstraints(world);
    settleSleepingBodies(world);
  }
}

/** Centre of a body's points, for drawing and scoring. */
export function bodyCenter(body) {
  let x = 0;
  let y = 0;
  for (const p of body.points) { x += p.x; y += p.y; }
  return { x: x / body.points.length, y: y / body.points.length };
}

/** Angle of a body from its first two points, for drawing. */
export function bodyAngle(body) {
  if (body.points.length < 2) return 0;
  const a = body.points[0];
  const b = body.points[1];
  return Math.atan2(b.y - a.y, b.x - a.x);
}

/** Average speed of a body's points, for impact sounds and scoring. */
export function bodySpeed(body) {
  let sum = 0;
  for (const p of body.points) sum += Math.hypot(p.x - p.px, p.y - p.py);
  return sum / body.points.length;
}

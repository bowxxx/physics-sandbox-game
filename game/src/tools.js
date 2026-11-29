// TUMBLEWORKS — build tools and the toolbar.
// One clear job: what each toolbar tool does when the player clicks or drags,
// and which tool is active. Placement lives here; physics lives in physics.js.

import {
  spawnBlock, spawnPlank, spawnBeam, spawnBall, spawnWheel,
  spawnRope, spawnRocket, spawnBomb, spawnPin, spawnSpring,
} from './parts.js';
import { removeBodyFromWorld } from './physics.js';

export const TOOLS = [
  { id: 'grab', label: 'Grab', key: 'G', hint: 'Drag parts around, fling them!' },
  { id: 'block', label: 'Block', key: 'B', hint: 'Click to drop a wooden block. R rotates.' },
  { id: 'plank', label: 'Plank', key: 'P', hint: 'Drag to lay a plank between two points.' },
  { id: 'beam', label: 'Beam', key: 'E', hint: 'Click to drop a heavy steel beam.' },
  { id: 'ball', label: 'Ball', key: 'A', hint: 'Click to drop a bouncy ball.' },
  { id: 'wheel', label: 'Wheel', key: 'W', hint: 'Click to drop a wheel. It rolls!' },
  { id: 'rope', label: 'Rope', key: 'R', hint: 'Drag from a pin or a part to hang a rope.' },
  { id: 'rocket', label: 'Rocket', key: 'K', hint: 'Click to place a rocket. Hold SPACE to fire it.' },
  { id: 'bomb', label: 'Bomb', key: 'O', hint: 'Click to place a bomb. Click it again to detonate.' },
  { id: 'spring', label: 'Spring', key: 'S', hint: 'Click two parts to join them with a spring.' },
  { id: 'pin', label: 'Pin', key: 'N', hint: 'Click to hammer in a fixed anchor pin.' },
  { id: 'erase', label: 'Erase', key: 'X', hint: 'Click a part to remove it.' },
];

export function toolById(id) {
  return TOOLS.find((t) => t.id === id) ?? TOOLS[0];
}

export function toolByKey(key) {
  return TOOLS.find((t) => t.key.toLowerCase() === key.toLowerCase());
}

/** Find the topmost body whose shape contains the point (x, y). */
export function pickBodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.kind === 'pin') {
      const p = b.points[0];
      if (Math.hypot(p.x - x, p.y - y) < 16) return b;
      continue;
    }
    if (b.points.length === 1) {
      const p = b.points[0];
      if (Math.hypot(p.x - x, p.y - y) < (b.radius ?? p.radius) + 4) return b;
      continue;
    }
    if (b.kind === 'rope') {
      for (const p of b.points) {
        if (Math.hypot(p.x - x, p.y - y) < 10) return b;
      }
      continue;
    }
    // Rectangle test: rotate the point into the body's local frame.
    const c = bodyCenterOf(b);
    const angle = bodyAngleOf(b);
    const dx = x - c.x;
    const dy = y - c.y;
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    if (Math.abs(lx) <= b.width / 2 + 4 && Math.abs(ly) <= b.height / 2 + 4) return b;
  }
  return null;
}

function bodyCenterOf(b) {
  let x = 0;
  let y = 0;
  for (const p of b.points) { x += p.x; y += p.y; }
  return { x: x / b.points.length, y: y / b.points.length };
}

function bodyAngleOf(b) {
  if (b.points.length < 2) return 0;
  return Math.atan2(b.points[1].y - b.points[0].y, b.points[1].x - b.points[0].x);
}

/**
 * Place one part for a click tool (block, beam, ball, wheel, rocket, bomb, pin).
 * Returns the new body, or null when the tool needs a drag instead.
 */
export function placeClickPart(world, toolId, x, y, rotation) {
  switch (toolId) {
    case 'block': return spawnBlock(world, x, y, 84, 44, rotation);
    case 'beam': return spawnBeam(world, x, y, 130, rotation);
    case 'ball': return spawnBall(world, x, y, 22 + Math.random() * 8);
    case 'wheel': return spawnWheel(world, x, y, 24);
    case 'rocket': return spawnRocket(world, x, y, rotation - Math.PI / 2);
    case 'bomb': return spawnBomb(world, x, y);
    case 'pin': return spawnPin(world, x, y);
    default: return null;
  }
}

/** Lay a plank or a rope between the drag start and the drag end. */
export function placeDragPart(world, toolId, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 20) return null;
  const angle = Math.atan2(dy, dx);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  if (toolId === 'plank') return spawnPlank(world, cx, cy, Math.min(320, len), angle);
  if (toolId === 'rope') {
    const body = spawnRope(world, x1, y1, x2, y2, {
      segments: Math.max(5, Math.min(18, Math.floor(len / 18))),
    });
    return body;
  }
  return null;
}

/** Erase a body (and its springs) from the world. */
export function eraseBodyAt(world, x, y) {
  const body = pickBodyAt(world, x, y);
  if (!body) return false;
  removeBodyFromWorld(world, body);
  // Springs hold raw points, not bodies: drop any spring touching this body.
  for (const other of [...world.bodies]) {
    if (other.kind !== 'spring') continue;
    if (other.points.some((p) => p.body === body)) removeBodyFromWorld(world, other);
  }
  return true;
}

/** Detonate a bomb body: radial impulse, returns the blast centre. */
export function detonateBomb(world, bomb) {
  const p = bomb.points[0];
  const blastRadius = 260;
  const power = 16;
  for (const q of world.points) {
    if (q === p || q.pinned) continue;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > blastRadius || d === 0) continue;
    const falloff = 1 - d / blastRadius;
    const push = power * falloff;
    q.px -= (dx / d) * push;
    q.py -= (dy / d) * push - 3 * falloff;
  }
  removeBodyFromWorld(world, bomb);
  return { x: p.x, y: p.y };
}

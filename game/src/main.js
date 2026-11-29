// TUMBLEWORKS — a physics sandbox game.
// Bootstrap + main loop: wires input, tools, levels, physics, particles,
// sound and rendering together. The game runs from static files only — no
// network, no libraries, no build step. Open game/index.html and play.

import {
  createPhysicsWorld, stepPhysics, bodyCenter, GROUND_Y,
} from './physics.js';
import {
  createParticleSystem, updateParticles, drawParticles,
  burstExplosion, burstStarSparkle, puffRocketFlame, puffGroundDust,
} from './particles.js';
import {
  createSoundEngine, unlockAudio, playThud, playPop, playBoom, playChime,
  playWinFanfare, playClick, playWhoosh,
} from './audio.js';
import {
  drawBackground, drawGround, drawGoalZone, drawBodies,
} from './render.js';
import {
  LEVELS, loadLevel, collectTouchedStars,
} from './levels.js';
import {
  TOOLS, toolById, pickBodyAt, placeClickPart, placeDragPart,
  eraseBodyAt, detonateBomb,
} from './tools.js';
import { buildDemoShot } from './demo.js';
import {
  drawToolbar, drawLevelBar, drawStatusBar, drawTitleSplash, drawWinBanner,
  toolbarButtonAt, levelButtonAt,
} from './ui.js';
import { createInputState, consumeKey } from './input.js';
import { removeBodyFromWorld } from './physics.js';
import { spawnSpring } from './parts.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280;
canvas.height = 720;

// Report runtime errors into the page so a headless check can see them.
window.addEventListener('error', (event) => {
  const log = document.getElementById('errlog');
  if (log) log.textContent += `ERROR: ${event.message}\n`;
});
window.addEventListener('unhandledrejection', (event) => {
  const log = document.getElementById('errlog');
  if (log) log.textContent += `REJECTION: ${event.reason}\n`;
});

const world = createPhysicsWorld();
const particles = createParticleSystem();
const sound = createSoundEngine();
const input = createInputState(canvas);

const game = {
  started: false,
  paused: false,
  frozen: false, // demo mode: freeze the mid-action pose after the pre-roll
  activeTool: 'grab',
  rotation: 0,
  levelId: 0,
  level: LEVELS[0],
  score: 0,
  stars: 0,
  won: false,
  winTimer: 0,
  grabbedBody: null,
  grabbedPoint: null,
  springFirstBody: null,
  shake: 0,
  time: 0,
};

const params = new URLSearchParams(window.location.search);
const shotNumber = Number(params.get('shot') || 0);
const demoMode = shotNumber >= 1 && shotNumber <= 4;

function startLevel(levelId) {
  game.levelId = levelId;
  game.level = loadLevel(world, levelId);
  game.won = false;
  game.winTimer = 0;
  game.springFirstBody = null;
  game.grabbedBody = null;
}

function reloadCurrentLevel() {
  startLevel(game.levelId);
}

function addScore(points) {
  game.score += points;
}

/** Fire every rocket while SPACE is held (or always, in a demo scene). */
function updateRockets() {
  const firing = (input.spaceHeld || demoMode) && !game.paused;
  for (const b of world.bodies) {
    if (b.kind !== 'rocket') continue;
    b.firing = firing && b.fuel > 0;
    if (!b.firing) continue;
    b.fuel = Math.max(0, b.fuel - 0.0012);
    const angle = Math.atan2(b.points[1].y - b.points[0].y, b.points[1].x - b.points[0].x);
    const thrustAngle = angle - Math.PI / 2;
    // Demo rockets fly gently so they stay in frame for the screenshot.
    const power = 0.55 * (b.thrust === undefined ? 1 : b.thrust);
    for (const p of b.points) {
      p.py -= Math.sin(thrustAngle) * power;
      p.px -= Math.cos(thrustAngle) * power;
    }
    const c = bodyCenter(b);
    const nozzleX = c.x - Math.cos(thrustAngle) * 30;
    const nozzleY = c.y - Math.sin(thrustAngle) * 30;
    puffRocketFlame(particles, nozzleX, nozzleY, thrustAngle);
    if (Math.random() < 0.25) playWhoosh(sound);
  }
}

/** Count down bomb fuses; a spent fuse blows up where the bomb sits. */
function updateBombs() {
  for (const b of [...world.bodies]) {
    if (b.kind !== 'bomb') continue;
    b.fuse -= 1;
    if (b.fuse <= 0) explodeBomb(b);
  }
}

function explodeBomb(bomb) {
  const at = detonateBomb(world, bomb);
  burstExplosion(particles, at.x, at.y);
  playBoom(sound);
  game.shake = 14;
  addScore(5);
}

/** Thuds and dust when fast parts hit the ground. */
function reportImpacts() {
  for (const p of world.points) {
    if (p.pinned) continue;
    const vy = p.y - p.py;
    if (p.y + p.radius >= GROUND_Y - 0.5 && vy > 5) {
      playThud(sound, vy);
      puffGroundDust(particles, p.x, GROUND_Y);
    }
  }
}

/** Handle one pointer click: toolbar, level bar, or the active tool. */
function handleClick(x, y) {
  unlockAudio(sound);
  if (!game.started) {
    game.started = true;
    playClick(sound);
    return;
  }
  const toolButton = toolbarButtonAt(x, y);
  if (toolButton) {
    game.activeTool = toolButton.id;
    game.springFirstBody = null;
    playClick(sound);
    return;
  }
  const levelId = levelButtonAt(x, y, LEVELS.length);
  if (levelId !== null) {
    startLevel(levelId);
    playClick(sound);
    return;
  }
  const tool = game.activeTool;
  if (tool === 'grab') {
    const body = pickBodyAt(world, x, y);
    if (body && body.kind === 'bomb') {
      explodeBomb(body);
      return;
    }
    return; // grabbing is handled by the drag code below
  }
  if (tool === 'erase') {
    if (eraseBodyAt(world, x, y)) playPop(sound);
    return;
  }
  if (tool === 'spring') {
    const body = pickBodyAt(world, x, y);
    if (!body) return;
    if (!game.springFirstBody) {
      game.springFirstBody = body;
      playClick(sound);
    } else {
      const spring = spawnSpring(world, game.springFirstBody, body);
      game.springFirstBody = null;
      if (spring) playPop(sound);
    }
    return;
  }
  if (tool === 'bomb') {
    const body = pickBodyAt(world, x, y);
    if (body && body.kind === 'bomb') {
      explodeBomb(body);
      return;
    }
  }
  if (tool === 'plank' || tool === 'rope') return; // drag tools wait for release
  const placed = placeClickPart(world, tool, x, y, game.rotation);
  if (placed) {
    playPop(sound);
    addScore(2);
  }
}

/** Handle a pointer release: finish drags (plank/rope) or drop a grabbed part. */
function handleRelease(x, y) {
  if (game.grabbedPoint) {
    game.grabbedPoint = null;
    game.grabbedBody = null;
    return;
  }
  const tool = game.activeTool;
  if ((tool === 'plank' || tool === 'rope') && input.dragging) {
    const placed = placeDragPart(
      world, tool, input.dragStartX, input.dragStartY, x, y,
    );
    if (placed) {
      playPop(sound);
      addScore(2);
    }
  }
}

/** While dragging with the grab tool, pull the grabbed point to the pointer. */
function updateGrab() {
  if (!input.pointerDown || game.activeTool !== 'grab') {
    game.grabbedPoint = null;
    game.grabbedBody = null;
    return;
  }
  if (!game.grabbedPoint) {
    const body = pickBodyAt(world, input.pointerX, input.pointerY);
    if (!body || body.kind === 'pin' || body.kind === 'star') return;
    let best = body.points[0];
    let bestDist = Infinity;
    for (const p of body.points) {
      const d = Math.hypot(p.x - input.pointerX, p.y - input.pointerY);
      if (d < bestDist) { bestDist = d; best = p; }
    }
    game.grabbedBody = body;
    game.grabbedPoint = best;
  }
  const p = game.grabbedPoint;
  // Move the point toward the pointer with a springy pull, keeping momentum.
  p.px = p.x;
  p.py = p.y;
  p.x += (input.pointerX - p.x) * 0.45;
  p.y += (input.pointerY - p.y) * 0.45;
}

/** Keyboard shortcuts: tool hotkeys, levels, pause, clear, sound, rotate. */
function handleKeys() {
  for (const tool of TOOLS) {
    if (consumeKey(input, tool.key)) {
      game.activeTool = tool.id;
      game.springFirstBody = null;
      playClick(sound);
    }
  }
  if (consumeKey(input, '1')) startLevel(1);
  if (consumeKey(input, '2')) startLevel(2);
  if (consumeKey(input, '3')) startLevel(3);
  if (consumeKey(input, '0')) startLevel(0);
  if (consumeKey(input, 'p')) game.paused = !game.paused;
  if (consumeKey(input, 'm')) sound.enabled = !sound.enabled;
  if (consumeKey(input, 'r')) game.rotation += Math.PI / 12;
  if (consumeKey(input, 'c')) reloadCurrentLevel();
  if (consumeKey(input, 'delete') || consumeKey(input, 'backspace')) {
    for (const b of [...world.bodies]) removeBodyFromWorld(world, b);
  }
}

/** One frame: input, simulation, goals, then paint everything. */
function frame() {
  game.time += 1;
  handleKeys();
  if (input.clicked) {
    handleClick(input.clicked.x, input.clicked.y);
    input.clicked = null;
  }
  if (input.released) {
    handleRelease(input.released.x, input.released.y);
    input.released = null;
  }

  if (game.started && !game.paused && !game.frozen) {
    updateGrab();
    updateRockets();
    updateBombs();
    stepPhysics(world);
    stepPhysics(world);
    reportImpacts();
    collectTouchedStars(world, (x, y) => {
      burstStarSparkle(particles, x, y);
      playChime(sound);
      game.stars += 1;
      addScore(100);
    });
    if (game.levelId > 0 && !game.won && game.level.isWon && game.level.isWon(world)) {
      game.won = true;
      game.winTimer = 240;
      game.stars += 1;
      addScore(500);
      playWinFanfare(sound);
    }
    updateParticles(particles);
    if (game.winTimer > 0) game.winTimer -= 1;
    if (game.shake > 0) game.shake *= 0.88;
  }

  render();
  requestAnimationFrame(frame);
}

function render() {
  ctx.save();
  if (game.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawBackground(ctx, game.time);
  if (game.levelId === 3) drawGoalZone(ctx, game.time);
  drawGround(ctx);
  drawBodies(ctx, world, game.time);
  drawParticles(ctx, particles);

  // Drag preview: a ghost line for plank and rope drags.
  if (input.pointerDown && input.dragging
    && (game.activeTool === 'plank' || game.activeTool === 'rope')) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(input.dragStartX, input.dragStartY);
    ctx.lineTo(input.pointerX, input.pointerY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawToolbar(ctx, game.activeTool);
  drawLevelBar(ctx, LEVELS.map((l) => l.name), game.levelId, game.score, game.stars);
  const tool = toolById(game.activeTool);
  const hint = game.won
    ? `★ ${game.level.name} complete! Press 0-3 to keep playing.`
    : `${tool.hint}  ·  Level: ${game.level.name}`;
  drawStatusBar(ctx, hint, game.paused, sound.enabled);
  if (game.winTimer > 0) drawWinBanner(ctx, game.level.name, game.score);
  if (!game.started) drawTitleSplash(ctx, game.time);
  ctx.restore();
}

// ---- boot ----
if (demoMode) {
  game.started = true;
  // Shot 3 is the Goal Rush challenge, so its glowing goal zone shows.
  if (shotNumber === 3) {
    game.levelId = 3;
    game.level = LEVELS[3];
  }
  buildDemoShot(world, particles, shotNumber);
  // Freeze the pre-rolled mid-action pose: every screenshot is the same
  // deterministic moment, no matter how fast the browser's frames run.
  game.frozen = true;
} else {
  startLevel(0);
}
window.__tumbleworksReady = true;
requestAnimationFrame(frame);

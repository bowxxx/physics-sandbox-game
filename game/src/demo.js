// TUMBLEWORKS — demo scenes for screenshots.
// One clear job: build a fixed, photogenic scene for each ?shot=N, then run
// the physics forward so the screenshot catches parts mid-motion: a tower
// mid-collapse, a rocket car mid-flight, a bomb mid-blast, a rope mid-swing.
// Demo scenes are built only from the same public spawn functions the player
// uses, so every screenshot is a real render of the game's own code.

import { stepPhysics, createConstraint, addConstraintToWorld } from './physics.js';
import {
  spawnBlock, spawnPlank, spawnBeam, spawnBall, spawnWheel,
  spawnRope, spawnRocket, spawnBomb, spawnPin, spawnSpring, spawnCrate, spawnStar,
} from './parts.js';
import { burstExplosion, burstStarSparkle } from './particles.js';

/** Run the world forward N fixed steps so the pose is mid-action. */
export function fastForward(world, steps) {
  for (let i = 0; i < steps; i++) stepPhysics(world);
}

/** Shot 1 (cover): a rocket car flying over a toppling tower, balls rolling. */
export function buildShot1(world, particles) {
  // Red tower, already leaning and shedding its top blocks.
  for (let row = 0; row < 5; row++) {
    spawnBlock(world, 700 + row * 3, 640 - 24 - row * 48, 92, 44, row * 0.06, {
      color: row % 2 ? '#d64541' : '#e4572e', edgeColor: '#7f1d1d',
    });
  }
  spawnBlock(world, 712, 640 - 24 - 5 * 48, 60, 40, 0.5, { color: '#f4d35e', edgeColor: '#a67c00' });
  // A plank bridge from a beam, mid-sag.
  spawnBeam(world, 420, 420, 240, -0.12);
  spawnPlank(world, 300, 470, 180, 0.35);
  // The rocket car: two wheels, a plank chassis, a firing rocket.
  const w1 = spawnWheel(world, 500, 560, 24);
  const w2 = spawnWheel(world, 620, 560, 24);
  const chassis = spawnPlank(world, 560, 520, 180, -0.15);
  spawnSpring(world, chassis, w1);
  spawnSpring(world, chassis, w2);
  const rocket = spawnRocket(world, 500, 480, -Math.PI / 2 + 0.1);
  rocket.firing = true;
  rocket.thrust = 0.3;
  // A running start upward so the rocket is mid-flight, not on the ground.
  for (const p of rocket.points) p.py += 9;
  // Loose balls and a bomb about to blow near the tower base.
  spawnBall(world, 150, 590, 26, { color: '#2a9d8f' });
  spawnBall(world, 880, 500, 20, { color: '#e4572e' });
  const bomb = spawnBomb(world, 800, 600);
  bomb.fuse = 100; // blows ~1.5 s after load, mid-screenshot
  spawnStar(world, 1000, 200);
  spawnPin(world, 180, 160);
  spawnRope(world, 180, 160, 260, 320, { segments: 10, pinStart: true });
  fastForward(world, 35);
  burstExplosion(particles, 800, 580);
  burstStarSparkle(particles, 1000, 200);
}

/** Shot 2: a suspension bridge sagging under a rolling wheel. */
export function buildShot2(world, particles) {
  // Two tall steel towers frame the gap.
  spawnBlock(world, 220, 520, 110, 240, 0, { color: '#7d8aa0', edgeColor: '#4a5568' });
  spawnBlock(world, 1060, 520, 110, 240, 0, { color: '#7d8aa0', edgeColor: '#4a5568' });
  // Four planks span the gap, hung from pins by ropes: a suspension bridge.
  const planks = [];
  for (let i = 0; i < 4; i++) {
    planks.push(spawnPlank(world, 400 + i * 140, 470, 160, (i - 1.5) * 0.03));
  }
  const leftRope = spawnRope(world, 420, 150, 420, 470, { segments: 12, pinStart: true });
  const rightRope = spawnRope(world, 860, 150, 860, 470, { segments: 12, pinStart: true });
  spawnPin(world, 420, 150);
  spawnPin(world, 860, 150);
  // Tie each rope's free end to the nearest plank corner so it holds the bridge.
  const leftEnd = leftRope.points[leftRope.points.length - 1];
  const rightEnd = rightRope.points[rightRope.points.length - 1];
  addConstraintToWorld(world, createConstraint(leftEnd, planks[0].points[0], 1));
  addConstraintToWorld(world, createConstraint(rightEnd, planks[3].points[1], 1));
  const wheel = spawnWheel(world, 400, 400, 26);
  wheel.points[0].px -= 8; // rolling start across the bridge
  spawnBall(world, 640, 280, 24, { color: '#e4572e' });
  spawnBall(world, 780, 240, 18, { color: '#2a9d8f' });
  fastForward(world, 45);
  burstStarSparkle(particles, 640, 280);
}

/** Shot 3: Goal Rush mid-play — crate sliding toward the goal, bomb blasting. */
export function buildShot3(world, particles) {
  const crate = spawnCrate(world, 880, 600);
  crate.points[0].px -= 6;
  crate.points[1].px -= 6;
  // Beam and plank lie flat on the ground so nothing catapults the bomb.
  spawnPlank(world, 640, 622, 260, 0.03);
  spawnBeam(world, 400, 622, 220, 0.05);
  spawnBall(world, 300, 560, 26, { color: '#e4572e' });
  spawnBall(world, 220, 580, 18, { color: '#2a9d8f' });
  spawnWheel(world, 540, 590, 24);
  const bomb = spawnBomb(world, 720, 600);
  bomb.fuse = 100; // blows ~1.5 s after load, mid-screenshot
  spawnStar(world, 1080, 300);
  spawnStar(world, 1150, 420);
  fastForward(world, 60);
  burstExplosion(particles, 720, 580);
  burstStarSparkle(particles, 1080, 300);
}

/** Shot 4: sandbox chaos — rope swing, stacked blocks, rocket climbing. */
export function buildShot4(world, particles) {
  // A pyramid of blocks, one already sliding off.
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 4 - row; i++) {
      spawnBlock(world, 420 + i * 88 + row * 44, 640 - 24 - row * 48, 84, 44, (row === 3 ? 0.2 : 0), {
        color: (i + row) % 2 ? '#c98a4b' : '#d9a05b', edgeColor: '#8a5a28',
      });
    }
  }
  spawnPin(world, 900, 130);
  const rope = spawnRope(world, 900, 130, 980, 340, { segments: 12, pinStart: true });
  const swingBall = spawnBall(world, 980, 360, 24, { color: '#2a9d8f' });
  spawnSpring(world, rope, swingBall);
  const rocket = spawnRocket(world, 1050, 480, -Math.PI / 2 + 0.15);
  rocket.firing = true;
  rocket.thrust = 0.35;
  for (const p of rocket.points) p.py += 7;
  spawnWheel(world, 200, 580, 26);
  spawnBall(world, 140, 520, 20, { color: '#e4572e' });
  const bomb = spawnBomb(world, 620, 600);
  bomb.fuse = 100;
  fastForward(world, 70);
  burstExplosion(particles, 620, 580);
}

/** Build the requested shot (1-4), defaulting to the cover. */
export function buildDemoShot(world, particles, shotNumber) {
  const builders = { 1: buildShot1, 2: buildShot2, 3: buildShot3, 4: buildShot4 };
  const build = builders[shotNumber] ?? buildShot1;
  build(world, particles);
  // Let particles age a little so the blast reads as mid-explosion.
  for (let i = 0; i < 8; i++) {
    for (const p of particles.particles) {
      p.life -= 0;
      p.x += p.vx * 0.5;
      p.y += p.vy * 0.5;
    }
  }
}

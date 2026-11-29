// TUMBLEWORKS — challenges: goals beyond free play.
// One clear job: define each level (its setup, its win test, its hint) and
// check the win test every frame. Free play is level 0: no goal, just build.

import { bodyCenter, bodyAngle, removeBodyFromWorld } from './physics.js';
import {
  spawnBlock, spawnBall, spawnCrate, spawnStar, spawnRamp, spawnPlank,
} from './parts.js';

/** The goal zone for Goal Rush: a glowing rectangle on the ground. */
export const GOAL_ZONE = { x: 1120, y: 560, w: 110, h: 80 };

export const LEVELS = [
  {
    id: 0,
    name: 'Free Play',
    hint: 'Build anything — blocks, wheels, rockets, bombs. Press 1-3 for a challenge.',
    setup: null,
  },
  {
    id: 1,
    name: 'Topple the Tower',
    hint: 'Knock the red tower down! Its crown must touch the ground. Bombs help.',
    setup(world) {
      // A tall red tower, perfectly vertical and stable until the player hits it.
      for (let row = 0; row < 6; row++) {
        const y = 640 - 24 - row * 50;
        spawnBlock(world, 640, y, 92, 44, 0, {
          color: row % 2 ? '#d64541' : '#e4572e', edgeColor: '#7f1d1d',
        });
      }
      spawnBlock(world, 640, 640 - 24 - 6 * 50, 60, 40, 0, {
        color: '#f4d35e', edgeColor: '#a67c00',
      });
      spawnBall(world, 300, 560, 26, { color: '#2a9d8f' });
      spawnBall(world, 240, 580, 20, { color: '#2a9d8f' });
    },
    isWon(world) {
      // Won when at least two red tower blocks have been knocked away from
      // the tower's column or tipped over — a standing tower counts for nothing.
      let fallen = 0;
      for (const b of world.bodies) {
        if (b.kind !== 'block' || b.material !== 'wood') continue;
        if (b.color !== '#d64541' && b.color !== '#e4572e') continue;
        const c = bodyCenter(b);
        const tipped = Math.abs(bodyAngle(b)) > 0.6;
        const displaced = Math.abs(c.x - 640) > 60;
        if (tipped || displaced) fallen++;
      }
      return fallen >= 2;
    },
  },
  {
    id: 2,
    name: 'Star Collector',
    hint: 'Collect all 3 stars! Touch a star with any ball, block or wheel.',
    setup(world) {
      spawnStar(world, 300, 220);
      spawnStar(world, 640, 150);
      spawnStar(world, 980, 240);
      spawnRamp(world, 250, 560, 260, -0.5);
      spawnRamp(world, 1030, 560, 260, 0.5);
      spawnBall(world, 640, 560, 24, { color: '#e4572e' });
      spawnBall(world, 560, 580, 18, { color: '#2a9d8f' });
    },
    isWon(world) {
      return world.bodies.filter((b) => b.kind === 'star' && !b.collected).length === 0;
    },
  },
  {
    id: 3,
    name: 'Goal Rush',
    hint: 'Push the golden crate into the glowing goal zone on the right!',
    setup(world) {
      spawnCrate(world, 420, 600);
      spawnPlank(world, 700, 500, 220, 0.35);
      spawnBall(world, 250, 580, 24, { color: '#e4572e' });
      spawnBall(world, 180, 590, 18, { color: '#2a9d8f' });
    },
    isWon(world) {
      for (const b of world.bodies) {
        if (b.kind !== 'crate') continue;
        const c = bodyCenter(b);
        if (c.x > GOAL_ZONE.x - GOAL_ZONE.w / 2 && c.x < GOAL_ZONE.x + GOAL_ZONE.w / 2
          && c.y > GOAL_ZONE.y - GOAL_ZONE.h / 2 && c.y < GOAL_ZONE.y + GOAL_ZONE.h / 2) {
          return true;
        }
      }
      return false;
    },
  },
];

/** Remove every player-built body, keep the ground and the level's own setup. */
export function clearPlayerBodies(world) {
  for (const b of [...world.bodies]) removeBodyFromWorld(world, b);
}

/** Load a level: clear the world, run its setup, return its definition. */
export function loadLevel(world, levelId) {
  clearPlayerBodies(world);
  const level = LEVELS[levelId] ?? LEVELS[0];
  if (level.setup) level.setup(world);
  return level;
}

/** Touch test: a star is collected when any other body comes close to it. */
export function collectTouchedStars(world, onCollect) {
  for (const star of world.bodies) {
    if (star.kind !== 'star' || star.collected) continue;
    const sc = bodyCenter(star);
    for (const b of world.bodies) {
      if (b === star || b.kind === 'star') continue;
      const c = bodyCenter(b);
      const d = Math.hypot(c.x - sc.x, c.y - sc.y);
      if (d < 70) {
        star.collected = true;
        removeBodyFromWorld(world, star);
        onCollect(sc.x, sc.y);
        break;
      }
    }
  }
}

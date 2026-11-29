// TUMBLEWORKS — particle effects.
// One clear job: sparks, smoke, dust, debris and star bursts that show force.
// Particles are pure visuals: they never touch the physics world.

export function createParticleSystem() {
  return { particles: [] };
}

function addParticle(system, p) {
  if (system.particles.length > 600) system.particles.shift();
  system.particles.push(p);
}

/** Wood chips and dust when two parts smack together. */
export function burstImpactDust(system, x, y, strength) {
  const n = Math.min(14, 3 + Math.floor(strength));
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 0.5 + Math.random() * strength * 0.35;
    addParticle(system, {
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6,
      life: 26 + Math.random() * 18, maxLife: 44,
      size: 2 + Math.random() * 3.5,
      color: Math.random() < 0.5 ? '#c98a4b' : '#e8dcc8',
      gravity: 0.18, kind: 'dust',
    });
  }
}

/** Hot sparks and a flash when a bomb goes off. */
export function burstExplosion(system, x, y) {
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 1 + Math.random() * 7;
    addParticle(system, {
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 30 + Math.random() * 26, maxLife: 56,
      size: 2 + Math.random() * 4,
      color: ['#ffd60a', '#ff8500', '#ef476f', '#ffffff'][i % 4],
      gravity: 0.12, kind: 'spark',
    });
  }
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 0.3 + Math.random() * 1.4;
    addParticle(system, {
      x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 8,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.4,
      life: 50 + Math.random() * 40, maxLife: 90,
      size: 8 + Math.random() * 12,
      color: '#6c757d', gravity: -0.02, kind: 'smoke',
    });
  }
  addParticle(system, {
    x, y, vx: 0, vy: 0, life: 9, maxLife: 9,
    size: 90, color: '#fff3b0', gravity: 0, kind: 'flash',
  });
}

/** Rocket exhaust: flame + smoke trailing behind the nozzle. */
export function puffRocketFlame(system, x, y, angle) {
  const backX = x - Math.cos(angle) * 30;
  const backY = y - Math.sin(angle) * 30;
  addParticle(system, {
    x: backX + (Math.random() - 0.5) * 8,
    y: backY + (Math.random() - 0.5) * 8,
    vx: -Math.cos(angle) * (2 + Math.random() * 2) + (Math.random() - 0.5),
    vy: -Math.sin(angle) * (2 + Math.random() * 2) + (Math.random() - 0.5),
    life: 16 + Math.random() * 10, maxLife: 26,
    size: 4 + Math.random() * 6,
    color: ['#ffd60a', '#ff8500', '#ffea00'][Math.floor(Math.random() * 3)],
    gravity: -0.05, kind: 'flame',
  });
}

/** Golden sparkle when a star is collected or a level is won. */
export function burstStarSparkle(system, x, y) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const s = 1.5 + Math.random() * 2.5;
    addParticle(system, {
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 34 + Math.random() * 20, maxLife: 54,
      size: 2.5 + Math.random() * 3,
      color: i % 2 ? '#ffd60a' : '#ffffff',
      gravity: 0.06, kind: 'spark',
    });
  }
}

/** A puff of dust where a wheel or block scrapes the ground. */
export function puffGroundDust(system, x, y) {
  addParticle(system, {
    x: x + (Math.random() - 0.5) * 10, y: y - 2,
    vx: (Math.random() - 0.5) * 0.8, vy: -0.4 - Math.random() * 0.5,
    life: 20 + Math.random() * 12, maxLife: 32,
    size: 3 + Math.random() * 4, color: '#d9c7a7',
    gravity: 0.05, kind: 'dust',
  });
}

/** Move every particle one frame and drop the dead ones. */
export function updateParticles(system) {
  for (const p of system.particles) {
    p.life -= 1;
    p.vy += p.gravity;
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.985;
    p.vy *= 0.985;
  }
  system.particles = system.particles.filter((p) => p.life > 0);
}

/** Draw every particle as a fading circle (flash draws as a ring). */
export function drawParticles(ctx, system) {
  for (const p of system.particles) {
    const t = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = p.kind === 'smoke' ? t * 0.35 : t;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, p.size * (p.kind === 'flash' ? (1 - t) + 0.4 : t)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

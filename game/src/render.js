// TUMBLEWORKS — renderer.
// One clear job: draw the world on the canvas — sky, hills, ground, goal zone,
// every body with its material texture, ropes, springs, rockets and pins.
// Nothing here moves the simulation; it only paints the current state.

import { bodyCenter, bodyAngle, GROUND_Y, WORLD_WIDTH, WORLD_HEIGHT } from './physics.js';
import { GOAL_ZONE } from './levels.js';

/** Paint the sky gradient, sun, drifting clouds and distant hills. */
export function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  sky.addColorStop(0, '#7ec8e3');
  sky.addColorStop(0.55, '#b8e0f0');
  sky.addColorStop(1, '#fde8c8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Sun with a soft halo.
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.arc(1120, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 214, 10, 0.25)';
  ctx.beginPath();
  ctx.arc(1120, 90, 62, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 0.12) % (WORLD_WIDTH + 240)) - 120;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills.
  ctx.fillStyle = '#8ec9a3';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(220, 470, 480, GROUND_Y);
  ctx.quadraticCurveTo(760, 500, 1020, GROUND_Y);
  ctx.quadraticCurveTo(1180, 560, WORLD_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6fb98a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(340, 540, 700, GROUND_Y);
  ctx.quadraticCurveTo(1000, 580, WORLD_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

/** Paint the grassy ground strip and its dirt underside. */
export function drawGround(ctx) {
  ctx.fillStyle = '#7cb668';
  ctx.fillRect(0, GROUND_Y, WORLD_WIDTH, 16);
  ctx.fillStyle = '#8a5a28';
  ctx.fillRect(0, GROUND_Y + 16, WORLD_WIDTH, WORLD_HEIGHT - GROUND_Y - 16);
  ctx.fillStyle = '#6f4520';
  for (let x = 12; x < WORLD_WIDTH; x += 46) {
    ctx.fillRect(x, GROUND_Y + 34, 18, 8);
    ctx.fillRect(x + 22, GROUND_Y + 56, 14, 7);
  }
  // Grass tufts.
  ctx.strokeStyle = '#5da24e';
  ctx.lineWidth = 2;
  for (let x = 20; x < WORLD_WIDTH; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 4, GROUND_Y - 7);
    ctx.moveTo(x + 6, GROUND_Y);
    ctx.lineTo(x + 9, GROUND_Y - 6);
    ctx.stroke();
  }
}

/** Paint the glowing goal zone for the Goal Rush challenge. */
export function drawGoalZone(ctx, time) {
  const pulse = 0.55 + Math.sin(time * 0.06) * 0.2;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#06d6a0';
  ctx.fillRect(GOAL_ZONE.x - GOAL_ZONE.w / 2, GOAL_ZONE.y - GOAL_ZONE.h / 2, GOAL_ZONE.w, GOAL_ZONE.h);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(GOAL_ZONE.x - GOAL_ZONE.w / 2, GOAL_ZONE.y - GOAL_ZONE.h / 2, GOAL_ZONE.w, GOAL_ZONE.h);
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL', GOAL_ZONE.x, GOAL_ZONE.y + 7);
  ctx.restore();
}

function drawWoodGrain(ctx, w, h) {
  ctx.strokeStyle = 'rgba(120, 70, 20, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 6, (i * h) / 4);
    ctx.lineTo(w / 2 - 6, (i * h) / 4 + 3);
    ctx.stroke();
  }
}

function drawSteelRivets(ctx, w, h) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (const sx of [-w / 2 + 10, w / 2 - 10]) {
    for (const sy of [-h / 2 + 5, h / 2 - 5]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Paint one rigid rectangle body (block, plank, beam, crate, ramp, rocket). */
export function drawBoxBody(ctx, body) {
  const c = bodyCenter(body);
  const angle = bodyAngle(body);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  const w = body.width;
  const h = body.height;
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body.color);
  grad.addColorStop(1, shadeColor(body.color, -28));
  ctx.fillStyle = grad;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = body.edgeColor;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  if (body.material === 'wood') drawWoodGrain(ctx, w, h);
  if (body.material === 'steel') drawSteelRivets(ctx, w, h);
  if (body.kind === 'crate') {
    ctx.strokeStyle = body.edgeColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, h / 2);
    ctx.moveTo(w / 2, -h / 2); ctx.lineTo(-w / 2, h / 2);
    ctx.stroke();
  }
  if (body.kind === 'rocket') {
    // Nose cone, window and fins.
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    ctx.lineTo(0, -h / 2 - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7ec8e3';
    ctx.beginPath();
    ctx.arc(0, -6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8f1d3a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f4d35e';
    ctx.fillRect(-w / 2 - 6, h / 2 - 12, 6, 14);
    ctx.fillRect(w / 2, h / 2 - 12, 6, 14);
    if (body.firing) {
      const flick = 18 + Math.random() * 14;
      ctx.fillStyle = '#ff8500';
      ctx.beginPath();
      ctx.moveTo(-10, h / 2);
      ctx.lineTo(10, h / 2);
      ctx.lineTo(0, h / 2 + flick + 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      ctx.moveTo(-6, h / 2);
      ctx.lineTo(6, h / 2);
      ctx.lineTo(0, h / 2 + flick);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Paint one round body: ball, wheel, bomb or star. */
export function drawRoundBody(ctx, body, time) {
  const p = body.points[0];
  const r = body.radius ?? p.radius;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (body.kind === 'wheel') {
    ctx.fillStyle = body.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Spokes rotate with travel so the roll reads on screen.
    const spin = (p.x * 0.05) % (Math.PI * 2);
    ctx.strokeStyle = body.hubColor;
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
      ctx.stroke();
    }
    ctx.fillStyle = body.hubColor;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.kind === 'bomb') {
    ctx.fillStyle = body.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Sparking fuse, blinking faster as the fuse runs out.
    const blink = Math.sin(time * 0.5) > 0;
    ctx.strokeStyle = '#8a5a28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(8, -r - 10, 14, -r - 6);
    ctx.stroke();
    if (blink) {
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      ctx.arc(14, -r - 6, 4 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.35, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.kind === 'star') {
    drawStarShape(ctx, 0, 0, r + 6, r * 0.45, time * 0.03);
  } else {
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.25, body.color);
    grad.addColorStop(1, shadeColor(body.color, -35));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = body.edgeColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** Five-pointed star, slowly rotating, for collectible stars. */
export function drawStarShape(ctx, x, y, outer, inner, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = '#ffd60a';
  ctx.strokeStyle = '#e9a319';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Paint a rope as a chain of links, or a spring as a zig-zag coil. */
export function drawLinkBody(ctx, body) {
  if (body.kind === 'rope') {
    ctx.strokeStyle = body.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(body.points[0].x, body.points[0].y);
    for (const p of body.points) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.fillStyle = '#b98a2f';
    for (const p of body.points) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (body.kind === 'spring') {
    const a = body.points[0];
    const b = body.points[1];
    const coils = 7;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.strokeStyle = body.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    for (let i = 1; i < coils; i++) {
      const t = i / coils;
      const off = (i % 2 === 0 ? 9 : -9);
      ctx.lineTo(a.x + dx * t + nx * off, a.y + dy * t + ny * off);
    }
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

/** Paint a pin anchor as a brass thumbtack. */
export function drawPinBody(ctx, body) {
  const p = body.points[0];
  ctx.fillStyle = body.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a67c00';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(p.x - 2, p.y - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

/** Paint every body in the world, back to front by kind. */
export function drawBodies(ctx, world, time) {
  for (const b of world.bodies) {
    if (b.kind === 'rope' || b.kind === 'spring') drawLinkBody(ctx, b);
    else if (b.kind === 'pin') drawPinBody(ctx, b);
    else if (b.points.length === 1) drawRoundBody(ctx, b, time);
    else drawBoxBody(ctx, b);
  }
}

/** Darken or lighten a hex colour by `amount` (-100..100). */
export function shadeColor(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

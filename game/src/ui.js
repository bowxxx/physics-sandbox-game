// TUMBLEWORKS — toolbar and HUD.
// One clear job: draw the build toolbar, the level bar and the status line on
// the canvas, and answer "which button is under this point". The toolbar is
// drawn, not DOM, so it appears in screenshots exactly as the player sees it.

import { TOOLS } from './tools.js';

export const TOOLBAR = { x: 10, y: 10, buttonW: 62, buttonH: 52, gap: 6, height: 62 };
export const LEVEL_BAR = { x: 10, y: 78, height: 30 };

/** Pixel rectangles of every toolbar button, in toolbar order. */
export function toolbarButtons() {
  return TOOLS.map((tool, i) => ({
    tool,
    x: TOOLBAR.x + i * (TOOLBAR.buttonW + TOOLBAR.gap),
    y: TOOLBAR.y,
    w: TOOLBAR.buttonW,
    h: TOOLBAR.buttonH,
  }));
}

/** Which toolbar button sits under (x, y), or null. */
export function toolbarButtonAt(x, y) {
  for (const b of toolbarButtons()) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.tool;
  }
  return null;
}

/** Which level button (0-3) sits under (x, y), or null. */
export function levelButtonAt(x, y, count = 4) {
  if (y < LEVEL_BAR.y || y > LEVEL_BAR.y + LEVEL_BAR.height) return null;
  const w = 190;
  for (let i = 0; i < count; i++) {
    const bx = LEVEL_BAR.x + i * (w + 8);
    if (x >= bx && x <= bx + w) return i;
  }
  return null;
}

function drawToolIcon(ctx, toolId, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 2.5;
  switch (toolId) {
    case 'grab':
      ctx.strokeStyle = '#2b2d42';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -9); ctx.moveTo(0, 9); ctx.lineTo(0, 14);
      ctx.moveTo(-14, 0); ctx.lineTo(-9, 0); ctx.moveTo(9, 0); ctx.lineTo(14, 0); ctx.stroke();
      break;
    case 'block':
      ctx.fillStyle = '#c98a4b'; ctx.strokeStyle = '#8a5a28';
      ctx.fillRect(-13, -9, 26, 18); ctx.strokeRect(-13, -9, 26, 18);
      break;
    case 'plank':
      ctx.fillStyle = '#d9a05b'; ctx.strokeStyle = '#96682f';
      ctx.save(); ctx.rotate(-0.4); ctx.fillRect(-15, -4, 30, 8); ctx.strokeRect(-15, -4, 30, 8); ctx.restore();
      break;
    case 'beam':
      ctx.fillStyle = '#7d8aa0'; ctx.strokeStyle = '#4a5568';
      ctx.fillRect(-15, -5, 30, 10); ctx.strokeRect(-15, -5, 30, 10);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-9, 0, 2, 0, Math.PI * 2); ctx.arc(9, 0, 2, 0, Math.PI * 2); ctx.fill();
      break;
    case 'ball':
      ctx.fillStyle = '#e4572e'; ctx.strokeStyle = '#a83218';
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    case 'wheel':
      ctx.fillStyle = '#2b2d42';
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f4d35e'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.moveTo(0, -8); ctx.lineTo(0, 8); ctx.stroke();
      break;
    case 'rope':
      ctx.strokeStyle = '#b98a2f';
      ctx.beginPath(); ctx.moveTo(-12, -12);
      ctx.quadraticCurveTo(0, 6, 12, -12); ctx.stroke();
      break;
    case 'rocket':
      ctx.fillStyle = '#ef476f';
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(8, 4); ctx.lineTo(-8, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff8500';
      ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(4, 6); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
      break;
    case 'bomb':
      ctx.fillStyle = '#22223b';
      ctx.beginPath(); ctx.arc(0, 2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath(); ctx.arc(6, -9, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'spring':
      ctx.strokeStyle = '#06d6a0';
      ctx.beginPath(); ctx.moveTo(-12, 0);
      for (let i = 1; i < 7; i++) ctx.lineTo(-12 + i * 4, i % 2 ? -7 : 7);
      ctx.lineTo(12, 0); ctx.stroke();
      break;
    case 'pin':
      ctx.fillStyle = '#f4d35e'; ctx.strokeStyle = '#a67c00';
      ctx.beginPath(); ctx.arc(0, -2, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, 12); ctx.stroke();
      break;
    case 'erase':
      ctx.strokeStyle = '#d64541';
      ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.moveTo(9, -9); ctx.lineTo(-9, 9); ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

/** Draw the toolbar: one button per tool, the active one highlighted. */
export function drawToolbar(ctx, activeToolId) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 24, 38, 0.82)';
  const totalW = TOOLS.length * (TOOLBAR.buttonW + TOOLBAR.gap) - TOOLBAR.gap;
  roundRect(ctx, TOOLBAR.x - 6, TOOLBAR.y - 6, totalW + 12, TOOLBAR.height + 2, 10);
  ctx.fill();
  for (const b of toolbarButtons()) {
    const active = b.tool.id === activeToolId;
    ctx.fillStyle = active ? '#ffd60a' : 'rgba(255, 255, 255, 0.14)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      roundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.stroke();
    }
    drawToolIcon(ctx, b.tool.id, b.x + b.w / 2, b.y + 17);
    ctx.fillStyle = active ? '#1d3557' : '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.tool.label, b.x + b.w / 2, b.y + 40);
    ctx.fillStyle = active ? '#1d3557' : 'rgba(255, 255, 255, 0.6)';
    ctx.font = '9px sans-serif';
    ctx.fillText(`[${b.tool.key}]`, b.x + b.w / 2, b.y + 50);
  }
  ctx.restore();
}

/** Draw the level bar: Free Play + 3 challenges, the current one highlighted. */
export function drawLevelBar(ctx, levelNames, currentLevelId, score, stars) {
  ctx.save();
  const w = 190;
  levelNames.forEach((name, i) => {
    const x = LEVEL_BAR.x + i * (w + 8);
    const y = LEVEL_BAR.y;
    const active = i === currentLevelId;
    ctx.fillStyle = active ? '#06d6a0' : 'rgba(20, 24, 38, 0.82)';
    roundRect(ctx, x, y, w, LEVEL_BAR.height, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i === 0 ? '0' : i} · ${name}`, x + 12, y + 20);
  });
  // Score pill on the right of the level bar.
  const pillX = LEVEL_BAR.x + 4 * (w + 8) + 4;
  ctx.fillStyle = 'rgba(20, 24, 38, 0.82)';
  roundRect(ctx, pillX, LEVEL_BAR.y, 250, LEVEL_BAR.height, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`★ ${stars}   Score ${score}`, pillX + 14, LEVEL_BAR.y + 20);
  ctx.restore();
}

/** Draw the hint line and the control hints at the bottom of the screen. */
export function drawStatusBar(ctx, hint, paused, soundOn) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 24, 38, 0.75)';
  ctx.fillRect(0, 688, 1280, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(hint, 14, 708);
  ctx.textAlign = 'right';
  ctx.fillText(
    `${paused ? '⏸ Paused (P)  ' : ''}Space: fire rockets · C: clear · M: sound ${soundOn ? 'on' : 'off'} · Del: erase all`,
    1266, 708,
  );
  ctx.restore();
}

/** Draw the title splash shown until the first click. */
export function drawTitleSplash(ctx, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 28, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('TUMBLEWORKS', 640, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Build it. Break it. Launch it.', 640, 300);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText('A physics sandbox — stack blocks, roll wheels, fire rockets, blow things up.', 640, 340);
  ctx.fillText('Pick a tool above, click to build, grab parts to fling them around.', 640, 368);
  const blink = 0.6 + Math.sin(time * 0.08) * 0.4;
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#06d6a0';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('▶  CLICK ANYWHERE TO PLAY', 640, 440);
  ctx.restore();
}

/** Draw the level-complete banner. */
export function drawWinBanner(ctx, levelName, score) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 214, 160, 0.92)';
  roundRect(ctx, 390, 260, 500, 150, 16);
  ctx.fill();
  ctx.fillStyle = '#073b2e';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('★ LEVEL COMPLETE! ★', 640, 315);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${levelName}  —  Score ${score}`, 640, 355);
  ctx.font = '16px sans-serif';
  ctx.fillText('Press 0 for Free Play or 1-3 for the next challenge', 640, 388);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Rendering for NEON VOID PINBALL: a pseudo-3D tilted table with neon glow walls,
// dome-lit bumpers, a glowing ramp, drop targets, rollover lanes, flippers, the
// plunger, score panel and attract-mode glow. All Canvas 2D with layered gradients.
import { FIELD, THEME, TABLE } from './config.js';
import { WORLD } from './table.js';

const view = { scale: 1, x: 0, y: 0 };

export function computeView(canvas) {
  view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  view.x = (canvas.width - FIELD.width * view.scale) / 2;
  view.y = (canvas.height - FIELD.height * view.scale) / 2;
}

// Project world coordinates onto the tilted trapezoid: higher on the table is
// compressed toward the center (perspective squeeze).
function proj(x, y) {
  const t = y / WORLD.height;
  const squeeze = 1 - 0.18 * (1 - t);           // top rows pulled inward
  const cx = WORLD.width / 2;
  const px = cx + (x - cx) * squeeze;
  const sx = 250 + px * (FIELD.width - 500) / WORLD.width;
  const sy = 60 + t * (FIELD.height - 130);
  return { x: sx, y: sy, squeeze };
}

export function render(ctx, world, ball, state, now) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(view.scale, view.scale);

  drawBackbox(ctx, now);
  drawTableBed(ctx, state);
  drawRampLane(ctx, world, now);
  drawRollovers(ctx, world, now);
  drawDropTargets(ctx, world);
  drawWalls(ctx, world);
  drawSlingshots(ctx, world, now);
  drawBumpers(ctx, world, now);
  drawSpinner(ctx, world, now);
  drawFlippers(ctx, world);
  drawBall(ctx, ball, now);
  drawDrainGlow(ctx, world, now);
  drawHud(ctx, state, now);
  if (state.mode === 'title') drawTitle(ctx, now);
  if (state.mode === 'gameover') drawGameOver(ctx, state);
  ctx.restore();
}

function drawBackbox(ctx, now) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, '#05030d');
  g.addColorStop(0.5, THEME.backdrop);
  g.addColorStop(1, '#05030d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // starfield behind the table
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 137.3) % FIELD.width;
    const y = (i * 91.7) % FIELD.height;
    const tw = 0.5 + 0.5 * Math.sin(now / 900 + i);
    ctx.fillStyle = `rgba(143,125,255,${0.10 + 0.12 * tw})`;
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawTableBed(ctx, state) {
  // Trapezoid bed: top narrower than bottom (perspective).
  const tl = proj(0, 0), tr = proj(WORLD.width, 0);
  const bl = proj(0, WORLD.height), br = proj(WORLD.width, WORLD.height);
  const g = ctx.createLinearGradient(0, tl.y, 0, bl.y);
  g.addColorStop(0, THEME.tableFill2);
  g.addColorStop(1, THEME.tableFill);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  ctx.fill();
  // inner glow ring
  ctx.strokeStyle = 'rgba(90,73,224,0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // faint grid lines that converge with the perspective
  ctx.strokeStyle = 'rgba(143,125,255,0.07)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i += 1) {
    const y = (WORLD.height / 8) * i;
    const l = proj(0, y), r = proj(WORLD.width, y);
    ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke();
  }
  // neon outer frame
  ctx.save();
  ctx.shadowColor = THEME.wallGlow;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = THEME.tableEdge;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawWalls(ctx, world) {
  ctx.save();
  for (const w of world.table.walls) {
    const a = proj(w.ax, w.ay), b = proj(w.bx, w.by);
    ctx.shadowColor = THEME.wallGlow;
    ctx.shadowBlur = w.kind === 'inlane' ? 6 : 14;
    ctx.strokeStyle = w.kind === 'inlane' ? '#3d34a0' : THEME.wall;
    ctx.lineWidth = w.kind === 'inlane' ? 8 : 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBumpers(ctx, world, now) {
  for (const b of world.table.bumpers) {
    const p = proj(b.x, b.y);
    const r = b.r * p.squeeze;
    const col = THEME[b.color];
    const flash = b.flash;
    // dome: radial gradient sphere
    const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
    g.addColorStop(0, mixLight(col, 0.75));
    g.addColorStop(0.55, col);
    g.addColorStop(1, mixDark(col, 0.55));
    ctx.save();
    if (flash > 0) { ctx.shadowColor = col; ctx.shadowBlur = 30 * flash + 10; }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * (1 + flash * 0.12), 0, Math.PI * 2);
    ctx.fill();
    // rim ring
    ctx.strokeStyle = mixLight(col, 0.5 + 0.5 * flash);
    ctx.lineWidth = 4;
    ctx.stroke();
    // specular dot
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(p.x - r * 0.35, p.y - r * 0.45, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // base plate
    ctx.strokeStyle = 'rgba(143,125,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + r * 0.75, r * 1.05, r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSlingshots(ctx, world, now) {
  for (const s of world.table.slingshots) {
    const a = proj(s.ax, s.ay), b = proj(s.bx, s.by);
    ctx.save();
    if (s.flash > 0) { ctx.shadowColor = THEME.sling; ctx.shadowBlur = 26 * s.flash; }
    ctx.strokeStyle = THEME.sling;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDropTargets(ctx, world) {
  for (const t of world.table.dropTargets) {
    const p = proj(t.x, t.y);
    const w = t.w * p.squeeze, h = t.h;
    if (t.down) {
      ctx.fillStyle = 'rgba(143,125,255,0.18)';
      ctx.fillRect(p.x - w / 2, p.y - h / 2, w, 6);
      continue;
    }
    const g = ctx.createLinearGradient(p.x - w / 2, 0, p.x + w / 2, 0);
    g.addColorStop(0, mixDark(THEME.target, 0.4));
    g.addColorStop(0.5, THEME.target);
    g.addColorStop(1, mixDark(THEME.target, 0.4));
    ctx.fillStyle = g;
    ctx.fillRect(p.x - w / 2, p.y - h / 2, w, h);
    ctx.strokeStyle = mixLight(THEME.target, 0.6);
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - w / 2, p.y - h / 2, w, h);
    ctx.fillStyle = '#120a1e';
    ctx.font = `bold ${Math.round(16 * p.squeeze)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t.letter, p.x, p.y);
  }
}

function drawRollovers(ctx, world, now) {
  for (const r of world.table.rollovers) {
    const p = proj(r.x, r.y);
    ctx.save();
    if (r.hit) { ctx.shadowColor = THEME.ramp; ctx.shadowBlur = 16; }
    ctx.strokeStyle = r.hit ? THEME.ramp : 'rgba(143,125,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 20, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (r.hit) {
      ctx.fillStyle = THEME.ramp;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = r.hit ? mixLight(THEME.ramp, 0.5) : 'rgba(207,200,255,0.6)';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.letter, p.x, p.y);
    ctx.restore();
  }
}

function drawRampLane(ctx, world, now) {
  // The ramp drawn as a glowing curve from entry looping over the bumpers.
  const rp = world.table.ramp;
  const a = proj(rp.entry.x, rp.entry.y);
  const c1 = proj(900, 120);
  const c2 = proj(520, 380);
  const e = proj(rp.exit.x, rp.exit.y);
  ctx.save();
  ctx.shadowColor = THEME.ramp;
  ctx.shadowBlur = 12 + rp.glow * 22;
  ctx.strokeStyle = `rgba(61,224,143,${0.55 + rp.glow * 0.45})`;
  ctx.lineWidth = rp.width * 0.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, e.x, e.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawSpinner(ctx, world, now) {
  const p = proj(world.table.spinner.x, world.table.spinner.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(world.table.spinner.angle);
  ctx.fillStyle = 'rgba(255,201,61,0.9)';
  ctx.fillRect(-4, -26, 8, 52);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-4, -26, 8, 52);
  ctx.restore();
}

function drawFlippers(ctx, world) {
  for (const f of world.table.flippers) {
    const base = proj(f.x, f.y);
    const tip = proj(f.x + Math.cos(f.angle) * f.length, f.y + Math.sin(f.angle) * f.length);
    ctx.save();
    ctx.shadowColor = 'rgba(244,244,255,0.6)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = THEME.flipper;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.fillStyle = '#8f7dff';
    ctx.beginPath();
    ctx.arc(base.x, base.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBall(ctx, ball, now) {
  // trail
  for (let i = 0; i < ball.trail.length; i += 1) {
    const t = ball.trail[i];
    const p = proj(t.x, t.y);
    const a = (i / ball.trail.length) * 0.35;
    ctx.fillStyle = `rgba(232,230,255,${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ball.r * p.squeeze * (0.4 + 0.6 * i / ball.trail.length), 0, Math.PI * 2);
    ctx.fill();
  }
  const p = proj(ball.x, ball.y);
  const r = ball.r * p.squeeze;
  // shadow on the bed
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x + 4, p.y + 6, r, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // chrome sphere
  const g = ctx.createRadialGradient(p.x - r * 0.4, p.y - r * 0.45, r * 0.1, p.x, p.y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.4, THEME.ball);
  g.addColorStop(1, '#7d78b8');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawDrainGlow(ctx, world, now) {
  const a = proj(300, world.table.drain.y), b = proj(700, world.table.drain.y);
  const g = ctx.createLinearGradient(0, a.y - 40, 0, a.y);
  g.addColorStop(0, 'rgba(255,61,129,0)');
  g.addColorStop(1, 'rgba(255,61,129,0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(a.x, a.y - 40, b.x - a.x, 40);
}

function drawHud(ctx, state, now) {
  // Backglass score panel above the table.
  ctx.fillStyle = THEME.panel;
  roundRect(ctx, 250, 4, 460, 44, 10);
  ctx.fill();
  ctx.strokeStyle = THEME.accent;
  ctx.lineWidth = 2;
  roundRect(ctx, 250, 4, 460, 44, 10);
  ctx.stroke();
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(state.score).padStart(7, '0'), 430, 27);
  ctx.font = '13px monospace';
  ctx.fillStyle = THEME.accent;
  ctx.textAlign = 'left';
  ctx.fillText(`BALL ${state.ball}`, 600, 27);
  ctx.fillText(`x${state.multiplier}`, 660, 27);
  // right side: mission letters
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px monospace';
  const word = 'NEON'.split('').map((ch, i) => state.leftBank[i] ? ch : '_').join(' ');
  ctx.fillStyle = THEME.target;
  ctx.fillText(word, 130, 30);
  const word2 = 'NEON'.split('').map((ch, i) => state.rightBank[i] ? ch : '_').join(' ');
  ctx.fillText(word2, 830, 30);
  // tilt warning
  if (state.tilt >= 2) {
    ctx.fillStyle = `rgba(255,61,129,${0.5 + 0.5 * Math.sin(now / 120)})`;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('TILT WARNING', 480, 60);
  }
}

function drawTitle(ctx, now) {
  const pulse = 0.85 + 0.15 * Math.sin(now / 400);
  ctx.save();
  ctx.shadowColor = THEME.wallGlow;
  ctx.shadowBlur = 24 * pulse;
  ctx.fillStyle = THEME.text;
  ctx.font = `bold ${Math.round(58 * pulse)}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('NEON VOID PINBALL', 480, 320);
  ctx.font = '20px monospace';
  ctx.fillStyle = THEME.accent;
  ctx.fillText('Hold SPACE to charge the plunger — release to launch', 480, 380);
  ctx.fillText('Z / ← left flipper · /  or → right flipper · N nudge', 480, 412);
  ctx.fillText('Press SPACE to start', 480, 460);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(5,3,13,0.7)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = THEME.text;
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('GAME OVER', 480, 330);
  ctx.font = '24px monospace';
  ctx.fillStyle = THEME.accent;
  ctx.fillText(`SCORE ${String(state.score).padStart(7, '0')}`, 480, 386);
  ctx.fillText(`HIGH  ${String(state.high).padStart(7, '0')}`, 480, 418);
  ctx.fillText('Press SPACE for a new game', 480, 470);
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

function mixLight(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgb(${Math.round(r + (255 - r) * t)},${Math.round(g + (255 - g) * t)},${Math.round(b + (255 - b) * t)})`;
}
function mixDark(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgb(${Math.round(r * (1 - t))},${Math.round(g * (1 - t))},${Math.round(b * (1 - t))})`;
}

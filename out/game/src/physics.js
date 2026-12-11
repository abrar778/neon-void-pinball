// Ball physics: integration, wall/segment collision with restitution, circular
// bumpers, slingshot kicks, flippers as rotating segments, drop targets, the ramp
// ride, and the drain. No rendering.
import { TABLE } from './config.js';
import { WORLD } from './table.js';

export function makeBall() {
  return { x: 860, y: 1460, vx: 0, vy: 0, r: TABLE.ballRadius, onRamp: false, rampT: 0, live: true, trail: [] };
}

function reflect(ball, nx, ny, rest) {
  const dot = ball.vx * nx + ball.vy * ny;
  if (dot < 0) {
    ball.vx -= (1 + rest) * dot * nx;
    ball.vy -= (1 + rest) * dot * ny;
    return Math.abs(dot);
  }
  return 0;
}

export function stepPhysics(world, ball, dt, events) {
  const table = world.table;
  if (ball.onRamp) {
    stepRamp(world, ball, dt, events);
    return;
  }

  ball.vy += TABLE.gravity * dt;
  ball.vx *= 0.999;
  ball.vy *= 0.999;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Trail (visual).
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 12) ball.trail.shift();

  // Launch lane one-way: while the ball is inside the lane (x > 905) keep it going up.
  // Walls as segments.
  for (const w of table.walls) {
    const hit = collideSegment(ball, w);
    if (hit > 40) {
      events.hitWall = Math.max(events.hitWall || 0, hit);
      if (w.kind === 'gate' && ball.vx > 0) {
        // gate blocks rightward passes back into the lane
        ball.x -= ball.vx * dt;
        ball.vx = -Math.abs(ball.vx) * 0.4;
      }
    }
  }

  // Bumpers: circular, big kick.
  for (const b of table.bumpers) {
    const dx = ball.x - b.x, dy = ball.y - b.y;
    const d = Math.hypot(dx, dy);
    const min = b.r + ball.r;
    if (d < min && d > 0) {
      const nx = dx / d, ny = dy / d;
      ball.x = b.x + nx * min;
      ball.y = b.y + ny * min;
      const speed = Math.hypot(ball.vx, ball.vy);
      const kick = Math.max(speed, 520);
      ball.vx = nx * kick;
      ball.vy = ny * kick;
      b.flash = 1;
      events.bumper = (events.bumper || 0) + 1;
    }
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 4);
  }

  // Slingshots: segment with a kick along its normal.
  for (const s of table.slingshots) {
    const hit = collideSegment(ball, s);
    if (hit > 30) {
      const nx = -(s.by - s.ay), ny = (s.bx - s.ax);
      const len = Math.hypot(nx, ny);
      ball.vx += (nx / len) * s.kick * (s.ax < 500 ? -1 : 1);
      ball.vy += (ny / len) * s.kick * -1;
      s.flash = 1;
      events.slingshot = (events.slingshot || 0) + 1;
    }
    if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 5);
  }

  // Drop targets: flat vertical faces; when hit they drop (score) — respawn the bank when all down.
  for (const t of table.dropTargets) {
    if (t.down) continue;
    const withinY = ball.y > t.y - t.h / 2 - ball.r && ball.y < t.y + t.h / 2 + ball.r;
    const faceX = t.x + t.w / 2 + ball.r;
    if (withinY && Math.abs(ball.x - t.x) < t.w / 2 + ball.r) {
      if (ball.x < t.x) ball.x = t.x - t.w / 2 - ball.r;
      else ball.x = faceX;
      ball.vx = -Math.abs(ball.vx) * TABLE.restitution - 60;
      t.down = true;
      events.dropTarget = (events.dropTarget || 0) + 1;
    }
  }
  const leftBank = table.dropTargets.slice(0, 4);
  const rightBank = table.dropTargets.slice(4);
  if (leftBank.every((t) => t.down)) { for (const t of leftBank) t.down = false; events.bank = 'left'; }
  if (rightBank.every((t) => t.down)) { for (const t of rightBank) t.down = false; events.bank = 'right'; }

  // Rollover lanes: sensor circles at the top.
  for (const r of table.rollovers) {
    if (!r.hit && Math.hypot(ball.x - r.x, ball.y - r.y) < 34) {
      r.hit = true;
      events.rollover = (events.rollover || 0) + 1;
    }
  }
  if (table.rollovers.every((r) => r.hit)) {
    for (const r of table.rollovers) r.hit = false;
    events.lanesComplete = true;
  }

  // Ramp capture: if the ball runs into the ramp entry zone moving up the lane.
  const rp = table.ramp;
  if (!ball.onRamp && Math.hypot(ball.x - rp.entry.x, ball.y - rp.entry.y) < rp.width * 0.9 && ball.vy < -300) {
    ball.onRamp = true;
    ball.rampT = 0;
    rp.glow = 1;
    events.rampEnter = true;
  }
  if (rp.glow > 0) rp.glow = Math.max(0, rp.glow - dt * 2);

  // Spinner: spun when the descending ball passes it.
  const sp = table.spinner;
  if (Math.abs(ball.x - sp.x) < 40 && Math.abs(ball.y - sp.y) < 24 && Math.abs(ball.vy) > 200) {
    sp.speed = Math.min(30, sp.speed + Math.abs(ball.vy) / 40);
    events.spinner = (events.spinner || 0) + 1;
  }
  sp.speed *= Math.pow(0.4, dt);
  sp.angle += sp.speed * dt;

  // Flippers: rotating segment collision with angular velocity boost.
  for (const f of table.flippers) {
    flipperCollide(f, ball, dt, events);
  }

  // Drain: below the flippers.
  if (ball.y - ball.r > table.drain.y) {
    ball.live = false;
    events.drain = true;
  }

  // Safety: keep the ball inside world bounds horizontally.
  if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx) * TABLE.restitution; }
  if (ball.x > WORLD.width - ball.r) { ball.x = WORLD.width - ball.r; ball.vx = -Math.abs(ball.vx) * TABLE.restitution; }
}

function collideSegment(ball, seg) {
  const dx = seg.bx - seg.ax, dy = seg.by - seg.ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((ball.x - seg.ax) * dx + (ball.y - seg.ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = seg.ax + dx * t, py = seg.ay + dy * t;
  const ox = ball.x - px, oy = ball.y - py;
  const d = Math.hypot(ox, oy);
  const min = ball.r + 6;
  if (d < min && d > 0) {
    const nx = ox / d, ny = oy / d;
    ball.x = px + nx * min;
    ball.y = py + ny * min;
    return reflect(ball, nx, ny, TABLE.restitution);
  }
  return 0;
}

function flipperCollide(f, ball, dt, events) {
  const dir = f.side;
  const spread = f.rest - f.active;
  const t = f.press;
  f.angle = f.rest - spread * t;
  const tipX = f.x + Math.cos(f.angle) * f.length * (dir === 1 ? 1 : 1);
  const tipY = f.y + Math.sin(f.angle) * f.length;
  const dx = tipX - f.x, dy = tipY - f.y;
  const len2 = dx * dx + dy * dy;
  let s = ((ball.x - f.x) * dx + (ball.y - f.y) * dy) / len2;
  s = Math.max(0, Math.min(1, s));
  const px = f.x + dx * s, py = f.y + dy * s;
  const ox = ball.x - px, oy = ball.y - py;
  const d = Math.hypot(ox, oy);
  const min = ball.r + 9;
  if (d < min && d > 0) {
    const nx = ox / d, ny = oy / d;
    ball.x = px + nx * min;
    ball.y = py + ny * min;
    // Angular surface velocity at contact point.
    const surf = f.press * 14 * dir;
    const svx = -dy / Math.sqrt(len2) * surf * 30;
    const svy = dx / Math.sqrt(len2) * surf * 30;
    const rvx = ball.vx - svx, rvy = ball.vy - svy;
    const dot = rvx * nx + rvy * ny;
    if (dot < 0) {
      ball.vx -= (1 + 0.86) * dot * nx;
      ball.vy -= (1 + 0.86) * dot * ny;
      events.flipper = (events.flipper || 0) + 1;
    }
  }
}

function stepRamp(world, ball, dt, events) {
  const rp = world.table.ramp;
  ball.rampT += dt;
  // Ride path: entry → arc over the bumpers → exit.
  const total = 1.25;
  const t = Math.min(1, ball.rampT / total);
  // Quadratic bezier from entry up over the top and out to exit.
  const c1 = { x: 900, y: 120 };
  const c2 = { x: 520, y: 380 };
  const e = rp.exit;
  const u = 1 - t;
  ball.x = u * u * rp.entry.x + 2 * u * t * c1.x + t * t * c2.x;
  ball.y = u * u * rp.entry.y + 2 * u * t * c1.y + t * t * e.y;
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 12) ball.trail.shift();
  events.ramping = true;
  if (t >= 1) {
    ball.onRamp = false;
    ball.vx = -420;
    ball.vy = 240;
    events.rampExit = true;
  }
}

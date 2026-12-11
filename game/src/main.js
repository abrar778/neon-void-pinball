// Game state machine, input, the fixed-step loop, scoring, missions, multiball,
// ball save / kickback, combo popups and the screenshot hook.
import { TABLE, SCORE, FIELD, MISSIONS, BALL_SAVE_SECONDS, FEVER_SECONDS } from './config.js';
import { makeTable, WORLD } from './table.js';
import { makeBall, stepPhysics } from './physics.js';
import { render, computeView } from './render.js';
import { sounds } from './sounds.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
computeView(canvas);
window.addEventListener('resize', () => computeView(canvas));

export const state = {
  mode: 'title',           // title | play | gameover
  score: 0,
  high: Number(localStorage.getItem('neonvoid.high') || 0),
  ball: 1,
  ballsTotal: 3,
  multiplier: 1,
  tilt: 0,
  launchHeld: false,
  launchCharge: 0,
  ballInLane: true,
  leftBank: [false, false, false, false],
  rightBank: [false, false, false, false],
  extraAwarded: 0,
  time: 0,                 // play clock in seconds, drives timed lamps
  missions: MISSIONS.map((m) => ({ ...m, progress: 0 })),
  jackpotReady: false,
  ballSaveUntil: 0,        // state.time until which the current ball is saved
  kickbackArmed: true,     // left outlane kicks the ball back once per ball
  feverUntil: 0,           // bumper fever (2x scoring) end time
  combo: 0,                // consecutive ramp shots
  popups: [],              // floating callouts {text, sub, color, born}
};

export const world = { table: makeTable() };
export const balls = [makeBall()];
export const ball = balls[0];   // the lane/primary ball, kept for capture + nudges

const input = { left: false, right: false, nudge: false };
let last = performance.now();
let acc = 0;
const STEP = 1 / 120;

// expose for shots.js
window.__pinball = { state, world, ball, balls, canvas };

document.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') {
    if (state.mode === 'title') startGame();
    else if (state.mode === 'gameover') startGame();
    else state.launchHeld = true;
    e.preventDefault();
  }
  if (e.code === 'KeyZ' || e.code === 'ArrowLeft') { input.left = true; flip(-1, 1); }
  if (e.code === 'Slash' || e.code === 'ArrowRight') { input.right = true; flip(1, 1); }
  if (e.code === 'KeyN') nudge();
});
document.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    state.launchHeld = false;
    if (state.mode === 'play' && state.ballInLane) launch();
    e.preventDefault();
  }
  if (e.code === 'KeyZ' || e.code === 'ArrowLeft') { input.left = false; flip(-1, -1); }
  if (e.code === 'Slash' || e.code === 'ArrowRight') { input.right = false; flip(1, -1); }
});

function flip(side, dir) {
  if (state.mode !== 'play') return;
  const f = world.table.flippers.find((fl) => fl.side === side);
  if (f) f.press = dir > 0 ? 1 : 0;
  if (dir > 0) sounds.flipper();
}

function nudge() {
  if (state.mode !== 'play' || state.nudgeLock) return;
  state.nudgeLock = true;
  setTimeout(() => { state.nudgeLock = false; }, TABLE.nudgeCooldown * 1000);
  ball.vx += (Math.random() - 0.5) * 160;
  ball.vy -= 110;
  state.tilt += 1;
  if (state.tilt > TABLE.tiltLimit) loseBall(true);
}

function popup(text, color, sub = '') {
  state.popups.push({ text, sub, color, born: state.time });
  if (state.popups.length > 4) state.popups.shift();
}

function startGame() {
  state.mode = 'play';
  state.score = 0;
  state.ball = 1;
  state.multiplier = 1;
  state.tilt = 0;
  state.extraAwarded = 0;
  state.leftBank = [false, false, false, false];
  state.rightBank = [false, false, false, false];
  state.missions = MISSIONS.map((m) => ({ ...m, progress: 0 }));
  state.jackpotReady = false;
  state.kickbackArmed = true;
  state.feverUntil = 0;
  state.combo = 0;
  state.popups = [];
  state.time = 0;
  balls.length = 0;
  balls.push(makeBall());
  resetBallInLane();
}

function resetBallInLane() {
  const b = ball;
  b.x = 860; b.y = 1460;
  b.vx = 0; b.vy = 0;
  b.onRamp = false;
  b.live = true;
  b.trail = [];
  state.ballInLane = true;
  state.launchCharge = 0;
  state.ballSaveUntil = state.time + BALL_SAVE_SECONDS;
}

function launch() {
  const speed = 600 + state.launchCharge * (TABLE.launchCharge / 1000);
  ball.vy = -speed;
  ball.vx = -30;
  state.ballInLane = false;
  state.ballSaveUntil = state.time + BALL_SAVE_SECONDS;
  sounds.launch();
}

// Extra ball from a multiball award: dropped into play above the bumpers.
function spawnExtraBall() {
  const b = makeBall();
  b.x = 500; b.y = 700;
  b.vx = (Math.random() - 0.5) * 420;
  b.vy = -620;
  balls.push(b);
}

function addScore(points) {
  const fever = state.time < state.feverUntil ? 2 : 1;
  state.score += Math.round(points * state.multiplier * fever);
  if (state.score >= SCORE.extraBallAt * (state.extraAwarded + 1)) {
    state.extraAwarded += 1;
    state.ballsTotal += 1;
    sounds.extraBall();
    popup('EXTRA BALL', '#ffd76e');
  }
}

function completeMission(idx, reward) {
  const m = state.missions[idx];
  m.progress += 1;
  if (m.progress < m.goal) return;
  m.progress = 0;
  m.doneCount = (m.doneCount || 0) + 1;
  popup(m.name + ' COMPLETE', m.color, reward);
  sounds.extraBall();
  if (idx === 2) { spawnExtraBall(); popup('MULTIBALL!', '#ff3d81'); }
  if (idx === 3) { state.feverUntil = state.time + FEVER_SECONDS; }
  if (!state.jackpotReady && state.missions.every((mm) => (mm.doneCount || 0) > 0)) {
    state.jackpotReady = true;
    popup('VOID JACKPOT LIT', '#ffd76e', 'Shoot the ramp');
  }
}

function loseBall(tilted = false) {
  sounds.drain();
  if (tilted) state.score = Math.round(state.score * 0.7);
  state.ball += 1;
  state.tilt = 0;
  state.multiplier = 1;
  state.combo = 0;
  state.kickbackArmed = true;
  if (state.ball > state.ballsTotal) {
    state.mode = 'gameover';
    if (state.score > state.high) {
      state.high = state.score;
      localStorage.setItem('neonvoid.high', String(state.high));
    }
  } else {
    resetBallInLane();
  }
}

// A ball reached the drain. Handles multiball continuation, ball save and kickback.
function ballDrained(drained) {
  if (balls.length > 1) {
    balls.splice(balls.indexOf(drained), 1);
    popup('BALL LOST — MULTIBALL CONTINUES', '#ff3d81');
    return;
  }
  if (state.time < state.ballSaveUntil) {
    drained.x = 860; drained.y = 1460;
    drained.vx = 0; drained.vy = 0;
    drained.onRamp = false; drained.live = true; drained.trail = [];
    state.ballInLane = true;
    state.launchCharge = 0;
    popup('BALL SAVED', '#22e0ff');
    sounds.extraBall();
    return;
  }
  if (state.kickbackArmed && drained.x < 400) {
    state.kickbackArmed = false;
    drained.x = 300; drained.y = 1300;
    drained.vx = 120; drained.vy = -1250;
    drained.live = true;
    popup('KICKBACK!', '#ff7a3d');
    sounds.launch();
    return;
  }
  loseBall();
}

function handleEvents(events, dt, current) {
  const t = world.table;
  if (events.bumper) {
    addScore(SCORE.bumper * events.bumper);
    for (let i = 0; i < events.bumper; i += 1) {
      sounds.bumper();
      completeMission(3, 'BUMPER FEVER 2X');
    }
    state.combo = 0;
  }
  if (events.slingshot) { addScore(SCORE.slingshot * events.slingshot); sounds.slingshot(); }
  if (events.flipper) sounds.flipper();
  if (events.dropTarget) {
    addScore(SCORE.dropTarget * events.dropTarget);
    sounds.target();
    for (let i = 0; i < events.dropTarget; i += 1) {
      // mark the bank letter for the side the ball is on
      const side = current.x < 500 ? state.leftBank : state.rightBank;
      const idx = side.indexOf(false);
      if (idx >= 0) side[idx] = true;
      if (side.every(Boolean)) {
        state.multiplier += 1;
        for (let k = 0; k < side.length; k += 1) side[k] = false;
        completeMission(0, '+1 MULTIPLIER');
        popup('BANK COMPLETE — x' + state.multiplier, '#e04f9e');
      }
    }
  }
  if (events.bank) sounds.target();
  if (events.rollover) { addScore(SCORE.laneRollover * events.rollover); sounds.rollover(); }
  if (events.lanesComplete) {
    state.multiplier += 1;
    sounds.ramp();
    completeMission(1, '+1 MULTIPLIER');
    popup('NEON LANES — x' + state.multiplier, '#22e0ff');
  }
  if (events.rampEnter) sounds.ramp();
  if (events.ramping) { addScore(SCORE.ramp * dt * 8); }
  if (events.rampExit) {
    state.combo += 1;
    addScore(SCORE.ramp + 600 * (state.combo - 1));
    sounds.ramp();
    completeMission(2, 'MULTIBALL');
    if (state.combo > 1) popup(state.combo + 'X RAMP COMBO!', '#3de08f', '+' + (600 * (state.combo - 1)));
    if (state.jackpotReady) {
      addScore(SCORE.jackpot);
      state.jackpotReady = false;
      for (const mm of state.missions) mm.doneCount = 0;
      popup('VOID JACKPOT!', '#ffd76e', '+50,000');
      sounds.extraBall();
    }
  }
  if (events.spinner) { addScore(SCORE.spinner * events.spinner); sounds.rollover(); }
  if (events.drain) ballDrained(current);
}

function frame(nowMs) {
  const now = nowMs / 1000;
  let dt = Math.min(0.05, nowMs / 1000 - last / 1000);
  last = nowMs;
  acc += dt;
  while (acc >= STEP) {
    if (state.mode === 'play' && !state.frozen) {
      state.time += STEP;
      if (state.launchHeld && state.ballInLane) state.launchCharge = Math.min(1000, state.launchCharge + 700 * STEP);
      for (const b of balls) {
        const events = {};
        if (!state.ballInLane && b.live) stepPhysics(world, b, STEP, events);
        handleEvents(events, STEP, b);
      }
      if (state.ballInLane) {
        // the lane ball waits on the plunger
        ball.x = 860; ball.y = 1460 - state.launchCharge * 0.14;
        ball.vx = 0; ball.vy = 0;
      }
      if (state.tilt >= TABLE.tiltLimit) loseBall(true);
    }
    acc -= STEP;
  }
  window.__frames = (window.__frames || 0) + 1;
  try {
    render(ctx, world, balls, state, now * 1000);
  } catch (err) {
    window.__renderError = String(err && err.message || err);
  }
  setTimeout(() => frame(performance.now()), 1000 / 60);
}
requestAnimationFrame(frame);
setInterval(() => frame(performance.now()), 1000 / 60);

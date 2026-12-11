// Game state machine, input, the fixed-step loop, scoring and the screenshot hook.
import { TABLE, SCORE, FIELD } from './config.js';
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
};

export const world = { table: makeTable() };
export const ball = makeBall();

const input = { left: false, right: false, nudge: false };
let last = performance.now();
let acc = 0;
const STEP = 1 / 120;

// expose for shots.js
window.__pinball = { state, world, ball, canvas };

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
  if (state.tilt > TABLE.tiltLimit) drainBall(true);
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
  resetBallInLane();
}

function resetBallInLane() {
  ball.x = 860; ball.y = 1460;
  ball.vx = 0; ball.vy = 0;
  ball.onRamp = false;
  ball.live = true;
  ball.trail = [];
  state.ballInLane = true;
  state.launchCharge = 0;
}

function launch() {
  const speed = 600 + state.launchCharge * (TABLE.launchCharge / 1000);
  ball.vy = -speed;
  ball.vx = -30;
  state.ballInLane = false;
  sounds.launch();
}

function addScore(points) {
  state.score += Math.round(points * state.multiplier);
  if (state.score >= SCORE.extraBallAt * (state.extraAwarded + 1)) {
    state.extraAwarded += 1;
    state.ballsTotal += 1;
    sounds.extraBall();
  }
}

function drainBall(tilted = false) {
  sounds.drain();
  if (tilted) state.score = Math.round(state.score * 0.7);
  state.ball += 1;
  state.tilt = 0;
  state.multiplier = 1;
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

function handleEvents(events, dt) {
  const t = world.table;
  if (events.bumper) { addScore(SCORE.bumper * events.bumper); for (let i = 0; i < events.bumper; i += 1) sounds.bumper(); }
  if (events.slingshot) { addScore(SCORE.slingshot * events.slingshot); sounds.slingshot(); }
  if (events.flipper) sounds.flipper();
  if (events.dropTarget) {
    addScore(SCORE.dropTarget * events.dropTarget);
    sounds.target();
    for (let i = 0; i < events.dropTarget; i += 1) {
      // mark the bank letter for the side the ball is on
      const side = ball.x < 500 ? state.leftBank : state.rightBank;
      const idx = side.indexOf(false);
      if (idx >= 0) side[idx] = true;
      if (side.every(Boolean)) {
        state.multiplier += 1;
        for (let k = 0; k < side.length; k += 1) side[k] = false;
      }
    }
  }
  if (events.bank) sounds.target();
  if (events.rollover) { addScore(SCORE.laneRollover * events.rollover); sounds.rollover(); }
  if (events.lanesComplete) { state.multiplier += 1; sounds.ramp(); }
  if (events.rampEnter) sounds.ramp();
  if (events.ramping) { addScore(SCORE.ramp * dt * 8); }
  if (events.rampExit) { addScore(SCORE.ramp); sounds.ramp(); }
  if (events.spinner) { addScore(SCORE.spinner * events.spinner); sounds.rollover(); }
  if (events.drain) drainBall();
}

function frame(nowMs) {
  const now = nowMs / 1000;
  let dt = Math.min(0.05, nowMs / 1000 - last / 1000);
  last = nowMs;
  acc += dt;
  while (acc >= STEP) {
    const events = {};
    if (state.mode === 'play') {
      if (state.launchHeld && state.ballInLane) state.launchCharge = Math.min(1000, state.launchCharge + 700 * STEP);
      if (!state.ballInLane && ball.live) stepPhysics(world, ball, STEP, events);
      if (state.ballInLane) {
        // ball waits in the lane on the plunger
        ball.x = 860; ball.y = 1460 - state.launchCharge * 0.14;
        ball.vx = 0; ball.vy = 0;
      }
      if (state.tilt >= TABLE.tiltLimit) drainBall(true);
    }
    handleEvents(events, STEP);
    acc -= STEP;
  }
  window.__frames = (window.__frames || 0) + 1;
  try {
    render(ctx, world, ball, state, now * 1000);
  } catch (err) {
    window.__renderError = String(err && err.message || err);
  }
  setTimeout(() => frame(performance.now()), 1000 / 60);
}
requestAnimationFrame(frame);
setInterval(() => frame(performance.now()), 1000 / 60);

// Boot: wire the loop for the page; support the ?shot=... capture mode used by
// scripts/capture for screenshots (drives the real game through the same modules).
import { state, world, ball, balls } from './main.js';
import { stepPhysics } from './physics.js';
import { stageShot, stageMultiball } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) {
  // Headless capture: expose a tick() that advances the real fixed-step loop,
  // then stage the scene and flag readiness when painted.
  const api = {
    state,
    world,
    ball,
    balls,
    tick(dt) {
      // The main loop in main.js advances physics on its own RAF; here we only
      // step when the main loop is idle (headless), using the same physics.
      for (const b of balls) {
        const events = {};
        if (state.mode === 'play' && !state.ballInLane && b.live) stepPhysics(world, b, dt, events);
      }
    },
  };
if (shot === 'multiball') {
  stageMultiball(api);
} else {
  stageShot(shot, api);
}
// freeze the live loop in capture mode: the staged scene must hold until painted
state.frozen = true;
  // Two paints on timers (headless tabs starve requestAnimationFrame).
  let paints = 0;
  const paint = () => {
    window.dispatchEvent(new Event('pinball-paint'));
    paints += 1;
    if (paints >= 2) window.__shotReady = true;
    else setTimeout(paint, 300);
  };
  setTimeout(paint, 400);
}

// Boot: wire the loop for the page; support the ?shot=... capture mode used by
// scripts/capture for screenshots (drives the real game through the same modules).
import { state, world, ball } from './main.js';
import { stepPhysics } from './physics.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) {
  // Headless capture: expose a tick() that advances the real fixed-step loop,
  // then stage the scene and flag readiness when painted.
  const api = {
    state,
    world,
    ball,
    tick(dt) {
      // The main loop in main.js advances physics on its own RAF; here we only
      // step when the main loop is idle (headless), using the same physics.
      const events = {};
      if (state.mode === 'play' && !state.ballInLane && ball.live) stepPhysics(world, ball, dt, events);
    },
  };
  stageShot(shot, api);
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

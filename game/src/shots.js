// Screenshot scenes for Neon Void Pinball (?shot=title|play|action|multiball).
// Each scene drives the real loop: 'title' rests on the attract screen, 'play'
// drops the ball in play with missions part-done, 'action' fires the ball through
// bumpers and the ramp so flashes, popups and the ramp combo light up, and
// 'multiball' shows two balls mid-rally with the jackpot lamp lit.
const START_SECONDS = 2;     // pre-roll before capture
const PLAY_SECONDS = 6;      // simulate play before capture
const ACTION_SECONDS = 9;    // longer sim so bumpers/targets fire
const MULTI_SECONDS = 7;     // multiball rally before capture

export function stageShot(name, api) {
  const { state, world, ball, balls } = api;
  if (name === 'title') {
    for (let i = 0; i < START_SECONDS * 60; i += 1) api.tick(1 / 60);
    return;
  }
  state.mode = 'play';
  state.score = 18450;
  state.ball = 2;
  state.multiplier = 2;
  state.leftBank = [true, true, false, false];
  state.missions[0].progress = 1;
  state.missions[1].progress = 2;
  state.missions[3].progress = 14;
  state.ballSaveUntil = state.time + 30;
  if (name === 'play') {
    // ball mid-field drifting toward the bumpers
    ball.x = 500; ball.y = 700;
    ball.vx = 160; ball.vy = -220;
    for (let i = 0; i < PLAY_SECONDS * 60; i += 1) api.tick(1 / 60);
    return;
  }
  // action: multiple bumper hits, a ramp ride, fever lit, combo popup staged
  state.score = 1284500;
  state.high = 1962500;
  state.multiplier = 4;
  state.feverUntil = state.time + 16;
  state.missions[3].progress = 22;
  state.kickbackArmed = false;
  state.popups = [{ text: '4X RAMP COMBO!', sub: '+1800', color: '#3de08f', born: state.time }];
  state.combo = 4;
  ball.x = 860; ball.y = 1460;
  state.ballInLane = false;
  ball.vx = -30; ball.vy = -1200;
  for (let i = 0; i < ACTION_SECONDS * 60; i += 1) {
    api.tick(1 / 60);
    // occasionally fire flippers so they show raised
    if (i % 120 === 40) { world.table.flippers[0].press = 1; }
    if (i % 120 === 80) { world.table.flippers[0].press = 0; }
    if (i % 150 === 70) { world.table.flippers[1].press = 1; }
    if (i % 150 === 120) { world.table.flippers[1].press = 0; }
  }
  // keep a fresh combo popup visible at capture time
  state.popups = [{ text: '3X RAMP COMBO!', sub: '+1200', color: '#3de08f', born: state.time }];
  return;
}

export function stageMultiball(api) {
  const { state, ball, balls } = api;
  state.mode = 'play';
  state.score = 742300;
  state.high = 1962500;
  state.ball = 2;
  state.multiplier = 3;
  state.missions[0].progress = 1;
  state.missions[2].progress = 0;
  state.missions[3].progress = 25;
  state.jackpotReady = true;
  state.feverUntil = state.time + 12;
  state.popups = [{ text: 'MULTIBALL!', sub: 'VOID JACKPOT LIT', color: '#ff3d81', born: state.time }];
  state.ballInLane = false;
  ball.x = 620; ball.y = 500;
  ball.vx = -260; ball.vy = -340;
  const extra = { x: 380, y: 760, vx: 240, vy: -520, r: ball.r, onRamp: false, rampT: 0, live: true, trail: [] };
  balls.push(extra);
  for (let i = 0; i < MULTI_SECONDS * 60; i += 1) {
    api.tick(1 / 60);
    if (i % 100 === 30) { api.world.table.flippers[0].press = 1; }
    if (i % 100 === 65) { api.world.table.flippers[0].press = 0; }
    if (i % 140 === 80) { api.world.table.flippers[1].press = 1; }
    if (i % 140 === 110) { api.world.table.flippers[1].press = 0; }
  }
  state.popups = [{ text: 'MULTIBALL!', sub: 'VOID JACKPOT LIT', color: '#ff3d81', born: state.time }];
  // stage the two balls mid-rally for the capture: the sim may have drained them
  if (balls.length < 2) {
    balls.push({ x: 380, y: 760, vx: 0, vy: 0, r: ball.r, onRamp: false, rampT: 0, live: true, trail: [] });
  }
  ball.x = 620; ball.y = 500; ball.vx = -260; ball.vy = -340; ball.trail = [];
  const other = balls[balls.length - 1];
  other.x = 380; other.y = 780; other.vx = 240; other.vy = -420; other.trail = [];
}

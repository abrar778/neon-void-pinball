// Screenshot scenes for Neon Void Pinball (?shot=title|play|action). Each scene drives the
// real loop: 'title' rests on the attract screen, 'play' drops the ball in play with a
// charged plunger, 'action' fires the ball through bumpers and the ramp so flashes light up.
const START_SECONDS = 2;     // pre-roll before capture
const PLAY_SECONDS = 6;      // simulate play before capture
const ACTION_SECONDS = 9;    // longer sim so bumpers/targets fire

export function stageShot(name, api) {
  const { state, world, ball } = api;
  if (name === 'title') {
    for (let i = 0; i < START_SECONDS * 60; i += 1) api.tick(1 / 60);
    return;
  }
  state.mode = 'play';
  state.score = 18450;
  state.ball = 2;
  state.multiplier = 2;
  state.leftBank = [true, true, false, false];
  if (name === 'play') {
    // ball mid-field drifting toward the bumpers
    ball.x = 500; ball.y = 700;
    ball.vx = 160; ball.vy = -220;
    for (let i = 0; i < PLAY_SECONDS * 60; i += 1) api.tick(1 / 60);
    return;
  }
  // action: multiple bumper hits and a ramp ride
  ball.x = 860; ball.y = 1460;
  state.ballInLane = false;
  ball.vx = -30; ball.vy = -1200;
  let ramped = false;
  for (let i = 0; i < ACTION_SECONDS * 60; i += 1) {
    api.tick(1 / 60);
    // occasionally fire flippers so they show raised
    if (i % 120 === 40) { world.table.flippers[0].press = 1; }
    if (i % 120 === 80) { world.table.flippers[0].press = 0; }
    if (i % 150 === 70) { world.table.flippers[1].press = 1; }
    if (i % 150 === 120) { world.table.flippers[1].press = 0; }
    if (!ramped && world.table.ramp.glow > 0.2) ramped = true;
  }
}

// Table geometry for NEON VOID PINBALL: walls, bumpers, slingshots, drop targets,
// rollover lanes, the ramp and the flippers, all in world coordinates (x 0..1000,
// y 0..1600, y down). The outer walls form a rounded trapezoid; the drain is at the
// very bottom between the flipper troughs.
export const WORLD = { width: 1000, height: 1600 };

export function makeTable() {
  const walls = [];
  const wall = (ax, ay, bx, by, kind = 'wall') => walls.push({ ax, ay, bx, by, kind });

  // Left wall: from top-left, out to the launch lane, down to the left flipper.
  wall(60, 40, 60, 980);
  // Launch lane inner wall (ball rides up the right lane, curves over the top).
  wall(905, 260, 905, 1520);
  // One-way gate at the top of the launch lane (ball passes left, not back).
  wall(905, 200, 830, 120, 'gate');
  // Top arc approximated with segments.
  wall(60, 40, 200, 14);
  wall(200, 14, 400, 0);
  wall(400, 0, 600, 0);
  wall(600, 0, 800, 14);
  wall(800, 14, 905, 60);
  wall(905, 60, 905, 200);
  // Left lower wall slanting to the flipper pivot.
  wall(60, 980, 250, 1340);
  // Right lower wall from launch-lane bottom to the right flipper pivot.
  wall(905, 1520, 760, 1340, 'inlane');
  // Left inlane guide (separates outlane/inlane).
  wall(190, 1180, 310, 1330, 'inlane');
  wall(830, 1180, 710, 1330, 'inlane');
  // Outlane walls (outermost, drain guard).
  wall(60, 980, 120, 1400, 'outlane');

  const flippers = [
    { x: 300, y: 1355, length: 130, angle: -0.52, rest: -0.52, active: 0.42, side: -1, press: 0 },
    { x: 700, y: 1355, length: 130, angle: Math.PI + 0.52, rest: Math.PI + 0.52, active: Math.PI - 0.42, side: 1, press: 0 },
  ];

  const bumpers = [
    { x: 380, y: 420, r: 52, color: 'bumperA', flash: 0 },
    { x: 620, y: 420, r: 52, color: 'bumperB', flash: 0 },
    { x: 500, y: 560, r: 52, color: 'bumperC', flash: 0 },
  ];

  const slingshots = [
    { ax: 265, ay: 1120, bx: 330, by: 1250, flash: 0, kick: 420 },
    { ax: 735, ay: 1120, bx: 670, by: 1250, flash: 0, kick: 420 },
  ];

  const dropTargets = [
    { x: 140, y: 700, w: 26, h: 60, down: false, letter: 'V' },
    { x: 140, y: 790, w: 26, h: 60, down: false, letter: 'O' },
    { x: 140, y: 880, w: 26, h: 60, down: false, letter: 'I' },
    { x: 140, y: 970, w: 26, h: 60, down: false, letter: 'D' },
    { x: 860, y: 620, w: 26, h: 60, down: false, letter: 'N' },
    { x: 860, y: 710, w: 26, h: 60, down: false, letter: 'E' },
    { x: 860, y: 800, w: 26, h: 60, down: false, letter: 'O' },
    { x: 860, y: 890, w: 26, h: 60, down: false, letter: 'N' },
  ];

  // Rollover lanes across the top.
  const rollovers = [
    { x: 300, y: 130, hit: false, letter: 'N' },
    { x: 430, y: 100, hit: false, letter: 'E' },
    { x: 560, y: 100, hit: false, letter: 'O' },
    { x: 690, y: 130, hit: false, letter: 'N' },
  ];

  // Ramp: a glowing lane that runs down the right side past the bumpers; the ball
  // enters at the top right, loops the bumpers and exits mid-left with big points.
  const ramp = {
    entry: { x: 830, y: 260 },
    exit: { x: 480, y: 620 },
    width: 46,
    glow: 0,
    // simple capture zone while the ball rides it
    capture: false,
  };

  // Spinner inside the ramp lane.
  const spinner = { x: 830, y: 700, angle: 0, speed: 0 };

  const drain = { x: 500, y: 1520, w: 420 };

  return { walls, flippers, bumpers, slingshots, dropTargets, rollovers, ramp, spinner, drain };
}

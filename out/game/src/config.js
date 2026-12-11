// Tuning constants and the neon theme for NEON VOID PINBALL.
export const FIELD = { width: 960, height: 720 };

// The playfield is a trapezoid: the top is narrower than the bottom (pseudo-3D tilt).
// Table geometry lives in world units 0..1000 wide by 0..1600 tall; the renderer
// projects the trapezoid onto the screen with a perspective squeeze.
export const TABLE = {
  gravity: 1500,          // px/s^2 in world space
  ballRadius: 14,
  launchCharge: 1250,     // max plunger speed px/s
  nudgeCooldown: 0.9,
  tiltLimit: 3,
  restitution: 0.72,
};

export const SCORE = {
  bumper: 150,
  slingshot: 75,
  dropTarget: 500,
  spinner: 120,
  ramp: 900,
  laneRollover: 40,
  extraBallAt: 250000,
  multiplierStep: 1,
};

export const THEME = {
  backdrop: '#0b0716',
  tableEdge: '#2b2352',
  tableFill: '#141031',
  tableFill2: '#1a1440',
  wall: '#5a49e0',
  wallGlow: '#8f7dff',
  bumperA: '#ff3d81',
  bumperB: '#22e0ff',
  bumperC: '#ffc93d',
  sling: '#ff7a3d',
  ramp: '#3de08f',
  target: '#e04f9e',
  flipper: '#f4f4ff',
  ball: '#e8e6ff',
  text: '#cfc8ff',
  accent: '#8f7dff',
  panel: '#191242',
};

// WebAudio synth (no audio assets).
export const AUDIO = {
  master: 0.45,
  bumperFreq: 320,
  slingFreq: 220,
  flipperFreq: 140,
  rampFreq: 660,
};

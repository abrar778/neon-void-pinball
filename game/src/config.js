// Tuning constants and the neon theme for NEON VOID PINBALL.
// The canvas is playfield (left) plus a side mission panel (right).
export const FIELD = { width: 1280, height: 720 };
export const PLAY_W = 960;        // playfield region width in screen units
export const PANEL_W = 320;       // side panel width (FIELD.width - PLAY_W)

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
  jackpot: 50000,
  extraBallAt: 250000,
  multiplierStep: 1,
};

// Mission design: four chained goals; completing all four lights VOID JACKPOT,
// collected by another ramp shot. RAMP RIDER completion starts a multiball,
// BUMPER FURY starts a 20-second 2x scoring fever.
export const MISSIONS = [
  { name: 'VOID BANKS', goal: 2, color: '#e04f9e' },
  { name: 'NEON LANES', goal: 3, color: '#22e0ff' },
  { name: 'RAMP RIDER', goal: 3, color: '#3de08f' },
  { name: 'BUMPER FURY', goal: 25, color: '#ffc93d' },
];

export const BALL_SAVE_SECONDS = 8;
export const FEVER_SECONDS = 20;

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
  gold: '#ffd76e',
};

// WebAudio synth (no audio assets).
export const AUDIO = {
  master: 0.45,
  bumperFreq: 320,
  slingFreq: 220,
  flipperFreq: 140,
  rampFreq: 660,
};

// Sound: tiny WebAudio synth — no audio files.
import { AUDIO } from './config.js';

let ctxAudio = null;

function ensure() {
  if (!ctxAudio) {
    try { ctxAudio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctxAudio = null; }
  }
  return ctxAudio;
}

/** One enveloped oscillator blip. */
function blip(freq, dur, type = 'square', vol = 0.5, slide = 0) {
  const ac = ensure();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(vol * AUDIO.master, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + dur);
}

export const sounds = {
  bumper() { blip(AUDIO.bumperFreq, 0.09, 'square', 0.5, 120); },
  slingshot() { blip(AUDIO.slingFreq, 0.07, 'triangle', 0.45, -60); },
  flipper() { blip(AUDIO.flipperFreq, 0.05, 'square', 0.3, 40); },
  target() { blip(520, 0.1, 'sawtooth', 0.4, -140); },
  rollover() { blip(760, 0.08, 'sine', 0.35, 60); },
  ramp() { blip(AUDIO.rampFreq, 0.25, 'sine', 0.4, 260); },
  launch() { blip(180, 0.3, 'sawtooth', 0.4, 420); },
  drain() { blip(200, 0.5, 'sawtooth', 0.4, -150); },
  extraBall() { blip(520, 0.12, 'sine', 0.4, 200); setTimeout(() => blip(720, 0.14, 'sine', 0.4, 200), 130); },
};

// audio.mjs — tiny WebAudio bleeps for Starlight Salvage. No audio files:
// every sound is an oscillator shaped in code, and nothing plays until
// the player has pressed a key or clicked, so browsers stay happy.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch (err) {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function blip(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  } catch (err) {
    // Sound is garnish; a failed beep must never break the game.
  }
}

export function playScan() {
  blip(660, 0.28, 'sine', 0.16, 1180);
  setTimeout(() => blip(990, 0.22, 'sine', 0.12, 1500), 90);
}

export function playMine() {
  blip(220, 0.12, 'square', 0.08, 320);
}

export function playPickup() {
  blip(520, 0.14, 'triangle', 0.14, 880);
}

export function playThud() {
  blip(140, 0.2, 'sawtooth', 0.16, 70);
}

export function playDock() {
  blip(440, 0.16, 'sine', 0.14, 440);
  setTimeout(() => blip(660, 0.2, 'sine', 0.14, 660), 120);
  setTimeout(() => blip(880, 0.3, 'sine', 0.12, 880), 240);
}

export function playWin() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => setTimeout(() => blip(n, 0.4, 'triangle', 0.14, n), i * 140));
}

export function playLose() {
  blip(320, 0.6, 'sawtooth', 0.12, 90);
}

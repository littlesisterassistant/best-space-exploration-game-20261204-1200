// main.mjs — Starlight Salvage: game loop, screen states, camera, the
// deterministic ?shot= driver, and the bridge between input and world.
import { createWorld, updateWorld, startExpedition, simulatePlay, completeExpedition, scanAt, missionClock } from './world.mjs';
import { render, VIEW_W, VIEW_H } from './render.mjs';
import { createInput, keyDown, wasPressed, endFrame } from './input.mjs';
import { hashSeed } from './random.mjs';
import { ensureAudio, playScan, playMine, playPickup, playThud, playDock, playWin, playLose, toggleMute } from './audio.mjs';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot') || '';

const input = createInput(canvas);
const world = createWorld(seed);
world.best = Number(window.localStorage.getItem('starlight-salvage-best') || 0);
let cam = { x: 0, y: 0 };
let paused = false;
let time = 0;

// Title view: park the ship just below the ice world Thessa and frame them
// on the right of the screen, clear of the title panel on the left.
const thessa = world.planets.find((p) => p.name === 'Thessa');
const titleCam = {
  x: Math.max(0, Math.min(5200 - VIEW_W, thessa.x - 1000)),
  y: Math.max(0, Math.min(3600 - VIEW_H, thessa.y - 280)),
};
function parkShipForTitle() {
  world.ship.x = thessa.x - 50;
  world.ship.y = thessa.y + 240;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = -Math.PI / 2;
  cam.x = titleCam.x;
  cam.y = titleCam.y;
}

function centerCameraOn(x, y) {
  cam.x = Math.max(0, Math.min(5200 - VIEW_W, x - VIEW_W / 2));
  cam.y = Math.max(0, Math.min(3600 - VIEW_H, y - VIEW_H / 2));
}

function followShip() {
  const targetX = Math.max(0, Math.min(5200 - VIEW_W, world.ship.x - VIEW_W / 2));
  const targetY = Math.max(0, Math.min(3600 - VIEW_H, world.ship.y - VIEW_H / 2));
  cam.x += (targetX - cam.x) * 0.12;
  cam.y += (targetY - cam.y) * 0.12;
}

function playEvents() {
  for (const e of world.events) {
    if (e === 'scan') playScan();
    else if (e === 'mine') playMine();
    else if (e === 'pickup') playPickup();
    else if (e === 'thud') playThud();
    else if (e === 'dock') playDock();
    else if (e === 'win') playWin();
    else if (e === 'lose') playLose();
  }
  world.events.length = 0;
}

function screenToWorld(sx, sy) {
  return { x: sx + cam.x, y: sy + cam.y };
}

function handleClick() {
  if (!input.mouse.clicked) return;
  const p = screenToWorld(input.mouse.clickX, input.mouse.clickY);
  if (world.state === 'title') {
    ensureAudio();
    startExpedition(world);
    return;
  }
  if (world.state === 'won' || world.state === 'lost') {
    resetRun();
    return;
  }
  if (world.state !== 'playing') return;
  // A click on a nearby world or anomaly scans it; anywhere else sets a course.
  if (!scanAt(world, p.x, p.y)) {
    world.navTarget = p;
  }
}

function resetRun() {
  const fresh = createWorld(seed);
  // Restart in the same sector, fairly: same seed, same worlds.
  Object.keys(world).forEach((k) => { delete world[k]; });
  Object.assign(world, fresh);
  world.best = Number(window.localStorage.getItem('starlight-salvage-best') || 0);
  paused = false;
  startExpedition(world);
}

function step() {
  time += 1;
  if (wasPressed(input, 'KeyM')) toggleMute();
  if (world.state === 'title') {
    if (wasPressed(input, 'Enter', 'Space') || input.mouse.clicked) {
      ensureAudio();
      startExpedition(world);
    }
    cam.x = titleCam.x;
    cam.y = titleCam.y;
  } else if (world.state === 'playing') {
    if (wasPressed(input, 'KeyP')) {
      paused = !paused;
      world.state = paused ? 'paused' : 'playing';
    }
    if (wasPressed(input, 'KeyR')) {
      resetRun();
    }
    if (!paused) {
      const ctl = {
        thrust: keyDown(input, 'KeyW', 'ArrowUp'),
        left: keyDown(input, 'KeyA', 'ArrowLeft'),
        right: keyDown(input, 'KeyD', 'ArrowRight'),
        brake: keyDown(input, 'KeyS', 'ArrowDown'),
        scan: wasPressed(input, 'KeyE'),
      };
      handleClick();
      updateWorld(world, ctl);
      playEvents();
      if (world.state === 'won') {
        const score = world.ship.credits + world.ship.data * 50;
        if (score > world.best) {
          world.best = score;
          window.localStorage.setItem('starlight-salvage-best', String(score));
        }
      }
    }
    followShip();
  } else if (world.state === 'paused') {
    if (wasPressed(input, 'KeyP')) {
      paused = false;
      world.state = 'playing';
    }
    if (wasPressed(input, 'KeyR')) resetRun();
  } else {
    // won or lost
    if (wasPressed(input, 'KeyR', 'Enter', 'Space') || input.mouse.clicked) resetRun();
    followShip();
  }
  render(ctx, world, cam, time);
  if (statusEl) {
    statusEl.textContent = 'Starlight Salvage: ' + world.charted + ' of 6 worlds charted, '
      + Math.floor(world.ship.ore) + ' ore, ' + world.ship.credits + ' credits, '
      + Math.round(world.ship.fuel) + '% fuel, mission time ' + missionClock(world) + '.';
  }
  endFrame(input);
}

// Deterministic screenshot states, driven by ?shot= and ?seed=.
if (shot === 'start') {
  world.state = 'title';
  parkShipForTitle();
  render(ctx, world, cam, 30);
} else if (shot === 'play') {
  simulatePlay(world, 1500);
  if (world.state === 'playing') {
    // Frame the ship together with the nearest world, so both read in one shot.
    let nearest = null;
    let nd = Infinity;
    for (const p of world.planets) {
      const d = Math.hypot(p.x - world.ship.x, p.y - world.ship.y);
      if (d < nd) { nd = d; nearest = p; }
    }
    if (nearest) centerCameraOn((world.ship.x + nearest.x) / 2, (world.ship.y + nearest.y) / 2);
    else followShip();
  }
  render(ctx, world, cam, 1500);
} else if (shot === 'end') {
  completeExpedition(world);
  centerCameraOn(world.ship.x, world.ship.y);
  render(ctx, world, cam, 2400);
} else {
  parkShipForTitle();
  (function loop() {
    step();
    requestAnimationFrame(loop);
  })();
}

export { world };

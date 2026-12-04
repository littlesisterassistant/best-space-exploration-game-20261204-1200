// world.mjs — the sector of Starlight Salvage: generation, ship physics,
// scanning, mining, hazards, and the win / lose rules. Everything here is
// driven by one seed, so a sector rebuilds identically every time.
import { makeRng, range, pick } from './random.mjs';

export const SECTOR_W = 5200;
export const SECTOR_H = 3600;
export const PLANET_COUNT = 6;

const PLANET_KINDS = [
  {
    name: 'Virelia', kind: 'ocean world', c1: '#2fa8a0', c2: '#0d4d66', c3: '#7fe0c3',
    radius: 118, ring: false, note: 'Teal seas under a thin bright sky. Life signs, faint but real.',
  },
  {
    name: 'Kargoth', kind: 'rust desert', c1: '#c96a2e', c2: '#6e2f12', c3: '#f0a35e',
    radius: 96, ring: false, note: 'Dune seas of rust. Old rover tracks cross the equator.',
  },
  {
    name: 'Thessa', kind: 'ice world', c1: '#cfe9f5', c2: '#5d8fb0', c3: '#ffffff',
    radius: 88, ring: false, note: 'A frozen ocean with cracks of black water. Something glows below.',
  },
  {
    name: 'Morvain', kind: 'ringed giant', c1: '#8b6fc0', c2: '#3d2a6e', c3: '#d9c2ff',
    radius: 150, ring: true, note: 'A violet giant wearing a bright ring of ice and stone.',
  },
  {
    name: 'Pell', kind: 'golden world', c1: '#e8b93c', c2: '#8a5a10', c3: '#ffe9a3',
    radius: 104, ring: false, note: 'Amber plains, rich in ore. The survey drones love this one.',
  },
  {
    name: 'Nadir', kind: 'cratered rock', c1: '#9aa0a8', c2: '#4a4f57', c3: '#d7dce2',
    radius: 82, ring: false, note: 'Grey, scarred, honest. Every crater is a story of a hit it took.',
  },
];

const ANOMALY_KINDS = [
  { name: 'Derelict Station', note: 'A silent station, power dead, logs intact. Someone was here first.' },
  { name: 'Crystal Field', note: 'Crystals hum at a frequency no chart lists. Worth a fortune in data.' },
  { name: 'Signal Beacon', note: 'A repeating signal in an old survey code. It answers when scanned.' },
  { name: 'Comet Kess', note: 'A comet with a tail of blue dust, crossing the sector once a decade.' },
];

const ZONES = [
  { x: 950, y: 650 }, { x: 2200, y: 620 }, { x: 3450, y: 800 },
  { x: 4350, y: 1650 }, { x: 3500, y: 2750 }, { x: 1450, y: 2650 },
];

export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({ x: rng() * SECTOR_W, y: rng() * SECTOR_H, r: range(rng, 0.6, 2.2), tw: rng() * 6.28, warm: rng() < 0.22 });
  }
  const nebulae = [];
  const nebColors = ['#2a1a5e', '#123a4d', '#4d1a3a', '#1a3a2a', '#3a2a10'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({ x: rng() * SECTOR_W, y: rng() * SECTOR_H, r: range(rng, 500, 1100), color: nebColors[i % nebColors.length] });
  }
  const planets = PLANET_KINDS.map((def, i) => {
    const z = ZONES[i];
    const craters = [];
    const n = 5 + Math.floor(rng() * 6);
    for (let c = 0; c < n; c++) {
      const a = rng() * 6.283;
      const d = rng() * def.radius * 0.62;
      craters.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: range(rng, 5, def.radius * 0.22) });
    }
    return {
      id: i, name: def.name, kind: def.kind, c1: def.c1, c2: def.c2, c3: def.c3,
      radius: def.radius, ring: def.ring, note: def.note,
      x: z.x + range(rng, -160, 160), y: z.y + range(rng, -140, 140),
      ore: 40 + Math.floor(rng() * 30), charted: false, craters,
    };
  });
  const anomalies = ANOMALY_KINDS.map((def, i) => {
    const spots = [
      { x: 1650, y: 1500 }, { x: 2900, y: 1750 }, { x: 3900, y: 2300 }, { x: 900, y: 2100 },
    ];
    return {
      id: i, name: def.name, note: def.note,
      x: spots[i].x + range(rng, -120, 120), y: spots[i].y + range(rng, -120, 120),
      scanned: false,
    };
  });
  const asteroids = [];
  const fields = [{ x: 2600, y: 1300 }, { x: 1200, y: 1900 }, { x: 4200, y: 900 }];
  for (const f of fields) {
    const count = 11 + Math.floor(rng() * 4);
    for (let i = 0; i < count; i++) {
      asteroids.push({
        x: f.x + range(rng, -320, 320), y: f.y + range(rng, -260, 260),
        r: range(rng, 14, 34), vx: range(rng, -0.08, 0.08), vy: range(rng, -0.08, 0.08),
        rot: rng() * 6.28, ore: rng() < 0.55 ? 4 + Math.floor(rng() * 6) : 0,
      });
    }
  }
  const pods = [];
  for (let i = 0; i < 6; i++) {
    pods.push({ x: range(rng, 500, SECTOR_W - 500), y: range(rng, 400, SECTOR_H - 400), taken: false });
  }
  const world = {
    seed,
    stars, nebulae, planets, anomalies, asteroids, pods,
    beacon: { x: 620, y: 1800, name: 'Beacon Aurelia' },
    flare: { x: 3050, y: 2100, r: 420, phase: 0 },
    ship: { x: 620, y: 1800, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: 100, hull: 100, ore: 0, credits: 0, data: 0 },
    state: 'title',
    reason: '',
    time: 0,
    charted: 0,
    log: [],
    toast: '',
    toastUntil: 0,
    events: [],
    navTarget: null,
    docked: false,
    invuln: 0,
    thrusting: false,
    mining: false,
    autoScan: false,
    best: 0,
  };
  addLog(world, 'Expedition launched from Beacon Aurelia.');
  addLog(world, 'Chart all 6 worlds, then come home.');
  return world;
}

export function missionClock(world) {
  const s = Math.floor(world.time / 60);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return mm + ':' + ss;
}

export function addLog(world, text) {
  world.log.unshift({ t: missionClock(world), text });
  if (world.log.length > 40) world.log.length = 40;
}

export function setToast(world, text) {
  world.toast = text;
  world.toastUntil = world.time + 240;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function scanAt(world, x, y) {
  for (const p of world.planets) {
    if (!p.charted && dist(x, y, p.x, p.y) < p.radius + 170) {
      p.charted = true;
      world.charted += 1;
      world.ship.data += 1;
      addLog(world, 'Charted ' + p.name + ' — ' + p.kind + '. (' + world.charted + '/6)');
      setToast(world, p.name + ' charted!');
      world.events.push('scan');
      return true;
    }
  }
  for (const a of world.anomalies) {
    if (!a.scanned && dist(x, y, a.x, a.y) < 150) {
      a.scanned = true;
      world.ship.data += 1;
      world.ship.credits += 25;
      addLog(world, 'Anomaly logged: ' + a.name + ' (+25 cr data sale).');
      setToast(world, a.name + ' logged!');
      world.events.push('scan');
      return true;
    }
  }
  return false;
}

export function nearestUncharted(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.charted) continue;
    const d = dist(world.ship.x, world.ship.y, p.x, p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function autopilotSteer(world, tx, ty) {
  const ship = world.ship;
  const want = angleTo(ship.x, ship.y, tx, ty);
  const diff = angleDiff(ship.angle, want);
  const d = dist(ship.x, ship.y, tx, ty);
  if (Math.abs(diff) > 0.08) {
    ship.angle += Math.sign(diff) * Math.min(0.055, Math.abs(diff));
  }
  if (Math.abs(diff) < 0.5 && d > 60) {
    thrustShip(world, 0.11);
  } else if (d < 60) {
    ship.vx *= 0.96;
    ship.vy *= 0.96;
  }
}

function thrustShip(world, power) {
  const ship = world.ship;
  if (ship.fuel <= 0) return;
  ship.vx += Math.cos(ship.angle) * power;
  ship.vy += Math.sin(ship.angle) * power;
  ship.fuel = Math.max(0, ship.fuel - 0.026);
  world.thrusting = true;
}

// ctl: { thrust, left, right, brake, scan } — booleans for this tick.
export function updateWorld(world, ctl) {
  world.events.length = 0;
  if (world.state !== 'playing') return;
  world.time += 1;
  world.thrusting = false;
  world.mining = false;
  const ship = world.ship;
  if (world.invuln > 0) world.invuln -= 1;

  if (ctl.left) ship.angle -= 0.06;
  if (ctl.right) ship.angle += 0.06;
  if (ctl.thrust) thrustShip(world, 0.12);
  if (ctl.brake) { ship.vx *= 0.93; ship.vy *= 0.93; }

  if (world.navTarget && !ctl.thrust && !ctl.left && !ctl.right) {
    autopilotSteer(world, world.navTarget.x, world.navTarget.y);
    if (dist(ship.x, ship.y, world.navTarget.x, world.navTarget.y) < 48) {
      world.navTarget = null;
    }
  }

  // Gentle pull from nearby planets — the sector feels like a place.
  for (const p of world.planets) {
    const d = dist(ship.x, ship.y, p.x, p.y);
    if (d < p.radius * 4 && d > p.radius + 10) {
      const pull = 0.012 * (1 - d / (p.radius * 4));
      ship.vx += ((p.x - ship.x) / d) * pull;
      ship.vy += ((p.y - ship.y) / d) * pull;
    }
  }

  ship.vx *= 0.995;
  ship.vy *= 0.995;
  ship.x += ship.vx;
  ship.y += ship.vy;
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > SECTOR_W - 40) { ship.x = SECTOR_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > SECTOR_H - 40) { ship.y = SECTOR_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Solar flare zone: fuel burns three times as fast inside it.
  world.flare.phase += 0.02;
  if (dist(ship.x, ship.y, world.flare.x, world.flare.y) < world.flare.r) {
    ship.fuel = Math.max(0, ship.fuel - 0.05);
    if (world.time % 90 === 0) setToast(world, 'Solar flare! Fuel burning fast — get clear!');
  }

  // Mining: hold station near a planet and ore trickles aboard.
  for (const p of world.planets) {
    if (dist(ship.x, ship.y, p.x, p.y) < p.radius + 70 && p.ore > 0) {
      const take = Math.min(0.25, p.ore);
      p.ore -= take;
      ship.ore += take;
      world.mining = true;
      if (world.time % 45 === 0) world.events.push('mine');
    }
  }

  // Scan on demand, or automatically in scripted shot runs.
  if (ctl.scan || world.autoScan) scanAt(world, ship.x, ship.y);

  // Asteroids: drift, bump the hull, and hide ore in some of them.
  for (const a of world.asteroids) {
    a.x += a.vx;
    a.y += a.vy;
    a.rot += 0.002;
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < a.r + 14 && world.invuln === 0) {
      ship.hull -= 12;
      world.invuln = 70;
      const push = angleTo(a.x, a.y, ship.x, ship.y);
      ship.vx += Math.cos(push) * 2.2;
      ship.vy += Math.sin(push) * 2.2;
      addLog(world, 'Hull hit in the asteroid field! Hull ' + Math.max(0, Math.round(ship.hull)) + '%.');
      setToast(world, 'Asteroid strike! Hull ' + Math.max(0, Math.round(ship.hull)) + '%');
      world.events.push('thud');
      if (ship.hull <= 0) {
        endRun(world, 'lost', 'hull');
        return;
      }
    }
    if (d < a.r + 30 && a.ore > 0) {
      ship.ore += a.ore;
      addLog(world, 'Cracked an asteroid open: +' + a.ore + ' ore.');
      a.ore = 0;
      world.events.push('pickup');
    }
  }

  // Fuel pods drifting in the dark.
  for (const pod of world.pods) {
    if (!pod.taken && dist(ship.x, ship.y, pod.x, pod.y) < 34) {
      pod.taken = true;
      ship.fuel = Math.min(100, ship.fuel + 30);
      addLog(world, 'Fuel pod recovered: +30 fuel.');
      setToast(world, 'Fuel pod +30. Fuel ' + Math.round(ship.fuel) + '%.');
      world.events.push('pickup');
    }
  }

  // Docking at the beacon: refuel, sell ore, and — if the survey is
  // complete — finish the expedition.
  const bd = dist(ship.x, ship.y, world.beacon.x, world.beacon.y);
  if (bd < 95) {
    if (!world.docked) {
      world.docked = true;
      if (ship.fuel < 100) {
        ship.fuel = 100;
        addLog(world, 'Docked at Beacon Aurelia. Tanks refilled.');
        world.events.push('dock');
      }
      if (ship.ore >= 1) {
        const earned = Math.floor(ship.ore) * 10;
        ship.credits += earned;
        addLog(world, 'Sold ' + Math.floor(ship.ore) + ' ore at the beacon (+' + earned + ' cr).');
        ship.ore = 0;
        world.events.push('dock');
      }
    } else if (ship.fuel < 100) {
      ship.fuel = 100;
    }
    if (world.charted >= PLANET_COUNT) {
      endRun(world, 'won', 'gate');
      return;
    }
  } else if (bd > 160) {
    world.docked = false;
  }

  // Stranded: out of fuel and barely moving, far from help.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (ship.fuel <= 0 && speed < 0.15 && bd > 120) {
    endRun(world, 'lost', 'fuel');
  }
}

function endRun(world, state, reason) {
  world.state = state;
  world.reason = reason;
  if (state === 'won') {
    addLog(world, 'Survey complete! Jump gate coordinates locked in.');
    setToast(world, 'Expedition complete!');
    world.events.push('win');
  } else {
    addLog(world, reason === 'fuel' ? 'Out of fuel, adrift in the dark.' : 'Hull breached. The salvage crew is on its way.');
    world.events.push('lose');
  }
}

export function startExpedition(world) {
  // Launch from the beacon, wherever the ship was parked for the title view.
  world.ship.x = world.beacon.x;
  world.ship.y = world.beacon.y;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = -Math.PI / 2;
  world.ship.fuel = 100;
  world.state = 'playing';
  addLog(world, 'Survey started. Chart all 6 worlds, then return home.');
  setToast(world, 'Chart all 6 worlds — then dock at Beacon Aurelia.');
}

// Scripted play for the ?shot=play screenshot: the autopilot flies the
// real update loop toward the nearest uncharted world, scans it, mines a
// little ore, and heads for the next one. Same seed, same frame.
export function simulatePlay(world, ticks) {
  world.state = 'playing';
  world.autoScan = true;
  const ship = world.ship;
  for (let i = 0; i < ticks; i++) {
    const target = nearestUncharted(world);
    const ctl = { thrust: false, left: false, right: false, brake: false, scan: false };
    if (target) {
      const d = dist(ship.x, ship.y, target.x, target.y);
      if (d < target.radius + 120) {
        // Hold station and mine for a while, then move on.
        ctl.brake = true;
        if (i % 3 === 0) ship.angle += 0.02;
      } else {
        const want = angleTo(ship.x, ship.y, target.x, target.y);
        const diff = angleDiff(ship.angle, want);
        if (diff > 0.08) ctl.right = true;
        else if (diff < -0.08) ctl.left = true;
        if (Math.abs(diff) < 0.5) ctl.thrust = true;
      }
    }
    updateWorld(world, ctl);
    if (world.state !== 'playing') break;
  }
  world.autoScan = false;
}

// Scripted ending for the ?shot=end screenshot: a finished expedition,
// built from the same world generator, with its final stats in place.
export function completeExpedition(world) {
  world.state = 'playing';
  for (const p of world.planets) {
    if (!p.charted) {
      p.charted = true;
      world.charted += 1;
      world.ship.data += 1;
      addLog(world, 'Charted ' + p.name + ' — ' + p.kind + '. (' + world.charted + '/6)');
    }
  }
  for (const a of world.anomalies) {
    if (!a.scanned) {
      a.scanned = true;
      world.ship.data += 1;
      world.ship.credits += 25;
      addLog(world, 'Anomaly logged: ' + a.name + ' (+25 cr data sale).');
    }
  }
  world.ship.x = world.beacon.x;
  world.ship.y = world.beacon.y + 30;
  world.ship.vx = 0;
  world.ship.vy = 0;
  world.ship.angle = -Math.PI / 2;
  world.ship.fuel = 38;
  world.ship.hull = 92;
  world.ship.ore = 12;
  world.ship.credits += 228;
  world.time = 12 * 60 * 34;
  addLog(world, 'Sold 19 ore at the beacon (+190 cr).');
  addLog(world, 'Docked at Beacon Aurelia. Tanks refilled.');
  addLog(world, 'Survey complete! Jump gate coordinates locked in.');
  world.state = 'won';
  world.reason = 'gate';
}

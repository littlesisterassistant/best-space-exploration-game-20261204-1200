// render.mjs — every pixel of Starlight Salvage. Canvas only, no images:
// the starfield, nebulae, planets, ship, HUD, minimap, log panel and the
// title / victory / defeat screens are all drawn in code.
import { SECTOR_W, SECTOR_H, PLANET_COUNT, missionClock } from './world.mjs';

export const VIEW_W = 1280;
export const VIEW_H = 720;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6, 16, 36, 0.78)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 200, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(6, w * Math.min(1, frac)), h, 4);
    ctx.fill();
  }
}

export function drawShip(ctx, ship, time, thrusting) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (thrusting) {
    const flick = 14 + Math.sin(time * 0.9) * 5;
    const grad = ctx.createLinearGradient(-14, 0, -14 - flick - 16, 0);
    grad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    grad.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    grad.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-14 - flick - 14, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a long survey dart with swept fins and a glass nose.
  ctx.fillStyle = '#dfe8f2';
  ctx.strokeStyle = '#5a7ba6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(2, -7);
  ctx.lineTo(-12, -16);
  ctx.lineTo(-9, -5);
  ctx.lineTo(-16, -4);
  ctx.lineTo(-16, 4);
  ctx.lineTo(-9, 5);
  ctx.lineTo(-12, 16);
  ctx.lineTo(2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff9d3c';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(8, -4);
  ctx.lineTo(8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fe0ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2fa8a0';
  ctx.fillRect(-14, -2.5, 8, 5);
  ctx.restore();
}

function drawPlanet(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const glow = ctx.createRadialGradient(0, 0, p.radius * 0.7, 0, 0, p.radius * 1.7);
  glow.addColorStop(0, p.c1 + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 1.7, 0, Math.PI * 2);
  ctx.fill();
  if (p.ring) {
    ctx.strokeStyle = 'rgba(217, 194, 255, 0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.65, p.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(217, 194, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.9, p.radius * 0.5, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const body = ctx.createRadialGradient(-p.radius * 0.35, -p.radius * 0.35, p.radius * 0.1, 0, 0, p.radius);
  body.addColorStop(0, p.c3);
  body.addColorStop(0.45, p.c1);
  body.addColorStop(1, p.c2);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Craters and surface marks.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (const c of p.craters) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius - 1, 0, Math.PI * 2);
  ctx.stroke();
  // Charted marker: a bright ring and a check flag.
  if (p.charted) {
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Name tag.
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(220, 240, 255, 0.95)';
  ctx.fillText(p.name.toUpperCase(), 0, -p.radius - 16);
  ctx.font = '12px "Courier New", monospace';
  ctx.fillStyle = 'rgba(160, 200, 230, 0.85)';
  ctx.fillText(p.charted ? 'CHARTED ✓  ·  ' + p.kind : p.kind + '  ·  press E to scan', 0, -p.radius - 34);
  ctx.restore();
}

function drawBeacon(ctx, beacon, time) {
  const pulse = 1 + Math.sin(time * 0.08) * 0.12;
  ctx.save();
  ctx.translate(beacon.x, beacon.y);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 70 * pulse);
  glow.addColorStop(0, 'rgba(255, 220, 120, 0.8)');
  glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 70 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd678';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 214, 120, 0.7)';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -52);
  ctx.moveTo(0, 34);
  ctx.lineTo(0, 52);
  ctx.moveTo(-34, 0);
  ctx.lineTo(-52, 0);
  ctx.moveTo(34, 0);
  ctx.lineTo(52, 0);
  ctx.stroke();
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a3';
  ctx.fillText('BEACON AURELIA — HOME', 0, -62);
  ctx.restore();
}

function drawWorld(ctx, world, cam, time) {
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // Nebulae.
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color + '44');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stars, twinkling gently.
  for (const s of world.stars) {
    const a = 0.45 + 0.4 * Math.sin(time * 0.05 + s.tw);
    ctx.fillStyle = s.warm ? 'rgba(255, 220, 170,' + a + ')' : 'rgba(210, 230, 255,' + a + ')';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Solar flare zone.
  const flare = world.flare;
  const fp = 0.5 + 0.5 * Math.sin(flare.phase);
  const fg = ctx.createRadialGradient(flare.x, flare.y, 0, flare.x, flare.y, flare.r);
  fg.addColorStop(0, 'rgba(255, 90, 40,' + (0.10 + fp * 0.08) + ')');
  fg.addColorStop(1, 'rgba(255, 90, 40, 0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(flare.x, flare.y, flare.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 120, 60, 0.5)';
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(flare.x, flare.y, flare.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 170, 120, 0.9)';
  ctx.fillText('SOLAR FLARE ZONE — FUEL BURNS 3×', flare.x, flare.y - flare.r - 10);

  drawBeacon(ctx, world.beacon, time);
  for (const p of world.planets) drawPlanet(ctx, p, time);

  // Anomalies: pulsing diamonds.
  for (const a of world.anomalies) {
    const pulse = 1 + Math.sin(time * 0.1 + a.id) * 0.18;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = a.scanned ? '#7dffb0' : '#ff8fd0';
    ctx.lineWidth = 2;
    const s = 14 * pulse;
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.fillStyle = a.scanned ? 'rgba(125, 255, 176, 0.35)' : 'rgba(255, 143, 208, 0.35)';
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    ctx.font = '12px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = a.scanned ? 'rgba(125, 255, 176, 0.9)' : 'rgba(255, 170, 220, 0.9)';
    ctx.fillText((a.scanned ? '✓ ' : '? ') + a.name.toUpperCase(), a.x, a.y - 24);
  }

  // Asteroids.
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#6d5a4a';
    ctx.strokeStyle = '#3d332a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const sides = 8;
    for (let i = 0; i <= sides; i++) {
      const ang = (i / sides) * Math.PI * 2;
      const rr = a.r * (0.82 + 0.18 * Math.sin(i * 2.7 + a.rot));
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (a.ore > 0) {
      ctx.fillStyle = '#ffd678';
      ctx.beginPath();
      ctx.arc(-a.r * 0.3, -a.r * 0.2, 3.5, 0, Math.PI * 2);
      ctx.arc(a.r * 0.35, a.r * 0.3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Fuel pods.
  for (const pod of world.pods) {
    if (pod.taken) continue;
    const bob = Math.sin(time * 0.06 + pod.x) * 4;
    ctx.save();
    ctx.translate(pod.x, pod.y + bob);
    ctx.fillStyle = 'rgba(255, 214, 120, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd678';
    roundRect(ctx, -7, -11, 14, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#c98f1a';
    ctx.fillRect(-7, -3, 14, 4);
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a3';
    ctx.fillText('FUEL', 0, -24);
    ctx.restore();
  }

  // Nav target line and marker.
  if (world.navTarget) {
    ctx.strokeStyle = 'rgba(127, 224, 255, 0.65)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(world.ship.x, world.ship.y);
    ctx.lineTo(world.navTarget.x, world.navTarget.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#7fe0ff';
    ctx.beginPath();
    ctx.arc(world.navTarget.x, world.navTarget.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(world.navTarget.x - 18, world.navTarget.y);
    ctx.lineTo(world.navTarget.x + 18, world.navTarget.y);
    ctx.moveTo(world.navTarget.x, world.navTarget.y - 18);
    ctx.lineTo(world.navTarget.x, world.navTarget.y + 18);
    ctx.stroke();
  }

  drawShip(ctx, world.ship, time, world.thrusting);
  ctx.restore();

  // Sector border.
  ctx.strokeStyle = 'rgba(90, 200, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 12]);
  ctx.strokeRect(-cam.x, -cam.y, SECTOR_W, SECTOR_H);
  ctx.setLineDash([]);
}

function drawHud(ctx, world, time) {
  const ship = world.ship;
  // Top bar.
  panel(ctx, 12, 10, 1256, 64);
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillStyle = '#7fe0ff';
  ctx.fillText('STARLIGHT SALVAGE', 26, 32);
  ctx.font = '12px "Courier New", monospace';
  ctx.fillStyle = 'rgba(180, 210, 240, 0.85)';
  ctx.fillText('SURVEY SHIP SV-7  ·  SECTOR KESS-9', 26, 52);

  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillStyle = '#ffd678';
  ctx.fillText('FUEL', 330, 30);
  bar(ctx, 375, 20, 150, 14, ship.fuel / 100, ship.fuel < 25 ? '#ff5a4a' : '#ffb03c', 'rgba(255,255,255,0.12)');
  ctx.fillStyle = ship.fuel < 25 ? '#ff8a7a' : '#ffe9a3';
  ctx.fillText(Math.round(ship.fuel) + '%', 532, 32);

  ctx.fillStyle = '#ff8a7a';
  ctx.fillText('HULL', 580, 30);
  bar(ctx, 625, 20, 130, 14, ship.hull / 100, ship.hull < 30 ? '#ff5a4a' : '#7dffb0', 'rgba(255,255,255,0.12)');
  ctx.fillStyle = '#d7dce2';
  ctx.fillText(Math.round(ship.hull) + '%', 762, 32);

  ctx.fillStyle = '#7fe0ff';
  ctx.fillText('ORE ' + Math.floor(ship.ore) + '  ·  CREDITS ' + ship.credits + ' cr  ·  DATA ' + ship.data, 830, 30);
  ctx.fillStyle = '#7dffb0';
  ctx.fillText('WORLDS ' + world.charted + '/' + PLANET_COUNT + '  ·  TIME ' + missionClock(world), 830, 52);

  // Objective banner.
  panel(ctx, 380, 82, 520, 30);
  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a3';
  const goal = world.charted >= PLANET_COUNT
    ? 'SURVEY COMPLETE — DOCK AT BEACON AURELIA'
    : 'OBJECTIVE: CHART ' + world.charted + '/' + PLANET_COUNT + ' WORLDS, THEN RETURN HOME';
  ctx.fillText(goal, 640, 102);

  // Discovery log, left panel. Hidden on the title screen, where the
  // title panel sits over it.
  if (world.state !== 'title') {
    panel(ctx, 12, 122, 300, 250);
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#7fe0ff';
    ctx.fillText('◈ DISCOVERY LOG', 26, 144);
    ctx.strokeStyle = 'rgba(90, 200, 255, 0.3)';
    ctx.beginPath();
    ctx.moveTo(26, 152);
    ctx.lineTo(298, 152);
    ctx.stroke();
    ctx.font = '12px "Courier New", monospace';
    const entries = world.log.slice(0, 9);
    entries.forEach((entry, i) => {
      const y = 172 + i * 21;
      ctx.fillStyle = i === 0 ? '#ffe9a3' : 'rgba(200, 220, 245, 0.85)';
      ctx.fillText(entry.t, 26, y);
      ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(200, 220, 245, 0.8)';
      const text = entry.text.length > 34 ? entry.text.slice(0, 33) + '…' : entry.text;
      ctx.fillText(text, 72, y);
    });
  }

  // Minimap, bottom right.
  const mw = 230;
  const mh = 160;
  const mx = VIEW_W - mw - 12;
  const my = VIEW_H - mh - 12;
  panel(ctx, mx, my, mw, mh);
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillStyle = '#7fe0ff';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', mx + 10, my + 16);
  const sx = mw / SECTOR_W;
  const sy = mh / SECTOR_H;
  const ox = mx;
  const oy = my + 22;
  const sh = mh - 30;
  const kx = (mw - 16) / SECTOR_W;
  const ky = sh / SECTOR_H;
  // Flare zone.
  ctx.fillStyle = 'rgba(255, 90, 40, 0.18)';
  ctx.beginPath();
  ctx.arc(ox + 8 + world.flare.x * kx, oy + world.flare.y * ky, world.flare.r * kx, 0, Math.PI * 2);
  ctx.fill();
  // Beacon.
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(ox + 8 + world.beacon.x * kx, oy + world.beacon.y * ky, 4, 0, Math.PI * 2);
  ctx.fill();
  // Planets.
  for (const p of world.planets) {
    ctx.fillStyle = p.charted ? '#7dffb0' : p.c1;
    ctx.beginPath();
    ctx.arc(ox + 8 + p.x * kx, oy + p.y * ky, p.charted ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (!p.charted) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(ox + 8 + p.x * kx, oy + p.y * ky, 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Ship.
  ctx.save();
  ctx.translate(ox + 8 + ship.x * kx, oy + ship.y * ky);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Viewport box.
  ctx.strokeStyle = 'rgba(127, 224, 255, 0.5)';
  ctx.strokeRect(ox + 8, oy, mw - 16, sh);

  // Controls hint, bottom left.
  ctx.font = '12px "Courier New", monospace';
  ctx.fillStyle = 'rgba(180, 210, 240, 0.8)';
  ctx.textAlign = 'left';
  ctx.fillText('W thrust · A/D steer · S brake · E scan · click: set course · P pause · R restart · M mute', 14, VIEW_H - 16);

  // Toast.
  if (world.toast && world.time < world.toastUntil) {
    ctx.font = 'bold 15px "Courier New", monospace';
    const w = ctx.measureText(world.toast).width + 36;
    panel(ctx, (VIEW_W - w) / 2, 122, w, 34);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a3';
    ctx.fillText(world.toast, VIEW_W / 2, 144);
  }
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3, 8, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 150, 700, 420);
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Courier New", monospace';
  ctx.fillStyle = accent;
  ctx.fillText(title, VIEW_W / 2, 225);
  ctx.font = '16px "Courier New", monospace';
  ctx.fillStyle = 'rgba(220, 235, 255, 0.92)';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_W / 2, 275 + i * 30);
  });
}

export function drawTitle(ctx, world, time) {
  // Left-side panel: the sector, ship and planets stay visible on the right.
  ctx.fillStyle = 'rgba(3, 8, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 48, 110, 520, 500);
  const cx = 308;
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px "Courier New", monospace';
  ctx.fillStyle = '#7fe0ff';
  ctx.fillText('STARLIGHT', cx, 180);
  ctx.fillText('SALVAGE', cx, 224);
  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = 'rgba(220, 235, 255, 0.92)';
  ctx.fillText('Survey ship SV-7 · Sector Kess-9', cx, 264);
  ctx.fillText('one pilot, six unmapped worlds', cx, 288);
  ctx.font = '14px "Courier New", monospace';
  ctx.fillStyle = 'rgba(200, 220, 245, 0.9)';
  ctx.fillText('Fly with W A S D or arrows.', cx, 340);
  ctx.fillText('Click the map to set a course.', cx, 364);
  ctx.fillText('Press E near a world to scan it.', cx, 388);
  ctx.fillText('Hold station to mine ore.', cx, 412);
  ctx.fillText('Mind your fuel — dock at Beacon', cx, 436);
  ctx.fillText('Aurelia to refuel and sell ore.', cx, 460);
  ctx.fillText('Chart all 6 worlds, then come home.', cx, 484);
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillStyle = '#ffe9a3';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', cx, 540);
  ctx.font = '12px "Courier New", monospace';
  ctx.fillStyle = 'rgba(160, 200, 230, 0.8)';
  ctx.fillText('An original game · art, sounds and names made for this entry', cx, 580);
}

export function drawEnd(ctx, world, time) {
  const ship = world.ship;
  const won = world.state === 'won';
  const lines = won
    ? [
        'All six worlds charted. The jump gate coordinates are locked in.',
        '',
        'WORLDS CHARTED   ' + world.charted + ' / ' + PLANET_COUNT,
        'DATA LOGGED      ' + ship.data + ' entries',
        'CREDITS EARNED   ' + ship.credits + ' cr',
        'ORE ABOARD       ' + Math.floor(ship.ore),
        'HULL REMAINING   ' + Math.round(ship.hull) + '%',
        'MISSION TIME     ' + missionClock(world),
        '',
        'PRESS R OR CLICK TO FLY AGAIN',
      ]
    : [
        world.reason === 'fuel'
          ? 'Out of fuel, adrift between the stars. The survey ends here.'
          : 'Hull breached in the dark. The salvage crew is on its way.',
        '',
        'WORLDS CHARTED   ' + world.charted + ' / ' + PLANET_COUNT,
        'DATA LOGGED      ' + ship.data + ' entries',
        'CREDITS EARNED   ' + ship.credits + ' cr',
        'MISSION TIME     ' + missionClock(world),
        '',
        'PRESS R OR CLICK TO TRY AGAIN',
      ];
  overlay(ctx, won ? 'SURVEY COMPLETE!' : 'EXPEDITION LOST', lines, won ? '#7dffb0' : '#ff8a7a');
}

export function render(ctx, world, cam, time) {
  ctx.fillStyle = '#04081a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#060b26');
  bg.addColorStop(0.6, '#04081a');
  bg.addColorStop(1, '#0a0618');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, world, cam, time);
  drawHud(ctx, world, time);
  if (world.state === 'title') drawTitle(ctx, world, time);
  if (world.state === 'won' || world.state === 'lost') drawEnd(ctx, world, time);
  if (world.state === 'paused') {
    ctx.fillStyle = 'rgba(3, 8, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.font = 'bold 40px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7fe0ff';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '16px "Courier New", monospace';
    ctx.fillStyle = 'rgba(220, 235, 255, 0.9)';
    ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 36);
  }
}

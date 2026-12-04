// Stellar Drift — everything the eye sees: the sky, the ship, the HUD, the
// station desk and the star chart, all painted on one canvas so a screenshot
// shows the whole game at a glance.
import { LOCATIONS, MISSIONS, RESOURCES, UPGRADES } from './data.js';
import { PRICES, SHIP, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const INK = '#dbeafe';
const DIM = '#94a3b8';
const PANEL = 'rgba(6, 14, 28, 0.86)';
const EDGE = 'rgba(125, 211, 252, 0.45)';

function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  function cameraFor(state) {
    const w = canvas.width;
    const h = canvas.height;
    const x = Math.min(Math.max(state.ship.x - w / 2, 0), Math.max(WORLD.width - w, 0));
    const y = Math.min(Math.max(state.ship.y - h / 2, 0), Math.max(WORLD.height - h, 0));
    return { x, y, w, h };
  }

  function bar(x, y, w, h, frac, color, label, value) {
    ctx.fillStyle = 'rgba(2, 8, 20, 0.9)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${label} ${value}`, x + 5, y + h - 4);
  }

  function panel(x, y, w, h, title) {
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = EDGE;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    if (title) {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(title, x + 10, y + 17);
      ctx.strokeStyle = 'rgba(125,211,252,0.3)';
      ctx.beginPath(); ctx.moveTo(x + 8, y + 24); ctx.lineTo(x + w - 8, y + 24); ctx.stroke();
    }
  }

  function drawSky(state, cam) {
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, cam.w, cam.h);
    for (const neb of state.nebulae) {
      const nx = neb.x - cam.x;
      const ny = neb.y - cam.y;
      if (nx < -neb.r || nx > cam.w + neb.r || ny < -neb.r || ny > cam.h + neb.r) continue;
      const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.r);
      g.addColorStop(0, neb.color + '55');
      g.addColorStop(1, neb.color + '00');
      ctx.fillStyle = g;
      ctx.fillRect(nx - neb.r, ny - neb.r, neb.r * 2, neb.r * 2);
    }
    for (const star of state.stars) {
      const px = (star.x - cam.x * star.layer) % cam.w;
      const py = (star.y - cam.y * star.layer) % cam.h;
      const sx = px < 0 ? px + cam.w : px;
      const sy = py < 0 ? py + cam.h : py;
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * 1.7 + star.tw);
      ctx.fillStyle = `rgba(255,255,255,${(0.35 + 0.6 * twinkle).toFixed(2)})`;
      ctx.fillRect(sx, sy, star.r, star.r);
    }
  }

  function drawLocation(loc, cam) {
    const x = loc.x - cam.x;
    const y = loc.y - cam.y;
    if (x < -260 || x > cam.w + 260 || y < -260 || y > cam.h + 260) return;
    const discovered = true; // drawn by the world; the log says when it was found
    void discovered;
    if (loc.kind === 'station') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(Date.now() / 1400 + loc.x) * 0.03);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = loc.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 46;
        const py = Math.sin(a) * 46;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.moveTo(-78, 0); ctx.lineTo(78, 0); ctx.stroke();
      ctx.fillStyle = loc.color;
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(loc.name, x, y - 62);
      return;
    }
    if (loc.kind === 'anomaly') {
      const pulse = 1 + 0.08 * Math.sin(stateTime() * 2.4);
      const g = ctx.createRadialGradient(x, y, 0, x, y, loc.radius * pulse);
      g.addColorStop(0, '#000000');
      g.addColorStop(0.55, loc.color);
      g.addColorStop(1, loc.color + '00');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, loc.radius * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = loc.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, loc.radius * 0.7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(loc.name, x, y - loc.radius - 14);
      return;
    }
    // Planets, moons and belts: a shaded disc with craters and a glow.
    const g = ctx.createRadialGradient(x - loc.radius * 0.35, y - loc.radius * 0.35, loc.radius * 0.1, x, y, loc.radius);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, loc.color);
    g.addColorStop(1, '#0b1020');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, loc.radius, 0, Math.PI * 2); ctx.fill();
    const seed = hashString(loc.id);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 7; i += 1) {
      const a = ((seed >> (i * 3)) % 628) / 100;
      const d = ((seed >> (i * 2)) % 100) / 100 * loc.radius * 0.7;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, loc.radius * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    if (loc.id === 'solenne') {
      ctx.strokeStyle = 'rgba(251,191,36,0.75)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(x, y, loc.radius * 1.55, loc.radius * 0.32, -0.25, 0, Math.PI * 2); ctx.stroke();
    }
    if (loc.kind === 'belt') {
      ctx.strokeStyle = 'rgba(154,165,177,0.35)';
      ctx.setLineDash([4, 10]);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, loc.radius + 40, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(loc.name, x, y - loc.radius - 14);
    ctx.fillStyle = DIM;
    ctx.font = '11px system-ui, sans-serif';
    const yields = Object.keys(loc.yields).map((k) => RESOURCES[k].label).join(' + ');
    if (yields) ctx.fillText(yields, x, y + loc.radius + 18);
  }

  function stateTime() {
    return performance.now() / 1000;
  }

  function drawAsteroids(state, cam) {
    ctx.fillStyle = '#8b93a3';
    for (const rock of state.asteroids) {
      const x = rock.x - cam.x;
      const y = rock.y - cam.y;
      if (x < -40 || x > cam.w + 40 || y < -40 || y > cam.h + 40) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rock.rot);
      ctx.fillStyle = '#7d8590';
      ctx.beginPath();
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        const r = rock.r * (0.8 + 0.25 * Math.sin(i * 2.7 + rock.r));
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShip(state, cam) {
    const ship = state.ship;
    const x = ship.x - cam.x;
    const y = ship.y - cam.y;
    // Scan ring.
    ctx.strokeStyle = 'rgba(125,211,252,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, state.scanRange, 0, Math.PI * 2); ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (ship.thrusting) {
      const flick = 14 + Math.random() * 10;
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(0, 12 + flick); ctx.lineTo(6, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.moveTo(-3, 12); ctx.lineTo(0, 12 + flick * 0.6); ctx.lineTo(3, 12); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(12, 12); ctx.lineTo(0, 6); ctx.lineTo(-12, 12);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(0, -4, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SS DRIFT', x, y + 34);
  }

  function drawHud(state) {
    const w = canvas.width;
    ctx.fillStyle = 'rgba(4, 8, 18, 0.92)';
    ctx.fillRect(0, 0, w, 46);
    ctx.strokeStyle = EDGE;
    ctx.beginPath(); ctx.moveTo(0, 46.5); ctx.lineTo(w, 46.5); ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STELLAR DRIFT', 12, 29);
    ctx.fillStyle = DIM;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`Veridia Reach  ·  ${state.discovered.size}/14 found`, 150, 29);
    let x = 330;
    bar(x, 10, 130, 26, state.fuel / state.fuelMax, '#f97316', 'FUEL', Math.floor(state.fuel));
    x += 142;
    bar(x, 10, 130, 26, state.oxygen / state.oxygenMax, '#38bdf8', 'O2', Math.floor(state.oxygen));
    x += 142;
    bar(x, 10, 130, 26, state.hull / state.hullMax, '#4ade80', 'HULL', Math.floor(state.hull));
    x += 150;
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`⬢ ${Math.floor(state.credits)} Cr`, x, 28);
    x += 110;
    ctx.fillStyle = INK;
    ctx.font = '13px system-ui, sans-serif';
    const cargoText = Object.entries(state.cargo)
      .map(([k, v]) => `${RESOURCES[k].short} ${Math.floor(v)}`).join('  ');
    ctx.fillText(cargoText, x, 28);
    ctx.fillStyle = DIM;
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${state.score}`, w - 12, 28);
    ctx.textAlign = 'left';
    // Flare warning banner.
    if (state.flare.warn > 0 || state.flare.active > 0) {
      const blink = Math.floor(stateTime() * 4) % 2 === 0;
      ctx.fillStyle = blink ? 'rgba(220,38,38,0.9)' : 'rgba(120,20,20,0.9)';
      const label = state.flare.warn > 0 ? '⚠ SOLAR FLARE INCOMING — SHELTER AT A STATION' : '⚠ SOLAR FLARE — HULL TAKING DAMAGE';
      ctx.font = 'bold 14px system-ui, sans-serif';
      const tw = ctx.measureText(label).width + 24;
      ctx.fillRect((w - tw) / 2, 56, tw, 30);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(label, w / 2, 76);
      ctx.textAlign = 'left';
    }
    // Toast message.
    if (state.messageTime > 0 && state.message) {
      ctx.fillStyle = 'rgba(6,14,28,0.9)';
      ctx.font = '13px system-ui, sans-serif';
      const tw = ctx.measureText(state.message).width + 24;
      ctx.fillRect((w - tw) / 2, canvas.height - 64, tw, 28);
      ctx.strokeStyle = EDGE;
      ctx.strokeRect((w - tw) / 2 + 0.5, canvas.height - 64.5, tw, 28);
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, w / 2, canvas.height - 45);
      ctx.textAlign = 'left';
    }
  }

  function drawLog(state) {
    const w = 308;
    const h = 218;
    panel(10, 56, w, h, 'DISCOVERY LOG');
    ctx.font = '12px system-ui, sans-serif';
    const entries = state.log.slice(-8);
    entries.forEach((entry, i) => {
      const y = 88 + i * 21;
      ctx.fillStyle = i === entries.length - 1 ? INK : DIM;
      const stamp = `${Math.floor(entry.t / 60)}:${String(Math.floor(entry.t % 60)).padStart(2, '0')}`;
      ctx.fillText(`${stamp}  ${entry.text}`, 20, y);
    });
    if (entries.length === 0) {
      ctx.fillStyle = DIM;
      ctx.fillText('Nothing found yet. Fly out and scan.', 20, 88);
    }
  }

  function drawMissions(state) {
    const w = 252;
    const h = 218;
    const x = canvas.width - w - 10;
    panel(x, 56, w, h, 'MISSIONS');
    ctx.font = '12px system-ui, sans-serif';
    MISSIONS.forEach((m, i) => {
      const done = state.missionsDone.has(m.id);
      const y = 88 + i * 30;
      ctx.fillStyle = done ? '#4ade80' : INK;
      ctx.fillText(`${done ? '✓' : '○'} ${m.name}`, x + 10, y);
      ctx.fillStyle = DIM;
      ctx.fillText(`   ${m.text}  ·  +${m.reward} Cr`, x + 10, y + 14);
    });
    // Nearby place card.
    const near = nearestShown(state);
    if (near) {
      panel(x, 284, w, 96, 'NEARBY');
      ctx.fillStyle = INK;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(near.name, x + 10, 312);
      ctx.fillStyle = DIM;
      ctx.font = '12px system-ui, sans-serif';
      wrapText(near.blurb, x + 10, 330, w - 20, 15);
      const yields = Object.keys(near.yields);
      if (state.docked && near.id === state.docked) {
        ctx.fillStyle = '#4ade80';
        ctx.fillText('Docked — trade, refuel & upgrade', x + 10, 372);
      } else if (yields.length > 0) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('Yields: ' + yields.map((k) => RESOURCES[k].label).join(', '), x + 10, 372);
      } else if (near.kind === 'station') {
        ctx.fillStyle = '#4ade80';
        ctx.fillText('Press E to dock — trade & upgrade', x + 10, 372);
      }
    }
  }

  function nearestShown(state) {
    let best = null;
    let bestD = 700;
    for (const loc of LOCATIONS) {
      const d = Math.hypot(loc.x - state.ship.x, loc.y - state.ship.y) - loc.radius;
      if (d < bestD) { bestD = d; best = loc; }
    }
    return best;
  }

  function wrapText(text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let cy = y;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = word;
        cy += lineHeight;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, cy);
  }

  function drawHints() {
    ctx.fillStyle = 'rgba(4,8,18,0.85)';
    ctx.fillRect(0, canvas.height - 28, canvas.width, 28);
    ctx.fillStyle = DIM;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / arrows or click — thrust   ·   SPACE / hold mouse — mine   ·   E — dock   ·   M — star chart   ·   R — restart', canvas.width / 2, canvas.height - 10);
    ctx.textAlign = 'left';
  }

  function drawStation(state) {
    const station = LOCATIONS.find((l) => l.id === state.docked);
    if (!station) return;
    const w = 660;
    const h = 470;
    const x = (canvas.width - w) / 2;
    const y = (canvas.height - h) / 2;
    panel(x, y, w, h, `${station.name.toUpperCase()} — DOCKED  ·  ${Math.floor(state.credits)} Cr  ·  press E to undock`);
    const tabs = ['trade', 'upgrades', 'services'];
    tabs.forEach((tab, i) => {
      const tx = x + 12 + i * 110;
      ctx.fillStyle = state.stationTab === tab ? '#0e7490' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(tx, y + 34, 100, 26);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tab.toUpperCase(), tx + 50, y + 52);
      ctx.textAlign = 'left';
    });
    ctx.font = '13px system-ui, sans-serif';
    if (state.stationTab === 'trade') {
      ctx.fillStyle = INK;
      ctx.fillText('Your cargo — sell it all at station prices:', x + 16, y + 92);
      let cy = y + 118;
      for (const [key, res] of Object.entries(RESOURCES)) {
        const amount = Math.floor(state.cargo[key]);
        ctx.fillStyle = res.color;
        ctx.fillText(`● ${res.label}: ${amount} units × ${PRICES[key]} Cr = ${amount * PRICES[key]} Cr`, x + 16, cy);
        cy += 24;
      }
      const value = Math.floor(state.cargo.ferrite) * PRICES.ferrite + Math.floor(state.cargo.ice) * PRICES.ice
        + Math.floor(state.cargo.helium) * PRICES.helium + Math.floor(state.cargo.crystal) * PRICES.crystal;
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(`Total value: ${value} Cr  —  press T to sell all`, x + 16, cy + 12);
      ctx.fillStyle = DIM;
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('Tip: Xenocrystal from the anomalies pays 60 Cr a unit. Helium-3 from Solenne pays 22.', x + 16, cy + 44);
      ctx.fillText('Fuel and oxygen are cheapest bought here, before a long run outward.', x + 16, cy + 64);
    } else if (state.stationTab === 'upgrades') {
      ctx.fillStyle = INK;
      ctx.fillText('Ship upgrades — press 1–6 to buy:', x + 16, y + 92);
      UPGRADES.forEach((up, i) => {
        const owned = state.upgrades[up.id];
        const cy = y + 122 + i * 46;
        ctx.fillStyle = owned ? '#4ade80' : INK;
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText(`${i + 1}. ${up.name} — ${owned ? 'INSTALLED' : up.cost + ' Cr'}`, x + 16, cy);
        ctx.fillStyle = DIM;
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText(`    ${up.text}`, x + 16, cy + 16);
      });
    } else {
      ctx.fillStyle = INK;
      ctx.fillText('Services — press the key shown:', x + 16, y + 92);
      const rows = [
        ['F', 'Refuel', `1 Cr per fuel — tank ${Math.floor(state.fuel)}/${state.fuelMax}`],
        ['O', 'Refill oxygen', `1 Cr per O2 — ${Math.floor(state.oxygen)}/${state.oxygenMax}`],
        ['H', 'Repair hull', `2 Cr per hull — ${Math.floor(state.hull)}/${state.hullMax}`],
      ];
      rows.forEach(([key, name, detail], i) => {
        const cy = y + 122 + i * 46;
        ctx.fillStyle = INK;
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText(`${key} — ${name}`, x + 16, cy);
        ctx.fillStyle = DIM;
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText(`    ${detail}`, x + 16, cy + 16);
      });
      ctx.fillStyle = DIM;
      ctx.fillText('Docked ships take no oxygen and no flare damage. Rest here before the far run.', x + 16, y + 280);
    }
  }

  function drawMap(state) {
    ctx.fillStyle = 'rgba(2, 6, 16, 0.94)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STAR CHART — THE VERIDIA REACH', canvas.width / 2, 44);
    ctx.fillStyle = DIM;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${state.discovered.size} of 14 places discovered  ·  press M to close`, canvas.width / 2, 66);
    const pad = 90;
    const sx = (canvas.width - pad * 2) / WORLD.width;
    const sy = (canvas.height - pad * 2 - 60) / WORLD.height;
    const scale = Math.min(sx, sy);
    const ox = pad + (canvas.width - pad * 2 - WORLD.width * scale) / 2;
    const oy = 90 + (canvas.height - pad * 2 - 60 - WORLD.height * scale) / 2;
    ctx.strokeStyle = 'rgba(125,211,252,0.25)';
    ctx.strokeRect(ox, oy, WORLD.width * scale, WORLD.height * scale);
    for (const loc of LOCATIONS) {
      const x = ox + loc.x * scale;
      const y = oy + loc.y * scale;
      const found = state.discovered.has(loc.id);
      ctx.fillStyle = found ? loc.color : '#475569';
      ctx.beginPath(); ctx.arc(x, y, found ? 8 : 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = found ? '#fff' : '#64748b';
      ctx.font = (found ? 'bold ' : '') + '12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(loc.name + (found ? '' : '  ?'), x + 11, y + 4);
    }
    const shipX = ox + state.ship.x * scale;
    const shipY = oy + state.ship.y * scale;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(shipX, shipY, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.beginPath(); ctx.arc(shipX, shipY, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText('YOU', shipX + 11, shipY + 4);
    ctx.textAlign = 'left';
  }

  function drawTitle(state, best) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, w, h);
    for (const star of state.stars.slice(0, 200)) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect((star.x * 0.2) % w, (star.y * 0.2) % h, star.r, star.r);
    }
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STELLAR DRIFT', w / 2, h / 2 - 120);
    ctx.fillStyle = INK;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Survey the Veridia Reach — 14 places, one small ship, a long way home.', w / 2, h / 2 - 82);
    ctx.fillStyle = DIM;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Mine Ferrite, Water Ice, Helium-3 and Xenocrystal. Sell at stations. Upgrade your ship.', w / 2, h / 2 - 52);
    ctx.fillText('Watch your fuel and oxygen. Dodge the rocks. Outrun the flares.', w / 2, h / 2 - 28);
    const blink = Math.floor(stateTime() * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('Press SPACE or CLICK to launch', w / 2, h / 2 + 30);
    }
    ctx.fillStyle = DIM;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('WASD / arrows or click — thrust    ·    SPACE / hold mouse — mine    ·    E — dock    ·    M — star chart', w / 2, h / 2 + 66);
    if (best > 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`Best survey score: ${best}`, w / 2, h / 2 + 96);
    }
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(2, 6, 16, 0.88)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.victory ? 'GRAND SURVEY COMPLETE' : 'MISSION LOST', w / 2, h / 2 - 90);
    ctx.fillStyle = INK;
    ctx.font = '18px system-ui, sans-serif';
    const reason = state.hull <= 0 ? 'The hull gave out among the rocks.'
      : state.oxygen <= 0 ? 'The oxygen ran out, far from any station.'
      : 'Every place in the Reach is on the chart.';
    ctx.fillText(reason, w / 2, h / 2 - 52);
    ctx.fillStyle = DIM;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Score ${state.score}   ·   ${state.discovered.size}/14 places found   ·   ${Math.floor(state.earned)} Cr earned   ·   Best ${best}`, w / 2, h / 2 - 18);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('Press R or SPACE to fly again', w / 2, h / 2 + 30);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    const cam = cameraFor(state);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawSky(state, cam);
    for (const loc of LOCATIONS) drawLocation(loc, cam);
    drawAsteroids(state, cam);
    drawShip(state, cam);
    drawHud(state);
    if (screen === SCREEN_PLAY) {
      // The station desk replaces the side panels while docked.
      if (!state.docked) {
        drawLog(state);
        drawMissions(state);
      }
      drawHints();
      if (state.docked) drawStation(state);
      if (state.mapOpen) drawMap(state);
      if (state.victory && !state.gameOver) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.92)';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★ GRAND SURVEY COMPLETE — all 14 places found! Keep flying, or press R for a new run.', canvas.width / 2, 100);
        ctx.textAlign = 'left';
      }
    }
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, resize };
}

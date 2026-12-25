// Draws the world, characters, landmarks, weather, lighting and the interface.
import { WORLD_W, WORLD_H, LANDMARKS, BIOME_COLORS, BIOME_NAMES, biomeAt } from './world.js';
import { questText, objectiveTarget } from './quests.js';
import { clamp } from './random.js';

function shadow(g, x, y, rx, ry) {
  g.fillStyle = 'rgba(0,0,0,0.22)';
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
}

function drawProp(g, p, t) {
  const s = p.s;
  if (p.type === 'pine') {
    shadow(g, p.x, p.y + 2, 12 * s, 5 * s);
    g.fillStyle = '#5a3b24'; g.fillRect(p.x - 2 * s, p.y - 8 * s, 4 * s, 10 * s);
    g.fillStyle = p.snow ? '#3f6b55' : '#2f6b3c';
    for (let k = 0; k < 3; k++) {
      const yy = p.y - 6 * s - k * 9 * s;
      g.beginPath(); g.moveTo(p.x, yy - 16 * s); g.lineTo(p.x - (14 - k * 3) * s, yy); g.lineTo(p.x + (14 - k * 3) * s, yy); g.closePath(); g.fill();
    }
    if (p.snow) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.moveTo(p.x, p.y - 40 * s); g.lineTo(p.x - 5 * s, p.y - 32 * s); g.lineTo(p.x + 5 * s, p.y - 32 * s); g.fill(); }
  } else if (p.type === 'oak') {
    shadow(g, p.x, p.y + 2, 14 * s, 5 * s);
    g.fillStyle = '#6b4528'; g.fillRect(p.x - 3 * s, p.y - 12 * s, 6 * s, 14 * s);
    g.fillStyle = '#4c8a3a';
    g.beginPath(); g.arc(p.x, p.y - 22 * s, 15 * s, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5fa047';
    g.beginPath(); g.arc(p.x - 5 * s, p.y - 26 * s, 9 * s, 0, Math.PI * 2); g.fill();
  } else if (p.type === 'bush') {
    g.fillStyle = '#3f7d3a'; g.beginPath(); g.arc(p.x, p.y - 4, 7 * s, 0, Math.PI * 2); g.fill();
  } else if (p.type === 'flower') {
    g.fillStyle = ['#f2d15c', '#e98bb0', '#f4f1e8'][Math.floor(p.x) % 3];
    g.beginPath(); g.arc(p.x, p.y, 2.5 * s, 0, Math.PI * 2); g.fill();
  } else if (p.type === 'cactus') {
    g.fillStyle = '#4f8a4a'; g.fillRect(p.x - 3 * s, p.y - 22 * s, 6 * s, 22 * s);
    g.fillRect(p.x - 10 * s, p.y - 16 * s, 7 * s, 4 * s); g.fillRect(p.x - 10 * s, p.y - 20 * s, 3 * s, 6 * s);
  } else if (p.type === 'boulder') {
    shadow(g, p.x, p.y + 2, 12 * s, 4 * s);
    g.fillStyle = '#8d847c'; g.beginPath(); g.ellipse(p.x, p.y - 6 * s, 12 * s, 8 * s, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#a79e95'; g.beginPath(); g.ellipse(p.x - 3 * s, p.y - 9 * s, 6 * s, 3 * s, 0, 0, Math.PI * 2); g.fill();
  } else if (p.type === 'reed') {
    g.strokeStyle = '#6d8a4a'; g.lineWidth = 1.5;
    const sway = Math.sin(t * 2 + p.x) * 2;
    for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(p.x + k * 3, p.y); g.lineTo(p.x + k * 3 + sway, p.y - 14 * s); g.stroke(); }
  }
}

function drawHouse(g, h) {
  shadow(g, h.x, h.y + 4, 26, 8);
  g.fillStyle = '#e8d8b8'; g.fillRect(h.x - 22, h.y - 26, 44, 30);
  g.fillStyle = h.roof;
  g.beginPath(); g.moveTo(h.x - 28, h.y - 24); g.lineTo(h.x, h.y - 48); g.lineTo(h.x + 28, h.y - 24); g.closePath(); g.fill();
  g.fillStyle = '#5a3b24'; g.fillRect(h.x - 6, h.y - 14, 12, 18);
  g.fillStyle = '#f6e7a8'; g.fillRect(h.x + 9, h.y - 18, 8, 8);
}

function drawLandmark(g, l, t, state) {
  if (l.kind === 'beacon') {
    shadow(g, l.x, l.y + 4, 22, 7);
    g.fillStyle = '#efe6d2';
    g.beginPath(); g.moveTo(l.x - 16, l.y); g.lineTo(l.x - 10, l.y - 70); g.lineTo(l.x + 10, l.y - 70); g.lineTo(l.x + 16, l.y); g.closePath(); g.fill();
    g.fillStyle = '#c8453a'; g.fillRect(l.x - 13, l.y - 46, 26, 10); g.fillRect(l.x - 15, l.y - 22, 30, 10);
    const lit = state.quest.stage === 'done';
    g.fillStyle = lit ? '#ffe08a' : '#6b6f7a'; g.fillRect(l.x - 9, l.y - 84, 18, 14);
    if (lit) {
      const glow = g.createRadialGradient(l.x, l.y - 77, 4, l.x, l.y - 77, 90);
      glow.addColorStop(0, 'rgba(255,220,120,0.8)'); glow.addColorStop(1, 'rgba(255,220,120,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(l.x, l.y - 77, 90, 0, Math.PI * 2); g.fill();
    }
  } else if (l.kind === 'lighthouse') {
    shadow(g, l.x, l.y + 4, 20, 6);
    g.fillStyle = '#f3efe6'; g.fillRect(l.x - 12, l.y - 80, 24, 80);
    g.fillStyle = '#2f5f8f'; for (let k = 0; k < 3; k++) g.fillRect(l.x - 12, l.y - 70 + k * 24, 24, 9);
    g.fillStyle = '#ffd36b'; g.fillRect(l.x - 8, l.y - 94, 16, 14);
    g.fillStyle = '#333'; g.beginPath(); g.moveTo(l.x - 12, l.y - 94); g.lineTo(l.x, l.y - 106); g.lineTo(l.x + 12, l.y - 94); g.fill();
  } else if (l.kind === 'mesa') {
    g.fillStyle = '#9a5a3c';
    g.beginPath(); g.moveTo(l.x - 120, l.y + 30); g.lineTo(l.x - 90, l.y - 60); g.lineTo(l.x - 20, l.y - 70); g.lineTo(l.x - 8, l.y - 20); g.lineTo(l.x + 10, l.y - 72); g.lineTo(l.x + 90, l.y - 62); g.lineTo(l.x + 125, l.y + 30); g.closePath(); g.fill();
    g.fillStyle = '#b8704a';
    g.beginPath(); g.moveTo(l.x - 90, l.y - 60); g.lineTo(l.x - 20, l.y - 70); g.lineTo(l.x - 30, l.y - 50); g.lineTo(l.x - 80, l.y - 44); g.fill();
  } else if (l.kind === 'shrine') {
    shadow(g, l.x, l.y + 4, 40, 10);
    g.fillStyle = '#d9c7a3';
    g.fillRect(l.x - 36, l.y - 50, 10, 50); g.fillRect(l.x + 26, l.y - 50, 10, 50); g.fillRect(l.x - 44, l.y - 60, 88, 12);
    g.fillStyle = '#ff8a3d'; g.beginPath(); g.arc(l.x, l.y - 12, 8 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); g.fill();
  } else if (l.kind === 'stones') {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const x = l.x + Math.cos(a) * 46, y = l.y + Math.sin(a) * 26;
      g.fillStyle = '#9b9aa6'; g.fillRect(x - 6, y - 30, 12, 30);
      g.fillStyle = '#b7b6c2'; g.fillRect(x - 6, y - 30, 4, 30);
    }
  } else if (l.kind === 'falls') {
    g.fillStyle = '#7d8794'; g.fillRect(l.x - 40, l.y - 50, 80, 50);
    g.fillStyle = 'rgba(190,225,245,0.9)';
    for (let k = 0; k < 5; k++) g.fillRect(l.x - 16 + k * 7, l.y - 48 + ((t * 60 + k * 13) % 10), 4, 46);
    g.fillStyle = 'rgba(220,240,255,0.6)'; g.beginPath(); g.ellipse(l.x, l.y + 4, 30, 8, 0, 0, Math.PI * 2); g.fill();
  } else if (l.kind === 'peak') {
    g.fillStyle = '#8e8a94';
    g.beginPath(); g.moveTo(l.x - 150, l.y + 60); g.lineTo(l.x, l.y - 150); g.lineTo(l.x + 160, l.y + 60); g.closePath(); g.fill();
    g.fillStyle = '#f4f6fb';
    g.beginPath(); g.moveTo(l.x - 45, l.y - 60); g.lineTo(l.x, l.y - 150); g.lineTo(l.x + 50, l.y - 58); g.lineTo(l.x + 20, l.y - 70); g.lineTo(l.x, l.y - 55); g.lineTo(l.x - 20, l.y - 72); g.closePath(); g.fill();
  }
}

function drawPerson(g, x, y, color, dir, walk, scale = 1) {
  scale *= 1.55;
  shadow(g, x, y + 2, 10 * scale, 4 * scale);
  const bob = Math.sin(walk) * 1.5;
  g.fillStyle = '#2b2b33';
  g.fillRect(x - 5 * scale, y - 8 * scale, 4 * scale, 8 * scale);
  g.fillRect(x + 1 * scale, y - 8 * scale, 4 * scale, 8 * scale);
  g.fillStyle = color;
  g.fillRect(x - 7 * scale, y - 24 * scale + bob, 14 * scale, 17 * scale);
  g.fillStyle = '#f1c9a0';
  g.beginPath(); g.arc(x, y - 29 * scale + bob, 6 * scale, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4a2f1d';
  g.beginPath(); g.arc(x, y - 31 * scale + bob, 6 * scale, Math.PI, 0); g.fill();
  g.fillStyle = '#2b2b33';
  g.fillRect(x + dir * 2 * scale - 1, y - 30 * scale + bob, 2, 2);
}

function drawSkiff(g, x, y, dir, moving, t) {
  shadow(g, x, y + 6, 40, 10);
  g.save(); g.translate(x, y); g.scale(dir * 1.7, 1.7);
  g.fillStyle = '#c8a26a';
  g.beginPath(); g.moveTo(-26, -6); g.quadraticCurveTo(0, 8, 28, -4); g.lineTo(22, -12); g.lineTo(-22, -12); g.closePath(); g.fill();
  g.fillStyle = '#8a5a32'; g.fillRect(-20, -12, 40, 3);
  g.fillStyle = '#fff6df';
  g.beginPath(); g.moveTo(0, -14); g.lineTo(0, -52); g.lineTo(26, -18); g.closePath(); g.fill();
  g.fillStyle = '#e07a3d'; g.fillRect(-2, -40, 12, 5);
  g.strokeStyle = '#5a3b24'; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, -48); g.stroke();
  if (moving) {
    g.fillStyle = 'rgba(230,210,160,0.5)';
    for (let k = 0; k < 3; k++) g.beginPath();
    g.beginPath(); g.arc(-30 - (t * 40) % 10, 0, 4, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

function drawAnimal(g, a, t) {
  shadow(g, a.x, a.y + 1, 9, 3);
  g.save(); g.translate(a.x, a.y); g.scale(a.dir, 1);
  if (a.kind === 'deer') {
    g.fillStyle = '#a8744a'; g.fillRect(-9, -14, 18, 8);
    g.fillRect(-8, -6, 2, 6); g.fillRect(6, -6, 2, 6);
    g.fillRect(7, -22, 4, 9);
    g.strokeStyle = '#6b4a2a'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(9, -22); g.lineTo(6, -28); g.moveTo(10, -22); g.lineTo(13, -28); g.stroke();
  } else if (a.kind === 'hare') {
    g.fillStyle = '#b9a48c'; g.beginPath(); g.ellipse(0, -5, 7, 5, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(3, -15, 2, 7); g.fillRect(6, -15, 2, 7);
  } else if (a.kind === 'fox') {
    g.fillStyle = '#d4742f'; g.fillRect(-8, -9, 15, 6); g.fillRect(6, -13, 5, 5);
    g.beginPath(); g.moveTo(-8, -8); g.lineTo(-16, -12); g.lineTo(-8, -4); g.fill();
  } else {
    g.fillStyle = '#e8e8ee'; g.fillRect(-2, -14, 3, 14);
    g.beginPath(); g.ellipse(0, -16, 8, 5, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#e0b040'; g.beginPath(); g.moveTo(6, -18); g.lineTo(13, -17); g.stroke();
  }
  g.restore();
}

function drawShard(g, s, t) {
  if (s.taken) return;
  const bob = Math.sin(t * 3 + s.x) * 4;
  const glow = g.createRadialGradient(s.x, s.y - 14 + bob, 2, s.x, s.y - 14 + bob, 34);
  glow.addColorStop(0, 'rgba(255,200,80,0.75)'); glow.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(s.x, s.y - 14 + bob, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffb02e';
  g.beginPath(); g.moveTo(s.x, s.y - 30 + bob); g.lineTo(s.x + 9, s.y - 14 + bob); g.lineTo(s.x, s.y + bob); g.lineTo(s.x - 9, s.y - 14 + bob); g.closePath(); g.fill();
  g.fillStyle = '#fff1b8';
  g.beginPath(); g.moveTo(s.x, s.y - 26 + bob); g.lineTo(s.x + 3, s.y - 15 + bob); g.lineTo(s.x, s.y - 8 + bob); g.closePath(); g.fill();
  g.restore();
}

export function daylight(time) {
  // time in seconds; a full day is 240 seconds.
  const phase = (time % 240) / 240;
  const sun = Math.sin(phase * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5;
  return { phase, sun, night: sun < 0.35 };
}

export const ZOOM = 1.35;

export function drawWorld(g, view, state, terrain) {
  const { cam, W, H } = view;
  const t = state.clock;
  const vw = W / ZOOM, vh = H / ZOOM;
  g.fillStyle = '#12305c';
  g.fillRect(0, 0, W, H);
  g.drawImage(terrain, cam.x, cam.y, vw, vh, 0, 0, W, H);
  g.save();
  g.scale(ZOOM, ZOOM);
  const W0 = W, H0 = H;
  view = { cam, W: vw, H: vh };

  const drawables = [];
  for (const p of state.world.props) if (p.x > cam.x - 60 && p.x < cam.x + vw + 60 && p.y > cam.y - 20 && p.y < cam.y + vh + 80) drawables.push({ y: p.y, draw: () => drawProp(g, { ...p, x: p.x - cam.x, y: p.y - cam.y }, t) });
  for (const h of state.world.houses) drawables.push({ y: h.y, draw: () => drawHouse(g, { ...h, x: h.x - cam.x, y: h.y - cam.y }) });
  for (const l of LANDMARKS) if (l.kind !== 'village') drawables.push({ y: l.y, draw: () => drawLandmark(g, { ...l, x: l.x - cam.x, y: l.y - cam.y }, t, state) });
  for (const s of state.world.shards) drawables.push({ y: s.y, draw: () => drawShard(g, { ...s, x: s.x - cam.x, y: s.y - cam.y }, t) });
  for (const n of state.world.npcs) drawables.push({ y: n.y, draw: () => {
    drawPerson(g, n.x - cam.x, n.y - cam.y, n.color, 1, 0);
    g.font = 'bold 12px Trebuchet MS, sans-serif'; g.textAlign = 'center';
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillText(n.name, n.x - cam.x + 1, n.y - cam.y - 41);
    g.fillStyle = '#fff6dc'; g.fillText(n.name, n.x - cam.x, n.y - cam.y - 42);
    if (n.id === 'sera' && state.quest.stage === 'meet') {
      g.fillStyle = '#ffd24a'; g.font = 'bold 22px Trebuchet MS, sans-serif';
      g.fillText('!', n.x - cam.x, n.y - cam.y - 56 + Math.sin(t * 4) * 3);
    }
  } });
  for (const a of state.world.wildlife) drawables.push({ y: a.y, draw: () => drawAnimal(g, { ...a, x: a.x - cam.x, y: a.y - cam.y }, t) });
  const sk = state.world.skiff;
  if (!state.player.mounted) drawables.push({ y: sk.y, draw: () => drawSkiff(g, sk.x - cam.x, sk.y - cam.y, 1, false, t) });
  const p = state.player;
  drawables.push({ y: p.y, draw: () => {
    if (p.mounted) {
      drawSkiff(g, p.x - cam.x, p.y - cam.y + 6, p.dir, p.moving, t);
      drawPerson(g, p.x - cam.x, p.y - cam.y - 4, '#c8453a', p.dir, 0, 0.9);
    } else drawPerson(g, p.x - cam.x, p.y - cam.y, '#c8453a', p.dir, p.walk);
  } });
  drawables.sort((a, b) => a.y - b.y);
  g.save();
  for (const d of drawables) d.draw();
  g.restore();

  // Landmark labels
  g.textAlign = 'center';
  for (const l of LANDMARKS) {
    const x = l.x - cam.x, y = l.y - cam.y;
    if (x < -100 || x > vw + 100 || y < -100 || y > vh + 100) continue;
    g.font = 'bold 13px Trebuchet MS, sans-serif';
    g.fillStyle = 'rgba(20,16,10,0.55)';
    const w = g.measureText(l.name).width + 12;
    g.fillRect(x - w / 2, y + 12, w, 18);
    g.fillStyle = '#ffe9b0';
    g.fillText(l.name, x, y + 25);
  }
  g.restore();
}

export function drawAtmosphere(g, view, state) {
  const { W, H } = view;
  const d = daylight(state.time);
  const nightAmt = clamp((0.55 - d.sun) / 0.55, 0, 1);
  if (nightAmt > 0) {
    g.fillStyle = 'rgba(10,16,52,' + (nightAmt * 0.42).toFixed(3) + ')';
    g.fillRect(0, 0, W, H);
  } else if (d.phase > 0.2 && d.phase < 0.32) {
    g.fillStyle = 'rgba(255,150,80,0.12)'; g.fillRect(0, 0, W, H);
  }
  if (state.weather === 'rain') {
    g.strokeStyle = 'rgba(200,220,255,0.45)'; g.lineWidth = 1;
    for (let i = 0; i < 160; i++) {
      const x = (i * 97 + state.clock * 300) % W;
      const y = (i * 53 + state.clock * 700) % H;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 14); g.stroke();
    }
  } else if (state.weather === 'fog') {
    g.fillStyle = 'rgba(220,225,230,0.28)'; g.fillRect(0, 0, W, H);
  }
  // Vignette frames the distance.
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}

function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(16,18,30,0.72)';
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
  g.strokeStyle = 'rgba(255,226,160,0.35)'; g.lineWidth = 1; g.stroke();
}

export function drawHud(g, view, state) {
  const { W, H } = view;
  const d = daylight(state.time);
  panel(g, 16, 16, 330, 86);
  g.textAlign = 'left';
  g.fillStyle = '#ffd978'; g.font = 'bold 15px Trebuchet MS, sans-serif';
  g.fillText('TASK', 30, 38);
  g.fillStyle = '#fff6e0'; g.font = '15px Trebuchet MS, sans-serif';
  g.fillText(questText(state.quest), 78, 38);
  const b = biomeAt(state.world, state.player.x, state.player.y);
  g.fillStyle = '#cfe3ff'; g.font = '13px Trebuchet MS, sans-serif';
  const hour = Math.floor(d.phase * 24), minute = Math.floor((d.phase * 24 * 60) % 60);
  g.fillText(BIOME_NAMES[b] + '   ' + String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0') + '   ' + state.weather, 30, 62);
  g.fillStyle = '#ddd';
  g.fillText('Stamina', 30, 86);
  g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(90, 77, 150, 10);
  g.fillStyle = state.player.stamina > 25 ? '#7fd36b' : '#e0a040';
  g.fillRect(90, 77, 150 * state.player.stamina / 100, 10);
  g.fillStyle = '#ffe08a';
  g.fillText('Sunstone ' + state.quest.shards + '/3', 252, 86);

  // Minimap
  const mw = 210, mh = Math.round(mw * WORLD_H / WORLD_W);
  const mx = W - mw - 16, my = 16;
  panel(g, mx - 6, my - 6, mw + 12, mh + 12);
  g.drawImage(state.mapCanvas, mx, my, mw, mh);
  const sx = mw / WORLD_W, sy = mh / WORLD_H;
  for (const l of LANDMARKS) {
    g.fillStyle = '#fff'; g.fillRect(mx + l.x * sx - 2, my + l.y * sy - 2, 4, 4);
  }
  for (const s of state.world.shards) if (!s.taken) { g.fillStyle = '#ffb02e'; g.beginPath(); g.arc(mx + s.x * sx, my + s.y * sy, 4, 0, Math.PI * 2); g.fill(); }
  const tgt = objectiveTarget(state.quest, state.world);
  if (tgt && state.quest.stage !== 'done') {
    g.strokeStyle = '#ff4d4d'; g.lineWidth = 2;
    g.beginPath(); g.arc(mx + tgt.x * sx, my + tgt.y * sy, 7 + Math.sin(state.clock * 4) * 2, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = '#ff3b3b';
  g.beginPath(); g.arc(mx + state.player.x * sx, my + state.player.y * sy, 4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();

  // Objective compass arrow at screen edge direction
  if (tgt && state.quest.stage !== 'done') {
    const px = state.player.x - view.cam.x, py = state.player.y - view.cam.y;
    const ang = Math.atan2(tgt.y - state.player.y, tgt.x - state.player.x);
    g.save(); g.translate(px, py - 52); g.rotate(ang);
    g.fillStyle = 'rgba(255,210,74,0.9)';
    g.beginPath(); g.moveTo(14, 0); g.lineTo(2, -6); g.lineTo(2, 6); g.closePath(); g.fill();
    g.restore();
  }

  if (state.prompt) {
    g.font = 'bold 16px Trebuchet MS, sans-serif'; g.textAlign = 'center';
    const w = g.measureText(state.prompt).width + 28;
    panel(g, W / 2 - w / 2, H - 92, w, 34);
    g.fillStyle = '#fff4d0'; g.fillText(state.prompt, W / 2, H - 69);
  }
  if (state.toast) {
    g.font = 'bold 18px Trebuchet MS, sans-serif'; g.textAlign = 'center';
    const w = g.measureText(state.toast).width + 36;
    panel(g, W / 2 - w / 2, 120, w, 40);
    g.fillStyle = '#ffe08a'; g.fillText(state.toast, W / 2, 146);
  }
  g.textAlign = 'left';
  g.font = '12px Trebuchet MS, sans-serif';
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.fillText('WASD move   Shift sprint   E talk / take   F skiff   M map   I satchel   K save   L load   N mute', 16, H - 16);

  if (state.dialogue) {
    const lines = state.dialogue.lines;
    panel(g, W * 0.15, H - 210, W * 0.7, 110);
    g.fillStyle = '#ffd978'; g.font = 'bold 16px Trebuchet MS, sans-serif'; g.textAlign = 'left';
    g.fillText(state.dialogue.name, W * 0.15 + 20, H - 184);
    g.fillStyle = '#fff'; g.font = '16px Trebuchet MS, sans-serif';
    g.fillText(lines[state.dialogue.index], W * 0.15 + 20, H - 154);
    g.fillStyle = '#bbb'; g.font = '12px Trebuchet MS, sans-serif';
    g.fillText('E or click to continue  (' + (state.dialogue.index + 1) + '/' + lines.length + ')', W * 0.15 + 20, H - 118);
  }

  if (state.showMap) drawFullMap(g, view, state);
  if (state.showSatchel) drawSatchel(g, view, state);
}

function drawFullMap(g, view, state) {
  const { W, H } = view;
  g.fillStyle = 'rgba(5,8,18,0.7)'; g.fillRect(0, 0, W, H);
  const mh = H - 120, mw = mh * WORLD_W / WORLD_H;
  const mx = (W - mw) / 2, my = 70;
  g.fillStyle = '#e9dcb8'; g.fillRect(mx - 14, my - 14, mw + 28, mh + 28);
  g.drawImage(state.mapCanvas, mx, my, mw, mh);
  const sx = mw / WORLD_W, sy = mh / WORLD_H;
  g.textAlign = 'center';
  for (const l of LANDMARKS) {
    g.fillStyle = '#1d1a14'; g.beginPath(); g.arc(mx + l.x * sx, my + l.y * sy, 4, 0, Math.PI * 2); g.fill();
    g.font = 'bold 13px Trebuchet MS, sans-serif';
    g.fillStyle = '#fff'; g.fillText(l.name, mx + l.x * sx, my + l.y * sy - 8);
  }
  // Route line from player to objective.
  const tgt = objectiveTarget(state.quest, state.world);
  if (tgt) {
    g.strokeStyle = 'rgba(220,40,40,0.85)'; g.setLineDash([8, 6]); g.lineWidth = 3;
    g.beginPath(); g.moveTo(mx + state.player.x * sx, my + state.player.y * sy); g.lineTo(mx + tgt.x * sx, my + tgt.y * sy); g.stroke();
    g.setLineDash([]);
  }
  g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(mx + state.player.x * sx, my + state.player.y * sy, 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff4d0'; g.font = 'bold 22px Trebuchet MS, sans-serif';
  g.fillText('Map of Sunstone Reach', W / 2, 44);
}

function drawSatchel(g, view, state) {
  const { W, H } = view;
  panel(g, W / 2 - 200, H / 2 - 140, 400, 280);
  g.textAlign = 'left';
  g.fillStyle = '#ffd978'; g.font = 'bold 20px Trebuchet MS, sans-serif';
  g.fillText('Satchel', W / 2 - 176, H / 2 - 104);
  g.fillStyle = '#fff'; g.font = '15px Trebuchet MS, sans-serif';
  const items = [
    'Sunstone shards: ' + state.quest.shards + ' / 3',
    'Sand skiff: ' + (state.player.mounted ? 'riding' : state.hasSkiff ? 'borrowed from Oren' : 'ask Oren at the quay'),
    'Landmarks found: ' + state.quest.discovered.length + ' / ' + LANDMARKS.length,
    'Current task: ' + questText(state.quest),
  ];
  items.forEach((s, i) => g.fillText(s, W / 2 - 176, H / 2 - 64 + i * 30));
  state.world.shards.forEach((s, i) => {
    g.fillStyle = s.taken ? '#ffb02e' : 'rgba(255,255,255,0.2)';
    g.beginPath(); g.moveTo(W / 2 - 150 + i * 40, H / 2 + 70); g.lineTo(W / 2 - 138 + i * 40, H / 2 + 88); g.lineTo(W / 2 - 150 + i * 40, H / 2 + 106); g.lineTo(W / 2 - 162 + i * 40, H / 2 + 88); g.closePath(); g.fill();
  });
}

export function drawTitle(g, view, state, terrain) {
  const { W, H } = view;
  g.drawImage(terrain, 300, 1050, 1100, 620, 0, 0, W, H);
  g.fillStyle = 'rgba(8,10,24,0.28)'; g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.fillStyle = '#ffe08a'; g.font = 'bold 72px Georgia, serif';
  g.fillText('Sunstone Reach', W / 2, H * 0.36);
  g.fillStyle = '#fff4dc'; g.font = '22px Trebuchet MS, sans-serif';
  g.fillText('An island of old roads, marsh lights and three lost Sunstones', W / 2, H * 0.36 + 44);
  panel(g, W / 2 - 230, H * 0.56, 460, 120);
  g.fillStyle = '#fff'; g.font = '20px Trebuchet MS, sans-serif';
  g.fillText('Press Enter or click to begin', W / 2, H * 0.56 + 48);
  g.font = '15px Trebuchet MS, sans-serif'; g.fillStyle = '#d8d0b8';
  g.fillText(state.hasSaveFile ? 'Press L to continue your saved journey' : 'Walk, ride the sand skiff, and relight the Harbor Beacon', W / 2, H * 0.56 + 84);
}

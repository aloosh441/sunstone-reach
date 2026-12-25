// Sunstone Reach: game loop, player movement, interactions, wildlife, weather and screenshot scenes.
import { buildWorld, biomeAt, isWater, BIOME, LANDMARKS, WORLD_W, WORLD_H } from './world.js';
import { paintTerrain } from './terrain.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createQuest, dialogueFor, objectiveTarget } from './quests.js';
import { saveGame, loadGame, hasSave } from './save.js';
import { drawWorld, drawAtmosphere, drawHud, drawTitle, ZOOM } from './render.js';
import { clamp, dist } from './random.js';

const canvas = document.getElementById('view');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);

const world = buildWorld(seed);
const terrain = paintTerrain(world);
const mapCanvas = document.createElement('canvas');
mapCanvas.width = terrain.width; mapCanvas.height = terrain.height;
mapCanvas.getContext('2d').drawImage(terrain, 0, 0);

const input = createInput(canvas, document.getElementById('touch'));
const audio = createAudio();

const state = {
  mode: 'title',
  world, mapCanvas,
  player: { x: 660, y: 1520, vx: 0, vy: 0, dir: 1, walk: 0, moving: false, mounted: false, stamina: 100 },
  cam: { x: 0, y: 0 },
  quest: createQuest(),
  time: 70, clock: 0, weather: 'clear', weatherTimer: 40,
  dialogue: null, prompt: '', toast: '', toastTimer: 0,
  showMap: false, showSatchel: false, hasSkiff: false, hasSaveFile: hasSave(),
  stepTimer: 0,
};
window.sunstone = state; // exposed for local verification only

function view() {
  return { W: canvas.width, H: canvas.height, cam: state.cam };
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
}
window.addEventListener('resize', resize);
resize();

function toast(msg, secs = 3) { state.toast = msg; state.toastTimer = secs; }

function startGame() {
  if (state.mode === 'title') { state.mode = 'play'; audio.unlock(); }
}

function nearestNpc() {
  let best = null, bd = 70;
  for (const n of world.npcs) {
    const d = dist(n.x, n.y, state.player.x, state.player.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function interact() {
  if (state.dialogue) {
    state.dialogue.index++;
    audio.talk();
    if (state.dialogue.index >= state.dialogue.lines.length) {
      const npc = state.dialogue.npc;
      state.dialogue = null;
      if (npc && npc.id === 'sera' && state.quest.stage === 'meet') {
        state.quest.stage = 'shards';
        toast('New task: recover the three Sunstone shards');
      }
      if (npc && npc.id === 'oren') state.hasSkiff = true;
    }
    return;
  }
  const p = state.player;
  for (const s of world.shards) {
    if (!s.taken && dist(s.x, s.y, p.x, p.y) < 60) {
      s.taken = true;
      state.quest.shards++;
      audio.chime();
      toast(s.name + ' recovered (' + state.quest.shards + '/3)');
      if (state.quest.shards >= 3) state.quest.stage = 'return';
      return;
    }
  }
  if (state.quest.stage === 'return' && dist(560, 1380, p.x, p.y) < 80) {
    state.quest.stage = 'done';
    audio.chime();
    toast('The Harbor Beacon burns again!');
    return;
  }
  const npc = nearestNpc();
  if (npc) {
    state.dialogue = { npc, name: npc.name, lines: dialogueFor(npc, state.quest, state), index: 0 };
    audio.talk();
  }
}

function toggleMount() {
  const p = state.player;
  if (p.mounted) {
    p.mounted = false;
    world.skiff.x = p.x; world.skiff.y = p.y + 10;
    toast('You step off the sand skiff');
    return;
  }
  if (dist(world.skiff.x, world.skiff.y, p.x, p.y) < 70) {
    if (!state.hasSkiff) { toast('Oren says you may borrow the skiff. Talk to him first.'); state.hasSkiff = true; }
    p.mounted = true;
    audio.mount();
    toast('Riding the sand skiff');
  }
}

function surfaceSpeed(b, mounted) {
  if (b === BIOME.ROAD) return mounted ? 1.6 : 1.1;
  if (b === BIOME.SAND || b === BIOME.DUNE) return mounted ? 1.35 : 0.9;
  if (b === BIOME.MARSH) return mounted ? 0.7 : 0.75;
  if (b === BIOME.FOREST) return mounted ? 0.8 : 0.9;
  if (b === BIOME.ROCK) return mounted ? 0.6 : 0.85;
  if (b === BIOME.SHALLOW) return mounted ? 1.0 : 0.55;
  if (b <= BIOME.WATER) return mounted ? 0.8 : 0;
  return 1;
}

function updatePlayer(dt) {
  const p = state.player;
  if (state.dialogue || state.showMap) { p.moving = false; return; }
  const ax = input.axis();
  let speed = p.mounted ? 260 : 150;
  const sprint = ax.sprint && !p.mounted && p.stamina > 1;
  if (sprint) speed *= 1.6;
  const b = biomeAt(world, p.x, p.y);
  speed *= surfaceSpeed(b, p.mounted);
  const tvx = ax.x * speed, tvy = ax.y * speed;
  // Weight: velocity eases toward the input.
  const accel = p.mounted ? 3.2 : 9;
  p.vx += (tvx - p.vx) * Math.min(1, accel * dt);
  p.vy += (tvy - p.vy) * Math.min(1, accel * dt);
  const nx = clamp(p.x + p.vx * dt, 10, WORLD_W - 10);
  const ny = clamp(p.y + p.vy * dt, 10, WORLD_H - 10);
  const nb = biomeAt(world, nx, ny);
  if (!(nb <= BIOME.WATER && !p.mounted)) { p.x = nx; p.y = ny; }
  else { p.vx *= 0.2; p.vy *= 0.2; }
  p.moving = Math.hypot(p.vx, p.vy) > 8;
  if (Math.abs(p.vx) > 4) p.dir = p.vx > 0 ? 1 : -1;
  if (p.moving) p.walk += dt * (sprint ? 16 : 11);
  if (sprint && p.moving) p.stamina = Math.max(0, p.stamina - 22 * dt);
  else p.stamina = Math.min(100, p.stamina + 14 * dt);
  if (p.mounted) { world.skiff.x = p.x; world.skiff.y = p.y; }
  if (p.moving) {
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) {
      state.stepTimer = p.mounted ? 0.5 : sprint ? 0.26 : 0.36;
      if (!p.mounted) audio.step(b === BIOME.SAND || b === BIOME.DUNE ? 'sand' : b === BIOME.ROAD ? 'road' : 'grass');
    }
  }
}

function updateWildlife(dt) {
  const p = state.player;
  for (const a of world.wildlife) {
    a.t += dt;
    const d = dist(a.x, a.y, p.x, p.y);
    let tx = a.hx + Math.sin(a.t * 0.4) * 60, ty = a.hy + Math.cos(a.t * 0.3) * 40;
    let sp = 20;
    if (d < 120 && a.kind !== 'heron') { tx = a.x + (a.x - p.x); ty = a.y + (a.y - p.y); sp = 110; }
    const ang = Math.atan2(ty - a.y, tx - a.x);
    const nx = a.x + Math.cos(ang) * sp * dt, ny = a.y + Math.sin(ang) * sp * dt;
    if (!isWater(biomeAt(world, nx, ny))) { a.x = nx; a.y = ny; }
    if (Math.abs(tx - a.x) > 2) a.dir = tx > a.x ? 1 : -1;
  }
}

function updateDiscovery() {
  for (const l of LANDMARKS) {
    if (!state.quest.discovered.includes(l.id) && dist(l.x, l.y, state.player.x, state.player.y) < 140) {
      state.quest.discovered.push(l.id);
      if (state.quest.discovered.length > 1) toast('Discovered: ' + l.name, 2.5);
    }
  }
}

function updatePrompt() {
  state.prompt = '';
  if (state.dialogue) return;
  const p = state.player;
  const npc = nearestNpc();
  if (npc) { state.prompt = 'Press E to talk to ' + npc.name; return; }
  for (const s of world.shards) if (!s.taken && dist(s.x, s.y, p.x, p.y) < 60) { state.prompt = 'Press E to take the ' + s.name; return; }
  if (state.quest.stage === 'return' && dist(560, 1380, p.x, p.y) < 80) { state.prompt = 'Press E to set the Sunstones in the beacon'; return; }
  if (!p.mounted && dist(world.skiff.x, world.skiff.y, p.x, p.y) < 70) { state.prompt = 'Press F to ride the sand skiff'; return; }
  if (p.mounted) state.prompt = 'Press F to step off the skiff';
}

function updateCamera(dt) {
  const v0 = view();
  const v = { W: v0.W / ZOOM, H: v0.H / ZOOM };
  const p = state.player;
  const tx = clamp(p.x - v.W / 2 + p.vx * 0.35, 0, Math.max(0, WORLD_W - v.W));
  const ty = clamp(p.y - v.H / 2 + p.vy * 0.35 - 40, 0, Math.max(0, WORLD_H - v.H));
  state.cam.x += (tx - state.cam.x) * Math.min(1, 4 * dt);
  state.cam.y += (ty - state.cam.y) * Math.min(1, 4 * dt);
}

function updateWeather(dt) {
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    const r = Math.random();
    state.weather = r < 0.6 ? 'clear' : r < 0.85 ? 'rain' : 'fog';
    state.weatherTimer = 35 + Math.random() * 30;
    audio.setWeather(state.weather === 'rain');
  }
}

function handleKeys() {
  if (state.mode === 'title') {
    if (input.consume('Enter') || input.consume(' ') || input.mouse.clicked) startGame();
    if (input.consume('l')) { startGame(); if (loadGame(state)) toast('Journey loaded'); }
    return;
  }
  if (input.consume('e') || (input.mouse.clicked && state.dialogue)) interact();
  if (input.consume('f')) toggleMount();
  if (input.consume('m')) state.showMap = !state.showMap;
  if (input.consume('i')) state.showSatchel = !state.showSatchel;
  if (input.consume('k')) toast(saveGame(state) ? 'Journey saved' : 'Could not save');
  if (input.consume('l')) toast(loadGame(state) ? 'Journey loaded' : 'No saved journey');
  if (input.consume('n')) toast(audio.toggleMute() ? 'Sound off' : 'Sound on');
  if (input.consume('Escape')) { state.showMap = false; state.showSatchel = false; state.dialogue = null; }
}

// Screenshot scenes: deterministic moments used to capture real renders of the game.
function applyShot(name) {
  const p = state.player;
  state.mode = 'play';
  state.time = 80;
  state.weather = 'clear';
  state.weatherTimer = 1e9;
  if (name === 'start') { state.mode = 'title'; return; }
  if (name === 'quay') {
    p.x = 660; p.y = 1505;
    state.dialogue = { npc: world.npcs[0], name: world.npcs[0].name, lines: dialogueFor(world.npcs[0], state.quest, state), index: 1 };
  } else if (name === 'skiff') {
    state.quest.stage = 'shards'; state.hasSkiff = true;
    p.x = 980; p.y = 1490; p.mounted = true; p.dir = 1; p.moving = true; p.vx = 200;
    world.shards.forEach((s) => { s.taken = false; });
  } else if (name === 'mesa') {
    state.quest.stage = 'shards'; state.quest.shards = 1;
    world.shards[1].taken = true;
    p.x = 2330; p.y = 660;
    state.time = 200; // dusk
  } else if (name === 'map') {
    state.quest.stage = 'shards'; state.quest.shards = 2;
    world.shards[0].taken = true; world.shards[2].taken = true;
    p.x = 1560; p.y = 1200;
    state.showMap = true;
  } else if (name === 'marsh') {
    state.quest.stage = 'shards';
    p.x = 1190; p.y = 610; state.weather = 'fog';
  } else if (name === 'shrine') {
    state.quest.stage = 'return'; state.quest.shards = 3;
    world.shards.forEach((s) => { s.taken = true; });
    p.x = 2470; p.y = 1690; state.time = 215;
  } else if (name === 'beacon') {
    state.quest.stage = 'done'; state.quest.shards = 3;
    world.shards.forEach((s) => { s.taken = true; });
    p.x = 600; p.y = 1430; state.time = 225;
  }
  state.quest.discovered = LANDMARKS.map((l) => l.id);
  state.cam.x = clamp(p.x - canvas.width / ZOOM / 2, 0, Math.max(0, WORLD_W - canvas.width / ZOOM));
  state.cam.y = clamp(p.y - canvas.height / ZOOM / 2 - 20, 0, Math.max(0, WORLD_H - canvas.height / ZOOM));
}

const shot = params.get('shot');
if (shot) applyShot(shot);

let last = performance.now();
let frames = 0, fpsTime = 0;
state.fps = 60;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.clock += dt;
  frames++; fpsTime += dt;
  if (fpsTime > 1) { state.fps = frames / fpsTime; frames = 0; fpsTime = 0; }

  handleKeys();
  if (state.mode === 'play' && !shot) {
    state.time += dt;
    updatePlayer(dt);
    updateWildlife(dt);
    updateDiscovery();
    updatePrompt();
    updateWeather(dt);
    if (!shot) updateCamera(dt);
    audio.updateMusic(dt, false);
  }
  if (state.toastTimer > 0) { state.toastTimer -= dt; if (state.toastTimer <= 0) state.toast = ''; }

  const v = view();
  if (state.mode === 'title') {
    drawTitle(g, v, state, terrain);
  } else {
    drawWorld(g, v, state, terrain);
    drawAtmosphere(g, v, state);
    drawHud(g, v, state);
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

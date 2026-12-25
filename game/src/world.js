// The island: terrain height and biome per cell, roads, landmarks, props, wildlife and the people who live here.
import { fbm, mulberry32, clamp, dist } from './random.js';

export const WORLD_W = 3200;
export const WORLD_H = 2200;
export const CELL = 8;

export const BIOME = {
  DEEP: 0, WATER: 1, SHALLOW: 2, SAND: 3, MEADOW: 4, FOREST: 5, MARSH: 6, DUNE: 7, ROCK: 8, SNOW: 9, ROAD: 10,
};

export const BIOME_COLORS = {
  0: [18, 48, 92], 1: [32, 92, 140], 2: [64, 150, 176], 3: [226, 206, 150], 4: [104, 160, 78],
  5: [52, 112, 64], 6: [78, 112, 84], 7: [214, 170, 104], 8: [128, 118, 112], 9: [232, 236, 244], 10: [176, 146, 100],
};

export const BIOME_NAMES = {
  0: 'Open sea', 1: 'Sea', 2: 'Shallows', 3: 'Beach', 4: 'Sunmeadow', 5: 'Whisperwood',
  6: 'Glass Marsh', 7: 'Amber Dunes', 8: 'Split Mesa', 9: 'Snowcap', 10: 'Old road',
};

// Landmarks double as quest sites. Positions are world pixels.
export const LANDMARKS = [
  { id: 'quay', name: 'Lantern Quay', x: 640, y: 1500, kind: 'village' },
  { id: 'beacon', name: 'Harbor Beacon', x: 560, y: 1380, kind: 'beacon' },
  { id: 'mesa', name: 'Split Mesa', x: 2360, y: 620, kind: 'mesa' },
  { id: 'light', name: 'Marsh Light', x: 1180, y: 520, kind: 'lighthouse' },
  { id: 'shrine', name: 'Ember Shrine', x: 2500, y: 1640, kind: 'shrine' },
  { id: 'stones', name: 'Singing Stones', x: 1560, y: 1180, kind: 'stones' },
  { id: 'falls', name: 'Ribbon Falls', x: 1960, y: 980, kind: 'falls' },
  { id: 'peak', name: 'Whitecap Peak', x: 2080, y: 420, kind: 'peak' },
];

export const ROUTES = [
  ['quay', 'stones'], ['stones', 'falls'], ['falls', 'mesa'], ['stones', 'light'],
  ['quay', 'shrine'], ['falls', 'peak'], ['beacon', 'quay'],
];

function islandMask(x, y) {
  const nx = (x / WORLD_W - 0.52) * 2.1;
  const ny = (y / WORLD_H - 0.5) * 2.3;
  const r = Math.hypot(nx, ny);
  const wobble = (fbm(x / 520, y / 520, 7, 3) - 0.5) * 0.42;
  return 1 - r + wobble;
}

export function heightAt(x, y) {
  const mask = islandMask(x, y);
  const hills = fbm(x / 380, y / 380, 11, 5);
  const ridge = fbm(x / 160, y / 160, 23, 3);
  let h = mask * 0.75 + hills * 0.45 + ridge * 0.08 - 0.18;
  // Raise the northern highlands toward Whitecap Peak.
  const peak = Math.max(0, 1 - dist(x, y, 2080, 420) / 620);
  h += peak * 0.38;
  return h;
}

export function biomeFor(x, y, h) {
  if (h < -0.16) return BIOME.DEEP;
  if (h < -0.05) return BIOME.WATER;
  if (h < 0.0) return BIOME.SHALLOW;
  if (h < 0.045) return BIOME.SAND;
  const moist = fbm(x / 300 + 40, y / 300, 31, 3);
  const heat = fbm(x / 420, y / 420 + 20, 47, 3);
  if (h > 0.78) return BIOME.SNOW;
  if (h > 0.58) return BIOME.ROCK;
  if (moist > 0.62 && h < 0.22 && x < 1700) return BIOME.MARSH;
  if (heat > 0.6 && moist < 0.48 && x > 1900) return BIOME.DUNE;
  if (moist > 0.52) return BIOME.FOREST;
  return BIOME.MEADOW;
}

function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

export function buildWorld(seed = 1) {
  const cols = Math.ceil(WORLD_W / CELL), rows = Math.ceil(WORLD_H / CELL);
  const height = new Float32Array(cols * rows);
  const biome = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * CELL + CELL / 2, y = j * CELL + CELL / 2;
      const h = heightAt(x, y);
      height[j * cols + i] = h;
      biome[j * cols + i] = biomeFor(x, y, h);
    }
  }
  const byId = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));
  // Carve old roads between landmarks so routes read on the ground and on the map.
  for (const [a, b] of ROUTES) {
    const A = byId[a], B = byId[b];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = i * CELL, y = j * CELL;
        const k = j * cols + i;
        if (biome[k] <= BIOME.SHALLOW) continue;
        const bend = Math.sin((x + y) / 140) * 18;
        if (segmentDistance(x, y + bend, A.x, A.y, B.x, B.y) < 16) biome[k] = BIOME.ROAD;
      }
    }
  }

  const rnd = mulberry32(seed * 7919 + 17);
  const props = [];
  for (let n = 0; n < 2600; n++) {
    const x = rnd() * WORLD_W, y = rnd() * WORLD_H;
    const b = biomeAtCell(biome, cols, rows, x, y);
    if (b === BIOME.FOREST && rnd() < 0.55) props.push({ type: rnd() < 0.8 ? 'pine' : 'oak', x, y, s: 0.8 + rnd() * 0.6 });
    else if (b === BIOME.MEADOW && rnd() < 0.16) props.push({ type: rnd() < 0.5 ? 'bush' : 'flower', x, y, s: 0.7 + rnd() * 0.5 });
    else if (b === BIOME.DUNE && rnd() < 0.12) props.push({ type: 'cactus', x, y, s: 0.8 + rnd() * 0.5 });
    else if (b === BIOME.ROCK && rnd() < 0.2) props.push({ type: 'boulder', x, y, s: 0.7 + rnd() * 0.8 });
    else if (b === BIOME.MARSH && rnd() < 0.2) props.push({ type: 'reed', x, y, s: 0.8 + rnd() * 0.4 });
    else if (b === BIOME.SNOW && rnd() < 0.08) props.push({ type: 'pine', x, y, s: 0.7 + rnd() * 0.3, snow: true });
  }
  // Village houses around Lantern Quay.
  const houses = [
    { x: 600, y: 1540 }, { x: 690, y: 1560 }, { x: 560, y: 1470 }, { x: 720, y: 1470 }, { x: 650, y: 1600 },
  ].map((h, i) => ({ ...h, roof: i % 2 ? '#b5533c' : '#8c4a6b' }));

  const wildlife = [];
  for (let n = 0; n < 46; n++) {
    const x = 400 + rnd() * 2400, y = 300 + rnd() * 1600;
    const b = biomeAtCell(biome, cols, rows, x, y);
    if (b < BIOME.SAND || b === BIOME.ROAD) continue;
    const kind = b === BIOME.DUNE ? 'fox' : b === BIOME.MARSH ? 'heron' : rnd() < 0.5 ? 'deer' : 'hare';
    wildlife.push({ kind, x, y, hx: x, hy: y, vx: 0, vy: 0, dir: 1, t: rnd() * 10 });
  }

  const npcs = [
    { id: 'sera', name: 'Sera, harbormaster', x: 640, y: 1460, color: '#3d6fb4', role: 'quest' },
    { id: 'oren', name: 'Oren the cartwright', x: 760, y: 1520, color: '#b47a3d', role: 'skiff' },
    { id: 'mira', name: 'Mira of the stones', x: 1560, y: 1230, color: '#7a4fb0', role: 'lore' },
    { id: 'tomas', name: 'Tomas, marsh keeper', x: 1120, y: 600, color: '#3f8f7a', role: 'lore' },
  ];

  const shards = [
    { id: 'mesa', name: 'Mesa Sunstone', x: 2360, y: 590, taken: false },
    { id: 'light', name: 'Marsh Sunstone', x: 1215, y: 545, taken: false },
    { id: 'shrine', name: 'Ember Sunstone', x: 2500, y: 1605, taken: false },
  ];

  const skiff = { x: 700, y: 1440, mounted: false };

  return { cols, rows, height, biome, props: props.sort((a, b) => a.y - b.y), houses, wildlife, npcs, shards, skiff, seed };
}

export function biomeAtCell(biome, cols, rows, x, y) {
  const i = clamp(Math.floor(x / CELL), 0, cols - 1);
  const j = clamp(Math.floor(y / CELL), 0, rows - 1);
  return biome[j * cols + i];
}

export function biomeAt(world, x, y) {
  return biomeAtCell(world.biome, world.cols, world.rows, x, y);
}

export function isWater(b) { return b <= BIOME.SHALLOW; }

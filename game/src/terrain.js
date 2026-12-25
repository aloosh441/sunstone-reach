// Paints the island once into an offscreen canvas, with hill shading, so each frame only draws a window of it.
import { BIOME, BIOME_COLORS, CELL } from './world.js';

function shade(rgb, k) {
  return 'rgb(' + Math.round(Math.min(255, rgb[0] * k)) + ',' + Math.round(Math.min(255, rgb[1] * k)) + ',' + Math.round(Math.min(255, rgb[2] * k)) + ')';
}

export function paintTerrain(world) {
  const { cols, rows, height, biome } = world;
  const c = document.createElement('canvas');
  c.width = cols * CELL;
  c.height = rows * CELL;
  const g = c.getContext('2d');
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      const b = biome[k];
      const h = height[k];
      const hl = height[j * cols + Math.max(0, i - 1)];
      const hu = height[Math.max(0, j - 1) * cols + i];
      let light = 1 + ((h - hl) + (h - hu)) * 2.2;
      light = Math.max(0.72, Math.min(1.25, light));
      const n = ((i * 13 + j * 7) % 5) * 0.012;
      g.fillStyle = shade(BIOME_COLORS[b], light + n);
      g.fillRect(i * CELL, j * CELL, CELL + 0.5, CELL + 0.5);
    }
  }
  // Foam line where shallows meet sand.
  g.fillStyle = 'rgba(255,255,255,0.35)';
  for (let j = 1; j < rows - 1; j++) {
    for (let i = 1; i < cols - 1; i++) {
      const k = j * cols + i;
      if (biome[k] === BIOME.SHALLOW && (biome[k + 1] === BIOME.SAND || biome[k + cols] === BIOME.SAND)) {
        g.fillRect(i * CELL, j * CELL + CELL - 2, CELL, 2);
      }
    }
  }
  return c;
}

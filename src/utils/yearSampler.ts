/**
 * Samples crisp, volumetric 3D floral positions for any 4-digit year string (e.g. "2026", "2027")
 * by rasterizing high-resolution serif/rounded typography onto an offscreen canvas.
 * Zero external font JSON dependency — works instantly and supports any configured years.
 */

export interface YearFlowerData {
  count: number;
  positions2026: Float32Array;
  positions2027: Float32Array;
  swirlSeeds: Float32Array; // random swirl phase, radius, height offset per flower
  normals: Float32Array;
  fairyPositions2026: Float32Array;
  fairyPositions2027: Float32Array;
  fairyCount: number;
}

function sampleTextPoints(
  text: string,
  targetCount: number,
  worldWidth: number,
  worldHeight: number,
  depth: number,
  seed: number,
): Float32Array {
  const cw = 900;
  const ch = 300;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#FFFFFF';
  // Crisp sculpted spaced serif digits with open counters (so 6 & 7 read unmistakably!)
  ctx.font = '700 222px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = text.split('');
  const spacing = 195;
  const startX = cw / 2 - ((chars.length - 1) * spacing) / 2;
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, startX + idx * spacing, ch === '0' ? ch.length * 0 + cw * 0 + 158 : 158);
  });

  const img = ctx.getImageData(0, 0, cw, ch).data;

  // Deterministic seeded PRNG
  let s = seed | 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };

  // Gather candidate pixels (favoring edge pixels slightly for super crisp silhouettes!)
  const inside: [number, number, boolean][] = [];
  for (let y = 2; y < ch - 2; y += 3) {
    for (let x = 2; x < cw - 2; x += 3) {
      const a = img[(y * cw + x) * 4 + 3];
      if (a > 140) {
        const up = img[((y - 3) * cw + x) * 4 + 3] > 140;
        const down = img[((y + 3) * cw + x) * 4 + 3] > 140;
        const left = img[(y * cw + (x - 3)) * 4 + 3] > 140;
        const right = img[(y * cw + (x + 3)) * 4 + 3] > 140;
        const isEdge = !(up && down && left && right);
        inside.push([x, y, isEdge]);
      }
    }
  }

  // Fallback if font wasn't available yet
  if (inside.length < 100) {
    ctx.clearRect(0, 0, cw, ch);
    ctx.font = 'bold 240px sans-serif';
    ctx.fillText(text, cw / 2, ch / 2 + 8);
    const img2 = ctx.getImageData(0, 0, cw, ch).data;
    for (let y = 2; y < ch - 2; y += 3) {
      for (let x = 2; x < cw - 2; x += 3) {
        if (img2[(y * cw + x) * 4 + 3] > 140) inside.push([x, y, false]);
      }
    }
  }

  // Compute tight bounding box for consistent size across years
  let minX = cw, maxX = 0, minY = ch, maxY = 0;
  for (const [x, y] of inside) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const out = new Float32Array(targetCount * 3);
  for (let i = 0; i < targetCount; i++) {
    const idx = Math.floor(rand() * inside.length);
    const [px, py, isEdge] = inside[idx];

    const nx = ((px - midX) / spanX) * worldWidth;
    const ny = -((py - midY) / spanY) * worldHeight;

    // Slight cushion depth on front & sides so it reads as a lush 3D floral sculpture
    const zSide = isEdge ? (rand() - 0.5) * depth : (rand() > 0.25 ? depth * 0.48 + (rand() - 0.5) * 0.14 : -depth * 0.45 + (rand() - 0.5) * 0.14);

    out[i * 3] = nx + (rand() - 0.5) * 0.08;
    out[i * 3 + 1] = ny + (rand() - 0.5) * 0.08;
    out[i * 3 + 2] = zSide;
  }
  return out;
}

export function buildYearFlowerData(
  fromYear: string,
  toYear: string,
  flowerCount = 2400,
  fairyCount = 280,
): YearFlowerData {
  const positions2026 = sampleTextPoints(fromYear, flowerCount, 9.8, 3.25, 0.58, 20261);
  const positions2027 = sampleTextPoints(toYear, flowerCount, 9.8, 3.25, 0.58, 20272);

  // Pair closest left-to-right roughly so morph looks sweeping and magical instead of chaotic
  const sortIndices = (arr: Float32Array, n: number) => {
    const idxs = Array.from({ length: n }, (_, i) => i);
    idxs.sort((a, b) => arr[a * 3] - arr[b * 3] || arr[a * 3 + 1] - arr[b * 3 + 1]);
    return idxs;
  };
  const sA = sortIndices(positions2026, flowerCount);
  const sB = sortIndices(positions2027, flowerCount);
  const aligned2027 = new Float32Array(flowerCount * 3);
  for (let i = 0; i < flowerCount; i++) {
    const ai = sA[i];
    const bi = sB[i];
    aligned2027[ai * 3] = positions2027[bi * 3];
    aligned2027[ai * 3 + 1] = positions2027[bi * 3 + 1];
    aligned2027[ai * 3 + 2] = positions2027[bi * 3 + 2];
  }

  const swirlSeeds = new Float32Array(flowerCount * 3);
  const normals = new Float32Array(flowerCount * 3);
  for (let i = 0; i < flowerCount; i++) {
    swirlSeeds[i * 3] = Math.random() * Math.PI * 2;
    swirlSeeds[i * 3 + 1] = 1.6 + Math.random() * 4.5;
    swirlSeeds[i * 3 + 2] = (Math.random() - 0.5) * 3.8;
    normals[i * 3] = (Math.random() - 0.5) * 0.4;
    normals[i * 3 + 1] = (Math.random() - 0.5) * 0.4;
    normals[i * 3 + 2] = 1;
  }

  const fairyPositions2026 = sampleTextPoints(fromYear, fairyCount, 9.8, 3.25, 0.72, 99123);
  const fairyPositions2027 = sampleTextPoints(toYear, fairyCount, 9.8, 3.25, 0.72, 88456);

  return {
    count: flowerCount,
    positions2026,
    positions2027: aligned2027,
    swirlSeeds,
    normals,
    fairyPositions2026,
    fairyPositions2027,
    fairyCount,
  };
}

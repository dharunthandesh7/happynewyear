import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/**
 * Rich soft glowing circular sprite texture for fireflies, fairy bokeh, moon halo & sparkles.
 */
export function getGlowTexture(inner = '#FFF6DE', mid = 'rgba(255,213,138,0.45)'): THREE.CanvasTexture {
  const key = `glow_${inner}_${mid}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [canvas, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.22, inner);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Soft heart shape texture for romantic particle bursts.
 */
export function getHeartTexture(): THREE.CanvasTexture {
  const key = 'heart';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.save();
  ctx.translate(64, 68);
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.bezierCurveTo(-50, 0, -56, -42, -24, -44);
  ctx.bezierCurveTo(-8, -45, 0, -30, 0, -24);
  ctx.bezierCurveTo(0, -30, 8, -45, 24, -44);
  ctx.bezierCurveTo(56, -42, 50, 0, 0, 32);
  ctx.closePath();

  const g = ctx.createRadialGradient(0, -10, 4, 0, -4, 52);
  g.addColorStop(0, '#FFE4EE');
  g.addColorStop(0.45, '#FF6D96');
  g.addColorStop(1, '#D9294F');
  ctx.fillStyle = g;
  ctx.shadowColor = '#FF7EA4';
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Rose petal texture with soft blush gradient.
 */
export function getPetalTexture(): THREE.CanvasTexture {
  const key = 'petal';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [canvas, ctx] = makeCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.save();
  ctx.translate(32, 34);
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.bezierCurveTo(-24, 14, -26, -16, -8, -24);
  ctx.bezierCurveTo(-2, -27, 0, -22, 0, -20);
  ctx.bezierCurveTo(0, -22, 2, -27, 8, -24);
  ctx.bezierCurveTo(26, -16, 24, 14, 0, 22);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -24, 0, 22);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.55, '#FFD6E3');
  g.addColorStop(1, '#E87A9A');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Rich mottled garden grass texture with mossy tones.
 */
export function getGrassGroundTexture(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const key = 'grass_ground';
  if (textureCache.has(key)) {
    return {
      map: textureCache.get(key)!,
      bump: textureCache.get(`${key}_bump`)!,
    };
  }
  const [canvas, ctx] = makeCanvas(512, 512);
  const [bCanvas, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#1B3B28';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Soft mossy patches
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 14 + Math.random() * 44;
    const shade = Math.random();
    ctx.fillStyle =
      shade < 0.33
        ? 'rgba(35, 75, 50, 0.32)'
        : shade < 0.66
          ? 'rgba(20, 48, 32, 0.32)'
          : 'rgba(48, 92, 58, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine grass blade strokes
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 3 + Math.random() * 7;
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
    const lum = 36 + Math.floor(Math.random() * 38);
    ctx.strokeStyle = `rgba(${Math.floor(lum * 0.55)}, ${lum + 28}, ${Math.floor(lum * 0.6)}, 0.55)`;
    ctx.lineWidth = 1 + Math.random() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    const bv = 100 + Math.floor(Math.random() * 120);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(16, 16);
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(16, 16);

  textureCache.set(key, map);
  textureCache.set(`${key}_bump`, bump);
  return { map, bump };
}

/**
 * Weathered warm cobblestone / garden stone tile texture.
 */
export function getStoneTileTexture(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const key = 'stone_tile';
  if (textureCache.has(key)) {
    return {
      map: textureCache.get(key)!,
      bump: textureCache.get(`${key}_bump`)!,
    };
  }
  const [canvas, ctx] = makeCanvas(256, 256);
  const [bCanvas, bCtx] = makeCanvas(256, 256);

  ctx.fillStyle = '#6B6660';
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 22;
    const v = 88 + Math.floor(Math.random() * 52);
    ctx.fillStyle = `rgba(${v + 8}, ${v + 4}, ${v - 2}, 0.18)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = 90 + Math.floor(Math.random() * 110);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Fine mineral grain
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? 'rgba(220,210,196,0.14)' : 'rgba(35,32,28,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Soft darker mossy rim
  const grad = ctx.createRadialGradient(128, 128, 48, 128, 128, 165);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(32, 42, 30, 0.35)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(bCanvas);
  textureCache.set(key, map);
  textureCache.set(`${key}_bump`, bump);
  return { map, bump };
}

/**
 * Warm dark walnut / teak wood plank texture for benches, bridges, and deck.
 */
export function getWoodTexture(): THREE.CanvasTexture {
  const key = 'wood';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#5C3A26';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    const w = Math.sin(y * 0.14) * 14 + Math.cos(y * 0.05) * 9;
    const r = Math.max(40, Math.min(130, 92 + w));
    const g = Math.max(24, Math.min(90, 56 + w * 0.65));
    const b = Math.max(16, Math.min(60, 36 + w * 0.4));
    ctx.fillStyle = `rgb(${r|0},${g|0},${b|0})`;
    ctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 60; i++) {
    ctx.strokeStyle = 'rgba(32,16,8,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const y0 = Math.random() * 256;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(85, y0 + (Math.random() - 0.5) * 10, 170, y0 + (Math.random() - 0.5) * 10, 256, y0);
    ctx.stroke();
  }
  // Plank seams
  for (let py = 64; py < 256; py += 64) {
    ctx.fillStyle = 'rgba(20,10,6,0.55)';
    ctx.fillRect(0, py - 1, 256, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Circular plaza mosaic stone texture with subtle concentric rings and compass star.
 */
export function getPlazaStoneTexture(): THREE.CanvasTexture {
  const key = 'plaza_stone';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#3C3C44';
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;
  const rings = [248, 224, 186, 148, 112, 82];
  rings.forEach((r, idx) => {
    const segs = 12 + (rings.length - idx) * 6;
    const innerR = idx < rings.length - 1 ? rings[idx + 1] + 2 : 0;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2 + 0.015;
      const a1 = ((i + 1) / segs) * Math.PI * 2 - 0.015;
      const shade = 92 + ((i * 19 + idx * 31) % 34);
      ctx.fillStyle = `rgb(${shade + 10}, ${shade + 5}, ${shade})`;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.arc(cx, cy, innerR, a1, a0, true);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Subtle golden inlaid ring accent
  ctx.strokeStyle = 'rgba(255, 213, 138, 0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 187, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 113, 0, Math.PI * 2);
  ctx.stroke();

  // Grain overlay
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,248,239,0.06)' : 'rgba(10,12,20,0.09)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Fallback subtle romantic illustrated texture for memory frames if an image is still loading.
 */
export function getMemoryFallbackTexture(month: string, hue: number): THREE.CanvasTexture {
  const key = `mem_fallback_${month}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [canvas, ctx] = makeCanvas(512, 384);
  const g = ctx.createLinearGradient(0, 0, 512, 384);
  g.addColorStop(0, `hsl(${hue}, 46%, 18%)`);
  g.addColorStop(1, `hsl(${(hue + 28) % 360}, 52%, 28%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = 'rgba(255, 213, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(256, 170, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF8EF';
  ctx.font = 'italic 44px "Cormorant Garamond", serif';
  ctx.textAlign = 'center';
  ctx.fillText(month, 256, 200);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

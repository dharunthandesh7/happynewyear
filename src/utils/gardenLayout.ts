/**
 * Single source of truth for the entire 3D garden layout,
 * ensuring clean sightlines, walkable paths, zero overlaps, and synced colliders.
 */

export interface MemoryFrameSpot {
  id: number; // 1..12
  position: [number, number, number];
  rotationY: number; // direction frame FRONT faces
  viewDistance: number;
}

export interface LampSpot {
  position: [number, number, number];
  height?: number;
}

export interface PondDef {
  center: [number, number];
  rx: number;
  rz: number;
  rotation?: number;
}

export interface ArchSpot {
  position: [number, number, number];
  rotationY: number;
  scale?: number;
  isHero?: boolean;
}

export const GARDEN_RADIUS = 28.5;
export const CENTRAL_PLAZA_RADIUS = 6.2;
export const CENTRAL_FLOWERBED_RADIUS = 2.25;

// Giant Floral 2026 / 2027 installation
export const YEAR_SCULPTURE_POS: [number, number, number] = [0, 3.85, -8.8];
export const COUNTDOWN_STAND_POS: [number, number, number] = [0, 0, 3.85];
export const COUNTDOWN_TRIGGER_POS: [number, number] = [0, 3.85];
export const COUNTDOWN_TRIGGER_RADIUS = 2.9;

// Romantic Garden Banner (placed gracefully beside the promenade so couple walks to it and admires it!)
export const BANNER_POS: [number, number, number] = [2.05, 0, 12.2];
export const BANNER_ROT_Y = -0.92; // angled gracefully toward the promenade path & admiring couple
export const BANNER_ADMIRE_POS: [number, number, number] = [-0.05, 0, 12.75];

// Romantic 2026 Celebration Cake Table positioned cleanly on the central plaza in front of the floral 2026!
export const CAKE_TABLE_POS: [number, number, number] = [0, 0, 3.65];
export const TABLE_COUPLE_POS: [number, number, number] = [0, 0, 4.92];

// Special bench beside the east reflective pond, angled so giant 2026 sits behind the bench!
export const BENCH_POS: [number, number, number] = [8.2, 0.22, 4.6];
export const BENCH_ROT_Y = 0.56; // faces SE (+X, +Z) so front camera looks NW straight toward 2026 (-X, -Z)
export const BENCH_TRIGGER_RADIUS = 2.8;

// Two reflective ponds (east pond right beside the bench deck; west pond with wooden footbridge)
export const PONDS: PondDef[] = [
  { center: [13.2, 1.4], rx: 4.5, rz: 6.2, rotation: -0.2 },
  { center: [-13.4, -0.6], rx: 4.3, rz: 5.8, rotation: 0.25 },
];

// Wooden arched footbridge over the west pond, leading north toward memory frames
export const BRIDGE_SPOTS = [
  { position: [-13.4, 0, -0.6] as [number, number, number], rotationY: 0.12, length: 9.2, width: 2.3 },
];

// Rose-covered floral arches
export const ARCH_SPOTS: ArchSpot[] = [
  { position: [0, 0, 21.0], rotationY: 0, scale: 1.32, isHero: true },
  { position: [0, 0, 10.6], rotationY: 0, scale: 1.08 },
  { position: [-9.2, 0, 10.4], rotationY: 0.65, scale: 0.96 },
  { position: [9.0, 0, -7.8], rotationY: -0.62, scale: 0.98 },
  { position: [-9.0, 0, -8.2], rotationY: 0.62, scale: 0.98 },
];

// Vintage black street lamps lined along the main promenade, central plaza, bench deck, and garden loop
export const LAMP_SPOTS: LampSpot[] = [
  // Hero entrance corridor
  { position: [-3.1, 0, 19.6], height: 3.7 },
  { position: [3.1, 0, 19.6], height: 3.7 },
  { position: [-3.1, 0, 14.8], height: 3.7 },
  { position: [3.1, 0, 14.8], height: 3.7 },
  { position: [-3.2, 0, 9.8], height: 3.7 },
  { position: [3.2, 0, 9.8], height: 3.7 },

  // Central plaza ring
  { position: [-5.8, 0, 4.6], height: 3.9 },
  { position: [5.8, 0, 4.6], height: 3.9 },
  { position: [-6.8, 0, -1.6], height: 3.9 },
  { position: [6.8, 0, -1.6], height: 3.9 },
  { position: [-5.4, 0, -6.9], height: 4.1 },
  { position: [5.4, 0, -6.9], height: 4.1 },

  // Special bench flanking lamps (with fairy lights draped overhead!)
  { position: [6.3, 0, 6.2], height: 3.65 },
  { position: [10.4, 0, 3.6], height: 3.65 },

  // Outer romantic garden loop
  { position: [-10.8, 0, 13.8], height: 3.6 },
  { position: [-15.8, 0, 7.6], height: 3.6 },
  { position: [-15.8, 0, -8.4], height: 3.6 },
  { position: [-10.5, 0, -14.2], height: 3.6 },
  { position: [10.5, 0, -14.2], height: 3.6 },
  { position: [15.8, 0, -7.2], height: 3.6 },
  { position: [14.2, 0, 10.6], height: 3.6 },
  { position: [8.8, 0, 14.4], height: 3.6 },
];

// Fairy light catenary string connections between lamp indices
export const FAIRY_STRING_PAIRS: [number, number][] = [
  // Promenade criss-cross + sides
  [0, 1],
  [2, 3],
  [4, 5],
  [0, 2],
  [1, 3],
  [2, 4],
  [3, 5],
  [4, 6],
  [5, 7],
  // Plaza ring canopy
  [6, 8],
  [7, 9],
  [8, 10],
  [9, 11],
  [10, 11],
  // Bench overhead glowing strings
  [12, 13],
  [7, 12],
  [13, 19],
  [12, 21],
  [20, 21],
  // Outer west & north loops
  [4, 14],
  [14, 15],
  [15, 8],
  [16, 10],
  [16, 17],
  [17, 10],
  [18, 11],
  [18, 19],
  [19, 9],
  [20, 13],
];

// 12 Monthly Photo Frames arranged harmoniously around the garden loop
export const MEMORY_SPOTS: MemoryFrameSpot[] = [
  { id: 1, position: [-4.6, 0, 16.4], rotationY: Math.PI * 0.44, viewDistance: 3.4 },     // Jan - entrance left
  { id: 2, position: [4.6, 0, 16.4], rotationY: -Math.PI * 0.44, viewDistance: 3.4 },     // Feb - entrance right
  { id: 3, position: [-5.1, 0, 11.4], rotationY: Math.PI * 0.36, viewDistance: 3.4 },     // Mar - promenade left
  { id: 4, position: [5.1, 0, 11.4], rotationY: -Math.PI * 0.36, viewDistance: 3.4 },     // Apr - promenade right
  { id: 5, position: [-10.0, 0, 7.6], rotationY: Math.PI * 0.25, viewDistance: 3.4 },     // May - west meadow
  { id: 6, position: [-17.4, 0, 2.2], rotationY: Math.PI * 0.48, viewDistance: 3.4 },     // Jun - by west pond
  { id: 7, position: [-14.2, 0, -9.8], rotationY: Math.PI * 0.2, viewDistance: 3.4 },     // Jul - north west bend
  { id: 8, position: [-8.2, 0, -13.2], rotationY: Math.PI * 0.12, viewDistance: 3.4 },    // Aug - north west terrace
  { id: 9, position: [8.2, 0, -13.2], rotationY: -Math.PI * 0.12, viewDistance: 3.4 },    // Sep - north east terrace
  { id: 10, position: [14.4, 0, -9.4], rotationY: -Math.PI * 0.22, viewDistance: 3.4 },   // Oct - north east bend
  { id: 11, position: [16.8, 0, 7.8], rotationY: -Math.PI * 0.42, viewDistance: 3.4 },    // Nov - east lakeside
  { id: 12, position: [9.8, 0, 12.6], rotationY: -Math.PI * 0.32, viewDistance: 3.4 },    // Dec - glowing finale corner
];

// Secondary wooden benches placed peacefully around the garden
export const EXTRA_BENCHES = [
  { position: [-8.0, 0, 2.8] as [number, number, number], rotationY: Math.PI * 0.42 },
  { position: [-5.6, 0, -12.6] as [number, number, number], rotationY: 0.22 },
  { position: [5.6, 0, -12.6] as [number, number, number], rotationY: -0.22 },
];

// Rectangular stepping stone tile definitions along curved paths
export interface StoneTile {
  x: number;
  z: number;
  rotY: number;
  w: number;
  d: number;
}

function sampleCurvePath(
  points: [number, number][],
  step: number,
  widthRows: number,
  rowWidth: number,
  seedOffset = 0,
): StoneTile[] {
  const tiles: StoneTile[] = [];
  // Simple Catmull-like linear subsampled polyline
  const dense: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i];
    const [x1, z1] = points[i + 1];
    const dist = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.ceil(dist / 0.2));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  dense.push(points[points.length - 1]);

  let acc = 0;
  let rowIdx = 0;
  for (let i = 1; i < dense.length; i++) {
    const [x0, z0] = dense[i - 1];
    const [x1, z1] = dense[i];
    const seg = Math.hypot(x1 - x0, z1 - z0);
    acc += seg;
    if (acc >= step) {
      acc -= step;
      const dirX = (x1 - x0) / (seg || 1);
      const dirZ = (z1 - z0) / (seg || 1);
      const perpX = -dirZ;
      const perpZ = dirX;
      const rotY = Math.atan2(dirX, dirZ);

      const cols = rowIdx % 2 === 0 ? widthRows : Math.max(1, widthRows - 1);
      for (let c = 0; c < cols; c++) {
        const offset = (c - (cols - 1) / 2) * rowWidth;
        const jitter = Math.sin(i * 3.7 + c * 7.3 + seedOffset) * 0.04;
        tiles.push({
          x: x1 + perpX * (offset + jitter),
          z: z1 + perpZ * (offset + jitter),
          rotY: rotY + Math.sin(i * 2.1 + c * 5.9 + seedOffset) * 0.06,
          w: rowWidth * 0.84 + Math.cos(i * 1.9 + c) * 0.06,
          d: step * 0.78 + Math.sin(i * 2.7 + c) * 0.05,
        });
      }
      rowIdx++;
    }
  }
  return tiles;
}

export function generateStonePathTiles(): StoneTile[] {
  const tiles: StoneTile[] = [];

  // Main straight romantic entrance promenade
  tiles.push(
    ...sampleCurvePath(
      [
        [0, 24.5],
        [0, 18.0],
        [0, 11.5],
        [0, 5.8],
      ],
      0.86,
      3,
      0.92,
      1,
    ),
  );

  // Curved path to Special Bench deck
  tiles.push(
    ...sampleCurvePath(
      [
        [3.8, 4.6],
        [5.6, 5.8],
        [7.2, 5.8],
      ],
      0.82,
      2,
      0.85,
      2,
    ),
  );

  // South-East garden loop (connecting entrance -> Dec -> Bench -> Nov)
  tiles.push(
    ...sampleCurvePath(
      [
        [1.8, 17.6],
        [5.6, 15.8],
        [9.8, 13.8],
        [13.4, 10.6],
        [15.6, 7.6],
      ],
      0.92,
      2,
      0.82,
      3,
    ),
  );

  // South-West garden loop (connecting entrance -> Mar -> May -> West Pond -> Bridge)
  tiles.push(
    ...sampleCurvePath(
      [
        [-1.8, 17.6],
        [-5.6, 15.8],
        [-9.2, 12.2],
        [-11.8, 8.6],
        [-13.4, 5.0],
      ],
      0.92,
      2,
      0.82,
      4,
    ),
  );

  // Plaza to West bridge path
  tiles.push(
    ...sampleCurvePath(
      [
        [-5.4, 0.2],
        [-7.6, -0.2],
        [-9.4, -0.5],
      ],
      0.84,
      2,
      0.8,
      5,
    ),
  );

  // North scenic arc behind giant 2026 sculpture connecting west & east memories (Jul, Aug, Sep, Oct)
  tiles.push(
    ...sampleCurvePath(
      [
        [-13.4, -5.2],
        [-13.6, -8.8],
        [-10.2, -12.4],
        [-5.2, -14.2],
        [0, -14.6],
        [5.2, -14.2],
        [10.2, -12.4],
        [13.6, -8.6],
        [13.6, -5.2],
      ],
      0.94,
      2,
      0.82,
      6,
    ),
  );

  // Plaza diagonal connectors to north arc
  tiles.push(
    ...sampleCurvePath(
      [
        [-4.2, -4.4],
        [-6.6, -7.8],
        [-7.8, -11.4],
      ],
      0.9,
      2,
      0.8,
      7,
    ),
  );
  tiles.push(
    ...sampleCurvePath(
      [
        [4.2, -4.4],
        [6.6, -7.8],
        [7.8, -11.4],
      ],
      0.9,
      2,
      0.8,
      8,
    ),
  );

  return tiles;
}

/**
 * Helper to check if a point (x, z) lies inside a pond ellipse with optional padding.
 */
export function isInsidePond(x: number, z: number, pad = 0): boolean {
  for (const p of PONDS) {
    const dx = x - p.center[0];
    const dz = z - p.center[1];
    const c = Math.cos(-(p.rotation || 0));
    const s = Math.sin(-(p.rotation || 0));
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    const rx = p.rx + pad;
    const rz = p.rz + pad;
    if ((lx * lx) / (rx * rx) + (lz * lz) / (rz * rz) <= 1.0) {
      return true;
    }
  }
  return false;
}

/**
 * Helper to check if a point is on a main walkable path / plaza / bridge deck.
 */
export function isOnWalkableArea(x: number, z: number): boolean {
  // Central plaza
  if (Math.hypot(x, z) < CENTRAL_PLAZA_RADIUS + 0.5 && Math.hypot(x, z) > CENTRAL_FLOWERBED_RADIUS + 0.25) {
    return true;
  }
  // Main entrance promenade
  if (Math.abs(x) < 2.65 && z >= 5.0 && z <= 25.5) return true;
  // Special bench platform
  const bdx = x - BENCH_POS[0];
  const bdz = z - BENCH_POS[2];
  if (Math.hypot(bdx, bdz) < 3.6) return true;
  // West bridge strip
  if (x >= -15.2 && x <= -11.6 && z >= -5.6 && z <= 4.4) return true;
  return false;
}

/**
 * Clamp and smoothly slide couple position against garden perimeter, central flowerbed,
 * ponds (unless on bridge), and props so movement always feels buttery and solid.
 */
export function resolveGardenCollision(x: number, z: number, prevX: number, prevZ: number): [number, number] {
  let nx = x;
  let nz = z;

  // Outer garden fence boundary
  const distFromCenter = Math.hypot(nx, nz);
  const maxR = GARDEN_RADIUS - 3.6;
  if (distFromCenter > maxR) {
    const s = maxR / distFromCenter;
    nx *= s;
    nz *= s;
  }

  // Central circular flower bed
  const minCenterR = CENTRAL_FLOWERBED_RADIUS + 0.72;
  if (distFromCenter < minCenterR && distFromCenter > 0.001) {
    const s = minCenterR / distFromCenter;
    nx *= s;
    nz *= s;
  }

  // Giant year sculpture pedestal bank behind plaza
  const ydx = nx - YEAR_SCULPTURE_POS[0];
  const ydz = nz - YEAR_SCULPTURE_POS[2];
  if (Math.abs(ydx) < 5.0 && Math.abs(ydz) < 1.35) {
    if (Math.abs(prevZ - YEAR_SCULPTURE_POS[2]) >= 1.35) {
      nz = prevZ;
    } else {
      nx = prevX;
    }
  }

  // Ponds (allow walking on west footbridge!)
  const onWestBridge = nx > -14.75 && nx < -12.05 && nz > -5.5 && nz < 4.3;
  if (!onWestBridge && isInsidePond(nx, nz, 0.35)) {
    // Push outward gently along pond normal
    for (const p of PONDS) {
      const dx = nx - p.center[0];
      const dz = nz - p.center[1];
      const rx = p.rx + 0.38;
      const rz = p.rz + 0.38;
      const norm = (dx * dx) / (rx * rx) + (dz * dz) / (rz * rz);
      if (norm < 1.0 && norm > 0.0001) {
        const inv = 1 / Math.sqrt(norm);
        nx = p.center[0] + dx * inv;
        nz = p.center[1] + dz * inv;
      }
    }
  }

  // Memory frames pedestals
  for (const m of MEMORY_SPOTS) {
    const mdx = nx - m.position[0];
    const mdz = nz - m.position[2];
    const d = Math.hypot(mdx, mdz);
    if (d < 1.05 && d > 0.001) {
      nx = m.position[0] + (mdx / d) * 1.05;
      nz = m.position[2] + (mdz / d) * 1.05;
    }
  }

  // Lamp posts
  for (const l of LAMP_SPOTS) {
    const ldx = nx - l.position[0];
    const ldz = nz - l.position[2];
    const d = Math.hypot(ldx, ldz);
    if (d < 0.55 && d > 0.001) {
      nx = l.position[0] + (ldx / d) * 0.55;
      nz = l.position[2] + (ldz / d) * 0.55;
    }
  }

  // Cake table
  const cdx = nx - CAKE_TABLE_POS[0];
  const cdz = nz - CAKE_TABLE_POS[2];
  const cd = Math.hypot(cdx, cdz);
  if (cd < 1.25 && cd > 0.001) {
    nx = CAKE_TABLE_POS[0] + (cdx / cd) * 1.25;
    nz = CAKE_TABLE_POS[2] + (cdz / cd) * 1.25;
  }

  return [nx, nz];
}

export function getGroundHeight(x: number, z: number): number {
  // Subtle elevation on the wooden arched bridge spanning the west pond
  const bx = BRIDGE_SPOTS[0].position[0];
  const bz = BRIDGE_SPOTS[0].position[2];
  const dx = x - bx;
  const dz = z - bz;
  if (Math.abs(dx) < 1.28 && Math.abs(dz) < 4.7) {
    const t = dz / 4.7; // -1..1
    return 0.12 + (1 - t * t) * 0.88;
  }

  // Raised wooden deck around the special bench
  const sdx = x - BENCH_POS[0];
  const sdz = z - BENCH_POS[2];
  const c = Math.cos(-BENCH_ROT_Y);
  const s = Math.sin(-BENCH_ROT_Y);
  const lx = sdx * c - sdz * s;
  const lz = sdx * s + sdz * c;
  if (Math.abs(lx) < 2.6 && Math.abs(lz) < 2.1) {
    return 0.22;
  }

  return 0;
}

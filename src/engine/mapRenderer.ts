import { ArenaMapDefinition, MapTreeStyle, MapWeatherKind } from '../types/map';

export const WORLD_W = 9000;
export const WORLD_H = 6000;

export const CHUNK_SIZE = 512;
const SPATIAL_CELL = 300;

const MAP_OUTLINE_WIDTH = 0.5;
const INK_COLOR = '#1E2233';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  if (amt >= 0) {
    return `rgb(${clamp(r + (255 - r) * amt)},${clamp(g + (255 - g) * amt)},${clamp(b + (255 - b) * amt)})`;
  }
  const f = 1 + amt;
  return `rgb(${clamp(r * f)},${clamp(g * f)},${clamp(b * f)})`;
}

function drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha = 0.25) {
  ctx.fillStyle = `rgba(20, 16, 36, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 5, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export interface RiverDef {
  vertical: boolean;
  pts: { x: number; y: number }[];
  width: number; // half-width of impassable water core
  bridgeAts: number[]; // normalized 0..1 positions for walkable bridges
}

export interface BridgeDef {
  x: number;
  y: number;
  angle: number; // direction across river
  halfLen: number;
  halfWidth: number;
}

export interface LakeDef {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  seed: number;
}

export interface CircleObstacle {
  kind: 'tree' | 'rock' | 'tower' | 'crystal' | 'brazier' | 'barrel' | 'stump';
  x: number;
  y: number;
  r: number; // collision radius
  drawR: number;
  style?: MapTreeStyle;
  seed: number;
}

export interface BoxObstacle {
  kind: 'house_wall' | 'crate' | 'fence';
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  angle: number;
  seed: number;
}

export interface HouseVisual {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  seed: number;
}

export interface GroundDetail {
  kind: 'tuft' | 'flower' | 'pebble' | 'petal' | 'crack' | 'moss' | 'mushroom_mini' | 'cobble' | 'fern' | 'clover' | 'stepping_stone';
  x: number;
  y: number;
  r: number;
  angle: number;
  seed: number;
}

export interface TerrainEllipse {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  variant: number;
}

export interface RoadStone {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  light: boolean;
}

export interface RoadDef {
  pts: { x: number; y: number }[];
  stones: RoadStone[];
}

export interface MagmaFissure {
  pts: { x: number; y: number }[];
}

export interface WorldSpatialGrid {
  cellSize: number;
  cols: number;
  rows: number;
  circles: number[][];
  boxes: number[][];
  houses: number[][];
  bushes: number[][];
  details: number[][];
}

export interface MapWorldData {
  map: ArenaMapDefinition;
  w: number;
  h: number;
  river: RiverDef | null;
  bridges: BridgeDef[];
  lakes: LakeDef[];
  houses: HouseVisual[];
  circles: CircleObstacle[];
  boxes: BoxObstacle[];
  details: GroundDetail[];
  bushes: { x: number; y: number; r: number; seed: number }[];
  terraces: TerrainEllipse[];
  patches: TerrainEllipse[];
  roads: RoadDef[];
  fissures: MagmaFissure[];
  snowDrifts: { x: number; y: number; r: number }[];
  petalCarpets: TerrainEllipse[];
  circuitNodes: { x: number; y: number }[];
  grid: WorldSpatialGrid;
}

function pointToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return { cx, cy, dist: Math.hypot(px - cx, py - cy) };
}

function pointInBridge(px: number, py: number, b: BridgeDef, pad = 0): boolean {
  const dx = px - b.x;
  const dy = py - b.y;
  const c = Math.cos(-b.angle);
  const s = Math.sin(-b.angle);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  return Math.abs(lx) <= b.halfLen + pad && Math.abs(ly) <= b.halfWidth - 6;
}

function pointToRiverClosest(px: number, py: number, river: RiverDef) {
  let best = { cx: 0, cy: 0, dist: 99999 };
  for (let i = 0; i < river.pts.length - 1; i++) {
    const a = river.pts[i];
    const b = river.pts[i + 1];
    const hit = pointToSegment(px, py, a.x, a.y, b.x, b.y);
    if (hit.dist < best.dist) best = hit;
  }
  return best;
}

function pointInLake(px: number, py: number, lake: LakeDef, pad = 0): boolean {
  const dx = px - lake.x;
  const dy = py - lake.y;
  const c = Math.cos(-lake.rot);
  const s = Math.sin(-lake.rot);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const rx = lake.rx + pad;
  const ry = lake.ry + pad;
  return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
}

function buildRiver(map: ArenaMapDefinition, w: number, h: number, rng: () => number): RiverDef | null {
  if (!map.features.hasRiver) return null;
  const vertical = map.layout !== 'meadow_brook';
  const pts: { x: number; y: number }[] = [];
  const segs = 56;
  const amp = map.layout === 'winding_creek' ? 420 : 270;
  const phase = rng() * Math.PI * 2;
  if (vertical) {
    const baseX = w * (0.44 + rng() * 0.12);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      pts.push({
        x:
          baseX +
          Math.sin(t * Math.PI * 3.0 + phase) * amp +
          Math.cos(t * Math.PI * 6.0 + phase) * amp * 0.2,
        y: -80 + t * (h + 160),
      });
    }
  } else {
    const baseY = h * (0.45 + rng() * 0.1);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      pts.push({
        x: -80 + t * (w + 160),
        y:
          baseY +
          Math.sin(t * Math.PI * 3.0 + phase) * amp * 0.85 +
          Math.cos(t * Math.PI * 6.0 + phase) * amp * 0.18,
      });
    }
  }
  return {
    vertical,
    pts,
    width: map.layout === 'river_bridge' ? 88 : 70,
    bridgeAts: map.features.hasBridge ? [0.11, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.92] : [],
  };
}

function buildBridges(river: RiverDef | null): BridgeDef[] {
  if (!river) return [];
  return river.bridgeAts.map((at) => {
    const idx = Math.max(1, Math.min(river.pts.length - 2, Math.round((river.pts.length - 1) * at)));
    const p = river.pts[idx];
    const prev = river.pts[idx - 1];
    const next = river.pts[idx + 1];
    const riverAngle = Math.atan2(next.y - prev.y, next.x - prev.x);
    return {
      x: p.x,
      y: p.y,
      angle: riverAngle + Math.PI / 2,
      halfLen: river.width * 1.48,
      halfWidth: 52,
    };
  });
}

function buildLakes(map: ArenaMapDefinition, w: number, h: number, rng: () => number): LakeDef[] {
  if (!map.features.hasLake) return [];
  const lakes: LakeDef[] = [];
  const pushLake = (x: number, y: number, rx: number, ry: number, rot: number) => {
    lakes.push({ x, y, rx, ry, rot, seed: Math.floor(rng() * 100000) });
  };
  if (map.layout === 'twin_lakes') {
    pushLake(w * 0.21, h * 0.26, 420, 275, -0.22);
    pushLake(w * 0.79, h * 0.73, 440, 290, 0.24);
    pushLake(w * 0.77, h * 0.22, 260, 180, 0.16);
    pushLake(w * 0.22, h * 0.78, 250, 170, -0.18);
  } else if (map.layout === 'archipelago') {
    pushLake(w * 0.19, h * 0.74, 380, 255, 0.18);
    pushLake(w * 0.81, h * 0.25, 395, 265, -0.2);
    pushLake(w * 0.74, h * 0.77, 310, 210, 0.32);
    pushLake(w * 0.24, h * 0.24, 295, 200, -0.28);
    pushLake(w * 0.36, h * 0.5, 220, 155, 0.12);
    pushLake(w * 0.64, h * 0.52, 215, 148, -0.14);
  } else if (map.layout === 'crater_basin') {
    pushLake(w * 0.26, h * 0.56, 360, 240, rng() * 0.4);
    pushLake(w * 0.74, h * 0.38, 340, 225, -0.3);
    pushLake(w * 0.5, h * 0.2, 250, 165, 0.14);
    pushLake(w * 0.52, h * 0.81, 240, 160, -0.16);
  } else {
    pushLake(
      w * (0.2 + (rng() > 0.5 ? 0.58 : 0)),
      h * (0.24 + rng() * 0.52),
      390,
      260,
      (rng() - 0.5) * 0.5
    );
    pushLake(
      w * (0.23 + (rng() > 0.5 ? 0.54 : 0)),
      h * (0.76 - rng() * 0.18),
      265,
      180,
      (rng() - 0.5) * 0.6
    );
    if (rng() > 0.3) {
      pushLake(
        w * (0.32 + rng() * 0.36),
        h * (rng() > 0.5 ? 0.18 : 0.82),
        220,
        150,
        (rng() - 0.5) * 0.4
      );
    }
  }
  return lakes;
}

function createSpatialGrid(w: number, h: number, cellSize: number): WorldSpatialGrid {
  const cols = Math.ceil(w / cellSize);
  const rows = Math.ceil(h / cellSize);
  const total = cols * rows;
  return {
    cellSize,
    cols,
    rows,
    circles: Array.from({ length: total }, () => []),
    boxes: Array.from({ length: total }, () => []),
    houses: Array.from({ length: total }, () => []),
    bushes: Array.from({ length: total }, () => []),
    details: Array.from({ length: total }, () => []),
  };
}

function insertIntoGrid(
  buckets: number[][],
  grid: WorldSpatialGrid,
  idx: number,
  x: number,
  y: number,
  r: number
) {
  const minCx = Math.max(0, Math.floor((x - r) / grid.cellSize));
  const maxCx = Math.min(grid.cols - 1, Math.floor((x + r) / grid.cellSize));
  const minCy = Math.max(0, Math.floor((y - r) / grid.cellSize));
  const maxCy = Math.min(grid.rows - 1, Math.floor((y + r) / grid.cellSize));
  for (let cy = minCy; cy <= maxCy; cy++) {
    const rowOff = cy * grid.cols;
    for (let cx = minCx; cx <= maxCx; cx++) {
      buckets[rowOff + cx].push(idx);
    }
  }
}

function buildRoadDef(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  waveAmp: number,
  rng: () => number
): RoadDef {
  const pts: { x: number; y: number }[] = [];
  const stones: RoadStone[] = [];
  const segs = 36;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const phase = rng() * Math.PI * 2;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const envelope = Math.sin(t * Math.PI);
    const wave =
      Math.sin(t * Math.PI * 3.0 + phase) * waveAmp * envelope +
      Math.cos(t * Math.PI * 5.2 + phase) * waveAmp * 0.25 * envelope;
    pts.push({
      x: x1 + dx * t + nx * wave,
      y: y1 + dy * t + ny * wave,
    });
  }
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    for (let k = 0; k < 4; k++) {
      stones.push({
        x: p.x + (rng() - 0.5) * 44,
        y: p.y + (rng() - 0.5) * 44,
        rx: 5 + rng() * 5.5,
        ry: 3.5 + rng() * 3.5,
        rot: rng() * Math.PI,
        light: k % 2 === 0,
      });
    }
  }
  return { pts, stones };
}

const worldDataCache = new Map<string, MapWorldData>();

export function getMapWorldData(map: ArenaMapDefinition): MapWorldData {
  const hit = worldDataCache.get(map.id);
  if (hit) return hit;

  const w = WORLD_W;
  const h = WORLD_H;
  const rng = mulberry32(map.seed);
  const river = buildRiver(map, w, h, rng);
  const bridges = buildBridges(river);
  const lakes = buildLakes(map, w, h, rng);
  const houses: HouseVisual[] = [];
  const circles: CircleObstacle[] = [];
  const boxes: BoxObstacle[] = [];
  const details: GroundDetail[] = [];
  const bushes: { x: number; y: number; r: number; seed: number }[] = [];

  const grid = createSpatialGrid(w, h, SPATIAL_CELL);

  const isAreaClear = (x: number, y: number, r: number, padFromCenter = 220) => {
    if (x < 68 + r || x > w - 68 - r || y < 68 + r || y > h - 68 - r) return false;
    // Keep center spawn plaza open for fair combat start
    if (Math.hypot(x - w / 2, y - h / 2) < padFromCenter + r) return false;
    if (river) {
      const riverHit = pointToRiverClosest(x, y, river);
      if (riverHit.dist < river.width + r + 22) return false;
    }
    for (const b of bridges) {
      if (pointInBridge(x, y, b, r + 36)) return false;
    }
    for (const lk of lakes) {
      if (pointInLake(x, y, lk, r + 26)) return false;
    }
    const minCx = Math.max(0, Math.floor((x - r - 60) / grid.cellSize));
    const maxCx = Math.min(grid.cols - 1, Math.floor((x + r + 60) / grid.cellSize));
    const minCy = Math.max(0, Math.floor((y - r - 60) / grid.cellSize));
    const maxCy = Math.min(grid.rows - 1, Math.floor((y + r + 60) / grid.cellSize));
    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOff = cy * grid.cols;
      for (let cx = minCx; cx <= maxCx; cx++) {
        const cellCircles = grid.circles[rowOff + cx];
        for (let i = 0; i < cellCircles.length; i++) {
          const c = circles[cellCircles[i]];
          if (Math.hypot(x - c.x, y - c.y) < r + c.r + 14) return false;
        }
        const cellHouses = grid.houses[rowOff + cx];
        for (let i = 0; i < cellHouses.length; i++) {
          const hs = houses[cellHouses[i]];
          if (Math.hypot(x - hs.x, y - hs.y) < r + Math.max(hs.w, hs.h) * 0.65 + 18) return false;
        }
      }
    }
    return true;
  };

  const pushCircle = (c: CircleObstacle) => {
    const idx = circles.length;
    circles.push(c);
    insertIntoGrid(grid.circles, grid, idx, c.x, c.y, Math.max(c.r, c.drawR) + 18);
  };

  const pushBox = (b: BoxObstacle) => {
    const idx = boxes.length;
    boxes.push(b);
    insertIntoGrid(grid.boxes, grid, idx, b.x, b.y, Math.hypot(b.halfW, b.halfH) + 8);
  };

  // 1. RUINED TOWERS (solid circular forts across quadrants, flanks & outer rings)
  const towerCandidates = [
    { x: w * 0.09, y: h * 0.12 },
    { x: w * 0.91, y: h * 0.12 },
    { x: w * 0.09, y: h * 0.88 },
    { x: w * 0.91, y: h * 0.88 },
    { x: w * 0.3, y: h * 0.13 },
    { x: w * 0.7, y: h * 0.87 },
    { x: w * 0.7, y: h * 0.13 },
    { x: w * 0.3, y: h * 0.87 },
    { x: w * 0.15, y: h * 0.5 },
    { x: w * 0.85, y: h * 0.5 },
    { x: w * 0.36, y: h * 0.36 },
    { x: w * 0.64, y: h * 0.64 },
  ];
  const towerGoal = Math.max(6, Math.min(12, map.features.towerCount + 6));
  for (let i = 0; i < towerCandidates.length && i < towerGoal; i++) {
    const tc = towerCandidates[i];
    const r = 56 + rng() * 18;
    if (isAreaClear(tc.x, tc.y, r)) {
      pushCircle({
        kind: 'tower',
        x: tc.x,
        y: tc.y,
        r: r * 0.94,
        drawR: r,
        seed: rng() * 10000,
      });
    }
  }

  // 2. RUINED HOUSES with real solid wall segments
  const houseGoal = Math.max(16, map.features.ruinCount + 16);
  for (let i = 0; i < houseGoal; i++) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const hx = 240 + rng() * (w - 480);
      const hy = 220 + rng() * (h - 440);
      const hw = 140 + rng() * 52;
      const hh = 100 + rng() * 34;
      if (isAreaClear(hx, hy, Math.max(hw, hh) * 0.6)) {
        const ang = (rng() - 0.5) * 0.28;
        const hIdx = houses.length;
        houses.push({ x: hx, y: hy, w: hw, h: hh, angle: ang, seed: rng() * 10000 });
        insertIntoGrid(grid.houses, grid, hIdx, hx, hy, Math.max(hw, hh) * 0.72 + 24);

        // Add exact solid wall colliders matching rendered broken walls!
        const wt = 9;
        const addWall = (lx: number, ly: number, halfW: number, halfH: number) => {
          const c = Math.cos(ang);
          const s = Math.sin(ang);
          pushBox({
            kind: 'house_wall',
            x: hx + lx * c - ly * s,
            y: hy + lx * s + ly * c,
            halfW,
            halfH,
            angle: ang,
            seed: rng() * 10000,
          });
        };
        addWall(-hw * 0.09, -hh / 2 + wt, hw * 0.41, wt);
        addWall(-hw / 2 + wt, -hh * 0.04, wt, hh * 0.46);
        addWall(hw / 2 - wt, hh * 0.18, wt, hh * 0.3);
        addWall(-hw * 0.28, hh / 2 - wt, hw * 0.22, wt);
        break;
      }
    }
  }

  // 3. WOODEN CRATES & BARREL CLUSTERS (solid cover boxes!)
  const crateClusters = 56;
  for (let i = 0; i < crateClusters; i++) {
    for (let attempt = 0; attempt < 22; attempt++) {
      const cx = 180 + rng() * (w - 360);
      const cy = 160 + rng() * (h - 320);
      if (isAreaClear(cx, cy, 44)) {
        const cnt = 2 + Math.floor(rng() * 4);
        for (let k = 0; k < cnt; k++) {
          const ox = (k - 1.1) * 29 + (rng() - 0.5) * 8;
          const oy = (k % 2 === 0 ? -1 : 1) * 13 + (rng() - 0.5) * 8;
          if (k % 3 === 2) {
            pushCircle({
              kind: 'barrel',
              x: cx + ox,
              y: cy + oy,
              r: 14,
              drawR: 14,
              seed: rng() * 10000,
            });
          } else {
            pushBox({
              kind: 'crate',
              x: cx + ox,
              y: cy + oy,
              halfW: 14,
              halfH: 14,
              angle: (rng() - 0.5) * 0.42,
              seed: rng() * 10000,
            });
          }
        }
        break;
      }
    }
  }

  // 4. ROCKS, BOULDERS & CLIFF CLUSTERS
  const rockCount = Math.round(210 + map.features.rockDensity * 140);
  for (let i = 0; i < rockCount; i++) {
    const edgeBias = rng() < 0.4;
    const rx = edgeBias
      ? rng() < 0.5
        ? 90 + rng() * 680
        : w - 90 - rng() * 680
      : 140 + rng() * (w - 280);
    const ry = 100 + rng() * (h - 200);
    const rr = 22 + rng() * (map.features.hasCliffs ? 42 : 26);
    if (isAreaClear(rx, ry, rr)) {
      pushCircle({
        kind: 'rock',
        x: rx,
        y: ry,
        r: rr * 0.86,
        drawR: rr,
        seed: rng() * 10000,
      });
    }
  }

  // 5. CRYSTAL CLUSTERS
  if (map.features.hasCrystals) {
    for (let i = 0; i < 96; i++) {
      const cx = 110 + rng() * (w - 220);
      const cy = 110 + rng() * (h - 220);
      const cr = 22 + rng() * 18;
      if (isAreaClear(cx, cy, cr)) {
        pushCircle({
          kind: 'crystal',
          x: cx,
          y: cy,
          r: cr * 0.78,
          drawR: cr,
          seed: rng() * 10000,
        });
      }
    }
  }

  // 6. GLOWING BRAZIERS / LANTERNS
  if (map.features.hasBraziers) {
    const brazierSpots = [
      { x: w * 0.46, y: h * 0.44 },
      { x: w * 0.54, y: h * 0.44 },
      { x: w * 0.46, y: h * 0.56 },
      { x: w * 0.54, y: h * 0.56 },
      { x: w * 0.25, y: h * 0.5 },
      { x: w * 0.75, y: h * 0.5 },
      { x: w * 0.5, y: h * 0.22 },
      { x: w * 0.5, y: h * 0.78 },
      { x: w * 0.24, y: h * 0.3 },
      { x: w * 0.76, y: h * 0.7 },
      { x: w * 0.24, y: h * 0.7 },
      { x: w * 0.76, y: h * 0.3 },
      { x: w * 0.38, y: h * 0.24 },
      { x: w * 0.62, y: h * 0.24 },
      { x: w * 0.38, y: h * 0.76 },
      { x: w * 0.62, y: h * 0.76 },
      { x: w * 0.14, y: h * 0.36 },
      { x: w * 0.86, y: h * 0.64 },
      { x: w * 0.14, y: h * 0.64 },
      { x: w * 0.86, y: h * 0.36 },
      { x: w * 0.34, y: h * 0.5 },
      { x: w * 0.66, y: h * 0.5 },
      { x: w * 0.5, y: h * 0.35 },
      { x: w * 0.5, y: h * 0.65 },
    ];
    for (const bs of brazierSpots) {
      if (isAreaClear(bs.x, bs.y, 18, 175)) {
        pushCircle({
          kind: 'brazier',
          x: bs.x,
          y: bs.y,
          r: 13,
          drawR: 15,
          seed: rng() * 10000,
        });
      }
    }
  }

  // 7. DENSE PERIMETER FOREST + SCATTERED SCENIC GROVES (all solid!)
  const treeCount = Math.round(420 + map.features.treeDensity * 280);
  for (let i = 0; i < treeCount; i++) {
    const perimeter = map.features.hasDenseForest && i < treeCount * 0.45;
    let tx = 0;
    let ty = 0;
    if (perimeter) {
      const side = i % 4;
      if (side === 0) {
        tx = 80 + rng() * (w - 160);
        ty = 72 + rng() * 480;
      } else if (side === 1) {
        tx = 80 + rng() * (w - 160);
        ty = h - 72 - rng() * 480;
      } else if (side === 2) {
        tx = 72 + rng() * 540;
        ty = 80 + rng() * (h - 160);
      } else {
        tx = w - 72 - rng() * 540;
        ty = 80 + rng() * (h - 160);
      }
    } else {
      tx = 120 + rng() * (w - 240);
      ty = 120 + rng() * (h - 240);
    }

    const tr = 34 + rng() * 28;
    const colR = tr * 0.54;
    if (isAreaClear(tx, ty, colR + 10, 230)) {
      const style: MapTreeStyle =
        map.features.hasDeadTrees && rng() < 0.28 ? 'dead' : map.treeStyle;
      pushCircle({
        kind: 'tree',
        x: tx,
        y: ty,
        r: colR,
        drawR: tr,
        style,
        seed: rng() * 10000,
      });
    }
  }

  // 7b. MOSSY ANCIENT STUMPS (small solid accents)
  for (let i = 0; i < 48; i++) {
    const sx = 120 + rng() * (w - 240);
    const sy = 120 + rng() * (h - 240);
    const sr = 14 + rng() * 9;
    if (isAreaClear(sx, sy, sr, 240)) {
      pushCircle({
        kind: 'stump',
        x: sx,
        y: sy,
        r: sr * 0.85,
        drawR: sr,
        seed: rng() * 10000,
      });
    }
  }

  // 8. DECORATIVE LOW BUSHES & FLOWER SHRUBS
  const bushCount = Math.round(360 + map.features.bushDensity * 240);
  for (let i = 0; i < bushCount; i++) {
    const bx = 68 + rng() * (w - 136);
    const by = 68 + rng() * (h - 136);
    const br = 12 + rng() * 15;
    if (!river || pointToRiverClosest(bx, by, river).dist > river.width + br + 14) {
      let inLk = false;
      for (const lk of lakes) {
        if (pointInLake(bx, by, lk, br + 10)) {
          inLk = true;
          break;
        }
      }
      if (!inLk) {
        const bIdx = bushes.length;
        bushes.push({ x: bx, y: by, r: br, seed: rng() * 10000 });
        insertIntoGrid(grid.bushes, grid, bIdx, bx, by, br + 10);
      }
    }
  }

  // 9. FINE MICRO-DETAILS (grass tufts, wildflowers, pebbles, petals, cracked flagstones, mini-mushrooms, moss, ferns, clover, stepping stones)
  const detailKinds: GroundDetail['kind'][] = [
    'tuft',
    'tuft',
    'tuft',
    'pebble',
    'pebble',
    'flower',
    'flower',
    'petal',
    'petal',
    'crack',
    'moss',
    'moss',
    'mushroom_mini',
    'cobble',
    'cobble',
    'fern',
    'fern',
    'clover',
    'stepping_stone',
  ];
  for (let i = 0; i < 1850; i++) {
    const dx = 48 + rng() * (w - 96);
    const dy = 48 + rng() * (h - 96);
    if (river && pointToRiverClosest(dx, dy, river).dist < river.width + 14) continue;
    let inLk = false;
    for (const lk of lakes) {
      if (pointInLake(dx, dy, lk, 14)) {
        inLk = true;
        break;
      }
    }
    if (inLk) continue;
    const dr = 3.5 + rng() * 7;
    const dIdx = details.length;
    details.push({
      kind: detailKinds[Math.floor(rng() * detailKinds.length)],
      x: dx,
      y: dy,
      r: dr,
      angle: rng() * Math.PI * 2,
      seed: rng() * 10000,
    });
    insertIntoGrid(grid.details, grid, dIdx, dx, dy, dr + 12);
  }

  // 10. PRECOMPUTED DETERMINISTIC TERRAIN LAYERS (ensures zero seams across chunks!)
  const tRng = mulberry32(map.seed + 55);
  const terraces: TerrainEllipse[] = [];
  for (let i = 0; i < 36; i++) {
    terraces.push({
      x: tRng() * w,
      y: tRng() * h,
      rx: 420 + tRng() * 640,
      ry: 280 + tRng() * 440,
      rot: tRng() * Math.PI,
      variant: i % 2,
    });
  }

  const patches: TerrainEllipse[] = [];
  for (let i = 0; i < 320; i++) {
    patches.push({
      x: tRng() * w,
      y: tRng() * h,
      rx: 110 + tRng() * 290,
      ry: 78 + tRng() * 200,
      rot: tRng() * Math.PI,
      variant: i % 3,
    });
  }

  const fissures: MagmaFissure[] = [];
  if (map.biome === 'volcanic_ember') {
    for (let i = 0; i < 92; i++) {
      let fx = tRng() * w;
      let fy = tRng() * h;
      const pts: { x: number; y: number }[] = [{ x: fx, y: fy }];
      for (let s = 0; s < 6; s++) {
        fx += (tRng() - 0.5) * 190;
        fy += (tRng() - 0.5) * 190;
        pts.push({ x: fx, y: fy });
      }
      fissures.push({ pts });
    }
  }

  const snowDrifts: { x: number; y: number; r: number }[] = [];
  if (map.biome === 'frost_glacier') {
    for (let i = 0; i < 220; i++) {
      snowDrifts.push({ x: tRng() * w, y: tRng() * h, r: 52 + tRng() * 98 });
    }
  }

  const petalCarpets: TerrainEllipse[] = [];
  if (map.biome === 'sakura_sanctuary') {
    for (let i = 0; i < 160; i++) {
      petalCarpets.push({
        x: tRng() * w,
        y: tRng() * h,
        rx: 56 + tRng() * 105,
        ry: 28 + tRng() * 52,
        rot: tRng() * Math.PI,
        variant: i % 2,
      });
    }
  }

  const circuitNodes: { x: number; y: number }[] = [];
  if (map.biome === 'cyber_citadel') {
    for (let i = 0; i < 220; i++) {
      circuitNodes.push({
        x: Math.round((tRng() * w) / 72) * 72,
        y: Math.round((tRng() * h) / 72) * 72,
      });
    }
  }

  const roads: RoadDef[] = [];
  if (map.features.hasPaths || bridges.length > 0) {
    roads.push(buildRoadDef(48, h / 2, w - 48, h / 2, 130, tRng));
    if (
      map.layout === 'crossroads' ||
      map.layout === 'citadel_courtyard' ||
      map.layout === 'fortress_plaza' ||
      tRng() > 0.3
    ) {
      roads.push(buildRoadDef(w / 2, 48, w / 2, h - 48, 110, tRng));
    }
  }

  const world: MapWorldData = {
    map,
    w,
    h,
    river,
    bridges,
    lakes,
    houses,
    circles,
    boxes,
    details,
    bushes,
    terraces,
    patches,
    roads,
    fissures,
    snowDrifts,
    petalCarpets,
    circuitNodes,
    grid,
  };

  if (worldDataCache.size >= 12) {
    const first = worldDataCache.keys().next().value;
    if (first) worldDataCache.delete(first);
  }
  worldDataCache.set(map.id, world);
  return world;
}

/**
 * Resolves solid collisions for any moving character, enemy, or dragon boss.
 * Uses the spatial hash grid so 9000x6000 worlds stay butter-smooth at 60fps.
 * Blocks passing through trees, rocks, boulders, stumps, ruined house walls, ruined towers,
 * crates, barrels, crystals, braziers, lakes, and rivers (while allowing crossing bridges!).
 */
export function resolveMapCollisions(
  x: number,
  y: number,
  radius: number,
  world: MapWorldData
): { x: number; y: number } {
  let px = x;
  let py = y;
  const g = world.grid;
  const seenCircle = new Set<number>();
  const seenBox = new Set<number>();

  // Run 2 iterations so corner sliding stays rock-solid
  for (let iter = 0; iter < 2; iter++) {
    seenCircle.clear();
    seenBox.clear();

    // World boundary clamp
    px = Math.max(36 + radius, Math.min(world.w - 36 - radius, px));
    py = Math.max(36 + radius, Math.min(world.h - 36 - radius, py));

    const pad = radius + 80;
    const minCx = Math.max(0, Math.floor((px - pad) / g.cellSize));
    const maxCx = Math.min(g.cols - 1, Math.floor((px + pad) / g.cellSize));
    const minCy = Math.max(0, Math.floor((py - pad) / g.cellSize));
    const maxCy = Math.min(g.rows - 1, Math.floor((py + pad) / g.cellSize));

    // 1. Solid Circle Obstacles (trees, rocks, stumps, towers, barrels, crystals, braziers)
    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOff = cy * g.cols;
      for (let cx = minCx; cx <= maxCx; cx++) {
        const list = g.circles[rowOff + cx];
        for (let i = 0; i < list.length; i++) {
          const idx = list[i];
          if (seenCircle.has(idx)) continue;
          seenCircle.add(idx);
          const c = world.circles[idx];
          const dx = px - c.x;
          const dy = py - c.y;
          const dist = Math.hypot(dx, dy);
          const minD = radius + c.r;
          if (dist < minD) {
            if (dist > 0.001) {
              const push = minD - dist;
              px += (dx / dist) * push;
              py += (dy / dist) * push;
            } else {
              px += minD;
            }
          }
        }
      }
    }

    // 2. Solid Rotated Box Obstacles (ruined house walls, wooden crates)
    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOff = cy * g.cols;
      for (let cx = minCx; cx <= maxCx; cx++) {
        const list = g.boxes[rowOff + cx];
        for (let i = 0; i < list.length; i++) {
          const idx = list[i];
          if (seenBox.has(idx)) continue;
          seenBox.add(idx);
          const b = world.boxes[idx];
          const dx = px - b.x;
          const dy = py - b.y;
          const c = Math.cos(-b.angle);
          const s = Math.sin(-b.angle);
          const lx = dx * c - dy * s;
          const ly = dx * s + dy * c;
          const clx = Math.max(-b.halfW, Math.min(b.halfW, lx));
          const cly = Math.max(-b.halfH, Math.min(b.halfH, ly));
          const rx = lx - clx;
          const ry = ly - cly;
          const dist = Math.hypot(rx, ry);

          if (dist < radius) {
            let pushLx = 0;
            let pushLy = 0;
            if (dist > 0.001) {
              const p = radius - dist;
              pushLx = (rx / dist) * p;
              pushLy = (ry / dist) * p;
            } else {
              const ox = b.halfW - Math.abs(lx) + radius;
              const oy = b.halfH - Math.abs(ly) + radius;
              if (ox < oy) pushLx = lx >= 0 ? ox : -ox;
              else pushLy = ly >= 0 ? oy : -oy;
            }
            const wc = Math.cos(b.angle);
            const ws = Math.sin(b.angle);
            px += pushLx * wc - pushLy * ws;
            py += pushLx * ws + pushLy * wc;
          }
        }
      }
    }

    // 3. Solid Rotated Ellipse Lakes
    for (const lk of world.lakes) {
      const dx = px - lk.x;
      const dy = py - lk.y;
      const c = Math.cos(-lk.rot);
      const s = Math.sin(-lk.rot);
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      const rx = lk.rx + radius;
      const ry = lk.ry + radius;
      const norm = (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry);
      if (norm < 1) {
        const k = norm > 0.0001 ? 1 / Math.sqrt(norm) : 1.05;
        const nlx = lx * k;
        const nly = ly * k;
        const wc = Math.cos(lk.rot);
        const ws = Math.sin(lk.rot);
        px = lk.x + nlx * wc - nly * ws;
        py = lk.y + nlx * ws + nly * wc;
      }
    }

    // 4. Solid Rivers (passable ONLY on bridges!)
    if (world.river) {
      const onBridge = world.bridges.some((br) => pointInBridge(px, py, br, 8));
      if (!onBridge) {
        const closest = pointToRiverClosest(px, py, world.river);
        const minD = world.river.width + radius;
        if (closest.dist < minD) {
          const dx = px - closest.cx;
          const dy = py - closest.cy;
          const d = Math.hypot(dx, dy);
          if (d > 0.001) {
            const push = minD - d;
            px += (dx / d) * push;
            py += (dy / d) * push;
          } else {
            px += minD;
          }
        }
      }
    }
  }

  return { x: px, y: py };
}

/** Finds a guaranteed collision-free spawn point near (desiredX, desiredY) */
export function findSafeWorldPoint(
  world: MapWorldData,
  desiredX: number,
  desiredY: number,
  radius: number
): { x: number; y: number } {
  const test = (x: number, y: number) => {
    const res = resolveMapCollisions(x, y, radius, world);
    return Math.hypot(res.x - x, res.y - y) < 2;
  };
  if (test(desiredX, desiredY)) return { x: desiredX, y: desiredY };
  for (let ring = 1; ring <= 14; ring++) {
    const dist = ring * 34;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const tx = Math.max(80, Math.min(world.w - 80, desiredX + Math.cos(a) * dist));
      const ty = Math.max(80, Math.min(world.h - 80, desiredY + Math.sin(a) * dist));
      if (test(tx, ty)) return { x: tx, y: ty };
    }
  }
  return resolveMapCollisions(world.w / 2, world.h / 2, radius, world);
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  c: CircleObstacle,
  map: ArenaMapDefinition
) {
  const rng = mulberry32(Math.floor(c.seed));
  const pal = map.palette;
  const r = c.drawR;
  const style = c.style ?? map.treeStyle;

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;

  // Dual soft cast shadow
  drawShadow(ctx, 2, 3, r * 1.02, r * 0.9, 0.24);
  drawShadow(ctx, 0, 1, r * 0.78, r * 0.68, 0.16);

  if (style === 'dead') {
    // Fallen moss/root ring
    ctx.fillStyle = shade(pal.trunkColor, -0.2);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const branches = 6 + Math.floor(rng() * 3);
    for (let i = 0; i < branches; i++) {
      const a = (i * Math.PI * 2) / branches + (rng() - 0.5) * 0.4;
      const len = r * (0.76 + rng() * 0.35);
      const midX = Math.cos(a + 0.2) * len * 0.5;
      const midY = Math.sin(a + 0.2) * len * 0.5;
      const ex = Math.cos(a) * len;
      const ey = Math.sin(a) * len;

      ctx.strokeStyle = shade(pal.trunkColor, -0.22);
      ctx.lineWidth = Math.max(3.6, r * 0.19);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(midX, midY, ex, ey);
      ctx.stroke();

      ctx.strokeStyle = shade(pal.trunkColor, 0.18);
      ctx.lineWidth = Math.max(1.5, r * 0.08);
      ctx.beginPath();
      ctx.moveTo(-1, -1);
      ctx.quadraticCurveTo(midX - 1, midY - 1, ex, ey);
      ctx.stroke();

      // Forked twig
      const fAng = a + (rng() > 0.5 ? 0.58 : -0.58);
      ctx.strokeStyle = pal.trunkColor;
      ctx.lineWidth = Math.max(1.6, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX + Math.cos(fAng) * r * 0.44, midY + Math.sin(fAng) * r * 0.44);
      ctx.stroke();

      // Tiny glowing spore/wisp bud on dead tree tips
      if (i % 2 === 0 && map.biome !== 'desert_oasis') {
        ctx.fillStyle = pal.glowColor;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.fillStyle = shade(pal.trunkColor, 0.24);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'pine') {
    const rot = rng() * Math.PI;
    const isSnow = map.biome === 'frost_glacier';
    [
      { s: 1.04, col: shade(pal.foliageMain, -0.26), pts: 8 },
      { s: 0.8, col: isSnow ? '#E2F2FE' : pal.foliageMain, pts: 8 },
      { s: 0.54, col: isSnow ? shade(pal.foliageAlt, -0.05) : shade(pal.foliageAlt, -0.05), pts: 7 },
      { s: 0.28, col: isSnow ? '#FFFFFF' : pal.foliageAlt, pts: 6 },
    ].forEach((tier, ti) => {
      ctx.fillStyle = tier.col;
      ctx.beginPath();
      for (let i = 0; i < tier.pts * 2; i++) {
        const rr = i % 2 === 0 ? r * tier.s : r * tier.s * 0.62;
        const a = rot + ti * 0.34 + (i * Math.PI) / tier.pts;
        const px = Math.cos(a) * rr - ti * 1.4;
        const py = Math.sin(a) * rr - ti * 1.4;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (style === 'palm') {
    const fronds = 8;
    const rot = rng() * Math.PI;
    for (let i = 0; i < fronds; i++) {
      const a = rot + (i * Math.PI * 2) / fronds + (rng() - 0.5) * 0.14;
      const len = r * (1.02 + rng() * 0.22);
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? pal.foliageMain : pal.foliageAlt;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -r * 0.3, len, 0);
      ctx.quadraticCurveTo(len * 0.45, r * 0.3, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = shade(pal.foliageMain, -0.32);
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.moveTo(3, 0);
      ctx.lineTo(len * 0.88, 0);
      ctx.stroke();
      ctx.restore();
    }
    for (let k = 0; k < 4; k++) {
      const ca = k * 1.57 + rot;
      ctx.fillStyle = shade(pal.trunkColor, k % 2 === 0 ? 0.1 : -0.15);
      ctx.beginPath();
      ctx.arc(Math.cos(ca) * 4.5, Math.sin(ca) * 4.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (style === 'crystal') {
    drawCrystalCluster(ctx, r, map, rng);
  } else if (style === 'mushroom') {
    // Glowing under-cap aura
    const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.25);
    aura.addColorStop(0, `${pal.glowColor}55`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createRadialGradient(-r * 0.26, -r * 0.3, r * 0.08, 0, 0, r * 0.98);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.24, pal.foliageAlt);
    g.addColorStop(0.66, pal.foliageMain);
    g.addColorStop(1, shade(pal.foliageMain, -0.36));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + rng() * 0.35;
      const d = r * (0.24 + rng() * 0.42);
      ctx.fillStyle = i % 2 === 0 ? '#FFFDF0' : pal.glowColor;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.09 + rng() * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'cyber') {
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.2);
    aura.addColorStop(0, `${pal.glowColor}44`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `${pal.glowColor}2E`;
    ctx.strokeStyle = pal.glowColor;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * r * 0.88;
      const py = Math.sin(a) * r * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `${pal.foliageAlt}BB`;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84);
      ctx.stroke();
    }
    ctx.fillStyle = pal.trunkColor;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.glowColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rich multi-tiered cartoon canopy (lush, sakura, autumn, ember)
    const baseAngle = rng() * Math.PI * 2;
    const outerPuffs = 6;
    for (let i = 0; i < outerPuffs; i++) {
      const a = baseAngle + (i * Math.PI * 2) / outerPuffs;
      const px = Math.cos(a) * r * 0.4;
      const py = Math.sin(a) * r * 0.4;
      const pr = r * (0.52 + rng() * 0.12);
      ctx.fillStyle = i < 3 ? shade(pal.foliageMain, -0.22) : shade(pal.foliageMain, -0.06);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Middle lush ring
    for (let i = 0; i < 4; i++) {
      const a = baseAngle + 0.4 + (i * Math.PI) / 2;
      const px = Math.cos(a) * r * 0.24 - 1.5;
      const py = Math.sin(a) * r * 0.24 - 1.5;
      ctx.fillStyle = pal.foliageMain;
      ctx.beginPath();
      ctx.arc(px, py, r * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Warm sunlit top-left crown highlight puffs
    ctx.fillStyle = pal.foliageAlt;
    ctx.beginPath();
    ctx.arc(-r * 0.2, -r * 0.22, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = shade(pal.foliageAlt, 0.34);
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.3, r * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Fine leaf/blossom/ember sparkles dotted across crown
    const dotCount = style === 'sakura' || style === 'ember' ? 7 : 5;
    for (let i = 0; i < dotCount; i++) {
      const a = rng() * Math.PI * 2;
      const d = r * (0.14 + rng() * 0.56);
      ctx.fillStyle =
        style === 'ember'
          ? i % 2 === 0
            ? '#FFE066'
            : '#FF9F40'
          : style === 'sakura'
            ? i % 2 === 0
              ? '#FFFFFF'
              : '#FFD6E7'
            : style === 'autumn'
              ? '#FEF08A'
              : pal.glowColor;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 2.2 + rng() * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawCrystalCluster(
  ctx: CanvasRenderingContext2D,
  r: number,
  map: ArenaMapDefinition,
  rng: () => number
) {
  const pal = map.palette;
  // Ground luminescence
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.35);
  glow.addColorStop(0, `${pal.glowColor}55`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
  ctx.fill();

  const shards = 6;
  for (let i = 0; i < shards; i++) {
    const a = (i * Math.PI * 2) / shards + rng() * 0.35;
    const dist = r * (i === 0 ? 0 : 0.32);
    const len = r * (i === 0 ? 0.72 : 0.74 + rng() * 0.28);
    ctx.save();
    ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(0, -len * 0.25, len * 0.85, len * 0.25);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.32, i % 2 === 0 ? pal.glowColor : pal.foliageAlt);
    g.addColorStop(1, shade(pal.foliageMain, -0.35));
    ctx.fillStyle = g;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(len * 0.8, 0);
    ctx.lineTo(0, -r * 0.26);
    ctx.lineTo(-r * 0.36, 0);
    ctx.lineTo(0, r * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawRock(
  ctx: CanvasRenderingContext2D,
  c: CircleObstacle,
  map: ArenaMapDefinition
) {
  const rng = mulberry32(Math.floor(c.seed));
  const pal = map.palette;
  const r = c.drawR;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(rng() * Math.PI * 2);
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;

  // Ground ambient occlusion & directional shadow
  drawShadow(ctx, 4, 5, r * 1.12, r * 0.96, 0.28);
  drawShadow(ctx, 1, 2, r * 0.96, r * 0.84, 0.16);

  const pts = 8;
  const radii: number[] = [];
  for (let i = 0; i < pts; i++) radii.push(r * (0.76 + rng() * 0.3));

  // Base dark cliff rim
  ctx.fillStyle = shade(pal.stoneColor, -0.32);
  ctx.beginPath();
  for (let i = 0; i < pts; i++) {
    const a = (i * Math.PI * 2) / pts;
    const px = Math.cos(a) * radii[i];
    const py = Math.sin(a) * radii[i];
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mid cliff stratum plane
  ctx.fillStyle = pal.stoneColor;
  ctx.beginPath();
  for (let i = 0; i < pts; i++) {
    const a = (i * Math.PI * 2) / pts;
    const px = Math.cos(a) * radii[i] * 0.78 - 1.8;
    const py = Math.sin(a) * radii[i] * 0.78 - 1.8;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sunlit top plateau facet
  ctx.fillStyle = pal.stoneLight;
  ctx.beginPath();
  ctx.ellipse(-r * 0.2, -r * 0.2, r * 0.48, r * 0.32, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Fine specular ridge highlight
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.26, r * 0.24, r * 0.12, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Crisp rock fracture cracks
  ctx.strokeStyle = 'rgba(20,24,38,0.42)';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.moveTo(-r * 0.1, -r * 0.4);
  ctx.lineTo(r * 0.08, -r * 0.05);
  ctx.lineTo(r * 0.38, r * 0.12);
  ctx.moveTo(r * 0.08, -r * 0.05);
  ctx.lineTo(-r * 0.22, r * 0.28);
  ctx.stroke();

  // Biome-specific cap (snow, lush moss, glowing magma vein, or crystal shard)
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  if (map.biome === 'frost_glacier') {
    ctx.fillStyle = '#F0F9FF';
    ctx.beginPath();
    ctx.ellipse(-r * 0.16, -r * 0.18, r * 0.52, r * 0.34, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (map.biome === 'volcanic_ember') {
    ctx.strokeStyle = '#FF7B00';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, -r * 0.38);
    ctx.lineTo(r * 0.08, -r * 0.05);
    ctx.lineTo(r * 0.36, r * 0.12);
    ctx.stroke();
  } else if (
    map.biome === 'enchanted_forest' ||
    map.biome === 'mushroom_swamp' ||
    map.biome === 'haunted_ruins' ||
    map.biome === 'sakura_sanctuary'
  ) {
    ctx.fillStyle = shade(pal.foliageMain, -0.06);
    ctx.beginPath();
    ctx.arc(r * 0.24, r * 0.16, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.foliageAlt;
    ctx.beginPath();
    ctx.arc(r * 0.18, r * 0.1, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny satellite pebbles clustered around boulder base
  for (let k = 0; k < 2; k++) {
    const pa = rng() * Math.PI * 2;
    const pd = r * 1.06;
    ctx.fillStyle = k === 0 ? pal.stoneLight : pal.stoneColor;
    ctx.beginPath();
    ctx.ellipse(Math.cos(pa) * pd, Math.sin(pa) * pd, 4 + rng() * 3, 2.8 + rng() * 2, pa, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawCrate(ctx: CanvasRenderingContext2D, b: BoxObstacle, map: ArenaMapDefinition) {
  const pal = map.palette;
  const hw = b.halfW;
  const hh = b.halfH;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;

  drawShadow(ctx, 2, 2.5, hw * 1.18, hh * 1.12, 0.28);

  const isCyber = map.biome === 'cyber_citadel';
  const wood = isCyber ? pal.stoneColor : '#A87449';
  const trim = isCyber ? pal.glowColor : '#6B4423';

  // Outer frame
  ctx.fillStyle = shade(wood, -0.1);
  ctx.fillRect(-hw, -hh, hw * 2, hh * 2);
  ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);

  // Inner plank bed
  ctx.fillStyle = shade(wood, 0.16);
  ctx.fillRect(-hw + 3.5, -hh + 3.5, hw * 2 - 7, hh * 2 - 7);
  ctx.strokeRect(-hw + 3.5, -hh + 3.5, hw * 2 - 7, hh * 2 - 7);

  // Horizontal wood grain planks
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  [-hh * 0.3, hh * 0.3].forEach((py) => {
    ctx.beginPath();
    ctx.moveTo(-hw + 4, py);
    ctx.lineTo(hw - 4, py);
    ctx.stroke();
  });

  // Diagonal reinforced brace (filled plank with crisp 0.5 outline)
  ctx.save();
  ctx.rotate(Math.atan2(hh, hw));
  const diagLen = Math.hypot(hw - 3, hh - 3) * 2 - 4;
  ctx.fillStyle = trim;
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.fillRect(-diagLen / 2, -2.1, diagLen, 4.2);
  ctx.strokeRect(-diagLen / 2, -2.1, diagLen, 4.2);
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  ctx.fillRect(-diagLen / 2 + 1, -1.6, diagLen - 2, 1.2);
  ctx.restore();

  // Subtle top bevel highlight
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(-hw + 1, -hh + 1, hw * 2 - 2, 2.5);

  // Corner iron/brass rivets
  ctx.fillStyle = isCyber ? pal.glowColor : '#CBD5E1';
  [
    [-hw + 2.4, -hh + 2.4],
    [hw - 2.4, -hh + 2.4],
    [-hw + 2.4, hh - 2.4],
    [hw - 2.4, hh - 2.4],
  ].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.35, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawBarrel(ctx: CanvasRenderingContext2D, c: CircleObstacle, map: ArenaMapDefinition) {
  const r = c.drawR;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;
  drawShadow(ctx, 2, 2.5, r * 1.14, r * 0.98, 0.28);

  const isCyber = map.biome === 'cyber_citadel';
  const wood = isCyber ? map.palette.stoneColor : '#945E37';
  ctx.fillStyle = shade(wood, -0.22);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Double iron hoop rim
  ctx.strokeStyle = isCyber ? map.palette.glowColor : '#475569';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  // Top wood lid
  ctx.fillStyle = shade(wood, 0.2);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Lid plank staves
  ctx.strokeStyle = 'rgba(0,0,0,0.34)';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  [-r * 0.28, 0, r * 0.28].forEach((ox) => {
    ctx.beginPath();
    ctx.moveTo(ox, -r * 0.56);
    ctx.lineTo(ox, r * 0.56);
    ctx.stroke();
  });

  // Top-left gloss + tiny bung stopper
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.arc(-r * 0.22, -r * 0.24, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3B2314';
  ctx.beginPath();
  ctx.arc(r * 0.28, r * 0.16, 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRuinedHouse(ctx: CanvasRenderingContext2D, hs: HouseVisual, map: ArenaMapDefinition) {
  const pal = map.palette;
  const rng = mulberry32(Math.floor(hs.seed));
  const w = hs.w;
  const h = hs.h;
  ctx.save();
  ctx.translate(hs.x, hs.y);
  ctx.rotate(hs.angle);
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;

  drawShadow(ctx, 4, 6, w * 0.56, h * 0.56, 0.3);

  // Outer foundation apron
  ctx.fillStyle = shade(pal.stoneColor, -0.35);
  ctx.beginPath();
  ctx.roundRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 7);
  ctx.fill();

  // Tiled interior floor
  ctx.fillStyle = shade(pal.ruinColor, -0.28);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 5);
  ctx.fill();
  ctx.stroke();

  // Alternating worn stone tiles
  for (let gx = -w / 2 + 4; gx < w / 2 - 8; gx += 16) {
    for (let gy = -h / 2 + 4; gy < h / 2 - 8; gy += 16) {
      if ((Math.floor(gx / 16) + Math.floor(gy / 16)) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(gx, gy, 14, 14);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(gx, gy, 14, 14);
      }
    }
  }

  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  for (let gx = -w / 2 + 16; gx < w / 2 - 4; gx += 16) {
    ctx.beginPath();
    ctx.moveTo(gx, -h / 2 + 5);
    ctx.lineTo(gx, h / 2 - 5);
    ctx.stroke();
  }
  for (let gy = -h / 2 + 16; gy < h / 2 - 4; gy += 16) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 5, gy);
    ctx.lineTo(w / 2 - 5, gy);
    ctx.stroke();
  }

  // Torn faded woven carpet with fringe inside ruined house
  ctx.fillStyle = map.biome === 'sakura_sanctuary' ? '#B93E3B88' : map.biome === 'frost_glacier' ? '#3B6E8C77' : '#6D4C3D88';
  ctx.fillRect(-w * 0.26, -h * 0.18, w * 0.46, h * 0.36);
  ctx.strokeStyle = 'rgba(255,240,200,0.36)';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeRect(-w * 0.22, -h * 0.14, w * 0.38, h * 0.28);

  // Small stone hearth / broken table inside
  ctx.fillStyle = shade(pal.bridgeColor, -0.15);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.fillRect(-w * 0.34, -h * 0.32, 18, 12);
  ctx.strokeRect(-w * 0.34, -h * 0.32, 18, 12);

  // Fallen roof beams with cast shadows
  ctx.save();
  ctx.rotate(0.42);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(-w * 0.34 + 3, -1, w * 0.68, 8);
  ctx.fillStyle = pal.bridgeColor;
  ctx.fillRect(-w * 0.36, -4, w * 0.68, 8);
  ctx.strokeRect(-w * 0.36, -4, w * 0.68, 8);
  ctx.restore();
  ctx.save();
  ctx.translate(w * 0.14, h * 0.1);
  ctx.rotate(-0.62);
  ctx.fillStyle = shade(pal.bridgeColor, 0.12);
  ctx.fillRect(-22, -3.5, 44, 7);
  ctx.strokeRect(-22, -3.5, 44, 7);
  ctx.restore();

  // Solid thick masonry stone walls (matching collision boxes!)
  const wallT = 18;
  const drawWall = (x: number, y: number, ww: number, wh: number) => {
    ctx.fillStyle = pal.ruinColor;
    ctx.fillRect(x, y, ww, wh);
    ctx.strokeRect(x, y, ww, wh);
    ctx.fillStyle = pal.stoneLight;
    ctx.fillRect(x + 1.5, y + 1.5, Math.max(2, ww - 3), Math.min(5, wh - 3));
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + 1, y + wh - 4, Math.max(2, ww - 2), 3);

    // Individual carved stone blocks
    ctx.strokeStyle = 'rgba(0,0,0,0.32)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    if (ww > wh) {
      for (let bx = x + 15; bx < x + ww - 4; bx += 15) {
        ctx.beginPath();
        ctx.moveTo(bx, y);
        ctx.lineTo(bx, y + wh);
        ctx.stroke();
      }
    } else {
      for (let by = y + 15; by < y + wh - 4; by += 15) {
        ctx.beginPath();
        ctx.moveTo(x, by);
        ctx.lineTo(x + ww, by);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
  };

  drawWall(-w / 2, -h / 2, w * 0.82, wallT);
  drawWall(-w / 2, -h / 2, wallT, h * 0.92);
  drawWall(w / 2 - wallT, -h * 0.12, wallT, h * 0.6);
  drawWall(-w / 2, h / 2 - wallT, w * 0.44, wallT);

  // Rubble stones spilled near broken doorway
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? pal.stoneLight : pal.stoneColor;
    ctx.beginPath();
    ctx.ellipse(
      w * 0.08 + rng() * 34,
      h * 0.22 + rng() * 18,
      3.5 + rng() * 4,
      2.6 + rng() * 3,
      rng() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();
  }

  // Creeping moss & ivy vines wrapping ruined walls
  if (map.biome !== 'volcanic_ember' && map.biome !== 'cyber_citadel') {
    const vineSpots = [
      [-w / 2 + 11, -h / 2 + 10, 11],
      [-w / 2 + 34, -h / 2 + 7, 6.5],
      [w / 2 - 10, h * 0.4, 8],
    ];
    for (const [vx, vy, vr] of vineSpots) {
      ctx.fillStyle = shade(pal.foliageMain, -0.05);
      ctx.beginPath();
      ctx.arc(vx, vy, vr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.foliageAlt;
      ctx.beginPath();
      ctx.arc(vx - vr * 0.25, vy - vr * 0.25, vr * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawRuinedTower(ctx: CanvasRenderingContext2D, c: CircleObstacle, map: ArenaMapDefinition) {
  const pal = map.palette;
  const r = c.drawR;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;

  drawShadow(ctx, 6, 7, r * 1.2, r * 1.1, 0.36);

  // Outer stepped stone plinth
  ctx.fillStyle = shade(pal.stoneColor, -0.3);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Outer tower foundation ring
  ctx.fillStyle = shade(pal.ruinColor, -0.14);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Masonry radial brick lines around parapet
  ctx.strokeStyle = 'rgba(0,0,0,0.34)';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }

  // Inner spiral floor pit
  ctx.fillStyle = shade(pal.ruinColor, -0.54);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Shaded spiral stone staircase steps
  for (let i = 0; i < 8; i++) {
    const a = i * 0.52;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r * 0.52, a, a + 0.44);
    ctx.closePath();
    ctx.fill();
  }

  // Notched broken battlements (6 intact stone teeth)
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  for (let i = 0; i < 8; i++) {
    if (i === 2 || i === 5) continue;
    const a = (i * Math.PI) / 4;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i < 4 ? pal.stoneLight : pal.ruinColor;
    ctx.beginPath();
    ctx.roundRect(r * 0.58, -9, r * 0.44, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(r * 0.61, -7, r * 0.36, 4);
    ctx.restore();
  }

  // Glowing arcane rune core inside tower heart
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.44);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.28, pal.glowColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `${pal.glowColor}CC`;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

interface BridgeTheme {
  deckBase: string;
  deckAlt: string;
  railMain: string;
  railTop: string;
  railTrim: string;
  stoneMain: string;
  stoneLight: string;
  stoneDark: string;
  lanternGlow: string;
  rivetColor: string;
  isStoneDeck: boolean;
  isAlloy: boolean;
  hasSnow: boolean;
  hasMoss: boolean;
  hasPetals: boolean;
}

function getBridgeTheme(map: ArenaMapDefinition): BridgeTheme {
  const pal = map.palette;
  switch (map.biome) {
    case 'sakura_sanctuary':
      return {
        deckBase: '#A8623E',
        deckAlt: '#965433',
        railMain: '#B93A3A',
        railTop: '#D9514E',
        railTrim: '#ECC660',
        stoneMain: '#B8B0A6',
        stoneLight: '#DCD5CB',
        stoneDark: '#7C746B',
        lanternGlow: '#FFD97D',
        rivetColor: '#C8A34A',
        isStoneDeck: false,
        isAlloy: false,
        hasSnow: false,
        hasMoss: false,
        hasPetals: true,
      };
    case 'frost_glacier':
      return {
        deckBase: '#8798AD',
        deckAlt: '#76889E',
        railMain: '#637A96',
        railTop: '#DCEAF7',
        railTrim: '#8CE2FF',
        stoneMain: '#8EA3B8',
        stoneLight: '#CFE0EF',
        stoneDark: '#53677E',
        lanternGlow: '#A5F0FF',
        rivetColor: '#37485D',
        isStoneDeck: false,
        isAlloy: false,
        hasSnow: true,
        hasMoss: false,
        hasPetals: false,
      };
    case 'volcanic_ember':
      return {
        deckBase: '#4A3B3D',
        deckAlt: '#3C2F32',
        railMain: '#383036',
        railTop: '#64545A',
        railTrim: '#FF8A38',
        stoneMain: '#413942',
        stoneLight: '#6A5E6A',
        stoneDark: '#231D25',
        lanternGlow: '#FF9F3B',
        rivetColor: '#9C5C38',
        isStoneDeck: true,
        isAlloy: false,
        hasSnow: false,
        hasMoss: false,
        hasPetals: false,
      };
    case 'cyber_citadel':
      return {
        deckBase: '#3A465C',
        deckAlt: '#303B4F',
        railMain: '#283244',
        railTop: '#566987',
        railTrim: pal.glowColor,
        stoneMain: '#333F54',
        stoneLight: '#627696',
        stoneDark: '#1C2433',
        lanternGlow: pal.glowColor,
        rivetColor: '#8CA7CC',
        isStoneDeck: true,
        isAlloy: true,
        hasSnow: false,
        hasMoss: false,
        hasPetals: false,
      };
    case 'desert_oasis':
      return {
        deckBase: '#C9A46D',
        deckAlt: '#BA945E',
        railMain: '#B98C52',
        railTop: '#E5C58E',
        railTrim: '#5CC9C2',
        stoneMain: '#C7A06A',
        stoneLight: '#E8CB9B',
        stoneDark: '#87663D',
        lanternGlow: '#FFE299',
        rivetColor: '#916B3A',
        isStoneDeck: true,
        isAlloy: false,
        hasSnow: false,
        hasMoss: false,
        hasPetals: false,
      };
    case 'haunted_ruins':
      return {
        deckBase: '#5B616E',
        deckAlt: '#4D5360',
        railMain: '#454B59',
        railTop: '#788090',
        railTrim: '#7CD9BE',
        stoneMain: '#545B69',
        stoneLight: '#8790A1',
        stoneDark: '#303540',
        lanternGlow: '#82F2C8',
        rivetColor: '#2B2F3A',
        isStoneDeck: true,
        isAlloy: false,
        hasSnow: false,
        hasMoss: true,
        hasPetals: false,
      };
    case 'cosmic_crystal':
    case 'sky_floating':
      return {
        deckBase: shade(pal.stoneLight, -0.06),
        deckAlt: shade(pal.stoneLight, -0.14),
        railMain: shade(pal.stoneColor, 0.06),
        railTop: '#F3F4FA',
        railTrim: pal.glowColor,
        stoneMain: pal.stoneColor,
        stoneLight: '#ECEEF8',
        stoneDark: shade(pal.stoneColor, -0.3),
        lanternGlow: pal.glowColor,
        rivetColor: shade(pal.glowColor, -0.25),
        isStoneDeck: true,
        isAlloy: false,
        hasSnow: false,
        hasMoss: false,
        hasPetals: false,
      };
    default:
      return {
        deckBase: pal.bridgeColor,
        deckAlt: shade(pal.bridgeColor, -0.12),
        railMain: shade(pal.bridgeColor, 0.1),
        railTop: shade(pal.bridgeColor, 0.28),
        railTrim: shade(pal.bridgeColor, 0.42),
        stoneMain: pal.stoneColor,
        stoneLight: pal.stoneLight,
        stoneDark: shade(pal.stoneColor, -0.28),
        lanternGlow: pal.glowColor,
        rivetColor: '#2C3140',
        isStoneDeck: false,
        isAlloy: false,
        hasSnow: false,
        hasMoss: true,
        hasPetals: false,
      };
  }
}

function drawBridge(ctx: CanvasRenderingContext2D, b: BridgeDef, map: ArenaMapDefinition) {
  const th = getBridgeTheme(map);
  const L = b.halfLen * 2;
  const W = b.halfWidth * 2;
  const isWaterLike = map.waterKind === 'water' || map.waterKind === 'acid';

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;

  // 1. Cutwater river piers protruding beyond the bridge deck (visible above water)
  const pierPositions = L > 190 ? [-L * 0.24, L * 0.24] : [0];
  for (const px of pierPositions) {
    [-1, 1].forEach((side) => {
      const py = side * (W / 2 + 12);
      // Soft underwater shadow around pier base
      ctx.fillStyle = 'rgba(6, 12, 24, 0.34)';
      ctx.beginPath();
      ctx.ellipse(px + 3, py + side * 2, 16, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Static waterline foam rim cradling the pier cutwater
      if (isWaterLike) {
        ctx.fillStyle = 'rgba(232, 248, 255, 0.52)';
        ctx.beginPath();
        ctx.moveTo(px - 16, side * (W / 2 + 2));
        ctx.quadraticCurveTo(px, py + side * 16, px + 16, side * (W / 2 + 2));
        ctx.closePath();
        ctx.fill();
      }

      // Pointed cutwater pier masonry block
      ctx.fillStyle = th.stoneMain;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.moveTo(px - 12, side * (W / 2 - 2));
      ctx.lineTo(px - 11, side * (W / 2 + 10));
      ctx.quadraticCurveTo(px, side * (W / 2 + 21), px + 11, side * (W / 2 + 10));
      ctx.lineTo(px + 12, side * (W / 2 - 2));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Beveled stone capstone on pier
      ctx.fillStyle = th.stoneLight;
      ctx.beginPath();
      ctx.moveTo(px - 8.5, side * (W / 2 + 1));
      ctx.lineTo(px - 8, side * (W / 2 + 9));
      ctx.quadraticCurveTo(px, side * (W / 2 + 16.5), px + 8, side * (W / 2 + 9));
      ctx.lineTo(px + 8.5, side * (W / 2 + 1));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle masonry mortar joint on pier cap
      ctx.strokeStyle = 'rgba(24, 28, 38, 0.35)';
      ctx.beginPath();
      ctx.moveTo(px, side * (W / 2 + 2));
      ctx.lineTo(px, side * (W / 2 + 15.5));
      ctx.stroke();

      if (th.hasSnow) {
        ctx.fillStyle = 'rgba(245, 251, 255, 0.85)';
        ctx.beginPath();
        ctx.ellipse(px - 2, side * (W / 2 + 8), 5.5, 3.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (th.hasMoss) {
        ctx.fillStyle = 'rgba(84, 140, 74, 0.65)';
        ctx.beginPath();
        ctx.ellipse(px + 3, side * (W / 2 + 6), 4.2, 2.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // 2. Deep arch shadow cast onto river below
  const shadowGrad = ctx.createLinearGradient(0, -W / 2, 0, W / 2 + 18);
  shadowGrad.addColorStop(0, 'rgba(8, 12, 26, 0.28)');
  shadowGrad.addColorStop(0.55, 'rgba(6, 10, 22, 0.48)');
  shadowGrad.addColorStop(1, 'rgba(6, 10, 22, 0.14)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.roundRect(-L / 2 + 5, -W / 2 + 8, L - 4, W + 8, 8);
  ctx.fill();

  // 3. Flared stone bank abutments & masonry wing walls
  [-1, 1].forEach((dir) => {
    const outerX = dir * (L / 2 + 18);
    const innerX = dir * (L / 2 - 12);
    const flare = W / 2 + 15;
    const neck = W / 2 + 6;

    // Wing-wall drop shadow
    ctx.fillStyle = 'rgba(10, 14, 24, 0.28)';
    ctx.beginPath();
    ctx.moveTo(innerX, -neck + 3);
    ctx.lineTo(outerX + dir * 2, -flare + 3);
    ctx.lineTo(outerX + dir * 2, flare + 5);
    ctx.lineTo(innerX, neck + 5);
    ctx.closePath();
    ctx.fill();

    // Main masonry abutment slab
    ctx.fillStyle = th.stoneMain;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(innerX, -neck);
    ctx.lineTo(outerX, -flare);
    ctx.lineTo(outerX, flare);
    ctx.lineTo(innerX, neck);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Terraced stone cap blocks & mortar joints
    const blockCount = 6;
    const blockH = (flare * 2 - 6) / blockCount;
    for (let i = 0; i < blockCount; i++) {
      const by = -flare + 3 + i * blockH;
      const bw = 12;
      const bx = dir === 1 ? outerX - bw - 2 : outerX + 2;
      ctx.fillStyle = i % 2 === 0 ? th.stoneLight : shade(th.stoneMain, 0.12);
      ctx.beginPath();
      ctx.roundRect(bx, by + 1, bw, blockH - 2, 1.5);
      ctx.fill();
      ctx.stroke();
    }

    // Approach stone threshold lip
    const threshX = dir === 1 ? L / 2 - 8 : -L / 2;
    ctx.fillStyle = th.stoneLight;
    ctx.fillRect(threshX, -W / 2 + 2, 8, W - 4);
    ctx.strokeRect(threshX, -W / 2 + 2, 8, W - 4);

    // Subtle snow or moss on wing corners
    if (th.hasSnow) {
      ctx.fillStyle = 'rgba(244, 250, 255, 0.88)';
      ctx.beginPath();
      ctx.ellipse(outerX - dir * 6, -flare + 6, 7, 4, dir * 0.3, 0, Math.PI * 2);
      ctx.ellipse(outerX - dir * 6, flare - 6, 6, 3.8, -dir * 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (th.hasMoss) {
      ctx.fillStyle = 'rgba(82, 138, 70, 0.55)';
      ctx.beginPath();
      ctx.ellipse(outerX - dir * 6, -flare + 7, 6, 3.5, dir * 0.2, 0, Math.PI * 2);
      ctx.ellipse(outerX - dir * 7, flare - 6, 5.5, 3, -dir * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 4. Main arched bridge deck base with crown shading
  const deckGrad = ctx.createLinearGradient(-L / 2, 0, L / 2, 0);
  deckGrad.addColorStop(0, shade(th.deckBase, -0.2));
  deckGrad.addColorStop(0.24, th.deckBase);
  deckGrad.addColorStop(0.5, shade(th.deckBase, 0.14));
  deckGrad.addColorStop(0.76, th.deckBase);
  deckGrad.addColorStop(1, shade(th.deckBase, -0.2));

  ctx.fillStyle = deckGrad;
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.roundRect(-L / 2, -W / 2, L, W, 4);
  ctx.fill();
  ctx.stroke();

  // 5. Detailed deck surface: beveled planks OR staggered stone flagstones / alloy plates
  if (th.isStoneDeck) {
    const colW = th.isAlloy ? 26 : 22;
    const rows = Math.max(3, Math.round((W - 14) / 14));
    const rowH = (W - 14) / rows;
    for (let r = 0; r < rows; r++) {
      const y = -W / 2 + 7 + r * rowH;
      const offset = (r % 2) * (colW * 0.5);
      for (let x = -L / 2 + 4 - offset; x < L / 2 - 4; x += colW) {
        const sx = Math.max(-L / 2 + 4, x);
        const ex = Math.min(L / 2 - 4, x + colW);
        const bw = ex - sx;
        if (bw < 4) continue;
        const hash = Math.sin(sx * 0.37 + r * 7.13 + map.seed * 0.11);
        ctx.fillStyle =
          hash > 0.25
            ? 'rgba(255,255,255,0.08)'
            : hash < -0.25
              ? 'rgba(0,0,0,0.09)'
              : 'rgba(255,255,255,0.02)';
        ctx.fillRect(sx + 0.5, y + 0.5, bw - 1, rowH - 1);
        ctx.strokeStyle = 'rgba(18, 22, 32, 0.36)';
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.strokeRect(sx, y, bw, rowH);

        // Top-left stone bevel highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.moveTo(sx + 1, y + 1);
        ctx.lineTo(sx + bw - 1, y + 1);
        ctx.stroke();
      }
    }
    if (th.isAlloy) {
      // Subtle cyber center energy strip
      ctx.strokeStyle = `${th.railTrim}99`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(-L / 2 + 12, 0);
      ctx.lineTo(L / 2 - 12, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Carved center runner ribbon
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(-L / 2 + 4, -W * 0.18, L - 8, W * 0.36);
      ctx.strokeStyle = 'rgba(20,24,34,0.22)';
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.moveTo(-L / 2 + 4, -W * 0.18);
      ctx.lineTo(L / 2 - 4, -W * 0.18);
      ctx.moveTo(-L / 2 + 4, W * 0.18);
      ctx.lineTo(L / 2 - 4, W * 0.18);
      ctx.stroke();
    }
  } else {
    // Timber planks with wood grain, side stringers & iron/brass rivets
    const plankStep = 11;
    let idx = 0;
    for (let px = -L / 2 + 3; px < L / 2 - 8; px += plankStep) {
      const pw = Math.min(plankStep - 1, L / 2 - 3 - px);
      const tone = idx % 3 === 0 ? 0.08 : idx % 3 === 1 ? -0.07 : 0.01;
      ctx.fillStyle = tone >= 0 ? `rgba(255,255,255,${tone})` : `rgba(0,0,0,${-tone})`;
      ctx.fillRect(px, -W / 2 + 5, pw, W - 10);

      // Subtle wood grain line
      ctx.strokeStyle = 'rgba(40,22,12,0.16)';
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      const gy = -W * 0.28 + ((idx * 17) % Math.max(8, Math.round(W * 0.52)));
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.45, gy);
      ctx.lineTo(px + pw * 0.55, Math.min(W / 2 - 9, gy + 12));
      ctx.stroke();

      // Plank bevel seam
      ctx.strokeStyle = 'rgba(18, 14, 16, 0.44)';
      ctx.beginPath();
      ctx.moveTo(px + pw, -W / 2 + 5);
      ctx.lineTo(px + pw, W / 2 - 5);
      ctx.stroke();

      // Twin rivet heads
      ctx.fillStyle = th.rivetColor;
      ctx.beginPath();
      ctx.arc(px + pw * 0.5, -W / 2 + 12, 1.15, 0, Math.PI * 2);
      ctx.arc(px + pw * 0.5, W / 2 - 12, 1.15, 0, Math.PI * 2);
      ctx.fill();
      idx++;
    }

    // Subtle arched foot-traffic wear highlight
    ctx.fillStyle = 'rgba(255,248,230,0.09)';
    ctx.fillRect(-L / 2 + 5, -W * 0.2, L - 10, W * 0.4);
  }

  // 6. Inner shadows cast onto the deck by side parapets
  ctx.fillStyle = 'rgba(12, 16, 28, 0.22)';
  ctx.fillRect(-L / 2 + 2, -W / 2 + 5, L - 4, 5);
  ctx.fillRect(-L / 2 + 2, W / 2 - 10, L - 4, 5);

  // 7. Detailed side parapets, balusters & raised handrails
  [-1, 1].forEach((side) => {
    const curbY = side === -1 ? -W / 2 - 1 : W / 2 - 6;
    const railY = side === -1 ? -W / 2 - 7 : W / 2 - 1;

    // Lower stone/timber parapet plinth curb
    ctx.fillStyle = th.stoneMain;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.fillRect(-L / 2 - 2, curbY, L + 4, 7);
    ctx.strokeRect(-L / 2 - 2, curbY, L + 4, 7);

    // Carved curb joints
    ctx.strokeStyle = 'rgba(20,24,34,0.32)';
    for (let jx = -L / 2 + 16; jx < L / 2 - 10; jx += 22) {
      ctx.beginPath();
      ctx.moveTo(jx, curbY);
      ctx.lineTo(jx, curbY + 7);
      ctx.stroke();
    }

    // Evenly spaced vertical balusters / colonnettes along rail
    const balSpacing = 24;
    for (let bx = -L / 2 + 18; bx < L / 2 - 14; bx += balSpacing) {
      ctx.fillStyle = th.stoneDark;
      ctx.beginPath();
      ctx.arc(bx, side * (W / 2 + 2.5), 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = th.railTop;
      ctx.beginPath();
      ctx.arc(bx - 0.5, side * (W / 2 + 2.5) - 0.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Elevated molded top handrail beam
    ctx.fillStyle = th.railMain;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.roundRect(-L / 2 - 4, railY, L + 8, 8.5, 2.5);
    ctx.fill();
    ctx.stroke();

    // Specular crown highlight along top edge of handrail
    ctx.fillStyle = th.railTop;
    ctx.fillRect(-L / 2 - 2, railY + 1, L + 4, 2.4);

    // Fine biome accent trim (gold / neon / frost / ember)
    ctx.fillStyle = th.railTrim;
    ctx.fillRect(-L / 2, railY + 4.8, L, 1.3);

    // Mid-span keystone pillars aligned with river piers
    for (const px of pierPositions) {
      ctx.fillStyle = th.stoneLight;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.roundRect(px - 6.5, side * (W / 2 + 2) - 6.5, 13, 13, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = th.railTrim;
      ctx.beginPath();
      ctx.arc(px, side * (W / 2 + 2), 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });

  // 8. Corner octagonal lantern bollards with warm radial halos
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sy) => {
      const lx = sx * (L / 2 - 5);
      const ly = sy * (W / 2 + 2.5);

      // Soft ambient lantern halo spilling over deck & water
      const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 28);
      glow.addColorStop(0, `${th.lanternGlow}D8`);
      glow.addColorStop(0.45, `${th.lanternGlow}40`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 28, 0, Math.PI * 2);
      ctx.fill();

      // Octagonal stone pedestal
      ctx.fillStyle = th.stoneMain;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const r = 8.4;
        if (i === 0) ctx.moveTo(lx + Math.cos(a) * r, ly + Math.sin(a) * r);
        else ctx.lineTo(lx + Math.cos(a) * r, ly + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lit cap frame
      ctx.fillStyle = th.stoneLight;
      ctx.beginPath();
      ctx.arc(lx, ly, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Luminous lantern core
      ctx.fillStyle = th.lanternGlow;
      ctx.beginPath();
      ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Crossbar cage lines (0.5)
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.5)';
      ctx.beginPath();
      ctx.moveTo(lx - 3.6, ly);
      ctx.lineTo(lx + 3.6, ly);
      ctx.moveTo(lx, ly - 3.6);
      ctx.lineTo(lx, ly + 3.6);
      ctx.stroke();

      // Specular glint
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(lx - 1.1, ly - 1.1, 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // 9. Scattered organic micro-accents on bridge corners
  if (th.hasPetals) {
    ctx.fillStyle = '#FFD2E4';
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    const pts = [
      [-L * 0.34, -W * 0.3],
      [L * 0.14, W * 0.33],
      [L * 0.38, -W * 0.28],
    ];
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.ellipse(px, py, 2.8, 1.7, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (th.hasSnow) {
    ctx.fillStyle = 'rgba(246, 251, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-L * 0.3, -W / 2 - 2.5, 11, 2.6, 0, 0, Math.PI * 2);
    ctx.ellipse(L * 0.28, W / 2 + 2.5, 12, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBush(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  map: ArenaMapDefinition,
  seed: number
) {
  const rng = mulberry32(Math.floor(seed));
  const pal = map.palette;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;
  drawShadow(ctx, 2, 3, r * 1.04, r * 0.84, 0.22);

  // Shaded outer base lobes
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 + rng() * 0.35;
    ctx.fillStyle = shade(pal.foliageMain, i < 2 ? -0.18 : -0.04);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.32, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Sunlit crown puff
  ctx.fillStyle = pal.foliageAlt;
  ctx.beginPath();
  ctx.arc(-r * 0.16, -r * 0.18, r * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tiny blooming flowers or glowing berries
  if (map.biome !== 'cyber_citadel' && rng() > 0.2) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle =
        map.biome === 'sakura_sanctuary'
          ? i % 2 === 0
            ? '#FFF0F6'
            : '#FF85A1'
          : map.biome === 'frost_glacier'
            ? '#E0F2FE'
            : pal.glowColor;
      ctx.beginPath();
      ctx.arc((rng() - 0.5) * r * 1.2, (rng() - 0.5) * r * 0.9, 2.2 + rng() * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawGroundDetail(ctx: CanvasRenderingContext2D, d: GroundDetail, map: ArenaMapDefinition) {
  const pal = map.palette;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.angle);

  if (d.kind === 'tuft') {
    ctx.strokeStyle = shade(pal.foliageMain, -0.22);
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.fillStyle = pal.foliageMain;
    [-0.38, 0, 0.38].forEach((tilt, idx) => {
      ctx.save();
      ctx.rotate(tilt);
      const bh = d.r * (idx === 1 ? 1.85 : 1.45);
      ctx.beginPath();
      ctx.moveTo(-1.3, 0);
      ctx.quadraticCurveTo(-0.9, -bh * 0.65, 0, -bh);
      ctx.quadraticCurveTo(0.9, -bh * 0.65, 1.3, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  } else if (d.kind === 'flower') {
    const pColor =
      map.biome === 'sakura_sanctuary'
        ? '#FFD6E7'
        : map.biome === 'frost_glacier'
          ? '#BAE6FD'
          : map.biome === 'volcanic_ember'
            ? '#FF9F40'
            : pal.glowColor;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.fillStyle = pColor;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 3.0, Math.sin(a) * 3.0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (d.kind === 'fern') {
    ctx.fillStyle = shade(pal.foliageMain, 0.08);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(d.r * 0.65, -d.r * 0.45, d.r * 1.45, 0);
      ctx.quadraticCurveTo(d.r * 0.65, d.r * 0.45, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = pal.foliageAlt;
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'clover') {
    ctx.fillStyle = shade(pal.foliageAlt, -0.05);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 2.5, Math.sin(a) * 2.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (d.kind === 'stepping_stone') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(1.2, 1.6, d.r * 1.45, d.r * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(pal.stoneLight, -0.06);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.ellipse(0, 0, d.r * 1.4, d.r * 1.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.beginPath();
    ctx.ellipse(-d.r * 0.35, -d.r * 0.28, d.r * 0.65, d.r * 0.38, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'pebble' || d.kind === 'cobble') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(1, 1.2, d.r * 0.96, d.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.kind === 'cobble' ? pal.stoneLight : pal.stoneColor;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.ellipse(0, 0, d.r * 0.92, d.r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.beginPath();
    ctx.ellipse(-d.r * 0.25, -d.r * 0.18, d.r * 0.4, d.r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'petal') {
    ctx.fillStyle = map.biome === 'sakura_sanctuary' ? '#FFB3C6' : pal.foliageAlt;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, d.r * 0.95, d.r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (d.kind === 'mushroom_mini') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(1, 1.5, d.r * 0.76, d.r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.foliageMain;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.arc(0, 0, d.r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF0';
    ctx.beginPath();
    ctx.arc(-1.2, -1.2, 1.5, 0, Math.PI * 2);
    ctx.arc(1.8, 1.0, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'moss') {
    ctx.fillStyle = `${pal.foliageMain}48`;
    ctx.beginPath();
    ctx.ellipse(0, 0, d.r * 1.7, d.r * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `${pal.foliageAlt}38`;
    ctx.beginPath();
    ctx.ellipse(-d.r * 0.3, -d.r * 0.2, d.r * 0.85, d.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = map.biome === 'volcanic_ember' ? '#FF6B00AA' : 'rgba(0,0,0,0.28)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(-d.r * 1.1, 0);
    ctx.lineTo(0, d.r * 0.55);
    ctx.lineTo(d.r * 1.2, -d.r * 0.35);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBrazier(ctx: CanvasRenderingContext2D, c: CircleObstacle, map: ArenaMapDefinition) {
  const pal = map.palette;
  ctx.save();
  ctx.translate(c.x, c.y);

  // Warm double illumination pool on ground
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 62);
  g.addColorStop(0, `${pal.glowColor}B0`);
  g.addColorStop(0.5, `${pal.glowColor}44`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();

  drawShadow(ctx, 2, 3, c.drawR * 1.1, c.drawR * 0.96, 0.32);

  // Iron fire bowl pedestal
  ctx.fillStyle = '#33394D';
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.arc(0, 0, c.drawR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner brass rim
  ctx.strokeStyle = '#D4A373';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.arc(0, 0, c.drawR * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  // Glowing ember core
  ctx.fillStyle = pal.glowColor;
  ctx.beginPath();
  ctx.arc(0, 0, c.drawR * 0.62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFDF0';
  ctx.beginPath();
  ctx.arc(-1.8, -1.8, c.drawR * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStump(ctx: CanvasRenderingContext2D, c: CircleObstacle, map: ArenaMapDefinition) {
  const pal = map.palette;
  const r = c.drawR;
  ctx.save();
  ctx.translate(c.x, c.y);
  drawShadow(ctx, 2, 3, r * 1.15, r * 0.92, 0.25);

  // Outer bark rim
  ctx.fillStyle = shade(pal.trunkColor, -0.2);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    const rr = r * (i % 2 === 0 ? 1.05 : 0.92);
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner cut heartwood
  ctx.fillStyle = shade(pal.trunkColor, 0.34);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Concentric growth rings (0.5 outline)
  ctx.strokeStyle = 'rgba(60,36,18,0.38)';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  [0.5, 0.28].forEach((f) => {
    ctx.beginPath();
    ctx.arc(0, 0, r * f, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Little moss patch on one side
  ctx.fillStyle = `${pal.foliageAlt}CC`;
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.ellipse(-r * 0.55, -r * 0.35, r * 0.35, r * 0.24, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPrecomputedRoad(
  ctx: CanvasRenderingContext2D,
  road: RoadDef,
  pal: ArenaMapDefinition['palette']
) {
  const { pts, stones } = road;
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft outer grass/dirt shoulder
  ctx.strokeStyle = shade(pal.pathColor, -0.26);
  ctx.lineWidth = 84;
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Core packed road bed
  ctx.strokeStyle = pal.pathColor;
  ctx.lineWidth = 62;
  ctx.globalAlpha = 0.8;
  ctx.stroke();

  // Sunlit center lane
  ctx.strokeStyle = shade(pal.pathColor, 0.16);
  ctx.lineWidth = 30;
  ctx.globalAlpha = 0.44;
  ctx.stroke();

  // Crisp cobblestone flagstones with 0.5 outline
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  for (const s of stones) {
    ctx.fillStyle = s.light ? shade(pal.stoneLight, 0.06) : shade(pal.pathColor, -0.14);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx, s.ry, s.rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function intersectsRect(
  x: number,
  y: number,
  pad: number,
  rx0: number,
  ry0: number,
  rx1: number,
  ry1: number
): boolean {
  return x + pad >= rx0 && x - pad <= rx1 && y + pad >= ry0 && y - pad <= ry1;
}

/**
 * Renders any rectangular region of the massive 9000x6000 world seamlessly.
 * Used by both lazy 512x512 LRU chunk caching and overview thumbnail generation.
 */
function renderMapRegion(
  ctx: CanvasRenderingContext2D,
  world: MapWorldData,
  rx0: number,
  ry0: number,
  rw: number,
  rh: number,
  isOverview = false
) {
  const { map, w, h, river, bridges, lakes, houses, circles, boxes, details, bushes } = world;
  const pal = map.palette;
  const rx1 = rx0 + rw;
  const ry1 = ry0 + rh;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. RICH MULTI-STOP RADIAL GRADIENT TERRAIN (world-space coords => zero chunk seams!)
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.46, w * 0.05, w * 0.5, h * 0.5, w * 0.68);
  bg.addColorStop(0, shade(pal.groundBase, 0.14));
  bg.addColorStop(0.55, pal.groundBase);
  bg.addColorStop(1, pal.groundEdge);
  ctx.fillStyle = bg;
  ctx.fillRect(rx0 - 2, ry0 - 2, rw + 4, rh + 4);

  // Subtle topographic elevated terrace contours (0.5 outline)
  for (const t of world.terraces) {
    if (!intersectsRect(t.x, t.y, Math.max(t.rx, t.ry) + 12, rx0, ry0, rx1, ry1)) continue;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rot);
    ctx.fillStyle = t.variant === 0 ? `${shade(pal.groundAlt, -0.06)}48` : `${shade(pal.groundBase, 0.14)}32`;
    ctx.beginPath();
    ctx.ellipse(0, 0, t.rx, t.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.stroke();
    ctx.restore();
  }

  // Soft organic meadow / loam patches
  for (const p of world.patches) {
    if (!intersectsRect(p.x, p.y, Math.max(p.rx, p.ry) + 8, rx0, ry0, rx1, ry1)) continue;
    ctx.fillStyle =
      p.variant === 0
        ? `${pal.groundAlt}66`
        : p.variant === 1
          ? `${shade(pal.groundBase, 0.12)}2A`
          : `${shade(pal.groundEdge, -0.06)}22`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. BIOME-SPECIFIC SURFACE TEXTURE ARTISTRY (all fine detail lines = 0.5)
  if (map.biome === 'desert_oasis') {
    ctx.strokeStyle = 'rgba(255,244,210,0.3)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    const startY = Math.max(80, Math.floor((ry0 - 30) / 96) * 96 + 80);
    const endY = Math.min(h, ry1 + 30);
    const startX = Math.max(0, Math.floor((rx0 - 60) / 60) * 60);
    const endX = Math.min(w, rx1 + 60);
    for (let y = startY; y < endY; y += 96) {
      ctx.beginPath();
      for (let x = startX; x <= endX; x += 60) {
        const wy = y + Math.sin(x * 0.008 + y * 0.02) * 18;
        if (x === startX) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  } else if (map.biome === 'frost_glacier') {
    ctx.strokeStyle = 'rgba(186,230,253,0.48)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    for (const sd of world.snowDrifts) {
      if (!intersectsRect(sd.x, sd.y, sd.r + 6, rx0, ry0, rx1, ry1)) continue;
      ctx.beginPath();
      ctx.arc(sd.x, sd.y, sd.r, 0.2, Math.PI * 0.85);
      ctx.stroke();
    }
  } else if (map.biome === 'volcanic_ember') {
    for (const fis of world.fissures) {
      const f0 = fis.pts[0];
      if (!intersectsRect(f0.x, f0.y, 680, rx0, ry0, rx1, ry1)) continue;
      ctx.strokeStyle = 'rgba(255,107,0,0.34)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      fis.pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,230,102,0.58)';
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.stroke();
    }
  } else if (map.biome === 'cyber_citadel') {
    ctx.strokeStyle = `${pal.glowColor}2E`;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    const gx0 = Math.max(0, Math.floor(rx0 / 72) * 72);
    const gy0 = Math.max(0, Math.floor(ry0 / 72) * 72);
    for (let gx = gx0; gx <= rx1; gx += 72) {
      ctx.beginPath();
      ctx.moveTo(gx, ry0);
      ctx.lineTo(gx, ry1);
      ctx.stroke();
    }
    for (let gy = gy0; gy <= ry1; gy += 72) {
      ctx.beginPath();
      ctx.moveTo(rx0, gy);
      ctx.lineTo(rx1, gy);
      ctx.stroke();
    }
    for (const cn of world.circuitNodes) {
      if (!intersectsRect(cn.x, cn.y, 8, rx0, ry0, rx1, ry1)) continue;
      ctx.fillStyle = `${pal.glowColor}70`;
      ctx.beginPath();
      ctx.arc(cn.x, cn.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (map.biome === 'sakura_sanctuary') {
    for (const pc of world.petalCarpets) {
      if (!intersectsRect(pc.x, pc.y, Math.max(pc.rx, pc.ry) + 8, rx0, ry0, rx1, ry1)) continue;
      ctx.fillStyle = pc.variant === 0 ? 'rgba(255,192,212,0.28)' : 'rgba(255,214,231,0.22)';
      ctx.beginPath();
      ctx.ellipse(pc.x, pc.y, pc.rx, pc.ry, pc.rot, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (
    map.layout === 'citadel_courtyard' ||
    map.layout === 'fortress_plaza' ||
    map.layout === 'twin_towers'
  ) {
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    const gx0 = Math.max(0, Math.floor(rx0 / 72) * 72);
    const gy0 = Math.max(0, Math.floor(ry0 / 72) * 72);
    for (let gx = gx0; gx <= rx1; gx += 72) {
      ctx.beginPath();
      ctx.moveTo(gx, ry0);
      ctx.lineTo(gx, ry1);
      ctx.stroke();
    }
    for (let gy = gy0; gy <= ry1; gy += 72) {
      ctx.beginPath();
      ctx.moveTo(rx0, gy);
      ctx.lineTo(rx1, gy);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    const gx0 = Math.max(0, Math.floor(rx0 / 96) * 96);
    const gy0 = Math.max(0, Math.floor(ry0 / 96) * 96);
    for (let gx = gx0; gx < rx1; gx += 96) {
      for (let gy = gy0; gy < ry1; gy += 96) {
        if ((gx / 96 + gy / 96) % 2 === 0) ctx.fillRect(gx, gy, 96, 96);
      }
    }
  }

  // Per-chunk deterministic micro-speckle texture (zero seams & zero memory!)
  if (!isOverview) {
    const sMinCx = Math.max(0, Math.floor(rx0 / CHUNK_SIZE));
    const sMaxCx = Math.min(Math.floor(w / CHUNK_SIZE), Math.floor(rx1 / CHUNK_SIZE));
    const sMinCy = Math.max(0, Math.floor(ry0 / CHUNK_SIZE));
    const sMaxCy = Math.min(Math.floor(h / CHUNK_SIZE), Math.floor(ry1 / CHUNK_SIZE));
    for (let cy = sMinCy; cy <= sMaxCy; cy++) {
      for (let cx = sMinCx; cx <= sMaxCx; cx++) {
        const sRng = mulberry32(map.seed + cx * 73856093 + cy * 19349663);
        const bx = cx * CHUNK_SIZE;
        const by = cy * CHUNK_SIZE;
        for (let i = 0; i < 42; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.075)' : 'rgba(15,20,32,0.08)';
          ctx.beginPath();
          ctx.arc(bx + sRng() * CHUNK_SIZE, by + sRng() * CHUNK_SIZE, 1.1 + sRng() * 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // 3. WINDING ORGANIC COBBLESTONE ROADS (precomputed)
  for (const road of world.roads) {
    drawPrecomputedRoad(ctx, road, pal);
  }

  // 4. GRAND CENTRAL SANCTUARY PLAZA
  if (intersectsRect(w / 2, h / 2, 220, rx0, ry0, rx1, ry1)) {
    ctx.save();
    ctx.translate(w / 2, h / 2);

    ctx.fillStyle = shade(pal.stoneColor, -0.22);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.arc(0, 0, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 16; i++) {
      const a0 = (i * Math.PI * 2) / 16;
      const a1 = a0 + Math.PI / 8;
      ctx.fillStyle = i % 2 === 0 ? shade(pal.stoneLight, -0.08) : pal.stoneColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 198, a0, a1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.24)';
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.stroke();
    }

    ctx.fillStyle = shade(pal.groundBase, 0.04);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.arc(0, 0, 140, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 8-point compass rose inlay with crisp 0.5 outline
    ctx.fillStyle = `${pal.glowColor}44`;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const rr = i % 2 === 0 ? 122 : 50;
      const a = (i * Math.PI) / 8;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fine concentric rune rings (strict 0.5 lineWidth)
    ctx.strokeStyle = `${pal.glowColor}BB`;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.arc(0, 0, 158, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Spatial query helper for fast chunk rendering
  const queryIndices = (buckets: number[][], pad: number): number[] => {
    const g = world.grid;
    const minCx = Math.max(0, Math.floor((rx0 - pad) / g.cellSize));
    const maxCx = Math.min(g.cols - 1, Math.floor((rx1 + pad) / g.cellSize));
    const minCy = Math.max(0, Math.floor((ry0 - pad) / g.cellSize));
    const maxCy = Math.min(g.rows - 1, Math.floor((ry1 + pad) / g.cellSize));
    const seen = new Set<number>();
    const out: number[] = [];
    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOff = cy * g.cols;
      for (let cx = minCx; cx <= maxCx; cx++) {
        const list = buckets[rowOff + cx];
        for (let i = 0; i < list.length; i++) {
          const idx = list[i];
          if (!seen.has(idx)) {
            seen.add(idx);
            out.push(idx);
          }
        }
      }
    }
    return out;
  };

  // 5. FINE GROUND MICRO-DETAILS
  if (!isOverview) {
    const dIdx = queryIndices(world.grid.details, 24);
    for (const idx of dIdx) {
      drawGroundDetail(ctx, details[idx], map);
    }
  }

  // 6. RICH DOUBLE-BANK RIVERS & LAKES
  if (river) {
    const strokePts = (lw: number, col: string) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      river.pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    };
    strokePts(river.width * 2 + 48, `${shade(pal.foliageMain, -0.2)}55`);
    strokePts(river.width * 2 + 30, shade(pal.pathColor, -0.08));
    strokePts(river.width * 2 + 12, pal.waterRim);
    strokePts(river.width * 2, pal.waterColor);
    strokePts(river.width * 1.24, pal.waterDeep);
    ctx.save();
    ctx.globalAlpha = 0.22;
    strokePts(river.width * 0.62, map.waterKind === 'lava' ? '#FF9D2E' : '#FFFFFF');
    ctx.globalAlpha = 0.14;
    strokePts(river.width * 0.28, map.waterKind === 'lava' ? '#FFE066' : '#FFFFFF');
    ctx.restore();

    if (!isOverview) {
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      for (let i = 1; i < river.pts.length - 1; i++) {
        const p = river.pts[i];
        const side = i % 2 === 0 ? 1 : -1;
        const rx = river.vertical ? p.x + side * (river.width + 18) : p.x;
        const ry = river.vertical ? p.y : p.y + side * (river.width + 18);
        if (!intersectsRect(rx, ry, 28, rx0, ry0, rx1, ry1)) continue;
        const rRng = mulberry32(map.seed + i * 97);
        ctx.fillStyle = shade(pal.foliageMain, -0.14);
        ctx.beginPath();
        ctx.arc(rx, ry, 6 + rRng() * 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.stoneLight;
        ctx.beginPath();
        ctx.ellipse(rx + side * 9, ry + 5, 6.5, 4.2, rRng(), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  for (const lk of lakes) {
    if (!intersectsRect(lk.x, lk.y, Math.max(lk.rx, lk.ry) + 40, rx0, ry0, rx1, ry1)) continue;
    const lkRng = mulberry32(lk.seed);
    ctx.save();
    ctx.translate(lk.x, lk.y);
    ctx.rotate(lk.rot);

    ctx.fillStyle = `${shade(pal.foliageMain, -0.22)}50`;
    ctx.beginPath();
    ctx.ellipse(0, 0, lk.rx + 30, lk.ry + 30, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = shade(pal.pathColor, -0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, lk.rx + 16, lk.ry + 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.waterRim;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.ellipse(0, 0, lk.rx + 6, lk.ry + 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.waterColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, lk.rx, lk.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.waterDeep;
    ctx.beginPath();
    ctx.ellipse(0, 0, lk.rx * 0.72, lk.ry * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular sunlit sheen arcs (0.5 lineWidth)
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.ellipse(-lk.rx * 0.12, -lk.ry * 0.12, lk.rx * 0.56, lk.ry * 0.5, 0, -2.4, -0.6);
    ctx.stroke();

    if (map.waterKind === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.moveTo(-lk.rx * 0.6, -24);
      ctx.lineTo(-10, 22);
      ctx.lineTo(lk.rx * 0.54, -26);
      ctx.moveTo(-10, 22);
      ctx.lineTo(lk.rx * 0.2, lk.ry * 0.55);
      ctx.stroke();
    } else if (map.waterKind === 'lava') {
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#FFE066' : '#FF7B00';
        ctx.beginPath();
        ctx.arc((lkRng() - 0.5) * lk.rx * 1.15, (lkRng() - 0.5) * lk.ry * 1.05, 6 + lkRng() * 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2B2429';
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.ellipse(lk.rx * 0.18, -lk.ry * 0.1, 32, 20, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (map.waterKind === 'water' || map.waterKind === 'acid') {
      for (let i = 0; i < 20; i++) {
        const px = (lkRng() - 0.5) * lk.rx * 1.25;
        const py = (lkRng() - 0.5) * lk.ry * 1.15;
        const pr = 11 + lkRng() * 7;
        ctx.fillStyle = map.biome === 'sakura_sanctuary' ? '#57B86E' : pal.foliageAlt;
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0.35, Math.PI * 2 - 0.35);
        ctx.lineTo(px, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (i % 2 === 0) {
          ctx.fillStyle = map.biome === 'sakura_sanctuary' ? '#FFD6E7' : '#FFF3B0';
          ctx.beginPath();
          ctx.arc(px + 1, py - 1, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(px, py - 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // 7. WALKABLE BRIDGES
  for (const br of bridges) {
    if (!intersectsRect(br.x, br.y, Math.max(br.halfLen, br.halfWidth) + 28, rx0, ry0, rx1, ry1)) continue;
    drawBridge(ctx, br, map);
  }

  // 8. LOW BUSHES & FLOWER SHRUBS
  if (!isOverview) {
    const bIdx = queryIndices(world.grid.bushes, 36);
    for (const idx of bIdx) {
      const b = bushes[idx];
      drawBush(ctx, b.x, b.y, b.r, map, b.seed);
    }
  }

  // 9. RUINED HOUSES
  const hIdx = queryIndices(world.grid.houses, 160);
  for (const idx of hIdx) {
    drawRuinedHouse(ctx, houses[idx], map);
  }

  // 10. SOLID CRATES
  const boxIdx = queryIndices(world.grid.boxes, 32);
  for (const idx of boxIdx) {
    const box = boxes[idx];
    if (box.kind === 'crate') drawCrate(ctx, box, map);
  }

  // 11. SOLID CIRCLES (Rocks, Stumps, Barrels, Crystals, Braziers, Towers, then tall Trees)
  const cIdx = isOverview
    ? Array.from({ length: circles.length }, (_, i) => i)
    : queryIndices(world.grid.circles, 120);

  for (const idx of cIdx) {
    const c = circles[idx];
    if (c.kind === 'rock') drawRock(ctx, c, map);
    else if (c.kind === 'stump') drawStump(ctx, c, map);
    else if (c.kind === 'barrel' && !isOverview) drawBarrel(ctx, c, map);
    else if (c.kind === 'brazier' && !isOverview) drawBrazier(ctx, c, map);
    else if (c.kind === 'tower') drawRuinedTower(ctx, c, map);
    else if (c.kind === 'crystal' && !isOverview) {
      ctx.save();
      ctx.translate(c.x, c.y);
      drawShadow(ctx, 2, 3, c.drawR * 1.0, c.drawR * 0.88, 0.28);
      drawCrystalCluster(ctx, c.drawR, map, mulberry32(Math.floor(c.seed)));
      ctx.restore();
    }
  }
  for (const idx of cIdx) {
    const c = circles[idx];
    if (c.kind === 'tree') drawTree(ctx, c, map);
  }

  // 12. BEVELED WORLD PERIMETER WALL & CORNER BASTIONS
  if (rx0 <= 60 || ry0 <= 60 || rx1 >= w - 60 || ry1 >= h - 60) {
    ctx.strokeStyle = shade(pal.borderColor, -0.28);
    ctx.lineWidth = 44;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.strokeStyle = pal.borderColor;
    ctx.lineWidth = 30;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.strokeRect(34, 34, w - 68, h - 68);

    const bastions: [number, number][] = [
      [34, 34],
      [w - 34, 34],
      [34, h - 34],
      [w - 34, h - 34],
    ];
    for (const [cx, cy] of bastions) {
      if (!intersectsRect(cx, cy, 42, rx0, ry0, rx1, ry1)) continue;
      ctx.fillStyle = pal.stoneColor;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.stoneLight;
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 4, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** Renders the complete massive 9000x6000 richly illustrated fantasy map (use isOverview=true for fast thumbnails) */
export function renderArenaMapStatic(
  ctx: CanvasRenderingContext2D,
  world: MapWorldData,
  isOverview = false
) {
  renderMapRegion(ctx, world, 0, 0, world.w, world.h, isOverview);
}

// ---------- WEATHER ENGINE (preserved & enhanced) ----------
export type WeatherIntensity = 'off' | 'gentle' | 'normal' | 'intense';

export interface WeatherOverlayOptions {
  intensity?: WeatherIntensity;
  overrideKind?: MapWeatherKind | 'auto';
}

export const WEATHER_PRESETS: { id: MapWeatherKind | 'auto'; labelFa: string }[] = [
  { id: 'auto', labelFa: 'خودکار (متناسب با زمین)' },
  { id: 'magic_rain', labelFa: 'بارش ذرات جادویی' },
  { id: 'mist', labelFa: 'مه فانتزی' },
  { id: 'leaves', labelFa: 'برگ‌های معلق' },
  { id: 'petals', labelFa: 'باران شکوفه' },
  { id: 'fireflies', labelFa: 'کرم‌های شب‌تاب' },
  { id: 'snow', labelFa: 'بارش برف بلورین' },
  { id: 'embers', labelFa: 'اخگر و خاکستر' },
  { id: 'spores', labelFa: 'هاگ‌های نورانی' },
  { id: 'sparks', labelFa: 'باران نئونی و جرقه' },
  { id: 'sand', labelFa: 'طوفان شن طلایی' },
  { id: 'clouds', labelFa: 'ابرهای گذرا' },
  { id: 'stars', labelFa: 'بارش شهاب و ستاره' },
];

function drawLeafShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  scaleX: number,
  color: string,
  veinColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scaleX, 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.quadraticCurveTo(0, -size * 0.65, -size, 0);
  ctx.quadraticCurveTo(0, size * 0.65, size, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = veinColor;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-size * 0.85, 0);
  ctx.lineTo(size * 0.85, 0);
  ctx.stroke();
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.28;
    const a = (i * Math.PI) / 4;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSnowCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    ctx.beginPath();
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSunbeams(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowSec: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(nowSec * 0.45 + i * 2.1) * 32;
    const bx = w * (0.14 + i * 0.34) + sway;
    const bw = 64 + (i % 2) * 26;
    const grad = ctx.createLinearGradient(bx, 0, bx + 110, h);
    grad.addColorStop(0, `${color}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`);
    grad.addColorStop(0.55, `${color}${Math.round(alpha * 0.45 * 255).toString(16).padStart(2, '0')}`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.4, 0);
    ctx.lineTo(bx + bw * 0.6, 0);
    ctx.lineTo(bx + 150 + bw * 0.8, h);
    ctx.lineTo(bx + 80 - bw * 0.3, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawAuroraRibbons(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowSec: number,
  colA: string,
  colB: string
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 2; band++) {
    const yBase = h * (0.18 + band * 0.22);
    const grad = ctx.createLinearGradient(0, yBase - 40, w, yBase + 40);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.3, band === 0 ? `${colA}1E` : `${colB}1C`);
    grad.addColorStop(0.7, band === 0 ? `${colB}1A` : `${colA}1A`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, yBase);
    for (let x = 0; x <= w; x += 60) {
      const wave = Math.sin(x * 0.008 + nowSec * (0.6 + band * 0.25) + band) * 28;
      ctx.lineTo(x, yBase + wave - 28);
    }
    for (let x = w; x >= 0; x -= 60) {
      const wave = Math.sin(x * 0.008 + nowSec * (0.6 + band * 0.25) + band) * 28;
      ctx.lineTo(x, yBase + wave + 34);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawMapAnimatedOverlay(
  ctx: CanvasRenderingContext2D,
  map: ArenaMapDefinition,
  w: number,
  h: number,
  nowSec: number,
  options?: WeatherOverlayOptions
) {
  const intensity = options?.intensity ?? 'normal';
  if (intensity === 'off') return;
  const mult = intensity === 'gentle' ? 0.55 : intensity === 'intense' ? 1.55 : 1.0;
  const kind: MapWeatherKind =
    options?.overrideKind && options.overrideKind !== 'auto'
      ? options.overrideKind
      : map.weather;
  const pal = map.palette;
  const seedBase = map.seed * 0.001;

  ctx.save();
  if (kind === 'fireflies' || kind === 'leaves' || kind === 'petals') {
    drawSunbeams(ctx, w, h, nowSec, kind === 'petals' ? '#FFE4EE' : '#FFF7C2', 0.09 * Math.min(1.2, mult));
  } else if (kind === 'snow' || kind === 'stars') {
    drawAuroraRibbons(ctx, w, h, nowSec, kind === 'snow' ? '#7CE7FF' : '#C084FC', kind === 'snow' ? '#A7F3D0' : '#38BDF8');
  } else if (kind === 'embers') {
    const heat = 0.09 + 0.04 * Math.sin(nowSec * 2.2);
    const rim = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, w * 0.65);
    rim.addColorStop(0, 'rgba(0,0,0,0)');
    rim.addColorStop(1, `rgba(255, 94, 26, ${(heat * mult).toFixed(3)})`);
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, w, h);
  } else if (kind === 'mist' || kind === 'spores') {
    const fogGrad = ctx.createLinearGradient(0, h * 0.55, 0, h);
    fogGrad.addColorStop(0, 'rgba(0,0,0,0)');
    fogGrad.addColorStop(
      1,
      kind === 'mist'
        ? `rgba(182, 232, 208, ${(0.12 * mult).toFixed(3)})`
        : `rgba(196, 255, 160, ${(0.1 * mult).toFixed(3)})`
    );
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);
  }

  const count = Math.round(
    (kind === 'snow' || kind === 'petals' || kind === 'magic_rain' || kind === 'stars'
      ? 28
      : kind === 'sparks'
        ? 24
        : kind === 'leaves' || kind === 'fireflies' || kind === 'embers' || kind === 'spores'
          ? 20
          : 14) * mult
  );

  for (let i = 0; i < count; i++) {
    const seed = seedBase + i * 19.37;
    const pulse = 0.5 + 0.5 * Math.sin(nowSec * (2.6 + (i % 3) * 0.8) + seed);
    if (kind === 'magic_rain') {
      const speed = 135 + (i % 5) * 28;
      const x = ((seed * 97 + nowSec * -22) % (w + 60) + (w + 60)) % (w + 60) - 30;
      const cycle = ((seed * 61 + nowSec * speed) % (h + 40) + (h + 40)) % (h + 40) - 20;
      ctx.strokeStyle = i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? pal.glowColor : pal.waterRim;
      ctx.globalAlpha = 0.45 + pulse * 0.35;
      ctx.lineWidth = i % 4 === 0 ? 1.9 : 1.3;
      ctx.beginPath();
      ctx.moveTo(x, cycle);
      ctx.lineTo(x + 4, cycle - (14 + (i % 4) * 5));
      ctx.stroke();
      drawFourPointStar(ctx, x, cycle, 2.6 + pulse * 1.4, '#FFFFFF', 0.35 + pulse * 0.4);
    } else if (kind === 'leaves') {
      const x = ((seed * 103 + nowSec * (28 + (i % 4) * 7) + Math.sin(nowSec * 1.6 + i) * 26) % (w + 60) + (w + 60)) % (w + 60) - 30;
      const y = ((seed * 67 + nowSec * (16 + (i % 3) * 6)) % (h + 40) + (h + 40)) % (h + 40) - 20;
      const tumble = 0.45 + 0.55 * Math.abs(Math.sin(nowSec * 2.2 + i));
      ctx.globalAlpha = 0.82;
      drawLeafShape(ctx, x, y, 5.5 + (i % 3) * 1.6, nowSec * 1.3 + i, tumble, i % 3 === 0 ? pal.foliageAlt : i % 3 === 1 ? pal.foliageMain : '#FFE066', 'rgba(30,30,30,0.28)');
    } else if (kind === 'petals') {
      const x = ((seed * 97 + nowSec * (26 + (i % 5) * 6) + Math.sin(nowSec * 1.5 + i) * 24) % (w + 40) + (w + 40)) % (w + 40) - 20;
      const y = ((seed * 53 + nowSec * (28 + (i % 4) * 7)) % (h + 40) + (h + 40)) % (h + 40) - 20;
      const tumble = 0.45 + 0.55 * Math.abs(Math.cos(nowSec * 2.4 + i));
      ctx.globalAlpha = 0.85;
      drawLeafShape(ctx, x, y, 4.6 + (i % 2) * 1.5, nowSec * 1.6 + i, tumble, i % 3 === 0 ? '#FFF0F6' : i % 3 === 1 ? '#FFB3C6' : '#F472B6', 'rgba(255,255,255,0.45)');
    } else if (kind === 'snow') {
      const x = ((seed * 97 + nowSec * (12 + (i % 4) * 4) + Math.sin(nowSec + i) * 20) % w + w) % w;
      const y = ((seed * 53 + nowSec * (22 + (i % 4) * 9)) % h + h) % h;
      if (i % 3 === 0) drawSnowCrystal(ctx, x, y, 4.2 + (i % 2) * 1.5, nowSec * 0.9 + i, 0.78);
      else {
        ctx.globalAlpha = 0.45 + (i % 3) * 0.16;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x, y, 1.8 + (i % 3) * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'fireflies') {
      const x = ((seed * 83 + Math.sin(nowSec * 0.85 + i) * 34) % w + w) % w;
      const y = ((seed * 67 + Math.cos(nowSec * 0.72 + i * 1.3) * 26) % h + h) % h;
      const halo = ctx.createRadialGradient(x, y, 0.5, x, y, 11);
      halo.addColorStop(0, '#FFFDF0');
      halo.addColorStop(0.35, `${pal.glowColor}CC`);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.25 + pulse * 0.7;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      if (i % 4 === 0) {
        const lx = ((seed * 111 + nowSec * 22) % w + w) % w;
        const ly = ((seed * 73 + nowSec * 14) % h + h) % h;
        ctx.globalAlpha = 0.7;
        drawLeafShape(ctx, lx, ly, 4.8, nowSec + i, 0.75, pal.foliageAlt, 'rgba(20,50,30,0.3)');
      }
    } else if (kind === 'embers') {
      const x = ((seed * 89 + Math.sin(nowSec * 1.8 + i) * 28 + nowSec * 10) % w + w) % w;
      const y = ((seed * 61 - nowSec * (36 + (i % 4) * 11)) % h + h) % h;
      const g = ctx.createRadialGradient(x, y, 0.5, x, y, 7.5);
      g.addColorStop(0, '#FFF3B0');
      g.addColorStop(0.45, i % 2 === 0 ? '#FF7D26' : pal.glowColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.45 + pulse * 0.55;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 7.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'sparks') {
      const x = ((seed * 93 + nowSec * -26) % (w + 40) + (w + 40)) % (w + 40) - 20;
      const y = ((seed * 71 + nowSec * (155 + (i % 4) * 35)) % (h + 40) + (h + 40)) % (h + 40) - 20;
      ctx.strokeStyle = i % 2 === 0 ? pal.glowColor : '#A5F3FC';
      ctx.globalAlpha = 0.32 + pulse * 0.45;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 5, y - 16);
      ctx.stroke();
    } else if (kind === 'sand') {
      const x = ((seed * 113 + nowSec * (78 + (i % 5) * 16)) % (w + 80) + (w + 80)) % (w + 80) - 40;
      const y = ((seed * 47 + Math.sin(nowSec * 0.9 + i) * 18) % h + h) % h;
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = '#FFF3D1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 18, y - 4, x + 36, y);
      ctx.stroke();
    } else if (kind === 'mist' || kind === 'clouds') {
      const span = w + 220;
      const x = ((seed * 71 + nowSec * (11 + (i % 4) * 3.5)) % span + span) % span - 110;
      const y = (seed * 43 + Math.sin(nowSec * 0.35 + i) * 16) % h;
      ctx.globalAlpha = kind === 'mist' ? 0.13 : 0.16;
      ctx.fillStyle = kind === 'mist' ? (map.biome === 'haunted_ruins' ? '#C2F0DC' : '#E2E8F0') : '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(x, y, 66 + (i % 3) * 26, 26 + (i % 2) * 12, 0, 0, Math.PI * 2);
      ctx.fill();
      if (kind === 'mist' && i % 2 === 0) {
        const wx = ((seed * 88 + Math.sin(nowSec + i) * 26) % w + w) % w;
        const wy = ((seed * 59 - nowSec * 12) % h + h) % h;
        drawFourPointStar(ctx, wx, wy, 3.8, pal.glowColor, 0.25 + pulse * 0.55);
      }
    } else if (kind === 'spores') {
      const x = ((seed * 83 + Math.sin(nowSec * 0.75 + i) * 28) % w + w) % w;
      const y = ((seed * 67 + nowSec * (10 + (i % 3) * 4)) % h + h) % h;
      const halo = ctx.createRadialGradient(x, y, 0.5, x, y, 9);
      halo.addColorStop(0, '#FFFFFF');
      halo.addColorStop(0.45, i % 2 === 0 ? pal.glowColor : pal.foliageAlt);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.3 + pulse * 0.55;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const x = ((seed * 83 + Math.sin(nowSec * 0.6 + i) * 14) % w + w) % w;
      const y = ((seed * 67 + Math.cos(nowSec * 0.5 + i * 1.3) * 12) % h + h) % h;
      drawFourPointStar(ctx, x, y, 2.8 + pulse * 2.8, i % 2 === 0 ? pal.glowColor : '#FFFFFF', 0.3 + pulse * 0.65);
    }
  }
  ctx.restore();
}

// ---------- OFF-SCREEN CACHES (Memory-safe 512x512 LRU Chunked Rendering) ----------
const chunkCache = new Map<string, HTMLCanvasElement>();
const thumbMapCache = new Map<string, HTMLCanvasElement>();
const MAX_CACHED_CHUNKS = 36;

function getMapChunkCanvas(
  world: MapWorldData,
  cx: number,
  cy: number
): HTMLCanvasElement {
  const key = `${world.map.id}_${cx}_${cy}`;
  const hit = chunkCache.get(key);
  if (hit) {
    // Refresh LRU position
    chunkCache.delete(key);
    chunkCache.set(key, hit);
    return hit;
  }

  const x0 = cx * CHUNK_SIZE;
  const y0 = cy * CHUNK_SIZE;
  const cw = Math.min(CHUNK_SIZE, world.w - x0);
  const ch = Math.min(CHUNK_SIZE, world.h - y0);

  const off = document.createElement('canvas');
  off.width = Math.max(1, cw);
  off.height = Math.max(1, ch);
  const ctx = off.getContext('2d');
  if (ctx) {
    ctx.save();
    ctx.translate(-x0, -y0);
    renderMapRegion(ctx, world, x0, y0, cw, ch, false);
    ctx.restore();
  }

  if (chunkCache.size >= MAX_CACHED_CHUNKS) {
    const oldest = chunkCache.keys().next().value;
    if (oldest) chunkCache.delete(oldest);
  }
  chunkCache.set(key, off);
  return off;
}

interface WaterAnimStyle {
  foamColor: string;
  foamSoft: string;
  crestColor: string;
  ribbonA: string;
  ribbonB: string;
  rippleColor: string;
  glintColor: string;
  speed: number;
  mode: 'water' | 'lava' | 'ice' | 'energy';
}

function getWaterAnimStyle(map: ArenaMapDefinition): WaterAnimStyle {
  if (map.waterKind === 'lava') {
    return {
      foamColor: 'rgba(255, 198, 72, 0.58)',
      foamSoft: 'rgba(255, 118, 22, 0.32)',
      crestColor: 'rgba(255, 232, 128, 0.72)',
      ribbonA: 'rgba(255, 162, 42, 0.52)',
      ribbonB: 'rgba(255, 224, 104, 0.45)',
      rippleColor: 'rgba(255, 212, 92, 0.62)',
      glintColor: 'rgba(255, 248, 190, 0.85)',
      speed: 26,
      mode: 'lava',
    };
  }
  if (map.waterKind === 'ice') {
    return {
      foamColor: 'rgba(232, 248, 255, 0.45)',
      foamSoft: 'rgba(182, 228, 255, 0.2)',
      crestColor: 'rgba(255, 255, 255, 0.62)',
      ribbonA: 'rgba(218, 245, 255, 0.22)',
      ribbonB: 'rgba(255, 255, 255, 0.3)',
      rippleColor: 'rgba(220, 246, 255, 0.38)',
      glintColor: 'rgba(255, 255, 255, 0.9)',
      speed: 18,
      mode: 'ice',
    };
  }
  if (map.biome === 'cyber_citadel' || map.biome === 'cosmic_crystal' || map.waterKind === 'void') {
    const gc = map.palette.glowColor;
    return {
      foamColor: `${gc}99`,
      foamSoft: `${gc}44`,
      crestColor: 'rgba(255, 255, 255, 0.62)',
      ribbonA: `${gc}66`,
      ribbonB: 'rgba(235, 248, 255, 0.38)',
      rippleColor: `${gc}88`,
      glintColor: '#FFFFFF',
      speed: 62,
      mode: 'energy',
    };
  }
  if (map.waterKind === 'acid') {
    return {
      foamColor: 'rgba(212, 255, 194, 0.62)',
      foamSoft: 'rgba(148, 242, 138, 0.3)',
      crestColor: 'rgba(235, 255, 220, 0.68)',
      ribbonA: 'rgba(195, 255, 170, 0.36)',
      ribbonB: 'rgba(242, 255, 232, 0.42)',
      rippleColor: 'rgba(218, 255, 198, 0.56)',
      glintColor: 'rgba(255, 255, 240, 0.8)',
      speed: 44,
      mode: 'water',
    };
  }
  return {
    foamColor: 'rgba(242, 252, 255, 0.66)',
    foamSoft: 'rgba(196, 236, 252, 0.32)',
    crestColor: 'rgba(255, 255, 255, 0.68)',
    ribbonA: 'rgba(212, 244, 255, 0.34)',
    ribbonB: 'rgba(255, 255, 255, 0.44)',
    rippleColor: 'rgba(230, 249, 255, 0.54)',
    glintColor: 'rgba(255, 255, 255, 0.86)',
    speed: 58,
    mode: 'water',
  };
}

function sampleRiverAtDist(
  segs: { x0: number; y0: number; x1: number; y1: number; len: number; cum: number; tx: number; ty: number; nx: number; ny: number }[],
  totalLen: number,
  dist: number
) {
  const d = ((dist % totalLen) + totalLen) % totalLen;
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (d <= seg.cum + seg.len || i === segs.length - 1) {
      const t = seg.len > 0.001 ? Math.max(0, Math.min(1, (d - seg.cum) / seg.len)) : 0;
      return {
        x: seg.x0 + (seg.x1 - seg.x0) * t,
        y: seg.y0 + (seg.y1 - seg.y0) * t,
        tx: seg.tx,
        ty: seg.ty,
        nx: seg.nx,
        ny: seg.ny,
      };
    }
  }
  return { x: segs[0].x0, y: segs[0].y0, tx: 1, ty: 0, nx: 0, ny: 1 };
}

/**
 * Draws live animated waves, shoreline foam laps, flowing currents, expanding
 * lake ripples, and bridge pier wakes in world coordinates. Optionally redraws
 * visible bridges on top so moving water always flows naturally underneath them.
 */
export function drawMapWaterAnimation(
  ctx: CanvasRenderingContext2D,
  world: MapWorldData,
  viewX: number,
  viewY: number,
  viewW: number,
  viewH: number,
  nowSec: number,
  redrawBridges = true
) {
  const map = world.map;
  const st = getWaterAnimStyle(map);
  const rx0 = viewX;
  const ry0 = viewY;
  const rx1 = viewX + viewW;
  const ry1 = viewY + viewH;
  const isWide = viewW > 3500;
  const strokeBoost = isWide ? 2.4 : 1;

  ctx.save();

  // ---- 1. ANIMATED RIVERS ----
  const river = world.river;
  if (river && river.pts.length >= 2) {
    const segs: {
      x0: number; y0: number; x1: number; y1: number;
      len: number; cum: number; tx: number; ty: number; nx: number; ny: number;
    }[] = [];
    let totalLen = 0;
    for (let i = 0; i < river.pts.length - 1; i++) {
      const a = river.pts[i];
      const b = river.pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      const tx = dx / len;
      const ty = dy / len;
      segs.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, len, cum: totalLen, tx, ty, nx: -ty, ny: tx });
      totalLen += len;
    }

    if (totalLen > 10) {
      const margin = river.width + 130;

      // Bank-hugging animated foam laps (breathing in/out along both shorelines)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const foamStep = isWide ? 110 : 42;
      for (const side of [-1, 1]) {
        // Soft outer foam cushion
        ctx.strokeStyle = st.foamSoft;
        ctx.lineWidth = (st.mode === 'lava' ? 12 : 9) * strokeBoost;
        ctx.beginPath();
        let started = false;
        for (let d = 0; d <= totalLen; d += foamStep) {
          const sp = sampleRiverAtDist(segs, totalLen, d);
          if (!intersectsRect(sp.x, sp.y, margin, rx0, ry0, rx1, ry1)) {
            started = false;
            continue;
          }
          const lap = Math.sin(nowSec * (st.mode === 'lava' ? 1.3 : 2.3) + d * 0.018 + side * 1.6) * 4.5;
          const off = side * (river.width - 7 + lap);
          const px = sp.x + sp.nx * off;
          const py = sp.y + sp.ny * off;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();

        // Crisp inner lapping foam line
        if (st.mode !== 'ice') {
          ctx.strokeStyle = st.foamColor;
          ctx.lineWidth = (st.mode === 'lava' ? 3.2 : 2.4) * strokeBoost;
          ctx.setLineDash(isWide ? [90, 65] : [36, 28]);
          ctx.lineDashOffset = -nowSec * st.speed * 0.45 * side;
          ctx.beginPath();
          started = false;
          for (let d = 0; d <= totalLen; d += foamStep) {
            const sp = sampleRiverAtDist(segs, totalLen, d);
            if (!intersectsRect(sp.x, sp.y, margin, rx0, ry0, rx1, ry1)) {
              started = false;
              continue;
            }
            const lap = Math.sin(nowSec * 2.7 + d * 0.025 + side * 2.1) * 3.8;
            const off = side * (river.width - 13 + lap);
            const px = sp.x + sp.nx * off;
            const py = sp.y + sp.ny * off;
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Layered sinusoidal flowing current ribbons
      const lanes = [
        { offset: -0.44, width: 3.4, speedMul: 0.85, dash: isWide ? [150, 190] : [58, 72], col: st.ribbonA },
        { offset: 0.02, width: 4.8, speedMul: 1.15, dash: isWide ? [190, 170] : [76, 62], col: st.ribbonB },
        { offset: 0.42, width: 3.0, speedMul: 0.96, dash: isWide ? [130, 210] : [48, 84], col: st.ribbonA },
      ];
      for (let li = 0; li < lanes.length; li++) {
        const lane = lanes[li];
        ctx.strokeStyle = lane.col;
        ctx.lineWidth = lane.width * strokeBoost;
        ctx.setLineDash(lane.dash);
        ctx.lineDashOffset = -nowSec * st.speed * lane.speedMul - li * 40;
        ctx.beginPath();
        let started = false;
        const step = isWide ? 110 : 44;
        for (let d = 0; d <= totalLen; d += step) {
          const sp = sampleRiverAtDist(segs, totalLen, d);
          if (!intersectsRect(sp.x, sp.y, margin, rx0, ry0, rx1, ry1)) {
            started = false;
            continue;
          }
          const sway = Math.sin(nowSec * 1.9 + d * 0.014 + li * 2.1) * (river.width * 0.08);
          const off = lane.offset * river.width + sway;
          const px = sp.x + sp.nx * off;
          const py = sp.y + sp.ny * off;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Moving curved wave crests / sparkling ripples gliding downstream
      const crestSpacing = isWide ? 240 : 120;
      const crestCount = Math.ceil(totalLen / crestSpacing);
      for (let i = 0; i < crestCount; i++) {
        const travel = (i * crestSpacing + nowSec * st.speed * (0.9 + (i % 3) * 0.14)) % totalLen;
        const sp = sampleRiverAtDist(segs, totalLen, travel);
        if (!intersectsRect(sp.x, sp.y, margin, rx0, ry0, rx1, ry1)) continue;

        const laneBias = Math.sin(i * 4.37 + map.seed * 0.13) * (river.width * 0.42);
        const cx = sp.x + sp.nx * laneBias;
        const cy = sp.y + sp.ny * laneBias;
        const halfSpan = (14 + (i % 3) * 5) * strokeBoost;
        const shimmer = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(nowSec * 3.1 + i * 1.7));

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.atan2(sp.ty, sp.tx));
        ctx.globalAlpha = shimmer;

        if (st.mode === 'ice') {
          // Subtle crystalline glint diamond
          ctx.fillStyle = st.glintColor;
          ctx.beginPath();
          ctx.moveTo(0, -4.5 * strokeBoost);
          ctx.lineTo(12 * strokeBoost, 0);
          ctx.lineTo(0, 4.5 * strokeBoost);
          ctx.lineTo(-12 * strokeBoost, 0);
          ctx.closePath();
          ctx.fill();
        } else if (st.mode === 'lava') {
          ctx.fillStyle = st.crestColor;
          ctx.beginPath();
          ctx.ellipse(0, 0, halfSpan * 0.85, 4.2 * strokeBoost, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Curved translucent whitewater wave crest
          ctx.strokeStyle = st.crestColor;
          ctx.lineWidth = 2.2 * strokeBoost;
          ctx.beginPath();
          ctx.moveTo(-halfSpan * 0.3, -halfSpan);
          ctx.quadraticCurveTo(halfSpan * 0.38, 0, -halfSpan * 0.3, halfSpan);
          ctx.stroke();

          // Tiny sunlit glint trailing crest
          ctx.fillStyle = st.glintColor;
          ctx.beginPath();
          ctx.arc(halfSpan * 0.1, 0, 1.8 * strokeBoost, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Animated V-shaped whitewater wakes curling downstream from bridge piers
      if (st.mode !== 'ice') {
        for (const br of world.bridges) {
          if (!intersectsRect(br.x, br.y, Math.max(br.halfLen, br.halfWidth) + 120, rx0, ry0, rx1, ry1)) continue;
          const L = br.halfLen * 2;
          const W = br.halfWidth * 2;
          const pierOffsets = L > 190 ? [-L * 0.24, L * 0.24] : [0];

          ctx.save();
          ctx.translate(br.x, br.y);
          ctx.rotate(br.angle);
          const flowSign = 1; // river flows perpendicular to bridge deck
          const pulse = Math.sin(nowSec * 3.8 + br.x * 0.01);

          for (const px of pierOffsets) {
            // Upstream foam cushion gently lapping against pier nose
            ctx.strokeStyle = st.foamColor;
            ctx.lineWidth = (2.6 + pulse * 0.6) * strokeBoost;
            ctx.beginPath();
            ctx.arc(px, -flowSign * (W / 2 + 12), 16 + pulse * 2.2, Math.PI + 0.35, -0.35);
            ctx.stroke();

            // Trailing V-wake plumes downstream
            for (let w = 0; w < 3; w++) {
              const phase = (nowSec * 0.9 + w * 0.33 + Math.abs(px) * 0.005) % 1;
              const dist = W / 2 + 14 + phase * 62;
              const spread = 12 + phase * 26;
              ctx.globalAlpha = (1 - phase) * 0.58;
              ctx.strokeStyle = st.foamColor;
              ctx.lineWidth = (2.5 - phase * 1.1) * strokeBoost;
              ctx.beginPath();
              ctx.moveTo(px - spread, flowSign * dist);
              ctx.quadraticCurveTo(px, flowSign * (dist - 10), px + spread, flowSign * dist);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }
          ctx.restore();
        }
      }
    }
  }

  // ---- 2. ANIMATED LAKES ----
  for (const lk of world.lakes) {
    const maxR = Math.max(lk.rx, lk.ry);
    if (!intersectsRect(lk.x, lk.y, maxR + 30, rx0, ry0, rx1, ry1)) continue;

    ctx.save();
    ctx.translate(lk.x, lk.y);
    ctx.rotate(lk.rot);

    // Clip all interior ripples & foam smoothly inside the lake shoreline
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(8, lk.rx - 2), Math.max(8, lk.ry - 2), 0, 0, Math.PI * 2);
    ctx.clip();

    // A. Breathing organic shoreline foam rings
    const foamRings = st.mode === 'ice' ? 1 : 2;
    for (let r = 0; r < foamRings; r++) {
      const shrink = 6 + r * 14 + Math.sin(nowSec * (st.mode === 'lava' ? 1.2 : 2.1) + r * 1.9 + lk.seed) * 4.5;
      const rx = Math.max(8, lk.rx - shrink);
      const ry = Math.max(8, lk.ry - shrink);
      ctx.strokeStyle = r === 0 ? st.foamColor : st.foamSoft;
      ctx.lineWidth = (r === 0 ? 2.8 : 4.2) * strokeBoost;
      ctx.beginPath();
      const segs = 36;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const wob =
          1 +
          Math.sin(a * 7 + nowSec * 1.8 + lk.seed + r) * 0.022 +
          Math.cos(a * 5 - nowSec * 1.3 + r) * 0.014;
        const px = Math.cos(a) * rx * wob;
        const py = Math.sin(a) * ry * wob;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // B. Expanding concentric ripple rings (or glowing magma bubbles)
    const rippleCount = isWide ? 4 : 6;
    const rng = mulberry32(lk.seed + 77);
    for (let i = 0; i < rippleCount; i++) {
      const bx = (rng() - 0.5) * lk.rx * 1.1;
      const by = (rng() - 0.5) * lk.ry * 1.0;
      const speed = 0.24 + rng() * 0.14;
      const phase = (nowSec * speed + i / rippleCount) % 1;
      const rad = (6 + phase * (st.mode === 'lava' ? 28 : 46)) * strokeBoost;

      ctx.globalAlpha = Math.sin(phase * Math.PI) * (st.mode === 'lava' ? 0.65 : 0.52);
      if (st.mode === 'lava') {
        // Bubbling molten ring + bright core flash when young
        ctx.strokeStyle = st.rippleColor;
        ctx.lineWidth = (2.8 - phase * 1.4) * strokeBoost;
        ctx.beginPath();
        ctx.ellipse(bx, by, rad, rad * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (phase < 0.28) {
          ctx.fillStyle = st.glintColor;
          ctx.beginPath();
          ctx.arc(bx, by, (6 * (1 - phase / 0.28)) * strokeBoost, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = st.rippleColor;
        ctx.lineWidth = (2.0 - phase * 0.9) * strokeBoost;
        ctx.beginPath();
        ctx.ellipse(bx, by, rad, rad * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // C. Drifting curved interior wave arcs / glacial sheen
    if (st.mode === 'ice') {
      const sweep = ((nowSec * 0.16) % 1) * (lk.rx * 2.8) - lk.rx * 1.4;
      const grad = ctx.createLinearGradient(sweep - 55, -lk.ry, sweep + 55, lk.ry);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-lk.rx, -lk.ry, lk.rx * 2, lk.ry * 2);
    } else {
      const waveCount = isWide ? 6 : 9;
      const wrng = mulberry32(lk.seed + 313);
      for (let i = 0; i < waveCount; i++) {
        const baseX = (wrng() - 0.5) * lk.rx * 1.3;
        const baseY = (wrng() - 0.5) * lk.ry * 1.15;
        const driftX = Math.sin(nowSec * (0.7 + (i % 3) * 0.2) + i * 1.7) * 20;
        const driftY = Math.cos(nowSec * 0.9 + i * 2.3) * 6;
        const span = (18 + (i % 3) * 9) * strokeBoost;
        const alpha = 0.26 + 0.34 * (0.5 + 0.5 * Math.sin(nowSec * 2.0 + i * 1.4));

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = st.crestColor;
        ctx.lineWidth = (2.1 + (i % 2) * 0.6) * strokeBoost;
        ctx.beginPath();
        ctx.moveTo(baseX + driftX - span, baseY + driftY);
        ctx.quadraticCurveTo(baseX + driftX, baseY + driftY - 5 * strokeBoost, baseX + driftX + span, baseY + driftY);
        ctx.stroke();

        // Crisp sunlit glint dot on crest peak
        if (i % 2 === 0) {
          ctx.fillStyle = st.glintColor;
          ctx.beginPath();
          ctx.arc(baseX + driftX, baseY + driftY - 3 * strokeBoost, 1.9 * strokeBoost, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  ctx.restore();

  // ---- 3. REDRAW VISIBLE BRIDGES ON TOP SO WATER FLOWS UNDERNEATH ----
  if (redrawBridges && world.bridges.length > 0) {
    for (const br of world.bridges) {
      if (!intersectsRect(br.x, br.y, Math.max(br.halfLen, br.halfWidth) + 52, rx0, ry0, rx1, ry1)) continue;
      drawBridge(ctx, br, map);
    }
  }
}

/**
 * Draws only the visible camera viewport from the massive 9000x6000 world using
 * lazy 512x512 LRU-cached chunks (~36 MB max instead of 216 MB single canvas!).
 */
export function drawMapViewport(
  ctx: CanvasRenderingContext2D,
  map: ArenaMapDefinition,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
) {
  const world = getMapWorldData(map);
  const minCx = Math.max(0, Math.floor(camX / CHUNK_SIZE));
  const maxCx = Math.min(Math.ceil(world.w / CHUNK_SIZE) - 1, Math.floor((camX + viewW) / CHUNK_SIZE));
  const minCy = Math.max(0, Math.floor(camY / CHUNK_SIZE));
  const maxCy = Math.min(Math.ceil(world.h / CHUNK_SIZE) - 1, Math.floor((camY + viewH) / CHUNK_SIZE));

  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      const chunk = getMapChunkCanvas(world, cx, cy);
      ctx.drawImage(chunk, cx * CHUNK_SIZE - camX, cy * CHUNK_SIZE - camY);
    }
  }
}

/** Returns crisp downscaled thumbnail canvas for MapStudioView grid & arena minimap */
export function getCachedMapThumbnail(
  map: ArenaMapDefinition,
  tw = 264,
  th = 176
): HTMLCanvasElement {
  const key = `${map.id}_${tw}x${th}`;
  const hit = thumbMapCache.get(key);
  if (hit) return hit;

  const world = getMapWorldData(map);
  const off = document.createElement('canvas');
  off.width = tw;
  off.height = th;
  const ctx = off.getContext('2d');
  if (ctx) {
    ctx.scale(tw / WORLD_W, th / WORLD_H);
    renderArenaMapStatic(ctx, world, true);
  }
  if (thumbMapCache.size >= 40) {
    const first = thumbMapCache.keys().next().value;
    if (first) thumbMapCache.delete(first);
  }
  thumbMapCache.set(key, off);
  return off;
}

/** Draws a crisp corner minimap radar showing the huge world, camera box, player, enemies & bosses */
export function drawWorldMinimap(
  ctx: CanvasRenderingContext2D,
  world: MapWorldData,
  mapCanvas: HTMLCanvasElement,
  mx: number,
  my: number,
  mw: number,
  mh: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  playerX: number,
  playerY: number,
  enemies: { x: number; y: number; isBoss: boolean }[]
) {
  const sx = mw / world.w;
  const sy = mh / world.h;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 8);
  ctx.clip();

  ctx.drawImage(mapCanvas, mx, my, mw, mh);
  ctx.fillStyle = 'rgba(10, 14, 24, 0.25)';
  ctx.fillRect(mx, my, mw, mh);

  // Camera viewport box
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(mx + camX * sx, my + camY * sy, viewW * sx, viewH * sy);

  // Enemies & Bosses
  for (const e of enemies) {
    ctx.fillStyle = e.isBoss ? '#FFD166' : '#FF4D4D';
    ctx.beginPath();
    ctx.arc(mx + e.x * sx, my + e.y * sy, e.isBoss ? 3.8 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot
  ctx.fillStyle = '#00F5D4';
  ctx.strokeStyle = '#0B132B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(mx + playerX * sx, my + playerY * sy, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle world-scale readout in radar bottom corner
  ctx.font = 'bold 9px JetBrains Mono, monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 3;
  ctx.fillText(`${world.w}×${world.h}`, mx + mw - 6, my + mh - 5);

  ctx.restore();

  // Crisp outer radar border
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 8);
  ctx.stroke();
  ctx.restore();
}

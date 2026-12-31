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
  const rgbMatch = hex.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  const clean = hex.replace('#', '').slice(0, 6);
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  if (amt >= 0) {
    return `#${toHex(r + (255 - r) * amt)}${toHex(g + (255 - g) * amt)}${toHex(b + (255 - b) * amt)}`;
  }
  const f = 1 + amt;
  return `#${toHex(r * f)}${toHex(g * f)}${toHex(b * f)}`;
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

  const isAreaClear = (
    x: number,
    y: number,
    r: number,
    padFromCenter = 220,
    visualR = r
  ) => {
    const boundPad = Math.max(r, visualR);
    if (x < 68 + boundPad || x > w - 68 - boundPad || y < 68 + boundPad || y > h - 68 - boundPad) return false;
    // Keep center spawn plaza open for fair combat start
    if (Math.hypot(x - w / 2, y - h / 2) < padFromCenter + boundPad) return false;
    if (river) {
      const riverHit = pointToRiverClosest(x, y, river);
      if (riverHit.dist < river.width + boundPad + 24) return false;
    }
    for (const b of bridges) {
      if (pointInBridge(x, y, b, boundPad + 48)) return false;
    }
    for (const lk of lakes) {
      if (pointInLake(x, y, lk, boundPad + 28)) return false;
    }
    const queryR = boundPad + 84;
    const minCx = Math.max(0, Math.floor((x - queryR) / grid.cellSize));
    const maxCx = Math.min(grid.cols - 1, Math.floor((x + queryR) / grid.cellSize));
    const minCy = Math.max(0, Math.floor((y - queryR) / grid.cellSize));
    const maxCy = Math.min(grid.rows - 1, Math.floor((y + queryR) / grid.cellSize));
    for (let cy = minCy; cy <= maxCy; cy++) {
      const rowOff = cy * grid.cols;
      for (let cx = minCx; cx <= maxCx; cx++) {
        const cellCircles = grid.circles[rowOff + cx];
        for (let i = 0; i < cellCircles.length; i++) {
          const c = circles[cellCircles[i]];
          const minSep = Math.max(r + c.r + 16, visualR + c.drawR + 10);
          if (Math.hypot(x - c.x, y - c.y) < minSep) return false;
        }
        const cellBoxes = grid.boxes[rowOff + cx];
        for (let i = 0; i < cellBoxes.length; i++) {
          const bx = boxes[cellBoxes[i]];
          if (Math.hypot(x - bx.x, y - bx.y) < boundPad + Math.hypot(bx.halfW, bx.halfH) + 12) return false;
        }
        const cellHouses = grid.houses[rowOff + cx];
        for (let i = 0; i < cellHouses.length; i++) {
          const hs = houses[cellHouses[i]];
          if (Math.hypot(x - hs.x, y - hs.y) < boundPad + Math.max(hs.w, hs.h) * 0.65 + 18) return false;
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

  // 7. DENSE PERIMETER FOREST + SCATTERED SCENIC GROVES (well-spaced canopies, all solid!)
  const treeCount = Math.round(380 + map.features.treeDensity * 240);
  for (let i = 0; i < treeCount; i++) {
    const perimeter = map.features.hasDenseForest && i < treeCount * 0.45;
    const tr = 34 + rng() * 26;
    const colR = tr * 0.54;
    for (let attempt = 0; attempt < 4; attempt++) {
      let tx = 0;
      let ty = 0;
      if (perimeter) {
        const side = (i + attempt) % 4;
        if (side === 0) {
          tx = 84 + rng() * (w - 168);
          ty = 76 + rng() * 500;
        } else if (side === 1) {
          tx = 84 + rng() * (w - 168);
          ty = h - 76 - rng() * 500;
        } else if (side === 2) {
          tx = 76 + rng() * 560;
          ty = 84 + rng() * (h - 168);
        } else {
          tx = w - 76 - rng() * 560;
          ty = 84 + rng() * (h - 168);
        }
      } else {
        tx = 120 + rng() * (w - 240);
        ty = 120 + rng() * (h - 240);
      }

      if (isAreaClear(tx, ty, colR, 240, tr * 1.02)) {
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
        break;
      }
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

  // 8. DECORATIVE LOW BUSHES & FLOWER SHRUBS (spaced cleanly away from trees, rocks & other bushes)
  const bushCount = Math.round(340 + map.features.bushDensity * 220);
  for (let i = 0; i < bushCount; i++) {
    const br = 13 + rng() * 14;
    for (let attempt = 0; attempt < 3; attempt++) {
      const bx = 76 + rng() * (w - 152);
      const by = 76 + rng() * (h - 152);
      if (!isAreaClear(bx, by, br, 175, br + 6)) continue;

      let overlapsBush = false;
      const minCx = Math.max(0, Math.floor((bx - br * 2 - 20) / grid.cellSize));
      const maxCx = Math.min(grid.cols - 1, Math.floor((bx + br * 2 + 20) / grid.cellSize));
      const minCy = Math.max(0, Math.floor((by - br * 2 - 20) / grid.cellSize));
      const maxCy = Math.min(grid.rows - 1, Math.floor((by + br * 2 + 20) / grid.cellSize));
      for (let cy = minCy; cy <= maxCy && !overlapsBush; cy++) {
        const rowOff = cy * grid.cols;
        for (let cx = minCx; cx <= maxCx; cx++) {
          const list = grid.bushes[rowOff + cx];
          for (let k = 0; k < list.length; k++) {
            const eb = bushes[list[k]];
            if (Math.hypot(bx - eb.x, by - eb.y) < br + eb.r + 12) {
              overlapsBush = true;
              break;
            }
          }
          if (overlapsBush) break;
        }
      }
      if (!overlapsBush) {
        const bIdx = bushes.length;
        bushes.push({ x: bx, y: by, r: br, seed: rng() * 10000 });
        insertIntoGrid(grid.bushes, grid, bIdx, bx, by, br + 12);
        break;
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

function traceSmoothClosedSpline(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[]
) {
  const n = pts.length;
  if (n < 3) return;
  const startMx = (pts[n - 1].x + pts[0].x) * 0.5;
  const startMy = (pts[n - 1].y + pts[0].y) * 0.5;
  ctx.beginPath();
  ctx.moveTo(startMx, startMy);
  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const mx = (curr.x + next.x) * 0.5;
    const my = (curr.y + next.y) * 0.5;
    ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
  }
  ctx.closePath();
}

function traceScallopedCanopy(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  lobes: number,
  rng: () => number,
  scallopAmp = 0.19,
  angleOffset = 0
) {
  const pts: { a: number; rMul: number }[] = [];
  for (let i = 0; i < lobes; i++) {
    pts.push({
      a: angleOffset + (i * Math.PI * 2) / lobes + (rng() - 0.5) * 0.14,
      rMul: 0.9 + rng() * 0.2,
    });
  }
  ctx.beginPath();
  for (let i = 0; i < lobes; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % lobes];
    let da = p1.a - p0.a;
    if (da <= 0) da += Math.PI * 2;
    const midA = p0.a + da * 0.5;
    const pinch = 0.9 + (rng() - 0.5) * 0.06;
    const x0 = cx + Math.cos(p0.a) * rx * p0.rMul * pinch;
    const y0 = cy + Math.sin(p0.a) * ry * p0.rMul * pinch;
    const x1 = cx + Math.cos(p1.a) * rx * p1.rMul * pinch;
    const y1 = cy + Math.sin(p1.a) * ry * p1.rMul * pinch;
    const ctrlR = (p0.rMul + p1.rMul) * 0.5 + scallopAmp * (1 + rng() * 0.25);
    const ctrlX = cx + Math.cos(midA) * rx * ctrlR;
    const ctrlY = cy + Math.sin(midA) * ry * ctrlR;
    if (i === 0) ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(ctrlX, ctrlY, x1, y1);
  }
  ctx.closePath();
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

  // Dual soft cast ground shadow
  drawShadow(ctx, 3, 4, r * 1.0, r * 0.88, 0.22);
  drawShadow(ctx, 0, 1.5, r * 0.72, r * 0.64, 0.14);

  if (style === 'dead') {
    // Twisted gnarly root flare & weathered trunk base
    const rootPts: { x: number; y: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      const rr = r * (i % 2 === 0 ? 0.44 : 0.28 + rng() * 0.08);
      rootPts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
    }
    ctx.fillStyle = shade(pal.trunkColor, -0.24);
    traceSmoothClosedSpline(ctx, rootPts);
    ctx.fill();
    ctx.stroke();

    const branches = 5 + Math.floor(rng() * 3);
    for (let i = 0; i < branches; i++) {
      const a = (i * Math.PI * 2) / branches + (rng() - 0.5) * 0.36;
      const len = r * (0.76 + rng() * 0.28);
      const bend = (rng() > 0.5 ? 1 : -1) * (0.22 + rng() * 0.16);
      const midX = Math.cos(a + bend) * len * 0.52;
      const midY = Math.sin(a + bend) * len * 0.52;
      const ex = Math.cos(a) * len;
      const ey = Math.sin(a) * len;

      // Tapering sculpted wooden branch body
      const nx = -Math.sin(a);
      const ny = Math.cos(a);
      const baseW = Math.max(3.2, r * 0.13);
      ctx.fillStyle = shade(pal.trunkColor, -0.14);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.moveTo(nx * baseW, ny * baseW);
      ctx.quadraticCurveTo(midX + nx * baseW * 0.45, midY + ny * baseW * 0.45, ex, ey);
      ctx.quadraticCurveTo(midX - nx * baseW * 0.45, midY - ny * baseW * 0.45, -nx * baseW, -ny * baseW);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit bark highlight ridge
      ctx.strokeStyle = shade(pal.trunkColor, 0.26);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-1, -1);
      ctx.quadraticCurveTo(midX - 1, midY - 1, ex * 0.92, ey * 0.92);
      ctx.stroke();

      // Forked organic sub-twig
      const fAng = a + (rng() > 0.5 ? 0.55 : -0.55);
      const fx = midX + Math.cos(fAng) * r * 0.42;
      const fy = midY + Math.sin(fAng) * r * 0.42;
      ctx.strokeStyle = pal.trunkColor;
      ctx.lineWidth = Math.max(1.5, r * 0.065);
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.quadraticCurveTo((midX + fx) * 0.5 + 2, (midY + fy) * 0.5 - 2, fx, fy);
      ctx.stroke();

      // Glowing wisp / moss bud on gnarled tips
      if (i % 2 === 0 && map.biome !== 'desert_oasis') {
        ctx.fillStyle = pal.glowColor;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.fillStyle = shade(pal.trunkColor, 0.22);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = shade(pal.trunkColor, -0.42);
    ctx.beginPath();
    ctx.arc(1, 1, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'pine') {
    const rot = rng() * Math.PI * 2;
    const isSnow = map.biome === 'frost_glacier';
    const tiers = [
      { s: 1.0, col: shade(pal.foliageMain, -0.24), hi: shade(pal.foliageMain, -0.05), boughs: 9 },
      { s: 0.78, col: isSnow ? '#CAE4F8' : pal.foliageMain, hi: isSnow ? '#EDF7FF' : pal.foliageAlt, boughs: 8 },
      { s: 0.54, col: isSnow ? '#E6F4FE' : shade(pal.foliageAlt, -0.08), hi: '#FFFFFF', boughs: 7 },
      { s: 0.3, col: isSnow ? '#FFFFFF' : pal.foliageAlt, hi: shade(pal.foliageAlt, 0.35), boughs: 6 },
    ];
    tiers.forEach((tier, ti) => {
      const ox = -ti * 1.6;
      const oy = -ti * 1.6;
      const outerR = r * tier.s;
      const g = ctx.createRadialGradient(ox - outerR * 0.25, oy - outerR * 0.25, outerR * 0.08, ox, oy, outerR);
      g.addColorStop(0, tier.hi);
      g.addColorStop(0.55, tier.col);
      g.addColorStop(1, shade(tier.col, -0.24));

      ctx.fillStyle = g;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      for (let i = 0; i < tier.boughs; i++) {
        const a0 = rot + ti * 0.42 + (i * Math.PI * 2) / tier.boughs;
        const a1 = rot + ti * 0.42 + ((i + 1) * Math.PI * 2) / tier.boughs;
        const aMid = (a0 + a1) * 0.5;
        const notchR = outerR * (0.64 + (rng() - 0.5) * 0.06);
        const tipR = outerR * (1.02 + (rng() - 0.5) * 0.08);
        const x0 = ox + Math.cos(a0) * notchR;
        const y0 = oy + Math.sin(a0) * notchR;
        const tipX = ox + Math.cos(aMid) * tipR;
        const tipY = oy + Math.sin(aMid) * tipR;
        const x1 = ox + Math.cos(a1) * notchR;
        const y1 = oy + Math.sin(a1) * notchR;
        const c1x = ox + Math.cos(a0 + (aMid - a0) * 0.5) * outerR * 0.9;
        const c1y = oy + Math.sin(a0 + (aMid - a0) * 0.5) * outerR * 0.9;
        const c2x = ox + Math.cos(aMid + (a1 - aMid) * 0.5) * outerR * 0.9;
        const c2y = oy + Math.sin(aMid + (a1 - aMid) * 0.5) * outerR * 0.9;
        if (i === 0) ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(c1x, c1y, tipX, tipY);
        ctx.quadraticCurveTo(c2x, c2y, x1, y1);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Delicate radiating bough vein lines
      ctx.strokeStyle = 'rgba(20, 35, 28, 0.2)';
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      for (let i = 0; i < tier.boughs; i++) {
        const aMid = rot + ti * 0.42 + ((i + 0.5) * Math.PI * 2) / tier.boughs;
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(aMid) * outerR * 0.25, oy + Math.sin(aMid) * outerR * 0.25);
        ctx.lineTo(ox + Math.cos(aMid) * outerR * 0.82, oy + Math.sin(aMid) * outerR * 0.82);
        ctx.stroke();
      }
    });
  } else if (style === 'palm') {
    const fronds = 8;
    const rot = rng() * Math.PI;
    // Peeking trunk base shadow
    ctx.fillStyle = shade(pal.trunkColor, -0.2);
    ctx.beginPath();
    ctx.ellipse(2.5, 3, r * 0.22, r * 0.18, 0.3, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < fronds; i++) {
      const a = rot + (i * Math.PI * 2) / fronds + (rng() - 0.5) * 0.16;
      const len = r * (0.98 + rng() * 0.2);
      const arch = (i % 2 === 0 ? 1 : -1) * r * 0.12;
      ctx.save();
      ctx.rotate(a);
      const fg = ctx.createLinearGradient(0, -r * 0.28, len, r * 0.28);
      fg.addColorStop(0, shade(pal.foliageMain, -0.16));
      fg.addColorStop(0.55, i % 2 === 0 ? pal.foliageMain : pal.foliageAlt);
      fg.addColorStop(1, shade(pal.foliageAlt, 0.22));
      ctx.fillStyle = fg;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;

      // Notched feathery frond outline
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.32, -r * 0.28 + arch * 0.3, len * 0.52, -r * 0.22 + arch * 0.6);
      ctx.lineTo(len * 0.56, -r * 0.12 + arch * 0.6);
      ctx.quadraticCurveTo(len * 0.78, -r * 0.16 + arch * 0.85, len, arch);
      ctx.quadraticCurveTo(len * 0.74, r * 0.18 + arch * 0.8, len * 0.54, r * 0.13 + arch * 0.5);
      ctx.lineTo(len * 0.5, r * 0.23 + arch * 0.5);
      ctx.quadraticCurveTo(len * 0.3, r * 0.28 + arch * 0.25, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden central midrib vein
      ctx.strokeStyle = shade(pal.foliageAlt, 0.3);
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.moveTo(3, 0);
      ctx.quadraticCurveTo(len * 0.5, arch * 0.6, len * 0.88, arch * 0.92);
      ctx.stroke();
      ctx.restore();
    }
    for (let k = 0; k < 4; k++) {
      const ca = k * 1.57 + rot;
      ctx.fillStyle = shade(pal.trunkColor, k % 2 === 0 ? 0.14 : -0.18);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.arc(Math.cos(ca) * 4.5, Math.sin(ca) * 4.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (style === 'crystal') {
    drawCrystalCluster(ctx, r, map, rng);
  } else if (style === 'mushroom') {
    const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.24);
    aura.addColorStop(0, `${pal.glowColor}55`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2);
    ctx.fill();

    // Slightly organic wavy mushroom cap instead of rigid circle
    const capPts: { x: number; y: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      const rr = r * (0.88 + (rng() - 0.5) * 0.1);
      capPts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
    }
    const g = ctx.createRadialGradient(-r * 0.26, -r * 0.3, r * 0.08, 0, 0, r * 0.98);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.24, pal.foliageAlt);
    g.addColorStop(0.66, pal.foliageMain);
    g.addColorStop(1, shade(pal.foliageMain, -0.36));
    ctx.fillStyle = g;
    traceSmoothClosedSpline(ctx, capPts);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + rng() * 0.35;
      const d = r * (0.24 + rng() * 0.42);
      ctx.fillStyle = i % 2 === 0 ? '#FFFDF0' : pal.glowColor;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(a) * d,
        Math.sin(a) * d,
        r * (0.1 + rng() * 0.07),
        r * (0.07 + rng() * 0.05),
        a,
        0,
        Math.PI * 2
      );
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
    // Unified, non-cluttered painterly scalloped tree canopy (lush, sakura, autumn, ember)
    const rot = rng() * Math.PI * 2;

    // 1. Subtle peeking root flares on shadowed side for grounded depth
    ctx.fillStyle = shade(pal.trunkColor, -0.2);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    for (let k = 0; k < 2; k++) {
      const ra = 0.65 + k * 0.9;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(ra) * r * 0.72,
        Math.sin(ra) * r * 0.72,
        r * 0.2,
        r * 0.1,
        ra,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();
    }

    // 2. Single unified scalloped outer canopy silhouette with lush sunlit-to-shaded radial gradient
    const canopyGrad = ctx.createRadialGradient(
      -r * 0.28,
      -r * 0.28,
      r * 0.1,
      0,
      0,
      r * 1.05
    );
    canopyGrad.addColorStop(0, shade(pal.foliageAlt, 0.22));
    canopyGrad.addColorStop(0.45, pal.foliageMain);
    canopyGrad.addColorStop(0.82, shade(pal.foliageMain, -0.18));
    canopyGrad.addColorStop(1, shade(pal.foliageMain, -0.34));

    ctx.fillStyle = canopyGrad;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    traceScallopedCanopy(ctx, 0, 0, r * 0.86, r * 0.82, 10, rng, 0.2, rot);
    ctx.fill();
    ctx.stroke();

    // 3. Soft internal lower-right depth shadow crescent (unstroked — clean painterly volume!)
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(12, 18, 32, 0.18)';
    ctx.beginPath();
    ctx.arc(r * 0.24, r * 0.26, r * 0.84, 0, Math.PI * 2);
    ctx.fill();

    // 4. Layered soft leaf-cluster tufts (unstroked inner foliage clouds + delicate partial sunlit arc strokes)
    const clusters = [
      { cx: -r * 0.26, cy: -r * 0.24, rx: r * 0.42, ry: r * 0.36, col: pal.foliageAlt, lobes: 7 },
      { cx: r * 0.2, cy: -r * 0.14, rx: r * 0.34, ry: r * 0.3, col: shade(pal.foliageMain, 0.08), lobes: 6 },
      { cx: -r * 0.12, cy: r * 0.22, rx: r * 0.36, ry: r * 0.3, col: shade(pal.foliageMain, -0.06), lobes: 6 },
    ];
    clusters.forEach((cl, ci) => {
      const cg = ctx.createRadialGradient(cl.cx - cl.rx * 0.25, cl.cy - cl.ry * 0.25, 2, cl.cx, cl.cy, cl.rx * 1.1);
      cg.addColorStop(0, ci === 0 ? shade(pal.foliageAlt, 0.3) : cl.col);
      cg.addColorStop(1, `${cl.col}00`);
      ctx.fillStyle = cg;
      traceScallopedCanopy(ctx, cl.cx, cl.cy, cl.rx, cl.ry, cl.lobes, rng, 0.18, rot + ci);
      ctx.fill();

      // Delicate partial sunlit rim arc inside crown
      ctx.strokeStyle = 'rgba(255, 255, 240, 0.24)';
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.arc(cl.cx, cl.cy, cl.rx * 0.72, Math.PI * 1.05, Math.PI * 1.75);
      ctx.stroke();
    });

    // 5. Crisp upper-left crown specular highlight cluster
    ctx.fillStyle = shade(pal.foliageAlt, 0.36);
    ctx.globalAlpha = 0.55;
    traceScallopedCanopy(ctx, -r * 0.28, -r * 0.3, r * 0.22, r * 0.18, 5, rng, 0.18, rot);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();

    // 6. Delicate leaf clusters, sakura blossoms, or glowing ember buds
    const dotCount = style === 'sakura' || style === 'ember' ? 8 : 6;
    for (let i = 0; i < dotCount; i++) {
      const a = rng() * Math.PI * 2;
      const d = r * (0.14 + rng() * 0.56);
      const dx = Math.cos(a) * d;
      const dy = Math.sin(a) * d;
      if (style === 'sakura') {
        // Tiny 4-petal blossom cluster
        ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FFD6E7';
        for (let p = 0; p < 4; p++) {
          const pa = (p * Math.PI) / 2 + i;
          ctx.beginPath();
          ctx.arc(dx + Math.cos(pa) * 1.7, dy + Math.sin(pa) * 1.7, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.arc(dx, dy, 1.1, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle =
          style === 'ember'
            ? i % 2 === 0
              ? '#FFE066'
              : '#FF9F40'
            : style === 'autumn'
              ? i % 2 === 0
                ? '#FEF08A'
                : '#FB923C'
              : pal.glowColor;
        ctx.beginPath();
        ctx.ellipse(dx, dy, 2.5 + rng() * 1.2, 1.7 + rng() * 0.9, a, 0, Math.PI * 2);
        ctx.fill();
      }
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
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;

  // Soft ambient occlusion & directional ground shadow
  drawShadow(ctx, 4, 5, r * 1.1, r * 0.92, 0.26);
  drawShadow(ctx, 1, 2, r * 0.94, r * 0.8, 0.14);

  // Sculpted helper for smooth organic rounded boulder masses (no sharp polygon corners!)
  const makeBoulderPts = (cx: number, cy: number, rx: number, ry: number, count: number) => {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count + (rng() - 0.5) * 0.18;
      const rad = 0.82 + rng() * 0.26;
      pts.push({
        x: cx + Math.cos(a) * rx * rad,
        y: cy + Math.sin(a) * ry * rad,
      });
    }
    return pts;
  };

  // 1. Companion side boulder tucked naturally against main rock
  if (r >= 24) {
    const subAngle = 0.75 + rng() * 1.6;
    const subX = Math.cos(subAngle) * r * 0.7;
    const subY = Math.sin(subAngle) * r * 0.62;
    const subR = r * (0.42 + rng() * 0.12);
    const subPts = makeBoulderPts(subX, subY, subR, subR * 0.84, 7);
    const sg = ctx.createRadialGradient(subX - subR * 0.3, subY - subR * 0.3, 2, subX, subY, subR * 1.1);
    sg.addColorStop(0, pal.stoneLight);
    sg.addColorStop(0.55, pal.stoneColor);
    sg.addColorStop(1, shade(pal.stoneColor, -0.34));
    ctx.fillStyle = sg;
    traceSmoothClosedSpline(ctx, subPts);
    ctx.fill();
    ctx.stroke();
  }

  // 2. Main sculpted rounded boulder body (smooth Bezier spline silhouette)
  const aspect = 0.84 + rng() * 0.18;
  const mainPts = makeBoulderPts(0, 0, r, r * aspect, 10);
  const mainGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.28, r * 0.08, 0, 0, r * 1.08);
  mainGrad.addColorStop(0, shade(pal.stoneLight, 0.18));
  mainGrad.addColorStop(0.45, pal.stoneColor);
  mainGrad.addColorStop(0.84, shade(pal.stoneColor, -0.22));
  mainGrad.addColorStop(1, shade(pal.stoneColor, -0.38));

  ctx.fillStyle = mainGrad;
  traceSmoothClosedSpline(ctx, mainPts);
  ctx.fill();
  ctx.stroke();

  // Clip interior rock strata, highlights & biome caps cleanly inside rounded stone
  ctx.save();
  traceSmoothClosedSpline(ctx, mainPts);
  ctx.clip();

  // Soft lower-right ambient shadow rim
  ctx.fillStyle = 'rgba(10, 14, 24, 0.2)';
  ctx.beginPath();
  ctx.ellipse(r * 0.28, r * 0.3, r * 0.9, r * 0.72, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted upper-left stone ridge terrace (smooth curves, zero polygons!)
  const capPts = makeBoulderPts(-r * 0.14, -r * 0.14, r * 0.62, r * 0.46, 8);
  const capGrad = ctx.createLinearGradient(-r * 0.6, -r * 0.5, r * 0.3, r * 0.3);
  capGrad.addColorStop(0, shade(pal.stoneLight, 0.28));
  capGrad.addColorStop(0.6, pal.stoneLight);
  capGrad.addColorStop(1, `${pal.stoneColor}00`);
  ctx.fillStyle = capGrad;
  traceSmoothClosedSpline(ctx, capPts);
  ctx.fill();

  // Crisp sunlit specular bevel highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.26, r * 0.26, r * 0.12, -0.42, 0, Math.PI * 2);
  ctx.fill();

  // Organic curved fracture vein with bright micro-bevel edge
  const crStartX = -r * (0.14 + rng() * 0.12);
  const crStartY = -r * (0.42 + rng() * 0.12);
  const crMidX = r * 0.06;
  const crMidY = -r * 0.04;
  const crEndX = r * 0.44;
  const crEndY = r * 0.16;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.moveTo(crStartX + 1, crStartY + 1);
  ctx.quadraticCurveTo(crMidX + 1, crMidY + 1, crEndX + 1, crEndY + 1);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(20, 24, 38, 0.44)';
  ctx.beginPath();
  ctx.moveTo(crStartX, crStartY);
  ctx.quadraticCurveTo(crMidX, crMidY, crEndX, crEndY);
  ctx.moveTo(crMidX, crMidY);
  ctx.quadraticCurveTo(-r * 0.1, r * 0.14, -r * 0.26, r * 0.34);
  ctx.stroke();

  // Biome-specific natural crust (snow cap, molten seam, velvet moss, or embedded crystal)
  if (map.biome === 'frost_glacier') {
    const snowPts = makeBoulderPts(-r * 0.12, -r * 0.18, r * 0.56, r * 0.38, 8);
    ctx.fillStyle = '#F2FAFF';
    ctx.strokeStyle = 'rgba(130, 175, 210, 0.65)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    traceSmoothClosedSpline(ctx, snowPts);
    ctx.fill();
    ctx.stroke();
  } else if (map.biome === 'volcanic_ember') {
    ctx.strokeStyle = '#FF7B00';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(crStartX, crStartY);
    ctx.quadraticCurveTo(crMidX, crMidY, crEndX, crEndY);
    ctx.stroke();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.stroke();
  } else if (
    map.biome === 'enchanted_forest' ||
    map.biome === 'mushroom_swamp' ||
    map.biome === 'haunted_ruins' ||
    map.biome === 'sakura_sanctuary'
  ) {
    ctx.fillStyle = shade(pal.foliageMain, -0.05);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    traceScallopedCanopy(ctx, r * 0.26, r * 0.18, r * 0.34, r * 0.26, 6, rng, 0.18, 0.4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.foliageAlt;
    ctx.beginPath();
    ctx.ellipse(r * 0.18, r * 0.12, r * 0.16, r * 0.11, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (map.biome === 'cyber_citadel' || map.biome === 'cosmic_crystal') {
    ctx.fillStyle = pal.glowColor;
    ctx.beginPath();
    ctx.moveTo(crMidX, crMidY - 5);
    ctx.lineTo(crMidX + 7, crMidY + 1);
    ctx.lineTo(crMidX - 1, crMidY + 5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // 3. Smooth rounded satellite pebbles nestled around the boulder skirt
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  for (let k = 0; k < 3; k++) {
    const pa = rng() * Math.PI * 2;
    const pd = r * (0.98 + rng() * 0.14);
    const prx = 3.2 + rng() * 3.2;
    const pry = 2.4 + rng() * 2.2;
    ctx.fillStyle = k === 0 ? pal.stoneLight : k === 1 ? pal.stoneColor : shade(pal.stoneColor, -0.18);
    ctx.beginPath();
    ctx.ellipse(Math.cos(pa) * pd, Math.sin(pa) * pd, prx, pry, pa, 0, Math.PI * 2);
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
  const pal = map.palette;
  const L = b.halfLen * 2;
  const W = b.halfWidth * 2;
  const isWaterLike = map.waterKind === 'water' || map.waterKind === 'acid';
  const rng = mulberry32(Math.floor(b.x * 13 + b.y * 7 + map.seed));

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;

  // Helper for broken / jagged wooden plank with splintered tip
  const drawTimberPlank = (
    x: number,
    y: number,
    pw: number,
    ph: number,
    tilt: number,
    woodCol: string,
    brokenEnd: 'none' | 'top' | 'bottom' | 'cracked'
  ) => {
    ctx.save();
    ctx.translate(x + pw * 0.5, y + ph * 0.5);
    ctx.rotate(tilt);
    const hw = pw * 0.5;
    const hh = ph * 0.5;

    ctx.fillStyle = woodCol;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    if (brokenEnd === 'top') {
      ctx.moveTo(-hw, -hh + 6);
      ctx.lineTo(-hw * 0.2, -hh + 1.5);
      ctx.lineTo(hw * 0.3, -hh + 9);
      ctx.lineTo(hw, -hh + 3);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
    } else if (brokenEnd === 'bottom') {
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(hw, -hh);
      ctx.lineTo(hw, hh - 7);
      ctx.lineTo(hw * 0.25, hh - 1.5);
      ctx.lineTo(-hw * 0.35, hh - 9.5);
      ctx.lineTo(-hw, hh - 3);
    } else {
      ctx.roundRect(-hw, -hh, pw, ph, 1.2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle sunlit upper plank chamfer & wood grain streaks
    ctx.fillStyle = 'rgba(255, 248, 225, 0.1)';
    ctx.fillRect(-hw + 1, -hh + 4, Math.max(1, pw - 2), 3);
    ctx.strokeStyle = 'rgba(26, 16, 10, 0.24)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.15, -hh + 6);
    ctx.lineTo(hw * 0.2, hh - 6);
    if (brokenEnd === 'cracked') {
      ctx.moveTo(-hw, -2);
      ctx.lineTo(0, 3);
      ctx.lineTo(hw, -1);
    }
    ctx.stroke();

    // Iron nails near ends (when intact)
    ctx.fillStyle = th.rivetColor;
    if (brokenEnd !== 'top') {
      ctx.beginPath();
      ctx.arc(0, -hh + 6, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    if (brokenEnd !== 'bottom') {
      ctx.beginPath();
      ctx.arc(0, hh - 6, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  // Helper for broken / crumbling stone pillar (standing, fractured stump, or collapsed rubble)
  const drawWeatheredPillar = (px: number, py: number, mode: 'tall' | 'broken' | 'stump', pSeed: number) => {
    const pRng = mulberry32(pSeed);
    ctx.save();
    ctx.translate(px, py);
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.strokeStyle = INK_COLOR;

    // Ground/deck drop shadow
    ctx.fillStyle = 'rgba(8, 12, 24, 0.34)';
    ctx.beginPath();
    ctx.ellipse(3, 3.5, mode === 'tall' ? 10 : 8.5, mode === 'tall' ? 9 : 7.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    if (mode === 'stump') {
      // Incomplete low crumbling stone stump with fractured notches
      ctx.fillStyle = th.stoneDark;
      ctx.beginPath();
      ctx.moveTo(-7, -4);
      ctx.lineTo(-2, -7);
      ctx.lineTo(6, -5);
      ctx.lineTo(7, 3);
      ctx.lineTo(1, 7);
      ctx.lineTo(-6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lighter exposed fractured stone core
      ctx.fillStyle = th.stoneLight;
      ctx.beginPath();
      ctx.moveTo(-3.5, -2.5);
      ctx.lineTo(2.5, -3.5);
      ctx.lineTo(4, 1.5);
      ctx.lineTo(-2, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Nearby spilled stone chips
      for (let k = 0; k < 2; k++) {
        ctx.fillStyle = k === 0 ? th.stoneLight : th.stoneMain;
        ctx.beginPath();
        ctx.ellipse((k === 0 ? 10 : -9), (k === 0 ? 5 : -6), 2.8, 2, pRng() * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (mode === 'broken') {
      // Jagged half-broken stone column (chipped corner + fracture lines)
      ctx.fillStyle = th.stoneMain;
      ctx.beginPath();
      ctx.moveTo(-8, -7);
      ctx.lineTo(4, -8);
      ctx.lineTo(8, -2);
      ctx.lineTo(6, 7);
      ctx.lineTo(-3, 8);
      ctx.lineTo(-8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Chipped diagonal inner stone face
      ctx.fillStyle = th.stoneLight;
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(4, -5);
      ctx.lineTo(2, 2);
      ctx.lineTo(-5, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Deep fracture crack
      ctx.strokeStyle = 'rgba(20, 24, 34, 0.45)';
      ctx.beginPath();
      ctx.moveTo(-2, -4);
      ctx.lineTo(1, 1);
      ctx.lineTo(5, 5);
      ctx.stroke();
    } else {
      // Intact weathered stone pillar with beveled cap
      ctx.fillStyle = th.stoneMain;
      ctx.beginPath();
      ctx.roundRect(-8, -8, 16, 16, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = th.stoneLight;
      ctx.beginPath();
      ctx.roundRect(-5.5, -5.5, 11, 11, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = th.railTrim;
      ctx.beginPath();
      ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (th.hasMoss && pRng() > 0.3) {
      ctx.fillStyle = 'rgba(84, 146, 72, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-4, 4, 4.2, 2.6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (th.hasSnow) {
      ctx.fillStyle = 'rgba(244, 251, 255, 0.88)';
      ctx.beginPath();
      ctx.ellipse(-2, -3, 4.5, 2.8, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  // ---- 0. BRIDGE SURROUNDINGS & SHORELINE APPROACHES (اطراف پل ها) ----
  [-1, 1].forEach((dir) => {
    const endX = dir * (L / 2 + 12);

    // Compacted earthy approach shoulder blending bridge into riverbank
    const shoulder = ctx.createRadialGradient(endX + dir * 18, 0, 8, endX + dir * 20, 0, W * 0.78);
    shoulder.addColorStop(0, `${shade(pal.pathColor, -0.06)}CC`);
    shoulder.addColorStop(0.6, `${pal.pathColor}66`);
    shoulder.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shoulder;
    ctx.beginPath();
    ctx.ellipse(endX + dir * 22, 0, 52, W * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();

    // Irregular cobblestone stepping pads fanning out along both ends
    for (let s = 0; s < 11; s++) {
      const sx = dir * (L / 2 + 12 + rng() * 34);
      const sy = (rng() - 0.5) * (W + 18);
      const srx = 5 + rng() * 6.5;
      const sry = 3.8 + rng() * 4.5;
      ctx.fillStyle = s % 3 === 0 ? th.stoneLight : s % 3 === 1 ? th.stoneMain : shade(pal.pathColor, -0.1);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.ellipse(sx, sy, srx, sry, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Bankside mossy rocks, timber mooring pilings & shore foliage flanking approaches
    [-1, 1].forEach((side) => {
      const fx = dir * (L / 2 + 4 + rng() * 20);
      const fy = side * (W / 2 + 22 + rng() * 16);

      // Bank boulder
      ctx.fillStyle = th.stoneMain;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 9 + rng() * 5, 7 + rng() * 4, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = th.stoneLight;
      ctx.beginPath();
      ctx.ellipse(fx - 2, fy - 2, 4.5, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();

      // Driven mooring wooden stake / broken shore piling
      const px = fx - dir * 14;
      const py = side * (W / 2 + 20);
      ctx.fillStyle = shade(pal.trunkColor, -0.15);
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shade(pal.trunkColor, 0.25);
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Bank grass/fern tufts or rubble
      if (map.biome !== 'cyber_citadel' && map.biome !== 'volcanic_ember') {
        ctx.fillStyle = pal.foliageMain;
        ctx.beginPath();
        ctx.ellipse(fx + dir * 10, fy + side * 6, 6.5, 4.5, side * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });
  });

  // ---- 1. INCOMPLETE & CRUMBLING RIVER PIERS (پایه های ناقص و ستون های شکسته روی آب) ----
  const pierPositions = L > 190 ? [-L * 0.25, L * 0.25] : [0];
  for (let pi = 0; pi < pierPositions.length; pi++) {
    const px = pierPositions[pi];
    [-1, 1].forEach((side, si) => {
      const incomplete = (pi + si + Math.floor(b.x)) % 2 === 0;
      const py = side * (W / 2 + 13);

      // Soft underwater shadow around pier base
      ctx.fillStyle = 'rgba(6, 12, 24, 0.36)';
      ctx.beginPath();
      ctx.ellipse(px + 3, py + side * 2, incomplete ? 14 : 17, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Waterline foam cradling pier
      if (isWaterLike) {
        ctx.fillStyle = 'rgba(232, 248, 255, 0.5)';
        ctx.beginPath();
        ctx.moveTo(px - 16, side * (W / 2 + 2));
        ctx.quadraticCurveTo(px, py + side * 16, px + 16, side * (W / 2 + 2));
        ctx.closePath();
        ctx.fill();
      }

      if (incomplete) {
        // Incomplete broken stone pier + submerged wooden pilings sticking out
        ctx.fillStyle = th.stoneDark;
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.beginPath();
        ctx.moveTo(px - 11, side * (W / 2 - 2));
        ctx.lineTo(px - 9, side * (W / 2 + 9));
        ctx.lineTo(px - 1, side * (W / 2 + 15));
        ctx.lineTo(px + 6, side * (W / 2 + 8));
        ctx.lineTo(px + 10, side * (W / 2 - 2));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Exposed wooden river pilings beside missing stone blocks
        [-7, 8].forEach((ox) => {
          ctx.fillStyle = shade(pal.trunkColor, -0.1);
          ctx.beginPath();
          ctx.arc(px + ox, side * (W / 2 + 12), 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      } else {
        // Cracked cutwater stone pier
        ctx.fillStyle = th.stoneMain;
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.beginPath();
        ctx.moveTo(px - 12, side * (W / 2 - 2));
        ctx.lineTo(px - 11, side * (W / 2 + 10));
        ctx.quadraticCurveTo(px, side * (W / 2 + 20), px + 11, side * (W / 2 + 10));
        ctx.lineTo(px + 12, side * (W / 2 - 2));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = th.stoneLight;
        ctx.beginPath();
        ctx.moveTo(px - 8, side * (W / 2 + 1));
        ctx.lineTo(px - 7.5, side * (W / 2 + 8));
        ctx.lineTo(px + 1, side * (W / 2 + 14));
        ctx.lineTo(px + 8, side * (W / 2 + 8));
        ctx.lineTo(px + 8, side * (W / 2 + 1));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      if (th.hasSnow) {
        ctx.fillStyle = 'rgba(245, 251, 255, 0.85)';
        ctx.beginPath();
        ctx.ellipse(px - 2, side * (W / 2 + 8), 5, 3, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (th.hasMoss) {
        ctx.fillStyle = 'rgba(84, 140, 74, 0.68)';
        ctx.beginPath();
        ctx.ellipse(px + 2, side * (W / 2 + 7), 4.4, 2.6, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // ---- 2. DEEP ARCH SHADOW ON WATER BELOW ----
  const shadowGrad = ctx.createLinearGradient(0, -W / 2, 0, W / 2 + 18);
  shadowGrad.addColorStop(0, 'rgba(8, 12, 26, 0.28)');
  shadowGrad.addColorStop(0.55, 'rgba(6, 10, 22, 0.48)');
  shadowGrad.addColorStop(1, 'rgba(6, 10, 22, 0.14)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.roundRect(-L / 2 + 5, -W / 2 + 8, L - 4, W + 8, 8);
  ctx.fill();

  // ---- 3. CRUMBLING FLARED STONE ABUTMENTS ----
  [-1, 1].forEach((dir) => {
    const outerX = dir * (L / 2 + 18);
    const innerX = dir * (L / 2 - 12);
    const flare = W / 2 + 16;
    const neck = W / 2 + 6;

    ctx.fillStyle = 'rgba(10, 14, 24, 0.28)';
    ctx.beginPath();
    ctx.moveTo(innerX, -neck + 3);
    ctx.lineTo(outerX + dir * 2, -flare + 3);
    ctx.lineTo(outerX + dir * 2, flare + 5);
    ctx.lineTo(innerX, neck + 5);
    ctx.closePath();
    ctx.fill();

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

    // Irregular weathered masonry cap blocks (with 1 chipped/missing corner)
    const blockCount = 6;
    const blockH = (flare * 2 - 6) / blockCount;
    for (let i = 0; i < blockCount; i++) {
      if (i === (dir === 1 ? 1 : 4)) continue; // weathered gap!
      const by = -flare + 3 + i * blockH;
      const bw = 11 + (i % 2) * 2;
      const bx = dir === 1 ? outerX - bw - 2 : outerX + 2;
      ctx.fillStyle = i % 2 === 0 ? th.stoneLight : shade(th.stoneMain, 0.1);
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
  });

  // ---- 4. UNDER-DECK DARK BEAMS & STRINGERS (visible through broken plank gaps!) ----
  ctx.fillStyle = 'rgba(12, 14, 22, 0.72)';
  ctx.fillRect(-L / 2 + 2, -W / 2 + 4, L - 4, W - 8);
  [-W * 0.34, 0, W * 0.34].forEach((by) => {
    ctx.fillStyle = th.isStoneDeck ? th.stoneDark : shade(th.deckBase, -0.45);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.fillRect(-L / 2 + 2, by - 4.5, L - 4, 9);
    ctx.strokeRect(-L / 2 + 2, by - 4.5, L - 4, 9);
  });

  // ---- 5. RICH WEATHERED DECK SURFACE WITH BROKEN PLANKS & PATCHES ----
  if (th.isStoneDeck) {
    const colW = th.isAlloy ? 26 : 22;
    const rows = Math.max(4, Math.round((W - 14) / 14));
    const rowH = (W - 14) / rows;
    for (let r = 0; r < rows; r++) {
      const y = -W / 2 + 7 + r * rowH;
      const offset = (r % 2) * (colW * 0.5);
      for (let x = -L / 2 + 4 - offset; x < L / 2 - 4; x += colW) {
        const sx = Math.max(-L / 2 + 4, x);
        const ex = Math.min(L / 2 - 4, x + colW);
        const bw = ex - sx;
        if (bw < 5) continue;
        const hVal = rng();
        // Occasional missing/shattered slab revealing dark under-beam
        if (hVal < 0.08 && Math.abs(sx) < L * 0.38) continue;

        ctx.fillStyle =
          hVal > 0.65
            ? shade(th.deckBase, 0.1)
            : hVal < 0.32
              ? shade(th.deckBase, -0.14)
              : th.deckBase;
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.beginPath();
        ctx.roundRect(sx + 0.6, y + 0.6, bw - 1.2, rowH - 1.2, 1.4);
        ctx.fill();
        ctx.stroke();

        // Chipped edge or stone fracture line
        if (hVal > 0.72) {
          ctx.strokeStyle = 'rgba(18, 20, 30, 0.42)';
          ctx.beginPath();
          ctx.moveTo(sx + 3, y + 2);
          ctx.lineTo(sx + bw * 0.55, y + rowH * 0.55);
          ctx.lineTo(sx + bw - 3, y + rowH * 0.35);
          ctx.stroke();
        }
      }
    }

    // Broken / makeshift wooden repair boards nailed across damaged stone spans
    const patchSpots = [
      { px: -L * 0.22, py: -W * 0.14, rot: 0.18 },
      { px: L * 0.16, py: W * 0.12, rot: -0.22 },
    ];
    for (const ps of patchSpots) {
      ctx.save();
      ctx.translate(ps.px, ps.py);
      ctx.rotate(ps.rot);
      drawTimberPlank(-14, -18, 10, 36, 0, shade(pal.bridgeColor, 0.04), 'none');
      drawTimberPlank(-2, -16, 9, 32, 0.12, shade(pal.bridgeColor, -0.14), 'top');
      ctx.restore();
    }
  } else {
    // Individual weathered wooden planks with gaps, slight jitter & splintered broken planks!
    const plankPitch = 12.5;
    let idx = 0;
    for (let px = -L / 2 + 4; px < L / 2 - 10; px += plankPitch) {
      const pw = Math.min(10.5, L / 2 - 4 - px);
      const roll = rng();
      const toneShift = (rng() - 0.5) * 0.22;
      const woodCol = shade(idx % 2 === 0 ? th.deckBase : th.deckAlt, toneShift);
      const tilt = (rng() - 0.5) * 0.045;

      // Occasional missing or half-snapped plank revealing dark beams & river glimpse below
      if (roll < 0.08 && Math.abs(px) < L * 0.38) {
        // Two broken plank stubs pointing inward with jagged wood splinters!
        drawTimberPlank(px, -W / 2 + 5, pw, W * 0.34, tilt - 0.04, woodCol, 'bottom');
        drawTimberPlank(px, W * 0.12, pw, W * 0.38 - 5, tilt + 0.05, shade(woodCol, -0.08), 'top');
      } else if (roll < 0.22) {
        // Half-broken plank notched at one side
        drawTimberPlank(
          px,
          -W / 2 + 5,
          pw,
          W - 10,
          tilt,
          woodCol,
          idx % 2 === 0 ? 'top' : 'bottom'
        );
      } else {
        drawTimberPlank(
          px,
          -W / 2 + 5,
          pw,
          W - 10,
          tilt,
          woodCol,
          roll > 0.84 ? 'cracked' : 'none'
        );
      }
      idx++;
    }

    // Crooked angled repair plank nailed over worn center
    drawTimberPlank(-L * 0.12, -W * 0.28, 9.5, W * 0.56, 0.26, shade(th.deckBase, 0.18), 'none');
  }

  // Worn foot-traffic shadow patina down center
  ctx.fillStyle = 'rgba(255, 245, 220, 0.06)';
  ctx.fillRect(-L / 2 + 6, -W * 0.18, L - 12, W * 0.36);

  // ---- 6. BROKEN STONE COLUMNS, INCOMPLETE RAILINGS & SAGGING ROPES ----
  const postCount = L > 190 ? 6 : 5;
  [-1, 1].forEach((side) => {
    const railLineY = side * (W / 2 + 2.5);
    const curbY = side === -1 ? -W / 2 - 2 : W / 2 - 5;

    // Broken / incomplete low stone curb sections along edge
    ctx.fillStyle = th.stoneMain;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    const curbSegs = 3;
    const segLen = (L - 12) / curbSegs;
    for (let cs = 0; cs < curbSegs; cs++) {
      if (cs === 1 && side === 1 && Math.floor(b.x) % 2 === 0) continue; // broken missing curb section
      const cx0 = -L / 2 + 6 + cs * segLen;
      ctx.fillRect(cx0, curbY, segLen - 6, 7);
      ctx.strokeRect(cx0, curbY, segLen - 6, 7);
    }

    const postXs: number[] = [];
    const postModes: ('tall' | 'broken' | 'stump')[] = [];
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1);
      const px = -L / 2 + 8 + t * (L - 16);
      const rMode = rng();
      const mode: 'tall' | 'broken' | 'stump' =
        i === 0 || i === postCount - 1
          ? rMode < 0.28
            ? 'broken'
            : 'tall'
          : rMode < 0.34
            ? 'stump'
            : rMode < 0.72
              ? 'broken'
              : 'tall';
      postXs.push(px);
      postModes.push(mode);
    }

    // Broken timber handrail beams & sagging rope spans between surviving posts
    for (let i = 0; i < postCount - 1; i++) {
      const x0 = postXs[i];
      const x1 = postXs[i + 1];
      const m0 = postModes[i];
      const m1 = postModes[i + 1];
      if (m0 === 'stump' && m1 === 'stump') {
        // Completely collapsed section — maybe just a snapped timber stub
        ctx.fillStyle = shade(th.railMain, -0.2);
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.save();
        ctx.translate(x0 + 8, railLineY);
        ctx.rotate(side * 0.22);
        ctx.fillRect(0, -2.5, 11, 5);
        ctx.strokeRect(0, -2.5, 11, 5);
        ctx.restore();
      } else if (m0 === 'stump' || m1 === 'stump') {
        // Snapped / tilted broken wooden rail dangling downward
        const anchorX = m0 !== 'stump' ? x0 : x1;
        const dirSign = m0 !== 'stump' ? 1 : -1;
        const spanLen = (x1 - x0) * 0.56;
        ctx.save();
        ctx.translate(anchorX, railLineY);
        ctx.rotate(dirSign * side * 0.14);
        ctx.fillStyle = th.railMain;
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.beginPath();
        ctx.moveTo(0, -3.2);
        ctx.lineTo(dirSign * spanLen, -2.5);
        ctx.lineTo(dirSign * (spanLen - 4), 1.2);
        ctx.lineTo(dirSign * spanLen, 3.2);
        ctx.lineTo(0, 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (rng() < 0.45) {
        // Sagging weathered rope railing curving gently over river
        ctx.strokeStyle = '#C9A875';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x0, railLineY);
        ctx.quadraticCurveTo((x0 + x1) * 0.5, railLineY + side * 6.5, x1, railLineY);
        ctx.stroke();
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.stroke();
      } else {
        // Intact molded timber/stone top rail span
        ctx.fillStyle = th.railMain;
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.beginPath();
        ctx.roundRect(x0, railLineY - 3.6, x1 - x0, 7.2, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = th.railTop;
        ctx.fillRect(x0 + 2, railLineY - 2.6, x1 - x0 - 4, 2);
      }
    }

    // Draw the standing / broken / stump stone columns on top of rail joints
    for (let i = 0; i < postCount; i++) {
      drawWeatheredPillar(
        postXs[i],
        railLineY,
        postModes[i],
        Math.floor(b.x * 31 + b.y * 17 + i * 97 + (side > 0 ? 500 : 0))
      );

      // Warm glowing lantern perched on tall corner pillars
      if ((i === 0 || i === postCount - 1) && postModes[i] === 'tall') {
        const lx = postXs[i];
        const ly = railLineY;
        const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26);
        glow.addColorStop(0, `${th.lanternGlow}D0`);
        glow.addColorStop(0.45, `${th.lanternGlow}3A`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, ly, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = th.lanternGlow;
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        ctx.beginPath();
        ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(lx - 1, ly - 1, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // ---- 7. SCATTERED ORGANIC MOSS, PETALS & SNOW ON DECK ----
  if (th.hasPetals) {
    ctx.fillStyle = '#FFD2E4';
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse((rng() - 0.5) * L * 0.72, (rng() - 0.5) * W * 0.65, 2.8, 1.7, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (th.hasSnow) {
    ctx.fillStyle = 'rgba(246, 251, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-L * 0.28, -W * 0.36, 13, 4.2, 0.15, 0, Math.PI * 2);
    ctx.ellipse(L * 0.24, W * 0.34, 15, 4.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (th.hasMoss) {
    ctx.fillStyle = 'rgba(84, 142, 74, 0.58)';
    ctx.beginPath();
    ctx.ellipse(-L * 0.22, W * 0.34, 10, 4.2, 0.2, 0, Math.PI * 2);
    ctx.ellipse(L * 0.3, -W * 0.35, 9, 3.8, -0.25, 0, Math.PI * 2);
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
  const rot = rng() * Math.PI * 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;
  drawShadow(ctx, 2, 3, r * 1.02, r * 0.82, 0.22);

  // Unified scalloped bush silhouette (no messy intersecting circle outlines!)
  const bushGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r * 1.02);
  bushGrad.addColorStop(0, shade(pal.foliageAlt, 0.24));
  bushGrad.addColorStop(0.5, pal.foliageMain);
  bushGrad.addColorStop(1, shade(pal.foliageMain, -0.32));

  ctx.fillStyle = bushGrad;
  traceScallopedCanopy(ctx, 0, 0, r * 0.88, r * 0.78, 8, rng, 0.22, rot);
  ctx.fill();
  ctx.stroke();

  // Internal shaded rim & sunlit leaf tufts clipped cleanly inside shrub
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(12, 18, 30, 0.16)';
  ctx.beginPath();
  ctx.arc(r * 0.24, r * 0.24, r * 0.82, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.foliageAlt;
  ctx.globalAlpha = 0.72;
  traceScallopedCanopy(ctx, -r * 0.18, -r * 0.2, r * 0.45, r * 0.36, 6, rng, 0.18, rot);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Delicate internal leaf arc highlights
  ctx.strokeStyle = 'rgba(255, 255, 240, 0.26)';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.arc(-r * 0.15, -r * 0.18, r * 0.42, Math.PI * 1.05, Math.PI * 1.8);
  ctx.stroke();
  ctx.restore();

  // Tiny blooming wildflowers, berries, or snow tufts
  if (map.biome !== 'cyber_citadel' && rng() > 0.15) {
    const count = 4;
    for (let i = 0; i < count; i++) {
      const fx = (rng() - 0.5) * r * 1.05;
      const fy = (rng() - 0.5) * r * 0.8;
      if (map.biome === 'sakura_sanctuary' || map.biome === 'enchanted_forest') {
        ctx.fillStyle =
          map.biome === 'sakura_sanctuary'
            ? i % 2 === 0
              ? '#FFF0F6'
              : '#FF85A1'
            : i % 2 === 0
              ? '#FFF3B0'
              : pal.glowColor;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(fx - 0.6, fy - 0.6, 0.9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = map.biome === 'frost_glacier' ? '#E0F2FE' : pal.glowColor;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.1 + rng() * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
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

  // 6. RICH SMOOTH DOUBLE-BANK RIVERS & LAKES
  if (river) {
    const strokePts = (lw: number, col: string) => {
      const pts = river.pts;
      if (pts.length < 2) return;
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      ctx.stroke();
    };
    strokePts(river.width * 2 + 48, `${shade(pal.foliageMain, -0.2)}55`);
    strokePts(river.width * 2 + 30, shade(pal.pathColor, -0.08));
    strokePts(river.width * 2 + 12, pal.waterRim);
    strokePts(river.width * 2, pal.waterColor);
    strokePts(river.width * 1.22, pal.waterDeep);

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

  // 7. WALKABLE BRIDGES (padded for bridge surroundings & approaches)
  for (const br of bridges) {
    if (!intersectsRect(br.x, br.y, Math.max(br.halfLen, br.halfWidth) + 78, rx0, ry0, rx1, ry1)) continue;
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

function traceSmoothCurvePts(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[]
) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
}

/**
 * Draws live animated S-curved waves, organic shoreline foam laps, swirling eddies,
 * expanding lake ripples, and bridge pier wakes in world coordinates. Optionally redraws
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

  // ---- 1. ANIMATED RIVERS (smooth organic curves & flowing wavelets — NO straight lines!) ----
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
      const margin = river.width + 140;

      // A. Smooth curved bank-hugging foam laps (quadratic splines, zero jagged corners!)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const foamStep = isWide ? 80 : 28;
      for (const side of [-1, 1]) {
        const softRun: { x: number; y: number }[] = [];
        const flushSoft = () => {
          if (softRun.length >= 2) {
            ctx.strokeStyle = st.foamSoft;
            ctx.lineWidth = (st.mode === 'lava' ? 11 : 8.5) * strokeBoost;
            traceSmoothCurvePts(ctx, softRun);
            ctx.stroke();
          }
          softRun.length = 0;
        };

        for (let d = 0; d <= totalLen; d += foamStep) {
          const sp = sampleRiverAtDist(segs, totalLen, d);
          if (!intersectsRect(sp.x, sp.y, margin, rx0, ry0, rx1, ry1)) {
            flushSoft();
            continue;
          }
          const lap =
            Math.sin(nowSec * (st.mode === 'lava' ? 1.3 : 2.3) + d * 0.022 + side * 1.6) * 5.2 +
            Math.cos(d * 0.048 - nowSec * 1.4) * 2.4;
          const off = side * (river.width - 7 + lap);
          softRun.push({ x: sp.x + sp.nx * off, y: sp.y + sp.ny * off });
        }
        flushSoft();

        // Scalloped foam arcs drifting along both shorelines
        if (st.mode !== 'ice') {
          const arcStep = isWide ? 140 : 62;
          const arcCount = Math.ceil(totalLen / arcStep);
          ctx.strokeStyle = st.foamColor;
          ctx.lineWidth = (st.mode === 'lava' ? 3 : 2.1) * strokeBoost;
          for (let i = 0; i < arcCount; i++) {
            const dist = (i * arcStep + nowSec * st.speed * 0.38 * (side > 0 ? 1 : 0.88)) % totalLen;
            const sp = sampleRiverAtDist(segs, totalLen, dist);
            if (!intersectsRect(sp.x, sp.y, margin, rx0, ry0, rx1, ry1)) continue;
            const lap = Math.sin(nowSec * 2.6 + dist * 0.026 + side * 2.1) * 4.2;
            const px = sp.x + sp.nx * side * (river.width - 12 + lap);
            const py = sp.y + sp.ny * side * (river.width - 12 + lap);
            const span = (13 + (i % 3) * 4) * strokeBoost;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(Math.atan2(sp.ty, sp.tx));
            ctx.globalAlpha = 0.45 + 0.35 * Math.sin(nowSec * 2.8 + i * 1.9);
            ctx.beginPath();
            ctx.moveTo(-span, 0);
            ctx.quadraticCurveTo(0, -side * 5.2 * strokeBoost, span, 0);
            ctx.stroke();
            ctx.restore();
          }
          ctx.globalAlpha = 1;
        }
      }

      // B. Flowing sinuous S-shaped water wavelets & curled crescent waves (replaces straight dashed stripes!)
      const waveletSpacing = isWide ? 140 : 68;
      const waveletCount = Math.ceil(totalLen / waveletSpacing);
      for (let i = 0; i < waveletCount; i++) {
        const laneSeed = (i * 0.6180339887 + map.seed * 0.013) % 1;
        const speedMul = 0.78 + (i % 4) * 0.14;
        const travel = (i * waveletSpacing + nowSec * st.speed * speedMul) % totalLen;
        const sp = sampleRiverAtDist(segs, totalLen, travel);
        if (!intersectsRect(sp.x, sp.y, margin, rx0, ry0, rx1, ry1)) continue;

        const laneNorm = (laneSeed - 0.5) * 1.28; // across inner ~64% of river width
        const driftWob = Math.sin(nowSec * 2.1 + i * 1.7) * 5.5;
        const wx = sp.x + sp.nx * (laneNorm * river.width + driftWob);
        const wy = sp.y + sp.ny * (laneNorm * river.width + driftWob);
        const shimmer = 0.36 + 0.54 * (0.5 + 0.5 * Math.sin(nowSec * 2.8 + i * 1.43));
        const halfL = (20 + (i % 3) * 8) * strokeBoost;
        const amp = (5.5 + (i % 2) * 3.5) * strokeBoost * (i % 2 === 0 ? 1 : -1);

        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(Math.atan2(sp.ty, sp.tx));
        ctx.globalAlpha = shimmer;

        if (st.mode === 'ice') {
          ctx.fillStyle = st.glintColor;
          ctx.beginPath();
          ctx.moveTo(0, -4.5 * strokeBoost);
          ctx.lineTo(13 * strokeBoost, 0);
          ctx.lineTo(0, 4.5 * strokeBoost);
          ctx.lineTo(-13 * strokeBoost, 0);
          ctx.closePath();
          ctx.fill();
        } else if (st.mode === 'lava') {
          // Swirling glowing magma ribbon S-fold
          ctx.strokeStyle = i % 2 === 0 ? st.ribbonA : st.crestColor;
          ctx.lineWidth = (3.2 + (i % 2)) * strokeBoost;
          ctx.beginPath();
          ctx.moveTo(-halfL, amp * 0.4);
          ctx.bezierCurveTo(-halfL * 0.35, -amp * 1.15, halfL * 0.35, amp * 1.15, halfL, -amp * 0.4);
          ctx.stroke();

          if (i % 3 === 0) {
            ctx.fillStyle = st.glintColor;
            ctx.beginPath();
            ctx.arc(0, 0, 3.2 * strokeBoost, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Graceful S-wave current ribbon
          ctx.strokeStyle = i % 3 === 0 ? st.ribbonB : st.ribbonA;
          ctx.lineWidth = (2.1 + (i % 2) * 0.8) * strokeBoost;
          ctx.beginPath();
          ctx.moveTo(-halfL, amp * 0.45);
          ctx.bezierCurveTo(
            -halfL * 0.35,
            -amp * 1.25,
            halfL * 0.35,
            amp * 1.25,
            halfL,
            -amp * 0.45
          );
          ctx.stroke();

          // Secondary curved crescent crest + curl sparkle on every 2nd wavelet
          if (i % 2 === 0) {
            const cw = halfL * 0.62;
            ctx.strokeStyle = st.crestColor;
            ctx.lineWidth = 1.8 * strokeBoost;
            ctx.beginPath();
            ctx.moveTo(-cw * 0.4, -cw * 0.72);
            ctx.quadraticCurveTo(cw * 0.55, 0, -cw * 0.4, cw * 0.72);
            ctx.stroke();

            ctx.fillStyle = st.glintColor;
            ctx.beginPath();
            ctx.arc(cw * 0.16, 0, 1.7 * strokeBoost, 0, Math.PI * 2);
            ctx.fill();
          }

          // Delicate spiral water eddy curl on every 5th wavelet
          if (i % 5 === 0 && !isWide) {
            ctx.strokeStyle = st.rippleColor;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(halfL * 0.65, -amp * 0.4, 5.2, 0.2, Math.PI * 1.55);
            ctx.stroke();
          }
        }

        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // C. Animated V-shaped whitewater wakes & swirling eddies downstream from bridge piers
      if (st.mode !== 'ice') {
        for (const br of world.bridges) {
          if (!intersectsRect(br.x, br.y, Math.max(br.halfLen, br.halfWidth) + 120, rx0, ry0, rx1, ry1)) continue;
          const L = br.halfLen * 2;
          const W = br.halfWidth * 2;
          const pierOffsets = L > 190 ? [-L * 0.25, L * 0.25] : [0];

          ctx.save();
          ctx.translate(br.x, br.y);
          ctx.rotate(br.angle);
          const flowSign = 1;
          const pulse = Math.sin(nowSec * 3.8 + br.x * 0.01);

          for (const px of pierOffsets) {
            // Upstream foam cushion gently lapping against pier nose
            ctx.strokeStyle = st.foamColor;
            ctx.lineWidth = (2.6 + pulse * 0.6) * strokeBoost;
            ctx.beginPath();
            ctx.arc(px, -flowSign * (W / 2 + 12), 16 + pulse * 2.2, Math.PI + 0.35, -0.35);
            ctx.stroke();

            // Trailing S-curved V-wake plumes & side eddy curls downstream
            for (let w = 0; w < 3; w++) {
              const phase = (nowSec * 0.9 + w * 0.33 + Math.abs(px) * 0.005) % 1;
              const dist = W / 2 + 14 + phase * 64;
              const spread = 12 + phase * 26;
              ctx.globalAlpha = (1 - phase) * 0.58;
              ctx.strokeStyle = st.foamColor;
              ctx.lineWidth = (2.4 - phase * 1.1) * strokeBoost;
              ctx.beginPath();
              ctx.moveTo(px - spread, flowSign * dist);
              ctx.quadraticCurveTo(px, flowSign * (dist - 12), px + spread, flowSign * dist);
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
      ctx.lineWidth = (r === 0 ? 2.6 : 4.0) * strokeBoost;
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

    // C. Drifting S-curved interior wave ribbons & sparkles
    if (st.mode === 'ice') {
      const sweep = ((nowSec * 0.16) % 1) * (lk.rx * 2.8) - lk.rx * 1.4;
      const grad = ctx.createLinearGradient(sweep - 55, -lk.ry, sweep + 55, lk.ry);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-lk.rx, -lk.ry, lk.rx * 2, lk.ry * 2);
    } else {
      const waveCount = isWide ? 6 : 10;
      const wrng = mulberry32(lk.seed + 313);
      for (let i = 0; i < waveCount; i++) {
        const baseX = (wrng() - 0.5) * lk.rx * 1.3;
        const baseY = (wrng() - 0.5) * lk.ry * 1.15;
        const driftX = Math.sin(nowSec * (0.7 + (i % 3) * 0.2) + i * 1.7) * 20;
        const driftY = Math.cos(nowSec * 0.9 + i * 2.3) * 6;
        const span = (19 + (i % 3) * 8) * strokeBoost;
        const waveAmp = (4.5 + (i % 2) * 2.5) * strokeBoost;
        const alpha = 0.28 + 0.36 * (0.5 + 0.5 * Math.sin(nowSec * 2.0 + i * 1.4));

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = st.crestColor;
        ctx.lineWidth = (2.0 + (i % 2) * 0.5) * strokeBoost;
        ctx.beginPath();
        ctx.moveTo(baseX + driftX - span, baseY + driftY + waveAmp * 0.4);
        ctx.bezierCurveTo(
          baseX + driftX - span * 0.35,
          baseY + driftY - waveAmp,
          baseX + driftX + span * 0.35,
          baseY + driftY + waveAmp,
          baseX + driftX + span,
          baseY + driftY - waveAmp * 0.4
        );
        ctx.stroke();

        if (i % 2 === 0) {
          ctx.fillStyle = st.glintColor;
          ctx.beginPath();
          ctx.arc(baseX + driftX, baseY + driftY, 1.9 * strokeBoost, 0, Math.PI * 2);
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
      if (!intersectsRect(br.x, br.y, Math.max(br.halfLen, br.halfWidth) + 78, rx0, ry0, rx1, ry1)) continue;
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

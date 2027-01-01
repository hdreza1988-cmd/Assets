import { ArenaMapDefinition, MapDividerKind, MapTreeStyle, MapWeatherKind } from '../types/map';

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

export interface WaterfallDef {
  kind: 'cliff' | 'terrace';
  x: number;
  y: number;
  width: number;
  dropH: number;
  feedLen: number;
  feedAngle: number;
  seed: number;
}

export interface StreamDef {
  pts: { x: number; y: number }[];
  width: number;
  seed: number;
  isMountain: boolean;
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
  seed: number;
}

export interface WaterPuddle {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  seed: number;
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

export interface IslandDef {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  seed: number;
}

export interface IsletDef {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  seed: number;
  hasTree: boolean;
}

export interface DockDef {
  x: number;
  y: number;
  angle: number;
  len: number;
  seed: number;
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
  islands: IslandDef[];
  islets: IsletDef[];
  docks: DockDef[];
  dividerKind: MapDividerKind;
  spawnCenter: { x: number; y: number };
  river: RiverDef | null;
  bridges: BridgeDef[];
  lakes: LakeDef[];
  streams: StreamDef[];
  waterfalls: WaterfallDef[];
  puddles: WaterPuddle[];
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

function pointInBridge(px: number, py: number, b: BridgeDef, pad = 0, widthPad = -6): boolean {
  const dx = px - b.x;
  const dy = py - b.y;
  const c = Math.cos(-b.angle);
  const s = Math.sin(-b.angle);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  return Math.abs(lx) <= b.halfLen + pad && Math.abs(ly) <= Math.max(12, b.halfWidth + widthPad);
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

function getWobblyRadiusMul(seed: number, angle: number, amp = 0.12): number {
  const s1 = (seed % 97) * 0.13;
  const s2 = ((seed * 7) % 101) * 0.19;
  const s3 = ((seed * 13) % 89) * 0.23;
  return (
    1 +
    Math.sin(angle * 3 + s1) * amp * 0.58 +
    Math.cos(angle * 5 + s2) * amp * 0.34 +
    Math.sin(angle * 7 + s3) * amp * 0.18
  );
}

function traceWobblyShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  segs = 36,
  amp = 0.12
) {
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const m = getWobblyRadiusMul(seed, a, amp);
    const px = cx + Math.cos(a) * rx * m;
    const py = cy + Math.sin(a) * ry * m;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function appendWobblyIslandPath(
  ctx: CanvasRenderingContext2D,
  isl: IslandDef,
  expand = 0,
  ox = 0,
  oy = 0,
  segs = 44
) {
  const c = Math.cos(isl.rot);
  const s = Math.sin(isl.rot);
  const rx = Math.max(20, isl.rx + expand);
  const ry = Math.max(20, isl.ry + expand);
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const m = getWobblyRadiusMul(isl.seed, a, 0.09);
    const lx = Math.cos(a) * rx * m;
    const ly = Math.sin(a) * ry * m;
    const wx = isl.x + ox + lx * c - ly * s;
    const wy = isl.y + oy + lx * s + ly * c;
    if (i === 0) ctx.moveTo(wx, wy);
    else ctx.lineTo(wx, wy);
  }
  ctx.closePath();
}

function pointInIsland(px: number, py: number, isl: IslandDef, pad = 0): boolean {
  const dx = px - isl.x;
  const dy = py - isl.y;
  const c = Math.cos(-isl.rot);
  const s = Math.sin(-isl.rot);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const ang = Math.atan2(ly / Math.max(1, isl.ry), lx / Math.max(1, isl.rx));
  const wob = getWobblyRadiusMul(isl.seed, ang, 0.09);
  const rx = Math.max(16, isl.rx * wob + pad);
  const ry = Math.max(16, isl.ry * wob + pad);
  return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
}

function pointInAnyIsland(px: number, py: number, islands: IslandDef[], pad = 0): boolean {
  for (let i = 0; i < islands.length; i++) {
    if (pointInIsland(px, py, islands[i], pad)) return true;
  }
  return false;
}

function getIslandShoreToward(
  isl: IslandDef,
  tx: number,
  ty: number,
  inset = 26
): { x: number; y: number } {
  const dx = tx - isl.x;
  const dy = ty - isl.y;
  const c = Math.cos(-isl.rot);
  const s = Math.sin(-isl.rot);
  const dlx = dx * c - dy * s;
  const dly = dx * s + dy * c;
  const ang = Math.atan2(dly / Math.max(1, isl.ry), dlx / Math.max(1, isl.rx));
  const wob = getWobblyRadiusMul(isl.seed, ang, 0.09);
  const ex = Math.max(20, isl.rx * wob - inset) * Math.cos(ang);
  const ey = Math.max(20, isl.ry * wob - inset) * Math.sin(ang);
  const wc = Math.cos(isl.rot);
  const ws = Math.sin(isl.rot);
  return {
    x: isl.x + ex * wc - ey * ws,
    y: isl.y + ex * ws + ey * wc,
  };
}

function buildIslandsAndBridges(
  map: ArenaMapDefinition,
  w: number,
  h: number,
  rng: () => number
): {
  islands: IslandDef[];
  bridges: BridgeDef[];
  roads: RoadDef[];
  spawnCenter: { x: number; y: number };
} {
  const islands: IslandDef[] = [];
  const bridges: BridgeDef[] = [];
  const roads: RoadDef[] = [];

  const mk = (
    nx: number,
    ny: number,
    rx: number,
    ry: number,
    rot = 0
  ) => {
    islands.push({
      x: w * nx,
      y: h * ny,
      rx,
      ry,
      rot: rot + (rng() - 0.5) * 0.14,
      seed: Math.floor(rng() * 100000) + islands.length * 197,
    });
  };

  let links: [number, number][] = [];
  let parallelSpans: { a: number; b: number; offset: number }[] = [];

  switch (map.layout) {
    case 'four_quad_cross':
      // Reference: Four Corners + Center / Central Hub
      mk(0.5, 0.5, 760, 560, 0);
      mk(0.19, 0.23, 1320, 960, -0.08);
      mk(0.81, 0.23, 1320, 960, 0.1);
      mk(0.19, 0.77, 1320, 960, 0.1);
      mk(0.81, 0.77, 1320, 960, -0.08);
      links = [
        [0, 1],
        [0, 2],
        [0, 3],
        [0, 4],
        [1, 2],
        [3, 4],
        [1, 3],
        [2, 4],
      ];
      break;

    case 'twin_halves':
      mk(0.24, 0.5, 1920, 2480, 0.04);
      mk(0.76, 0.5, 1920, 2480, -0.04);
      parallelSpans = [
        { a: 0, b: 1, offset: -1250 },
        { a: 0, b: 1, offset: 0 },
        { a: 0, b: 1, offset: 1250 },
      ];
      break;

    case 'three_step_chain':
      // Reference: Island Chain (S-Curve across the sea)
      mk(0.5, 0.5, 980, 740, 0.12);
      mk(0.15, 0.22, 1080, 760, -0.14);
      mk(0.22, 0.74, 1120, 820, 0.18);
      mk(0.78, 0.26, 1120, 820, 0.16);
      mk(0.85, 0.78, 1080, 760, -0.12);
      links = [
        [1, 2],
        [2, 0],
        [0, 3],
        [3, 4],
        [1, 3],
      ];
      break;

    case 'central_citadel_ring':
      // Reference: Large Central Island + 6 radial satellite citadel islands
      mk(0.5, 0.5, 1660, 1180, 0);
      mk(0.16, 0.21, 920, 680, -0.18);
      mk(0.5, 0.13, 860, 560, 0);
      mk(0.84, 0.21, 920, 680, 0.18);
      mk(0.84, 0.79, 920, 680, -0.18);
      mk(0.5, 0.87, 860, 560, 0);
      mk(0.16, 0.79, 920, 680, 0.18);
      links = [
        [0, 1],
        [0, 2],
        [0, 3],
        [0, 4],
        [0, 5],
        [0, 6],
        [1, 2],
        [3, 4],
        [5, 6],
      ];
      break;

    case 'five_archipelago':
      // Reference: Four Islands + compact strategic center watchtower island
      mk(0.5, 0.5, 580, 480, 0);
      mk(0.22, 0.24, 1520, 1120, -0.06);
      mk(0.78, 0.24, 1520, 1120, 0.06);
      mk(0.22, 0.76, 1520, 1120, 0.06);
      mk(0.78, 0.76, 1520, 1120, -0.06);
      links = [
        [1, 2],
        [2, 4],
        [4, 3],
        [3, 1],
        [0, 1],
        [0, 4],
      ];
      break;

    case 'hourglass_strait':
      mk(0.5, 0.23, 3850, 1160, 0);
      mk(0.5, 0.77, 3850, 1160, 0);
      mk(0.5, 0.5, 620, 420, 0);
      links = [
        [0, 2],
        [2, 1],
      ];
      parallelSpans = [
        { a: 0, b: 1, offset: -2150 },
        { a: 0, b: 1, offset: 2150 },
      ];
      break;

    case 'crescent_atoll':
      // Reference: Spiral Map / Spiral Path (7 islands curving outward from center)
      mk(0.5, 0.5, 760, 620, 0);
      mk(0.65, 0.44, 560, 460, 0.35);
      mk(0.54, 0.24, 720, 500, -0.15);
      mk(0.26, 0.29, 860, 660, 0.45);
      mk(0.18, 0.67, 900, 740, -0.3);
      mk(0.52, 0.84, 1020, 600, 0.1);
      mk(0.84, 0.67, 940, 740, -0.4);
      links = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
        [0, 4],
      ];
      break;

    case 'diamond_islands':
      // Reference: Archipelago Cluster (central hub + asymmetric clustered islands)
      mk(0.49, 0.51, 860, 700, 0.08);
      mk(0.19, 0.24, 1040, 820, -0.2);
      mk(0.55, 0.17, 980, 640, 0.12);
      mk(0.84, 0.34, 920, 780, -0.15);
      mk(0.76, 0.8, 1080, 780, 0.2);
      mk(0.22, 0.78, 1140, 820, 0.14);
      links = [
        [0, 1],
        [0, 2],
        [0, 3],
        [0, 4],
        [0, 5],
        [1, 2],
        [2, 3],
        [3, 4],
        [5, 1],
      ];
      break;

    case 'forest_clearings_4':
      mk(0.5, 0.5, 580, 460, 0);
      mk(0.22, 0.26, 1320, 940, 0.15);
      mk(0.78, 0.26, 1320, 940, -0.15);
      mk(0.22, 0.74, 1320, 940, -0.15);
      mk(0.78, 0.74, 1320, 940, 0.15);
      links = [
        [0, 1],
        [0, 2],
        [0, 3],
        [0, 4],
        [1, 2],
        [3, 4],
      ];
      break;

    case 'six_stepping_stones':
      // Reference: Multiple Islands Grid / Multiple Clusters (9 interconnected islands in 3x3 network)
      mk(0.5, 0.5, 760, 580, 0.05);
      mk(0.18, 0.2, 860, 640, -0.14);
      mk(0.5, 0.17, 780, 540, 0.08);
      mk(0.82, 0.2, 880, 640, 0.12);
      mk(0.16, 0.52, 760, 620, 0.16);
      mk(0.84, 0.52, 760, 620, -0.16);
      mk(0.18, 0.82, 880, 640, 0.12);
      mk(0.5, 0.84, 780, 540, -0.06);
      mk(0.82, 0.82, 880, 640, -0.14);
      links = [
        [1, 2],
        [2, 3],
        [4, 0],
        [0, 5],
        [6, 7],
        [7, 8],
        [1, 4],
        [4, 6],
        [2, 0],
        [0, 7],
        [3, 5],
        [5, 8],
      ];
      break;

    case 'split_trident':
      mk(0.26, 0.5, 1880, 2320, 0);
      mk(0.76, 0.24, 1620, 1120, -0.12);
      mk(0.76, 0.76, 1620, 1120, 0.12);
      links = [
        [0, 1],
        [0, 2],
        [1, 2],
      ];
      break;

    case 'dual_bastions_center':
      mk(0.5, 0.5, 980, 920, 0);
      mk(0.16, 0.5, 1200, 2240, 0);
      mk(0.84, 0.5, 1200, 2240, 0);
      parallelSpans = [
        { a: 1, b: 0, offset: -260 },
        { a: 1, b: 0, offset: 260 },
        { a: 0, b: 2, offset: -260 },
        { a: 0, b: 2, offset: 260 },
      ];
      break;

    case 'seven_lagoon_isles':
      // Reference: Ring Structure / Ring Pattern (6-island outer circle + central hub)
      mk(0.5, 0.5, 860, 680, 0);
      mk(0.18, 0.28, 860, 660, -0.2);
      mk(0.5, 0.14, 920, 560, 0);
      mk(0.82, 0.28, 860, 660, 0.2);
      mk(0.82, 0.72, 860, 660, -0.2);
      mk(0.5, 0.86, 920, 560, 0);
      mk(0.18, 0.72, 860, 660, 0.2);
      links = [
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
        [6, 1],
        [0, 2],
        [0, 5],
        [0, 1],
        [0, 4],
      ];
      break;

    case 'serpent_bank_islands':
      mk(0.5, 0.5, 840, 720, 0.1);
      mk(0.2, 0.31, 1480, 1580, -0.1);
      mk(0.22, 0.8, 1340, 880, 0.14);
      mk(0.78, 0.21, 1420, 980, -0.14);
      mk(0.8, 0.71, 1500, 1580, 0.1);
      links = [
        [1, 2],
        [1, 0],
        [0, 3],
        [0, 4],
        [3, 4],
      ];
      break;

    case 'grand_sanctum_crossroads':
    default:
      // Reference: Cross Layout / Cross Shape (+ cardinal 4 arms + center hub)
      mk(0.5, 0.5, 980, 780, 0);
      mk(0.5, 0.14, 1280, 600, 0);
      mk(0.5, 0.86, 1280, 600, 0);
      mk(0.15, 0.5, 920, 1080, 0);
      mk(0.85, 0.5, 920, 1080, 0);
      links = [
        [0, 1],
        [0, 2],
        [0, 3],
        [0, 4],
      ];
      break;
  }

  const landingByIsland: { x: number; y: number }[][] = islands.map(() => []);

  const addSpanBridge = (aIdx: number, bIdx: number, lateralOffset = 0) => {
    const islA = islands[aIdx];
    const islB = islands[bIdx];
    if (!islA || !islB) return;

    const dx = islB.x - islA.x;
    const dy = islB.y - islA.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    const pA = getIslandShoreToward(
      islA,
      islB.x + nx * lateralOffset,
      islB.y + ny * lateralOffset,
      28
    );
    const pB = getIslandShoreToward(
      islB,
      islA.x + nx * lateralOffset,
      islA.y + ny * lateralOffset,
      28
    );

    const span = Math.hypot(pB.x - pA.x, pB.y - pA.y);
    if (span < 35) {
      const midX = (pA.x + pB.x) * 0.5;
      const midY = (pA.y + pB.y) * 0.5;
      bridges.push({
        x: midX,
        y: midY,
        angle: Math.atan2(dy, dx),
        halfLen: 92,
        halfWidth: 56,
      });
    } else {
      bridges.push({
        x: (pA.x + pB.x) * 0.5,
        y: (pA.y + pB.y) * 0.5,
        angle: Math.atan2(pB.y - pA.y, pB.x - pA.x),
        halfLen: span * 0.5 + 30,
        halfWidth: 58,
      });
    }

    landingByIsland[aIdx].push(pA);
    landingByIsland[bIdx].push(pB);

    // Winding cobblestone roads across each island connecting centers to the wooden bridges
    roads.push(buildRoadDef(islA.x, islA.y, pA.x, pA.y, 40, rng));
    roads.push(buildRoadDef(pB.x, pB.y, islB.x, islB.y, 40, rng));
  };

  for (const [a, b] of links) {
    addSpanBridge(a, b, 0);
  }
  for (const ps of parallelSpans) {
    addSpanBridge(ps.a, ps.b, ps.offset);
  }

  // Internal perimeter loop roads on multi-bridge islands (matching reference road networks)
  for (let i = 0; i < islands.length; i++) {
    const isl = islands[i];
    const pts = landingByIsland[i];
    if (pts.length < 2 || isl.rx < 760) continue;
    const sorted = [...pts].sort(
      (a, b) => Math.atan2(a.y - isl.y, a.x - isl.x) - Math.atan2(b.y - isl.y, b.x - isl.x)
    );
    for (let k = 0; k < sorted.length && k < 4; k++) {
      const p0 = sorted[k];
      const p1 = sorted[(k + 1) % sorted.length];
      // Mid-ring waypoint pulled inward 38% toward island center so roads curve nicely inside the island
      const q0x = isl.x + (p0.x - isl.x) * 0.62;
      const q0y = isl.y + (p0.y - isl.y) * 0.62;
      const q1x = isl.x + (p1.x - isl.x) * 0.62;
      const q1y = isl.y + (p1.y - isl.y) * 0.62;
      roads.push(buildRoadDef(q0x, q0y, q1x, q1y, 26, rng));
    }
  }

  return {
    islands,
    bridges,
    roads,
    spawnCenter: { x: islands[0].x, y: islands[0].y },
  };
}

function pointInLake(px: number, py: number, lake: LakeDef, pad = 0): boolean {
  const dx = px - lake.x;
  const dy = py - lake.y;
  const c = Math.cos(-lake.rot);
  const s = Math.sin(-lake.rot);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const ang = Math.atan2(ly / Math.max(1, lake.ry), lx / Math.max(1, lake.rx));
  const wob = getWobblyRadiusMul(lake.seed, ang, 0.11);
  const rx = lake.rx * wob + pad;
  const ry = lake.ry * wob + pad;
  return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
}

function buildLakes(
  map: ArenaMapDefinition,
  islands: IslandDef[],
  bridges: BridgeDef[],
  spawnCenter: { x: number; y: number },
  rng: () => number
): LakeDef[] {
  if (!map.features.hasLake) return [];
  const lakes: LakeDef[] = [];
  for (let i = 0; i < islands.length && lakes.length < 3; i++) {
    const isl = islands[i];
    if (isl.rx < 1100 || isl.ry < 850) continue;
    const rx = Math.min(260, isl.rx * 0.22);
    const ry = Math.min(180, isl.ry * 0.2);
    const lx = isl.x + (rng() - 0.5) * isl.rx * 0.45;
    const ly = isl.y + (rng() - 0.5) * isl.ry * 0.45;
    if (Math.hypot(lx - spawnCenter.x, ly - spawnCenter.y) < rx + 260) continue;
    if (!pointInIsland(lx, ly, isl, -(Math.max(rx, ry) + 95))) continue;
    if (bridges.some((b) => pointInBridge(lx, ly, b, Math.max(rx, ry) + 60, Math.max(rx, ry) + 40))) continue;
    lakes.push({ x: lx, y: ly, rx, ry, rot: (rng() - 0.5) * 0.6, seed: Math.floor(rng() * 100000) });
  }
  return lakes;
}

function isForestOrMountainMap(map: ArenaMapDefinition): { isForest: boolean; isMountain: boolean } {
  const isForest =
    map.stage === 1 ||
    map.stage === 6 ||
    map.stage === 9 ||
    map.stage === 14 ||
    map.biome === 'enchanted_forest' ||
    map.biome === 'sakura_sanctuary' ||
    map.biome === 'mushroom_swamp' ||
    map.dividerKind === 'dense_forest';
  const isMountain =
    map.stage === 5 ||
    map.stage === 7 ||
    map.stage === 15 ||
    map.dividerKind === 'deep_canyon';
  return { isForest, isMountain };
}

function getCascadePalette(map: ArenaMapDefinition) {
  const pal = map.palette;
  if (map.waterKind === 'lava') {
    return {
      body: '#FF7B00',
      bright: '#FFD166',
      deep: '#B83308',
      rim: '#4A251B',
      foam: '#FFF3B0',
      foamSoft: 'rgba(255, 198, 72, 0.36)',
      crest: 'rgba(255, 240, 148, 0.85)',
      mist: 'rgba(255, 155, 56, 0.24)',
      glint: '#FFFBEB',
      isLava: true,
      isIce: false,
    };
  }
  if (map.waterKind === 'ice') {
    return {
      body: '#5EC8F5',
      bright: '#D4F4FF',
      deep: '#247BA8',
      rim: '#406B84',
      foam: '#FFFFFF',
      foamSoft: 'rgba(218, 246, 255, 0.42)',
      crest: 'rgba(255, 255, 255, 0.82)',
      mist: 'rgba(232, 250, 255, 0.3)',
      glint: '#FFFFFF',
      isLava: false,
      isIce: true,
    };
  }
  // Mountain deep-canyon & dragon citadel stages use 'void' waterKind globally; give their
  // mountain waterfalls & brooks fresh crystalline alpine turquoise-white water!
  if (map.waterKind === 'void') {
    return {
      body: '#32B5E5',
      bright: '#9CE9FF',
      deep: '#196A96',
      rim: '#2A4A64',
      foam: '#F4FCFF',
      foamSoft: 'rgba(176, 240, 255, 0.38)',
      crest: 'rgba(255, 255, 255, 0.84)',
      mist: 'rgba(226, 249, 255, 0.28)',
      glint: '#FFFFFF',
      isLava: false,
      isIce: false,
    };
  }
  if (map.waterKind === 'acid') {
    return {
      body: pal.waterColor,
      bright: '#C4FF9E',
      deep: pal.waterDeep,
      rim: pal.waterRim,
      foam: '#EBFFDE',
      foamSoft: 'rgba(182, 255, 148, 0.34)',
      crest: 'rgba(238, 255, 224, 0.78)',
      mist: 'rgba(214, 255, 196, 0.24)',
      glint: '#FFFFF0',
      isLava: false,
      isIce: false,
    };
  }
  return {
    body: pal.waterColor,
    bright: shade(pal.waterColor, 0.34),
    deep: pal.waterDeep,
    rim: pal.waterRim,
    foam: '#F4FCFF',
    foamSoft: rgbaFromHex(pal.waterRim, 0.4),
    crest: 'rgba(255, 255, 255, 0.82)',
    mist: 'rgba(235, 250, 255, 0.28)',
    glint: '#FFFFFF',
    isLava: false,
    isIce: false,
  };
}

function buildWaterfallsAndStreams(
  map: ArenaMapDefinition,
  islands: IslandDef[],
  lakes: LakeDef[],
  bridges: BridgeDef[],
  docks: DockDef[],
  spawnCenter: { x: number; y: number },
  rng: () => number
): { waterfalls: WaterfallDef[]; streams: StreamDef[] } {
  const waterfalls: WaterfallDef[] = [];
  const streams: StreamDef[] = [];
  const { isForest, isMountain } = isForestOrMountainMap(map);
  const isNatureHeavy = isForest || isMountain;
  const divider = map.dividerKind;

  // 1. CLIFF WATERFALLS along south-facing island cliffs (sea, wide_river, deep_canyon)
  if (
    islands.length > 0 &&
    map.biome !== 'cyber_citadel' &&
    (divider === 'sea' || divider === 'wide_river' || divider === 'deep_canyon')
  ) {
    const targetCliffFalls = isNatureHeavy ? 6 : divider === 'wide_river' ? 4 : 3;
    const cliffOrigins: { x: number; y: number; islIdx: number }[] = [];

    for (let attempt = 0; attempt < 48 && waterfalls.length < targetCliffFalls; attempt++) {
      const islIdx = attempt % islands.length;
      const isl = islands[islIdx];
      if (isl.rx < 440 || isl.ry < 360) continue;

      // South-facing angles so cascading 2.5D drop reads cleanly over cliff walls
      const ang = Math.PI * (0.24 + rng() * 0.52);
      const tx = isl.x + Math.cos(ang) * (isl.rx + 280);
      const ty = isl.y + Math.sin(ang) * (isl.ry + 280);
      const shore = getIslandShoreToward(isl, tx, ty, 3);

      if (bridges.some((b) => pointInBridge(shore.x, shore.y, b, 138, 118))) continue;
      if (docks.some((d) => Math.hypot(shore.x - d.x, shore.y - d.y) < 135)) continue;
      if (Math.hypot(shore.x - spawnCenter.x, shore.y - spawnCenter.y) < 230) continue;

      let overlapsNeighbor = false;
      for (let j = 0; j < islands.length; j++) {
        if (j !== islIdx && pointInIsland(shore.x, shore.y, islands[j], 95)) {
          overlapsNeighbor = true;
          break;
        }
      }
      if (overlapsNeighbor) continue;

      if (waterfalls.some((w) => Math.hypot(shore.x - w.x, shore.y - w.y) < 340)) continue;

      const dropH =
        divider === 'deep_canyon'
          ? 48 + rng() * 14
          : 29 + rng() * 11;
      const width = (isNatureHeavy ? 32 : 26) + rng() * 20;
      const feedLen = 78 + rng() * 78;
      const feedAngle = (rng() - 0.5) * 0.48;

      waterfalls.push({
        kind: 'cliff',
        x: shore.x,
        y: shore.y,
        width,
        dropH,
        feedLen,
        feedAngle,
        seed: Math.floor(rng() * 100000),
      });
      cliffOrigins.push({ x: shore.x, y: shore.y, islIdx });
    }

    // Add winding mountain/forest brooks feeding up to 2 cliff waterfalls on large islands
    const maxCliffStreams = isNatureHeavy ? 2 : 1;
    let builtCliffStreams = 0;
    for (const orig of cliffOrigins) {
      if (builtCliffStreams >= maxCliffStreams) break;
      const isl = islands[orig.islIdx];
      if (!isl || isl.rx < 780) continue;
      const wf = waterfalls.find((w) => w.x === orig.x && w.y === orig.y);
      if (!wf) continue;
      const endX = wf.x + Math.sin(wf.feedAngle) * (wf.feedLen * 0.72);
      const endY = wf.y - Math.cos(wf.feedAngle) * (wf.feedLen * 0.72);
      const startAngle = -Math.PI * 0.5 + (rng() - 0.5) * 0.9;
      const startDist = Math.min(isl.rx, isl.ry) * (0.34 + rng() * 0.24);
      const startX = endX + Math.cos(startAngle) * startDist;
      const startY = endY + Math.sin(startAngle) * startDist;
      if (!pointInIsland(startX, startY, isl, -110)) continue;
      if (Math.hypot(startX - spawnCenter.x, startY - spawnCenter.y) < 230) continue;

      const pts: { x: number; y: number }[] = [];
      const steps = 10;
      const dx = endX - startX;
      const dy = endY - startY;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const phase = rng() * Math.PI * 2;
      const amp = 46 + rng() * 42;
      let validPath = true;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const env = Math.sin(t * Math.PI);
        const wob = Math.sin(t * Math.PI * 2.2 + phase) * amp * env;
        const px = startX + dx * t + nx * wob;
        const py = startY + dy * t + ny * wob;
        if (!pointInIsland(px, py, isl, -35)) {
          validPath = false;
          break;
        }
        if (Math.hypot(px - spawnCenter.x, py - spawnCenter.y) < 175) {
          validPath = false;
          break;
        }
        pts.push({ x: px, y: py });
      }
      if (validPath && pts.length >= 4) {
        streams.push({
          pts,
          width: wf.width * 0.42,
          seed: Math.floor(rng() * 100000),
          isMountain,
        });
        builtCliffStreams++;
      }
    }
  }

  // 2. TERRACE WATERFALLS pouring from mossy rocky ledges into every lake!
  for (const lk of lakes) {
    const tilt = (rng() - 0.5) * 0.42;
    const wx = lk.x + Math.sin(tilt) * (lk.rx * 0.24);
    const wy = lk.y - lk.ry * 0.84;
    const width = Math.max(24, Math.min(42, lk.rx * 0.24));
    const dropH = 26 + rng() * 12;
    waterfalls.push({
      kind: 'terrace',
      x: wx,
      y: wy,
      width,
      dropH,
      feedLen: 56 + rng() * 48,
      feedAngle: tilt * 0.65,
      seed: Math.floor(rng() * 100000),
    });
  }

  // 3. SCENIC FOREST & MOUNTAIN WINDING BROOKS across large islands (especially forest/mountain/dense_forest stages)
  const targetTotalStreams = isNatureHeavy ? 4 : divider === 'wide_river' ? 2 : 1;
  if (map.biome !== 'cyber_citadel') {
    for (let i = 0; i < islands.length * 2 && streams.length < targetTotalStreams; i++) {
      const isl = islands[i % islands.length];
      if (isl.rx < 980 || isl.ry < 740) continue;

      const angA = (i * 1.4 + rng() * 0.8) % (Math.PI * 2);
      const angB = angA + Math.PI * (0.65 + rng() * 0.55);
      const rA = Math.min(isl.rx, isl.ry) * (0.48 + rng() * 0.22);
      const rB = Math.min(isl.rx, isl.ry) * (0.48 + rng() * 0.22);
      const ax = isl.x + Math.cos(angA) * rA;
      const ay = isl.y + Math.sin(angA) * rA;
      const bx = isl.x + Math.cos(angB) * rB;
      const by = isl.y + Math.sin(angB) * rB;

      const pts: { x: number; y: number }[] = [];
      const steps = 12;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      if (len < 360) continue;
      const nx = -dy / len;
      const ny = dx / len;
      const phase = rng() * Math.PI * 2;
      const amp = 68 + rng() * 58;
      let ok = true;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const env = Math.sin(t * Math.PI);
        const wob =
          Math.sin(t * Math.PI * 2.5 + phase) * amp * env +
          Math.cos(t * Math.PI * 4.5 + phase) * amp * 0.22 * env;
        const px = ax + dx * t + nx * wob;
        const py = ay + dy * t + ny * wob;
        if (!pointInIsland(px, py, isl, -95)) {
          ok = false;
          break;
        }
        if (Math.hypot(px - spawnCenter.x, py - spawnCenter.y) < 220) {
          ok = false;
          break;
        }
        if (bridges.some((b) => pointInBridge(px, py, b, 90, 68))) {
          ok = false;
          break;
        }
        if (lakes.some((lk) => pointInLake(px, py, lk, 55))) {
          ok = false;
          break;
        }
        pts.push({ x: px, y: py });
      }
      if (!ok || pts.length < 6) continue;
      // Avoid overlapping an existing stream on the same island
      const tooClose = streams.some((st) =>
        st.pts.some((ep) => pts.some((np) => Math.hypot(ep.x - np.x, ep.y - np.y) < 150))
      );
      if (tooClose) continue;

      streams.push({
        pts,
        width: (isMountain ? 17 : 15) + rng() * 6,
        seed: Math.floor(rng() * 100000),
        isMountain,
      });
    }
  }

  return { waterfalls, streams };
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
const MAX_WORLD_DATA_CACHE = 8;

export function getMapWorldData(map: ArenaMapDefinition): MapWorldData {
  const hit = worldDataCache.get(map.id);
  if (hit) {
    // Refresh LRU order
    worldDataCache.delete(map.id);
    worldDataCache.set(map.id, hit);
    return hit;
  }

  const w = WORLD_W;
  const h = WORLD_H;
  const rng = mulberry32(map.seed);
  const { islands, bridges, roads, spawnCenter } = buildIslandsAndBridges(map, w, h, rng);
  const dividerKind = map.dividerKind;
  const river = null as RiverDef | null;
  const lakes = buildLakes(map, islands, bridges, spawnCenter, rng);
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
    // Must reside cleanly on solid island terrain (away from shoreline drop-offs)
    if (!pointInAnyIsland(x, y, islands, -(boundPad + 54))) return false;
    // Keep spawn plaza open for fair combat start
    if (Math.hypot(x - spawnCenter.x, y - spawnCenter.y) < padFromCenter + boundPad) return false;
    for (const b of bridges) {
      if (pointInBridge(x, y, b, boundPad + 68, boundPad + 36)) return false;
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

  // 1. RUINED TOWERS & OUTER ISLAND STRONGHOLD KEEPERS
  const towerCandidates: { x: number; y: number }[] = [];
  for (let i = 1; i < islands.length; i++) {
    const isl = islands[i];
    const ang = rng() * Math.PI * 2;
    const dist = Math.min(isl.rx, isl.ry) * 0.24;
    towerCandidates.push({
      x: isl.x + Math.cos(ang) * dist,
      y: isl.y + Math.sin(ang) * dist,
    });
  }
  for (let i = 0; i < islands.length; i++) {
    const isl = islands[i];
    const ang = rng() * Math.PI * 2;
    towerCandidates.push({
      x: isl.x + Math.cos(ang) * isl.rx * 0.5,
      y: isl.y + Math.sin(ang) * isl.ry * 0.5,
    });
  }
  const towerGoal = Math.max(8, Math.min(14, map.features.towerCount + 7));
  let placedTowers = 0;
  for (let i = 0; i < towerCandidates.length && placedTowers < towerGoal; i++) {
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
      placedTowers++;
    }
  }

  // 2. RUINED HOUSES & STRONGHOLD COURTYARD BUILDINGS (distributed across all islands!)
  const houseGoal = Math.max(20, map.features.ruinCount + 18);
  for (let i = 0; i < houseGoal; i++) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const targetIsl = islands[(i + attempt) % islands.length];
      const angI = rng() * Math.PI * 2;
      const distF = 0.22 + rng() * 0.52;
      const hx =
        attempt < 20
          ? targetIsl.x + Math.cos(angI) * targetIsl.rx * distF
          : 240 + rng() * (w - 480);
      const hy =
        attempt < 20
          ? targetIsl.y + Math.sin(angI) * targetIsl.ry * distF
          : 220 + rng() * (h - 440);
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

  // 7. ISLAND SCENIC TREES + MASSIVE IMPASSABLE DENSE FOREST DIVIDER WALLS
  const treeCount = Math.round(320 + map.features.treeDensity * 220);
  for (let i = 0; i < treeCount; i++) {
    const tr = 34 + rng() * 26;
    const colR = tr * 0.54;
    for (let attempt = 0; attempt < 5; attempt++) {
      const isl = islands[(i + attempt) % islands.length];
      const ang = rng() * Math.PI * 2;
      const distRatio = 0.25 + rng() * 0.68;
      const wob = getWobblyRadiusMul(isl.seed, ang, 0.09);
      const lx = Math.cos(ang) * isl.rx * wob * distRatio;
      const ly = Math.sin(ang) * isl.ry * wob * distRatio;
      const tx = isl.x + lx * Math.cos(isl.rot) - ly * Math.sin(isl.rot);
      const ty = isl.y + lx * Math.sin(isl.rot) + ly * Math.cos(isl.rot);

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

  // If this map uses a dense_forest divider between islands, pack huge thick woodland outside all islands & bridges!
  if (dividerKind === 'dense_forest') {
    for (let i = 0; i < 950; i++) {
      const tx = 60 + rng() * (w - 120);
      const ty = 60 + rng() * (h - 120);
      if (pointInAnyIsland(tx, ty, islands, -12)) continue;
      if (bridges.some((b) => pointInBridge(tx, ty, b, 46, 38))) continue;
      const tr = 44 + rng() * 34;
      pushCircle({
        kind: 'tree',
        x: tx,
        y: ty,
        r: tr * 0.6,
        drawR: tr,
        style: map.treeStyle,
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

  // 9. FINE MICRO-DETAILS (rich grass tufts, wildflowers, pebbles, petals, cracked flagstones, mini-mushrooms, moss, ferns, clover, stepping stones)
  const detailKinds: GroundDetail['kind'][] = [
    'tuft',
    'tuft',
    'tuft',
    'tuft',
    'tuft',
    'pebble',
    'pebble',
    'flower',
    'flower',
    'petal',
    'moss',
    'moss',
    'mushroom_mini',
    'cobble',
    'fern',
    'fern',
    'fern',
    'clover',
    'clover',
    'crack',
    'stepping_stone',
  ];
  for (let i = 0; i < 2650; i++) {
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
    const dr = 3.8 + rng() * 7.2;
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

  // 10. PRECOMPUTED DETERMINISTIC TERRAIN LAYERS (island-aware hills, hollows & patches)
  const tRng = mulberry32(map.seed + 55);
  const terraces: TerrainEllipse[] = [];
  if (islands.length > 0) {
    const totalTerraces = Math.max(44, Math.min(72, islands.length * 7));
    for (let i = 0; i < totalTerraces; i++) {
      const isl = islands[i % islands.length];
      const ang = tRng() * Math.PI * 2;
      const radialDist = 0.14 + tRng() * 0.56;
      const tx = Math.max(120, Math.min(w - 120, isl.x + Math.cos(ang) * isl.rx * radialDist));
      const ty = Math.max(120, Math.min(h - 120, isl.y + Math.sin(ang) * isl.ry * radialDist));
      const scaleMul = Math.max(0.58, Math.min(1.12, Math.min(isl.rx, isl.ry) / 480));
      terraces.push({
        x: tx,
        y: ty,
        rx: (170 + tRng() * 230) * scaleMul,
        ry: (115 + tRng() * 160) * scaleMul,
        rot: tRng() * Math.PI,
        variant: i % 2,
        seed: Math.floor(tRng() * 100000),
      });
    }
  } else {
    for (let i = 0; i < 48; i++) {
      terraces.push({
        x: tRng() * w,
        y: tRng() * h,
        rx: 220 + tRng() * 340,
        ry: 150 + tRng() * 240,
        rot: tRng() * Math.PI,
        variant: i % 2,
        seed: Math.floor(tRng() * 100000),
      });
    }
  }

  const patches: TerrainEllipse[] = [];
  for (let i = 0; i < 360; i++) {
    patches.push({
      x: tRng() * w,
      y: tRng() * h,
      rx: 105 + tRng() * 280,
      ry: 74 + tRng() * 195,
      rot: tRng() * Math.PI,
      variant: i % 3,
      seed: Math.floor(tRng() * 100000),
    });
  }

  // 10b. NATURAL SHALLOW WATER PUDDLES & VERNAL POOLS (settled in low hollows & island meadows)
  const puddles: WaterPuddle[] = [];
  if (map.biome !== 'cyber_citadel') {
    const targetPuddles = map.biome === 'desert_oasis' ? 32 : map.biome === 'volcanic_ember' ? 40 : 96;
    const hollows = terraces.filter((t) => t.variant === 1);
    const pointNearRoad = (qx: number, qy: number, pad: number) => {
      for (const rd of roads) {
        for (let rIdx = 0; rIdx < rd.pts.length - 1; rIdx++) {
          if (pointToSegment(qx, qy, rd.pts[rIdx].x, rd.pts[rIdx].y, rd.pts[rIdx + 1].x, rd.pts[rIdx + 1].y).dist < pad) {
            return true;
          }
        }
      }
      return false;
    };

    for (let i = 0; i < targetPuddles * 5 && puddles.length < targetPuddles; i++) {
      let px = 0;
      let py = 0;
      if (hollows.length > 0 && i % 2 === 0) {
        const hol = hollows[i % hollows.length];
        const ha = tRng() * Math.PI * 2;
        const hd = tRng() * 0.62;
        px = Math.max(110, Math.min(w - 110, hol.x + Math.cos(ha) * hol.rx * hd));
        py = Math.max(110, Math.min(h - 110, hol.y + Math.sin(ha) * hol.ry * hd));
      } else if (islands.length > 0) {
        const isl = islands[i % islands.length];
        const ia = tRng() * Math.PI * 2;
        const id = 0.18 + tRng() * 0.64;
        px = Math.max(110, Math.min(w - 110, isl.x + Math.cos(ia) * isl.rx * id));
        py = Math.max(110, Math.min(h - 110, isl.y + Math.sin(ia) * isl.ry * id));
      } else {
        px = 110 + tRng() * (w - 220);
        py = 110 + tRng() * (h - 220);
      }
      const prx = 28 + tRng() * 52;
      const pry = prx * (0.58 + tRng() * 0.28);
      if (!isAreaClear(px, py, prx * 0.7, 250, prx + 8)) continue;
      if (pointNearRoad(px, py, prx + 26)) continue;
      let bad = false;
      for (const pd of puddles) {
        if (Math.hypot(px - pd.x, py - pd.y) < prx + pd.rx + 34) {
          bad = true;
          break;
        }
      }
      if (bad) continue;
      puddles.push({
        x: px,
        y: py,
        rx: prx,
        ry: pry,
        rot: tRng() * Math.PI,
        seed: Math.floor(tRng() * 100000),
      });
    }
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
        seed: Math.floor(tRng() * 100000),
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

  // Decorative uninhabited sea stacks / rocky islets outside walkable islands & bridges
  const islets: IsletDef[] = [];
  if (dividerKind !== 'dense_forest') {
    for (let i = 0; i < 180 && islets.length < 24; i++) {
      const ix = 220 + tRng() * (w - 440);
      const iy = 180 + tRng() * (h - 360);
      const irx = 64 + tRng() * 118;
      const iry = irx * (0.58 + tRng() * 0.32);
      if (pointInAnyIsland(ix, iy, islands, irx + 110)) continue;
      if (bridges.some((b) => pointInBridge(ix, iy, b, irx + 85, irx + 85))) continue;
      if (islets.some((o) => Math.hypot(ix - o.x, iy - o.y) < irx + o.rx + 120)) continue;
      islets.push({
        x: ix,
        y: iy,
        rx: irx,
        ry: iry,
        rot: tRng() * Math.PI,
        seed: Math.floor(tRng() * 100000),
        hasTree: dividerKind !== 'deep_canyon' && tRng() > 0.32,
      });
    }
  }

  // Small weathered wooden piers / coastal jetties projecting out from beaches
  const docks: DockDef[] = [];
  if (dividerKind === 'sea' || dividerKind === 'wide_river') {
    for (let i = 0; i < islands.length && docks.length < 8; i++) {
      const isl = islands[i];
      for (let k = 0; k < 2 && docks.length < 8; k++) {
        const ang = (i * 1.9 + k * Math.PI + tRng() * 0.7) % (Math.PI * 2);
        const tx = isl.x + Math.cos(ang) * (isl.rx + 300);
        const ty = isl.y + Math.sin(ang) * (isl.ry + 300);
        const shore = getIslandShoreToward(isl, tx, ty, -8);
        if (bridges.some((b) => pointInBridge(shore.x, shore.y, b, 130, 120))) continue;
        // Skip dock if shore point is actually inside a neighboring overlapping island
        let crowded = false;
        for (let j = 0; j < islands.length; j++) {
          if (j !== i && pointInIsland(shore.x, shore.y, islands[j], 90)) {
            crowded = true;
            break;
          }
        }
        if (crowded) continue;
        docks.push({
          x: shore.x,
          y: shore.y,
          angle: Math.atan2(shore.y - isl.y, shore.x - isl.x),
          len: 68 + tRng() * 44,
          seed: Math.floor(tRng() * 100000),
        });
      }
    }
  }

  const { waterfalls, streams } = buildWaterfallsAndStreams(
    map,
    islands,
    lakes,
    bridges,
    docks,
    spawnCenter,
    rng
  );

  const world: MapWorldData = {
    map,
    w,
    h,
    islands,
    islets,
    docks,
    dividerKind,
    spawnCenter,
    river,
    bridges,
    lakes,
    streams,
    waterfalls,
    puddles,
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

  if (worldDataCache.size >= MAX_WORLD_DATA_CACHE) {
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

    // 3. Solid Organic Shoreline Lakes
    for (const lk of world.lakes) {
      const dx = px - lk.x;
      const dy = py - lk.y;
      const c = Math.cos(-lk.rot);
      const s = Math.sin(-lk.rot);
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      const ang = Math.atan2(ly / Math.max(1, lk.ry), lx / Math.max(1, lk.rx));
      const wob = getWobblyRadiusMul(lk.seed, ang, 0.11);
      const rx = lk.rx * wob + radius;
      const ry = lk.ry * wob + radius;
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

    // 5. Island & Bridge Containment (keeps entities on islands & wooden bridges, out of sea/canyon/dense woods!)
    if (world.islands.length > 0) {
      const shorePad = radius * 0.65;
      const onBridge = world.bridges.some((br) =>
        pointInBridge(px, py, br, 16, -shorePad)
      );
      const onIsland = pointInAnyIsland(px, py, world.islands, -shorePad);

      if (!onBridge && !onIsland) {
        let bestX = world.spawnCenter.x;
        let bestY = world.spawnCenter.y;
        let bestDist = Infinity;

        for (const isl of world.islands) {
          const dx = px - isl.x;
          const dy = py - isl.y;
          const c = Math.cos(-isl.rot);
          const s = Math.sin(-isl.rot);
          const lx = dx * c - dy * s;
          const ly = dx * s + dy * c;
          const ang = Math.atan2(ly / Math.max(1, isl.ry), lx / Math.max(1, isl.rx));
          const wob = getWobblyRadiusMul(isl.seed, ang, 0.09);
          const irx = Math.max(20, isl.rx * wob - shorePad);
          const iry = Math.max(20, isl.ry * wob - shorePad);
          const norm = Math.sqrt((lx * lx) / (irx * irx) + (ly * ly) / (iry * iry)) || 1;
          const clx = lx / norm;
          const cly = ly / norm;
          const wc = Math.cos(isl.rot);
          const ws = Math.sin(isl.rot);
          const cx = isl.x + clx * wc - cly * ws;
          const cy = isl.y + clx * ws + cly * wc;
          const dist = Math.hypot(px - cx, py - cy);
          if (dist < bestDist) {
            bestDist = dist;
            bestX = cx;
            bestY = cy;
          }
        }

        for (const br of world.bridges) {
          const dx = px - br.x;
          const dy = py - br.y;
          const c = Math.cos(-br.angle);
          const s = Math.sin(-br.angle);
          const lx = dx * c - dy * s;
          const ly = dx * s + dy * c;
          const maxLx = br.halfLen + 14;
          const maxLy = Math.max(12, br.halfWidth - shorePad);
          const clx = Math.max(-maxLx, Math.min(maxLx, lx));
          const cly = Math.max(-maxLy, Math.min(maxLy, ly));
          const wc = Math.cos(br.angle);
          const ws = Math.sin(br.angle);
          const cx = br.x + clx * wc - cly * ws;
          const cy = br.y + clx * ws + cly * wc;
          const dist = Math.hypot(px - cx, py - cy);
          if (dist < bestDist) {
            bestDist = dist;
            bestX = cx;
            bestY = cy;
          }
        }

        px = bestX;
        py = bestY;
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
  const sc = world.spawnCenter;
  if (test(sc.x, sc.y)) return { x: sc.x, y: sc.y };
  for (let ring = 1; ring <= 10; ring++) {
    const dist = ring * 40;
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      const tx = sc.x + Math.cos(a) * dist;
      const ty = sc.y + Math.sin(a) * dist;
      if (test(tx, ty)) return { x: tx, y: ty };
    }
  }
  return resolveMapCollisions(sc.x, sc.y, radius, world);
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

function rgbaFromHex(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function drawLeafBlade(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  wid: number,
  angle: number,
  fill: string,
  veinColor: string | null = null,
  outline = true
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-len * 0.1, 0);
  ctx.quadraticCurveTo(len * 0.38, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.38, wid, -len * 0.1, 0);
  ctx.closePath();
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 0.45;
    ctx.stroke();
  }
  if (veinColor) {
    ctx.strokeStyle = veinColor;
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.78, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTurfAndPebbles(
  ctx: CanvasRenderingContext2D,
  r: number,
  pal: ArenaMapDefinition['palette'],
  rng: () => number,
  isSnow = false,
  isDead = false
) {
  // Mossy/grassy root turf patch
  if (!isDead && !isSnow) {
    ctx.fillStyle = rgbaFromHex(shade(pal.foliageMain, -0.22), 0.58);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.05, r * 0.44, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small sprouting grass blades around root collar
    for (let g = 0; g < 6; g++) {
      const gx = (rng() - 0.5) * r * 0.68;
      const gy = r * (0.04 + (rng() - 0.5) * 0.14);
      const gh = Math.max(4, r * (0.14 + rng() * 0.1));
      const tilt = (gx >= 0 ? 1 : -1) * (0.25 + rng() * 0.35);
      ctx.fillStyle = g % 2 === 0 ? pal.foliageAlt : pal.foliageMain;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 0.45;
      ctx.beginPath();
      ctx.moveTo(gx - 1.3, gy);
      ctx.quadraticCurveTo(gx + tilt * 2, gy - gh * 0.6, gx + tilt * 4, gy - gh);
      ctx.quadraticCurveTo(gx + 1.3, gy - gh * 0.45, gx + 1.3, gy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (isSnow) {
    ctx.fillStyle = 'rgba(226, 242, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.05, r * 0.44, r * 0.19, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2-3 small grey pebbles/stones tucked beside tree roots (as seen in atlas)
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  for (let p = 0; p < 3; p++) {
    const px = (p === 0 ? -1 : p === 1 ? 1 : 0.25) * r * (0.18 + p * 0.06);
    const py = r * (0.06 + (p % 2) * 0.06);
    const pr = Math.max(2.6, r * (0.085 - p * 0.015));
    ctx.fillStyle = p === 0 ? pal.stoneLight : shade(pal.stoneColor, p === 2 ? -0.15 : 0);
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.25, pr * 0.85, (p - 1) * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawLeafPodCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  lobes: number,
  mainCol: string,
  litCol: string,
  darkCol: string,
  seed: number
) {
  const rng = mulberry32(seed);
  const rot = rng() * Math.PI * 2;
  ctx.save();
  ctx.translate(cx, cy);

  // Scalloped leaf cluster body
  const g = ctx.createRadialGradient(-rx * 0.28, -ry * 0.32, rx * 0.08, 0, 0, Math.max(rx, ry) * 1.08);
  g.addColorStop(0, litCol);
  g.addColorStop(0.55, mainCol);
  g.addColorStop(1, darkCol);
  ctx.fillStyle = g;
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  traceScallopedCanopy(ctx, 0, 0, rx, ry, lobes, rng, 0.24, rot);
  ctx.fill();
  ctx.stroke();

  // Crisp inner leaf highlight blades on upper-left sunlit side
  const count = Math.max(3, Math.round(lobes * 0.65));
  for (let i = 0; i < count; i++) {
    const a = -Math.PI * 0.85 + (i / Math.max(1, count - 1)) * Math.PI * 0.9;
    const d = rx * (0.28 + rng() * 0.38);
    drawLeafBlade(
      ctx,
      Math.cos(a) * d,
      Math.sin(a) * d * (ry / Math.max(1, rx)),
      Math.max(4, rx * 0.28),
      Math.max(1.9, rx * 0.13),
      a + (rng() - 0.5) * 0.5,
      i % 2 === 0 ? litCol : shade(litCol, 0.18),
      null,
      true
    );
  }
  ctx.restore();
}

function traceConiferStarRing(
  ctx: CanvasRenderingContext2D,
  radius: number,
  points: number,
  innerRatio: number,
  angleOffset: number,
  rng: () => number
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const isTip = i % 2 === 0;
    const a = angleOffset + (i * Math.PI) / points + (rng() - 0.5) * (isTip ? 0.1 : 0.06);
    const rad = radius * (isTip ? 0.92 + rng() * 0.18 : innerRatio * (0.9 + rng() * 0.18));
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const prevA = angleOffset + ((i - 1) * Math.PI) / points;
      const midA = (prevA + a) * 0.5;
      const ctrlR = radius * (isTip ? innerRatio * 1.12 : 0.72);
      ctx.quadraticCurveTo(Math.cos(midA) * ctrlR, Math.sin(midA) * ctrlR, px, py);
    }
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

  // Overhead 90-degree top-down ground drop shadow cast softly toward SE (consistent with sunlight from NW)
  drawShadow(ctx, r * 0.2, r * 0.22, r * 1.0, r * 0.98, 0.28);
  drawShadow(ctx, r * 0.08, r * 0.08, r * 0.88, r * 0.86, 0.16);

  // Determine exact species per biome style & deterministic seed
  const roll = Math.floor(c.seed) % 10;
  const isSnow = map.biome === 'frost_glacier';

  let species:
    | 'oak'
    | 'pine'
    | 'cedar'
    | 'maple'
    | 'birch'
    | 'palm'
    | 'dead'
    | 'snow'
    | 'cherry'
    | 'golden'
    | 'flowering'
    | 'crystal'
    | 'mushroom'
    | 'cyber' = 'oak';

  if (style === 'dead') species = 'dead';
  else if (style === 'palm') species = 'palm';
  else if (style === 'crystal') species = 'crystal';
  else if (style === 'mushroom') species = 'mushroom';
  else if (style === 'cyber') species = 'cyber';
  else if (style === 'sakura') species = roll < 7 ? 'cherry' : 'flowering';
  else if (style === 'pine') species = isSnow ? 'snow' : roll < 5 ? 'pine' : 'cedar';
  else if (style === 'autumn') species = roll < 5 ? 'maple' : roll < 8 ? 'golden' : 'birch';
  else if (style === 'ember') species = roll < 7 ? 'maple' : 'dead';
  else {
    if (roll < 4) species = 'oak';
    else if (roll < 6) species = 'birch';
    else if (roll === 6) species = 'flowering';
    else if (roll === 7) species = 'pine';
    else if (roll === 8) species = 'cedar';
    else species = 'golden';
  }

  if (species === 'crystal') {
    drawCrystalCluster(ctx, r, map, rng);
    ctx.restore();
    return;
  }

  if (species === 'mushroom') {
    // 2D Top-Down Giant Glowing Mushroom Cap centered straight overhead
    const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.24);
    aura.addColorStop(0, rgbaFromHex(pal.glowColor, 0.36));
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2);
    ctx.fill();

    const capG = ctx.createRadialGradient(-r * 0.24, -r * 0.26, r * 0.08, 0, 0, r * 1.0);
    capG.addColorStop(0, '#FFFFFF');
    capG.addColorStop(0.22, pal.foliageAlt);
    capG.addColorStop(0.68, pal.foliageMain);
    capG.addColorStop(1, shade(pal.foliageMain, -0.38));
    ctx.fillStyle = capG;
    traceScallopedCanopy(ctx, 0, 0, r * 0.94, r * 0.94, 12, rng, 0.06, rng() * Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle concentric gill rim shadow
    ctx.strokeStyle = rgbaFromHex(shade(pal.foliageMain, -0.45), 0.35);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    // Radial luminous cap spots
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8 + (rng() - 0.5) * 0.45;
      const dist = r * (i === 0 ? 0.14 : 0.32 + rng() * 0.38);
      ctx.fillStyle = i % 2 === 0 ? '#FFFDF0' : pal.glowColor;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(a) * dist,
        Math.sin(a) * dist,
        r * (0.09 + rng() * 0.06),
        r * (0.07 + rng() * 0.05),
        a,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (species === 'cyber') {
    // 2D Top-Down Holographic Hex Tree Canopy
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.25);
    aura.addColorStop(0, rgbaFromHex(pal.glowColor, 0.3));
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fill();

    const rot = rng() * Math.PI;
    ctx.save();
    ctx.rotate(rot);

    // Outer metallic frame hex
    ctx.fillStyle = rgbaFromHex(pal.stoneColor, 0.85);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * r * 0.9;
      const py = Math.sin(a) * r * 0.9;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner glowing energy canopy hex
    ctx.fillStyle = rgbaFromHex(pal.glowColor, 0.28);
    ctx.strokeStyle = pal.glowColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const px = Math.cos(a) * r * 0.72;
      const py = Math.sin(a) * r * 0.72;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Circuit spokes radiating from center pylon cap
    ctx.strokeStyle = rgbaFromHex(pal.glowColor, 0.75);
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
      ctx.stroke();
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (species === 'dead') {
    // 2D Top-Down Gnarled Bare Tree viewed directly from above (radial twisting branches from central hub)
    const bark = shade('#7E6D5F', -0.04);
    const armCount = 6 + (roll % 2);
    const baseRot = rng() * Math.PI * 2;

    for (let i = 0; i < armCount; i++) {
      const ang = baseRot + (i * Math.PI * 2) / armCount + (rng() - 0.5) * 0.34;
      const len = r * (0.76 + rng() * 0.28);
      const bend = (rng() - 0.5) * 0.42;
      const mx = Math.cos(ang + bend) * len * 0.52;
      const my = Math.sin(ang + bend) * len * 0.52;
      const ex = Math.cos(ang) * len;
      const ey = Math.sin(ang) * len;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const bw = Math.max(2.6, r * 0.11);

      ctx.fillStyle = bark;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.moveTo(nx * bw, ny * bw);
      ctx.quadraticCurveTo(mx + nx * bw * 0.45, my + ny * bw * 0.45, ex, ey);
      ctx.quadraticCurveTo(mx - nx * bw * 0.45, my - ny * bw * 0.45, -nx * bw, -ny * bw);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit NW upper ridge highlight
      ctx.strokeStyle = shade(bark, 0.32);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(mx * 0.95, my * 0.95, ex * 0.9, ey * 0.9);
      ctx.stroke();

      // Forked radial sub-twigs
      [-1, 1].forEach((side, fi) => {
        const sPos = fi === 0 ? 0.5 : 0.72;
        const sx = mx * (sPos / 0.52);
        const sy = my * (sPos / 0.52);
        const fa = ang + side * (0.52 + rng() * 0.24);
        const fl = len * (0.36 - fi * 0.08);
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = Math.max(2.0, bw * 0.62);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(fa) * fl, sy + Math.sin(fa) * fl);
        ctx.stroke();

        ctx.strokeStyle = shade(bark, -0.08);
        ctx.lineWidth = Math.max(1.1, bw * 0.38);
        ctx.stroke();
      });
    }

    // Center gnarly bark crown cap
    ctx.fillStyle = shade(bark, 0.16);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = shade(bark, -0.25);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (species === 'palm') {
    // 2D Top-Down Tropical Palm Tree (360-degree radiating feathered pinnate fronds + central coconuts)
    const frondCount = 7 + (roll % 2);
    const baseRot = rng() * Math.PI * 2;

    // Under-frond layer for overhead depth
    for (let fi = 0; fi < frondCount; fi++) {
      const fa = baseRot + (fi * Math.PI * 2) / frondCount + (rng() - 0.5) * 0.18;
      const flen = r * (0.94 + (fi % 2) * 0.14);
      const isLit = Math.cos(fa + 2.35) > 0;
      ctx.save();
      ctx.rotate(fa);

      // Soft shadow beneath each individual frond
      ctx.strokeStyle = 'rgba(12, 24, 14, 0.2)';
      ctx.lineWidth = Math.max(3.2, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(2, 3);
      ctx.lineTo(flen * 0.92, 4);
      ctx.stroke();

      // Central rachis midrib
      ctx.strokeStyle = '#327A22';
      ctx.lineWidth = Math.max(1.8, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(flen, 0);
      ctx.stroke();

      const pairs = 6;
      for (let p = 1; p <= pairs; p++) {
        const pt = p / (pairs + 0.45);
        const px = flen * pt;
        const lSize = r * (0.28 * Math.sin(pt * Math.PI) + 0.1);
        const col = isLit
          ? p % 2 === 0
            ? '#8BE548'
            : '#57C436'
          : p % 2 === 0
            ? '#47AA2F'
            : '#2C7F20';
        drawLeafBlade(ctx, px, 0, lSize, lSize * 0.25, -0.92 + pt * 0.32, col, null, true);
        drawLeafBlade(ctx, px, 0, lSize, lSize * 0.25, 0.92 - pt * 0.32, shade(col, -0.14), null, true);
      }
      ctx.restore();
    }

    // Central crown heart & 3 glossy brown coconuts viewed from straight above
    for (let cn = 0; cn < 3; cn++) {
      const ca = baseRot + (cn * Math.PI * 2) / 3;
      ctx.fillStyle = cn === 0 ? '#784A29' : '#57341B';
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.arc(Math.cos(ca) * r * 0.11, Math.sin(ca) * r * 0.11, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#A8E858';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (species === 'pine' || species === 'cedar' || species === 'snow') {
    // 2D Top-Down Concentric Star-Rosette Conifer (Pine, Cedar, Snow Spruce viewed straight from above!)
    const isCedar = species === 'cedar';
    const isSnowTree = species === 'snow';
    const darkCol = isSnowTree ? '#315870' : isCedar ? '#175447' : '#1B5A23';
    const midCol = isSnowTree ? '#84B5D6' : isCedar ? '#298470' : '#31912E';
    const litCol = isSnowTree ? '#F4FAFF' : isCedar ? '#55C7A0' : '#6ED148';
    const baseRot = rng() * Math.PI * 2;

    const layers = [
      { rad: r * 1.0, pts: isCedar ? 11 : 10, inner: 0.56, rot: baseRot, c0: midCol, c1: darkCol },
      { rad: r * 0.78, pts: 9, inner: 0.54, rot: baseRot + 0.34, c0: shade(midCol, 0.16), c1: shade(darkCol, 0.08) },
      { rad: r * 0.55, pts: 8, inner: 0.52, rot: baseRot + 0.68, c0: litCol, c1: midCol },
      { rad: r * 0.31, pts: 6, inner: 0.5, rot: baseRot + 1.02, c0: isSnowTree ? '#FFFFFF' : shade(litCol, 0.25), c1: litCol },
    ];

    layers.forEach((ly, li) => {
      const grad = ctx.createRadialGradient(-ly.rad * 0.24, -ly.rad * 0.26, ly.rad * 0.06, 0, 0, ly.rad);
      grad.addColorStop(0, ly.c0);
      grad.addColorStop(1, ly.c1);
      ctx.fillStyle = grad;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      traceConiferStarRing(ctx, ly.rad, ly.pts, ly.inner, ly.rot, rng);
      ctx.fill();
      ctx.stroke();

      // Radial sunlit needle ribs or alpine snow caps along NW conifer arms
      if (li < 3) {
        ctx.strokeStyle = isSnowTree ? 'rgba(255,255,255,0.92)' : rgbaFromHex(litCol, 0.58);
        ctx.lineWidth = isSnowTree ? Math.max(1.8, r * 0.07) : Math.max(1.0, r * 0.038);
        for (let b = 0; b < ly.pts; b += 2) {
          const ba = ly.rot + (b * Math.PI * 2) / ly.pts;
          if (!isSnowTree && Math.cos(ba + 2.35) < -0.25) continue;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ba) * ly.rad * 0.24, Math.sin(ba) * ly.rad * 0.24);
          ctx.lineTo(Math.cos(ba) * ly.rad * 0.84, Math.sin(ba) * ly.rad * 0.84);
          ctx.stroke();
        }
      }
    });

    // Crisp apex tip dot facing straight up at camera
    ctx.fillStyle = isSnowTree ? '#FFFFFF' : shade(litCol, 0.35);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.0, r * 0.085), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // ---- 2D TOP-DOWN BROADLEAF CANOPY (Oak, Birch, Maple, Golden, Cherry, Flowering) ----
  const isBirch = species === 'birch';
  const isMaple = species === 'maple';
  const isGolden = species === 'golden';
  const isCherry = species === 'cherry';
  const isFlowering = species === 'flowering';

  let mainCol = pal.foliageMain;
  let litCol = pal.foliageAlt;
  let darkCol = shade(pal.foliageMain, -0.38);

  if (isBirch) {
    mainCol = '#58B638';
    litCol = '#A8EC54';
    darkCol = '#25691D';
  } else if (isMaple) {
    mainCol = '#E84A18';
    litCol = '#FFA928';
    darkCol = '#9A220B';
  } else if (isGolden) {
    mainCol = '#E59400';
    litCol = '#FFE047';
    darkCol = '#9B5400';
  } else if (isCherry) {
    mainCol = '#F28CB1';
    litCol = '#FFD9E8';
    darkCol = '#BA4B76';
  } else if (isFlowering) {
    mainCol = '#D275E6';
    litCol = '#F8D4FF';
    darkCol = '#8D3AA3';
  }

  const baseRot = rng() * Math.PI * 2;

  // 1. Deep outer radial base canopy ring (full 360° circular footprint matching collision!)
  const baseGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.02);
  baseGrad.addColorStop(0, mainCol);
  baseGrad.addColorStop(0.66, shade(mainCol, -0.18));
  baseGrad.addColorStop(1, darkCol);
  ctx.fillStyle = baseGrad;
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  traceScallopedCanopy(ctx, 0, 0, r * 0.98, r * 0.96, 11, rng, 0.16, baseRot);
  ctx.fill();
  ctx.stroke();

  // For birch, hint pale silver-white inner radiating twigs subtly beneath airy canopy gaps
  if (isBirch) {
    ctx.strokeStyle = 'rgba(235, 240, 246, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = baseRot + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48);
      ctx.stroke();
    }
  }

  // 2. Overlapping radial leaf-pod clusters forming lush top-down foliage depth
  const podCount = 5;
  for (let i = 0; i < podCount; i++) {
    const a = baseRot + (i * Math.PI * 2) / podCount + (rng() - 0.5) * 0.24;
    const dist = r * (0.34 + rng() * 0.1);
    const sunDot = Math.cos(a + 2.35); // positive toward NW sunlight
    const podLit = sunDot > 0.1;
    drawLeafPodCluster(
      ctx,
      Math.cos(a) * dist,
      Math.sin(a) * dist,
      r * 0.48,
      r * 0.44,
      7,
      podLit ? mainCol : shade(mainCol, -0.18),
      podLit ? litCol : mainCol,
      darkCol,
      Math.floor(c.seed) + i * 97
    );
  }

  // 3. Sunlit NW top-down crown dome cluster centered slightly upper-left toward sunlight
  drawLeafPodCluster(
    ctx,
    -r * 0.12,
    -r * 0.12,
    r * 0.5,
    r * 0.47,
    8,
    shade(litCol, -0.08),
    shade(litCol, 0.24),
    mainCol,
    Math.floor(c.seed) + 701
  );

  // Blossom highlights for Sakura & Flowering trees + subtle fallen petal specks around rim
  if (isCherry || isFlowering) {
    for (let i = 0; i < 9; i++) {
      const a = rng() * Math.PI * 2;
      const d = r * (0.15 + rng() * 0.65);
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FFE3F1';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(1.6, r * 0.052), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isMaple || isGolden) {
    for (let i = 0; i < 5; i++) {
      const a = rng() * Math.PI * 2;
      const d = r * (0.2 + rng() * 0.55);
      ctx.fillStyle = isGolden ? '#FFF3A0' : '#FFD166';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(1.4, r * 0.042), 0, Math.PI * 2);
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
  glow.addColorStop(0, rgbaFromHex(pal.glowColor, 0.33));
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

function drawRockCracks(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rad: number,
  rng: () => number,
  darkCrack: string,
  highlightColor: string,
  glowAccent: string | null = null,
  crackCount = 3
) {
  const buildJaggedLine = (
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    steps: number,
    jitter: number
  ) => {
    const pts: { x: number; y: number }[] = [{ x: sx, y: sy }];
    const dx = ex - sx;
    const dy = ey - sy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const offset = (rng() - 0.5) * 2 * jitter * Math.sin(t * Math.PI + 0.3);
      pts.push({
        x: sx + dx * t + nx * offset,
        y: sy + dy * t + ny * offset,
      });
    }
    pts.push({ x: ex, y: ey });
    return pts;
  };

  const tracePts = (pts: { x: number; y: number }[], ox = 0, oy = 0) => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x + ox, pts[i].y + oy);
    }
  };

  for (let cIdx = 0; cIdx < crackCount; cIdx++) {
    const ang = (cIdx * Math.PI * 2) / crackCount + (rng() - 0.5) * 0.7;
    const startR = rad * (0.72 + rng() * 0.24);
    const endR = rad * (0.14 + rng() * 0.36);
    const sx = cx + Math.cos(ang) * startR;
    const sy = cy + Math.sin(ang) * startR;
    const endAng = ang + Math.PI + (rng() - 0.5) * 0.85;
    const ex = cx + Math.cos(endAng) * endR;
    const ey = cy + Math.sin(endAng) * endR;

    const mainPts = buildJaggedLine(sx, sy, ex, ey, 5, rad * 0.14);

    // 1. Subtle sunlit ridge bevel next to crack so fissure looks recessed into rock
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = Math.max(0.75, rad * 0.032);
    tracePts(mainPts, 0.9, 0.95);
    ctx.stroke();

    // 2. Outer fracture shadow trench + crisp deep crack core
    ctx.strokeStyle = darkCrack;
    ctx.lineWidth = Math.max(1.25, rad * (cIdx === 0 ? 0.068 : 0.048));
    tracePts(mainPts);
    ctx.stroke();

    // 3. Small Y-fork side fractures branching off the primary crack
    const forkIndices = cIdx === 0 ? [1, 2, 3] : [2];
    forkIndices.forEach((fi) => {
      const anchor = mainPts[Math.min(fi, mainPts.length - 1)];
      const branchAng = ang + Math.PI + (rng() > 0.5 ? 1 : -1) * (0.65 + rng() * 0.55);
      const branchLen = rad * (0.22 + rng() * 0.22);
      const bx = anchor.x + Math.cos(branchAng) * branchLen;
      const by = anchor.y + Math.sin(branchAng) * branchLen;
      const subPts = buildJaggedLine(anchor.x, anchor.y, bx, by, 3, rad * 0.07);

      ctx.strokeStyle = highlightColor;
      ctx.lineWidth = 0.6;
      tracePts(subPts, 0.65, 0.65);
      ctx.stroke();

      ctx.strokeStyle = darkCrack;
      ctx.lineWidth = Math.max(0.75, rad * 0.034);
      tracePts(subPts);
      ctx.stroke();

      // Tiny chipped crevice pocket at the crack junction
      ctx.fillStyle = darkCrack;
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, Math.max(0.9, rad * 0.042), 0, Math.PI * 2);
      ctx.fill();
    });

    // Optional glowing magma/crystal seam inside main fracture
    if (glowAccent && cIdx === 0) {
      ctx.strokeStyle = glowAccent;
      ctx.lineWidth = Math.max(0.85, rad * 0.032);
      tracePts(mainPts);
      ctx.stroke();
    }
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

  // Sculpted helper for smooth organic rounded boulder masses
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

  // 1. Companion side boulder tucked naturally against main rock (also cracked!)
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

    ctx.save();
    traceSmoothClosedSpline(ctx, subPts);
    ctx.clip();
    drawRockCracks(
      ctx,
      subX,
      subY,
      subR * 0.92,
      rng,
      'rgba(18, 22, 36, 0.58)',
      'rgba(255, 255, 255, 0.22)',
      null,
      2
    );
    ctx.restore();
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

  // Clip interior rock strata, highlights, cracks & biome caps cleanly inside rounded stone
  ctx.save();
  traceSmoothClosedSpline(ctx, mainPts);
  ctx.clip();

  // Soft lower-right ambient shadow rim
  ctx.fillStyle = 'rgba(10, 14, 24, 0.24)';
  ctx.beginPath();
  ctx.ellipse(r * 0.28, r * 0.3, r * 0.9, r * 0.72, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Chiseled angular 3D stone planes (shaded right facet + sunlit upper-left bevel)
  ctx.fillStyle = rgbaFromHex(shade(pal.stoneColor, -0.34), 0.48);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(r * 0.98, -r * 0.14);
  ctx.lineTo(r * 0.68, r * 0.88);
  ctx.lineTo(-r * 0.18, r * 0.92);
  ctx.closePath();
  ctx.fill();

  // Sculpted upper-left stone ridge terrace (smooth curves + crisp plane edge)
  const capPts = makeBoulderPts(-r * 0.14, -r * 0.14, r * 0.62, r * 0.46, 8);
  const capGrad = ctx.createLinearGradient(-r * 0.6, -r * 0.5, r * 0.3, r * 0.3);
  capGrad.addColorStop(0, shade(pal.stoneLight, 0.32));
  capGrad.addColorStop(0.6, pal.stoneLight);
  capGrad.addColorStop(1, rgbaFromHex(pal.stoneColor, 0));
  ctx.fillStyle = capGrad;
  traceSmoothClosedSpline(ctx, capPts);
  ctx.fill();

  // Crisp chisel-ridge edge highlight between sunlit & shaded planes
  ctx.strokeStyle = 'rgba(255, 255, 245, 0.34)';
  ctx.lineWidth = Math.max(0.85, r * 0.04);
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, r * 0.16);
  ctx.lineTo(-r * 0.06, -r * 0.06);
  ctx.lineTo(r * 0.42, -r * 0.52);
  ctx.stroke();

  // Mineral grain speckles & pitted stone texture pores
  for (let p = 0; p < 7; p++) {
    const pa = rng() * Math.PI * 2;
    const pd = r * (0.2 + rng() * 0.55);
    ctx.fillStyle = p % 2 === 0 ? 'rgba(12, 16, 28, 0.28)' : 'rgba(255, 255, 248, 0.22)';
    ctx.beginPath();
    ctx.arc(Math.cos(pa) * pd, Math.sin(pa) * pd, Math.max(0.7, r * (0.03 + rng() * 0.035)), 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp sunlit specular bevel highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.26, r * 0.26, r * 0.12, -0.42, 0, Math.PI * 2);
  ctx.fill();

  // Multi-branching realistic cracked stone fracture lines with carved bevel depth
  const crackGlow =
    map.biome === 'volcanic_ember'
      ? '#FF8A1F'
      : map.biome === 'cosmic_crystal' || map.biome === 'cyber_citadel'
        ? rgbaFromHex(pal.glowColor, 0.72)
        : null;
  drawRockCracks(
    ctx,
    0,
    0,
    r * 0.94,
    rng,
    'rgba(16, 20, 34, 0.62)',
    'rgba(255, 255, 255, 0.26)',
    crackGlow,
    r >= 26 ? 3 : 2
  );

  // Fine weathered surface hairline stress scratches & stone grain pits
  ctx.strokeStyle = 'rgba(22, 26, 40, 0.28)';
  ctx.lineWidth = 0.65;
  for (let st = 0; st < 3; st++) {
    const sa = rng() * Math.PI * 2;
    const sd = r * (0.3 + rng() * 0.4);
    const sx = Math.cos(sa) * sd;
    const sy = Math.sin(sa) * sd;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(sa + 0.9) * r * 0.18, sy + Math.sin(sa + 0.9) * r * 0.18);
    ctx.stroke();
  }

  // Biome-specific natural crust (snow cap, molten ember spark, velvet moss, or embedded crystal)
  if (map.biome === 'frost_glacier') {
    const snowPts = makeBoulderPts(-r * 0.12, -r * 0.18, r * 0.56, r * 0.38, 8);
    ctx.fillStyle = '#F2FAFF';
    ctx.strokeStyle = 'rgba(130, 175, 210, 0.65)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    traceSmoothClosedSpline(ctx, snowPts);
    ctx.fill();
    ctx.stroke();
  } else if (map.biome === 'volcanic_ember') {
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.4, r * 0.06), 0, Math.PI * 2);
    ctx.fill();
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
    ctx.moveTo(0, -5);
    ctx.lineTo(7, 1);
    ctx.lineTo(-1, 5);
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
        deckBase: '#B8844E',
        deckAlt: '#A3703E',
        railMain: '#9C6B3B',
        railTop: '#DEAC72',
        railTrim: '#5CC9C2',
        stoneMain: '#C7A06A',
        stoneLight: '#E8CB9B',
        stoneDark: '#87663D',
        lanternGlow: '#FFE299',
        rivetColor: '#5C4024',
        isStoneDeck: false,
        isAlloy: false,
        hasSnow: false,
        hasMoss: false,
        hasPetals: false,
      };
    case 'haunted_ruins':
      return {
        deckBase: '#785842',
        deckAlt: '#664935',
        railMain: '#5C4332',
        railTop: '#947259',
        railTrim: '#7CD9BE',
        stoneMain: '#545B69',
        stoneLight: '#8790A1',
        stoneDark: '#303540',
        lanternGlow: '#82F2C8',
        rivetColor: '#2B2F3A',
        isStoneDeck: false,
        isAlloy: false,
        hasSnow: false,
        hasMoss: true,
        hasPetals: false,
      };
    case 'cosmic_crystal':
    case 'sky_floating':
      return {
        deckBase: pal.bridgeColor,
        deckAlt: shade(pal.bridgeColor, -0.14),
        railMain: shade(pal.bridgeColor, 0.08),
        railTop: shade(pal.bridgeColor, 0.25),
        railTrim: pal.glowColor,
        stoneMain: pal.stoneColor,
        stoneLight: '#ECEEF8',
        stoneDark: shade(pal.stoneColor, -0.3),
        lanternGlow: pal.glowColor,
        rivetColor: shade(pal.glowColor, -0.25),
        isStoneDeck: false,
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
  const pierCount = Math.max(1, Math.min(7, Math.floor(L / 210)));
  const pierPositions: number[] = [];
  if (pierCount === 1) {
    pierPositions.push(0);
  } else {
    for (let pi = 0; pi < pierCount; pi++) {
      const t = (pi + 1) / (pierCount + 1) - 0.5;
      pierPositions.push(t * L);
    }
  }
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
  const postCount = Math.max(5, Math.min(18, Math.round(L / 80)));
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
  const variant = Math.floor(seed) % 5; // 0: Shrub, 1: Bush, 2: Dense Bush, 3: Berry Bush, 4: Flowering/Dead Bush
  const isArid = map.biome === 'desert_oasis' || map.biome === 'volcanic_ember';

  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  ctx.strokeStyle = INK_COLOR;

  // Overhead 90-degree top-down drop shadow cast subtly SE
  drawShadow(ctx, r * 0.16, r * 0.18, r * 0.96, r * 0.92, 0.24);

  if (variant === 4 && isArid) {
    // 2D Top-Down Dead Bush (dry forked brittle twigs radiating 360° from center)
    const baseRot = rng() * Math.PI * 2;
    for (let i = 0; i < 6; i++) {
      const ang = baseRot + (i * Math.PI * 2) / 6 + (rng() - 0.5) * 0.3;
      const len = r * (0.85 + rng() * 0.25);
      const ex = Math.cos(ang) * len;
      const ey = Math.sin(ang) * len;
      ctx.strokeStyle = shade(pal.trunkColor, 0.08);
      ctx.lineWidth = Math.max(1.4, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      [-0.42, 0.42].forEach((side) => {
        const sx = ex * 0.56;
        const sy = ey * 0.56;
        ctx.lineWidth = Math.max(0.9, r * 0.055);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(ang + side) * r * 0.38, sy + Math.sin(ang + side) * r * 0.38);
        ctx.stroke();
      });
    }
    ctx.restore();
    return;
  }

  const baseRot = rng() * Math.PI * 2;
  const rx = variant === 2 ? r * 0.92 : r * 0.98;
  const ry = variant === 2 ? r * 0.88 : r * 0.94;

  // Main overhead scalloped shrub cluster centered directly at (0, 0)
  drawLeafPodCluster(
    ctx,
    0,
    0,
    rx,
    ry,
    variant === 2 ? 10 : 9,
    pal.foliageMain,
    pal.foliageAlt,
    shade(pal.foliageMain, -0.38),
    Math.floor(seed) + 13
  );
  // NW sunlit inner crown lobe
  drawLeafPodCluster(
    ctx,
    -rx * 0.16,
    -ry * 0.16,
    rx * 0.62,
    ry * 0.6,
    7,
    pal.foliageAlt,
    shade(pal.foliageAlt, 0.24),
    pal.foliageMain,
    Math.floor(seed) + 41
  );

  // Subtle radial accent for Berry & Flowering bushes from straight above
  if (variant === 3 && map.biome !== 'cyber_citadel') {
    for (let i = 0; i < 7; i++) {
      const a = baseRot + (i * Math.PI * 2) / 7 + (rng() - 0.5) * 0.3;
      const d = r * (0.2 + rng() * 0.45);
      const bx = Math.cos(a) * d;
      const by = Math.sin(a) * d;
      ctx.fillStyle = '#E11D2E';
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(2.1, r * 0.105), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(bx - 0.6, by - 0.6, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 4) {
    const fCol = map.biome === 'sakura_sanctuary' ? '#FFD6E7' : '#F48FB1';
    for (let i = 0; i < 6; i++) {
      const a = baseRot + (i * Math.PI * 2) / 6 + (rng() - 0.5) * 0.3;
      const d = r * (0.18 + rng() * 0.45);
      const fx = Math.cos(a) * d;
      const fy = Math.sin(a) * d;
      ctx.fillStyle = i % 2 === 0 ? fCol : '#FFFFFF';
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.arc(fx, fy, Math.max(2.0, r * 0.1), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(fx, fy, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawGroundDetail(ctx: CanvasRenderingContext2D, d: GroundDetail, map: ArenaMapDefinition) {
  const pal = map.palette;
  const rng = mulberry32(Math.floor(d.seed) + 17);
  ctx.save();
  ctx.translate(d.x, d.y);

  if (d.kind === 'tuft') {
    // 2D Top-Down Grass Clump radial blade star
    ctx.rotate(d.angle);
    const blades = 6 + Math.floor(rng() * 3);
    for (let i = 0; i < blades; i++) {
      const a = (i * Math.PI * 2) / blades + (rng() - 0.5) * 0.25;
      const blen = d.r * (0.95 + rng() * 0.55);
      drawLeafBlade(
        ctx,
        0,
        0,
        blen,
        Math.max(1.3, d.r * 0.22),
        a,
        i % 2 === 0 ? pal.foliageAlt : pal.foliageMain,
        null,
        true
      );
    }
  } else if (d.kind === 'flower') {
    // 2D Top-Down Leaf Rosette Cushion + flat overhead 5-petal daisies
    ctx.rotate(d.angle);
    for (let l = 0; l < 5; l++) {
      const a = (l * Math.PI * 2) / 5;
      drawLeafBlade(ctx, 0, 0, d.r * 1.15, 2.2, a, pal.foliageMain, null, true);
    }

    const blooms = [
      { bx: -d.r * 0.42, by: -d.r * 0.34, col: '#FFFFFF' },
      { bx: d.r * 0.42, by: d.r * 0.26, col: map.biome === 'sakura_sanctuary' ? '#FFD6E7' : '#FDE047' },
      { bx: 0, by: -d.r * 0.05, col: map.biome === 'sakura_sanctuary' ? '#FF9EC4' : '#FFFFFF' },
    ];
    blooms.forEach((bl) => {
      ctx.save();
      ctx.translate(bl.bx, bl.by);
      ctx.fillStyle = bl.col;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 0.45;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 2.3, Math.sin(a) * 2.3, 1.9, 1.15, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(0, 0, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  } else if (d.kind === 'fern') {
    // 2D Top-Down Radial Fern Rosette (5 pinnate fronds radiating 360° outward)
    ctx.rotate(d.angle);
    const frondCount = 5;
    for (let i = 0; i < frondCount; i++) {
      const ang = (i * Math.PI * 2) / frondCount + (rng() - 0.5) * 0.2;
      const len = d.r * (1.45 + (i % 2) * 0.35);
      ctx.save();
      ctx.rotate(ang);
      ctx.strokeStyle = shade(pal.foliageMain, -0.35);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      const pairs = 4;
      for (let p = 1; p <= pairs; p++) {
        const t = p / (pairs + 0.55);
        const px = len * t;
        const lw = d.r * 0.45 * (1 - t * 0.48);
        const col = p % 2 === 0 ? pal.foliageAlt : pal.foliageMain;
        drawLeafBlade(ctx, px, 0, lw, lw * 0.34, -0.88, col, null, true);
        drawLeafBlade(ctx, px, 0, lw, lw * 0.34, 0.88, shade(col, -0.1), null, true);
      }
      ctx.restore();
    }
  } else if (d.kind === 'clover') {
    ctx.rotate(d.angle);
    const lobes = rng() > 0.22 ? 3 : 4;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 0.45;
    for (let i = 0; i < lobes; i++) {
      const a = (i * Math.PI * 2) / lobes;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? pal.foliageAlt : shade(pal.foliageMain, 0.08);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(2.4, -3.2, 4.4, -1.2);
      ctx.lineTo(3.3, 0);
      ctx.lineTo(4.4, 1.2);
      ctx.quadraticCurveTo(2.4, 3.2, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (d.kind === 'stepping_stone') {
    ctx.rotate(d.angle);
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
  } else if (d.kind === 'pebble' || d.kind === 'cobble') {
    ctx.rotate(d.angle);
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
  } else if (d.kind === 'petal') {
    ctx.rotate(d.angle);
    ctx.fillStyle = map.biome === 'sakura_sanctuary' ? '#FFB3C6' : pal.foliageAlt;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, d.r * 0.95, d.r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (d.kind === 'mushroom_mini') {
    // 2D Top-Down Twin Red-Capped Spotted Toadstools viewed from directly above
    ctx.rotate(d.angle);
    const drawToadstoolTop = (ox: number, oy: number, sc: number) => {
      const mr = d.r * 0.72 * sc;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(ox + 1.2, oy + 1.4, mr, 0, Math.PI * 2);
      ctx.fill();

      const capCol = map.biome === 'mushroom_swamp' ? pal.foliageMain : '#DC2626';
      ctx.fillStyle = capCol;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      ctx.arc(ox, oy, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFDF0';
      ctx.beginPath();
      ctx.arc(ox - mr * 0.32, oy - mr * 0.25, Math.max(1.0, mr * 0.22), 0, Math.PI * 2);
      ctx.arc(ox + mr * 0.28, oy + mr * 0.18, Math.max(0.9, mr * 0.18), 0, Math.PI * 2);
      ctx.arc(ox + mr * 0.15, oy - mr * 0.38, Math.max(0.75, mr * 0.14), 0, Math.PI * 2);
      ctx.fill();
    };
    drawToadstoolTop(d.r * 0.52, d.r * 0.3, 0.72);
    drawToadstoolTop(-d.r * 0.28, -d.r * 0.14, 1.0);
  } else if (d.kind === 'moss') {
    ctx.rotate(d.angle);
    ctx.fillStyle = rgbaFromHex(shade(pal.foliageMain, -0.1), 0.36);
    traceWobblyShape(ctx, 0, 0, d.r * 1.75, d.r * 1.15, Math.floor(d.seed), 16, 0.22);
    ctx.fill();
  } else {
    ctx.rotate(d.angle);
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
  const rng = mulberry32(Math.floor(c.seed));
  const variant = Math.floor(c.seed) % 4; // 0: Fallen Log, 1: Fallen Tree, 2-3: Stump
  const isSnow = map.biome === 'frost_glacier';
  ctx.save();
  ctx.translate(c.x, c.y);

  if (variant === 0 || variant === 1) {
    // Fallen Log or Fallen Tree tilted diagonally up-right matching atlas Environment Props
    const isFallenTree = variant === 1;
    const len = isFallenTree ? r * 1.45 : r * 1.25;
    const rad = isFallenTree ? r * 0.42 : r * 0.44;
    const ang = (c.seed % 2 === 0 ? -0.44 : -2.68); // Slight diagonal tilt

    // Ground shadow & grass under log
    drawShadow(ctx, r * 0.14, r * 0.12, len * 0.95, rad * 1.15, 0.25);
    drawTurfAndPebbles(ctx, r * 1.18, pal, rng, isSnow, false);

    ctx.save();
    ctx.rotate(ang);

    // Main horizontal trunk cylinder
    const logGrad = ctx.createLinearGradient(0, -rad, 0, rad);
    logGrad.addColorStop(0, shade(pal.trunkColor, 0.22));
    logGrad.addColorStop(0.5, pal.trunkColor);
    logGrad.addColorStop(1, shade(pal.trunkColor, -0.38));

    ctx.fillStyle = logGrad;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(-len * 0.72, -rad * 0.92);
    ctx.lineTo(len * 0.72, isFallenTree ? -rad * 0.62 : -rad * 0.86);
    ctx.ellipse(
      len * 0.72,
      0,
      rad * (isFallenTree ? 0.34 : 0.44),
      rad * (isFallenTree ? 0.62 : 0.86),
      0,
      -Math.PI / 2,
      Math.PI / 2
    );
    ctx.lineTo(-len * 0.72, rad * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Horizontal bark furrows & knot
    ctx.strokeStyle = rgbaFromHex(shade(pal.trunkColor, -0.46), 0.68);
    ctx.lineWidth = 0.9;
    [-0.4, 0, 0.38].forEach((f, idx) => {
      ctx.beginPath();
      ctx.moveTo(-len * (0.48 - idx * 0.08), rad * f);
      ctx.quadraticCurveTo(0, rad * (f + 0.08), len * (0.52 - idx * 0.05), rad * f * 0.82);
      ctx.stroke();
    });

    // Cut / uprooted end face at left
    ctx.fillStyle = shade(pal.trunkColor, 0.38);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.ellipse(-len * 0.72, 0, rad * 0.46, rad * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(68, 42, 22, 0.42)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(-len * 0.72, 0, rad * 0.25, rad * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Snapped bare branch stubs for Fallen Tree
    if (isFallenTree) {
      const drawStubBranch = (bx: number, by: number, tx: number, ty: number, w: number) => {
        ctx.fillStyle = shade(pal.trunkColor, 0.08);
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH * 0.9;
        ctx.beginPath();
        ctx.moveTo(bx - w * 0.5, by);
        ctx.lineTo(tx - w * 0.2, ty);
        ctx.lineTo(tx + w * 0.2, ty);
        ctx.lineTo(bx + w * 0.5, by);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawStubBranch(len * 0.24, -rad * 0.65, len * 0.58, -rad * 2.05, rad * 0.46);
      drawStubBranch(len * 0.44, -rad * 1.25, len * 0.76, -rad * 1.75, rad * 0.28);
      drawStubBranch(len * 0.58, rad * 0.38, len * 0.96, rad * 1.25, rad * 0.38);
      drawStubBranch(len * 0.72, -rad * 0.12, len * 1.12, -rad * 0.45, rad * 0.32);
    }

    ctx.restore();

    // Small moss/grass clump overlapping the log base like in the atlas
    ctx.fillStyle = isSnow ? '#C5DCEB' : pal.foliageMain;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 0.8;
    for (let g = -1; g <= 1; g++) {
      ctx.beginPath();
      ctx.moveTo(g * 4 - 2, r * 0.26);
      ctx.quadraticCurveTo(g * 5, r * 0.02, g * 6 + 1, -r * 0.08);
      ctx.quadraticCurveTo(g * 4 + 3, r * 0.08, g * 4 + 2, r * 0.26);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // 2D Top-Down Stump Cross-Section with radiating roots & growth rings
  drawShadow(ctx, r * 0.16, r * 0.18, r * 1.08, r * 1.02, 0.26);

  // Flared bark root spurs radiating 360° outward
  const rootRot = rng() * Math.PI * 2;
  ctx.fillStyle = shade(pal.trunkColor, -0.22);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = MAP_OUTLINE_WIDTH;
  for (let i = 0; i < 6; i++) {
    const a = rootRot + (i * Math.PI * 2) / 6 + (rng() - 0.5) * 0.25;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(r * 0.66, 0, r * 0.44, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Dark outer bark ring
  ctx.fillStyle = shade(pal.trunkColor, -0.28);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Top flat circular wood cut surface with concentric rings & split crack
  ctx.fillStyle = shade(pal.trunkColor, 0.38);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(68, 42, 22, 0.42)';
  [0.48, 0.3, 0.15].forEach((f) => {
    ctx.beginPath();
    ctx.arc(0, 0, r * f, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Radial wood check crack
  ctx.strokeStyle = shade(pal.trunkColor, -0.5);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(rootRot) * r * 0.62, Math.sin(rootRot) * r * 0.62);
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

function drawStaticWaterfallCliffChute(
  ctx: CanvasRenderingContext2D,
  wf: WaterfallDef,
  map: ArenaMapDefinition,
  isOverview: boolean
) {
  const pal = map.palette;
  const cPal = getCascadePalette(map);
  const hw = wf.width * 0.5;
  const drop = wf.dropH;
  const wRng = mulberry32(wf.seed + 19);

  ctx.save();
  ctx.translate(wf.x, wf.y);

  // Carved dark slick rock notch on the cliff face behind the falling cascade
  ctx.fillStyle = shade(pal.stoneColor, -0.58);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = isOverview ? 2.2 : MAP_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.moveTo(-hw - 10, -4);
  ctx.lineTo(hw + 10, -4);
  ctx.lineTo(hw + 15, drop + 6);
  ctx.quadraticCurveTo(0, drop + 14, -hw - 15, drop + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wet shimmering stone vertical ridges inside gorge
  ctx.fillStyle = rgbaFromHex(shade(pal.stoneColor, -0.34), 0.72);
  ctx.beginPath();
  ctx.moveTo(-hw * 0.92, -2);
  ctx.lineTo(hw * 0.92, -2);
  ctx.lineTo(hw * 1.06, drop + 2);
  ctx.lineTo(-hw * 1.06, drop + 2);
  ctx.closePath();
  ctx.fill();

  // Static plunge pool halo & base water tint so static chunks look rich immediately
  const plungeGrad = ctx.createRadialGradient(0, drop + 4, 2, 0, drop + 4, hw * 1.85);
  plungeGrad.addColorStop(0, cPal.foamSoft);
  plungeGrad.addColorStop(0.55, rgbaFromHex(cPal.body, 0.42));
  plungeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = plungeGrad;
  ctx.beginPath();
  ctx.ellipse(0, drop + 5, hw * 1.85, hw * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flanking craggy wet cliff rocks & moss cushions at base of fall
  if (!isOverview) {
    for (const side of [-1, 1]) {
      const rx = side * (hw + 9 + wRng() * 4);
      const ry = drop * 0.76 + (wRng() - 0.5) * 6;
      ctx.fillStyle = shade(pal.stoneColor, -0.22);
      ctx.beginPath();
      ctx.ellipse(rx, ry, 9.5, 6.8, side * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.stoneLight;
      ctx.beginPath();
      ctx.ellipse(rx - 1.5, ry - 1.8, 4.8, 3.0, side * 0.25, 0, Math.PI * 2);
      ctx.fill();

      if (map.waterKind !== 'lava' && map.waterKind !== 'ice') {
        ctx.fillStyle = rgbaFromHex(shade(pal.foliageMain, -0.1), 0.84);
        ctx.beginPath();
        ctx.ellipse(rx - side * 2, ry - 3.5, 4.4, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

function drawStaticWaterfallFeeder(
  ctx: CanvasRenderingContext2D,
  wf: WaterfallDef,
  map: ArenaMapDefinition,
  isOverview: boolean
) {
  const pal = map.palette;
  const cPal = getCascadePalette(map);
  const hw = wf.width * 0.5;
  const wRng = mulberry32(wf.seed + 83);
  const fx = Math.sin(wf.feedAngle) * wf.feedLen;
  const fy = -Math.cos(wf.feedAngle) * wf.feedLen;

  ctx.save();
  ctx.translate(wf.x, wf.y);

  // If terrace waterfall inside an island pouring into a lake, draw the 2.5D stone ledge behind the drop!
  if (wf.kind === 'terrace') {
    const drop = wf.dropH;
    ctx.fillStyle = shade(pal.stoneColor, -0.45);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = isOverview ? 2.0 : MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(-hw - 16, -2);
    ctx.quadraticCurveTo(0, -10, hw + 16, -2);
    ctx.lineTo(hw + 20, drop + 2);
    ctx.quadraticCurveTo(0, drop + 8, -hw - 20, drop + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit rocky upper shelf rim on both sides of the spill crest
    ctx.fillStyle = pal.stoneLight;
    ctx.beginPath();
    ctx.ellipse(-hw - 10, 0, 13, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(hw + 10, 0, 13, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Tapered upland feeder brook curving smoothly to the waterfall crest
  const strokeFeeder = (w: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx * 0.4 + (wRng() - 0.5) * 14, fy * 0.45, 0, 2);
    ctx.stroke();
  };

  strokeFeeder(wf.width + 26, rgbaFromHex(shade(pal.foliageMain, -0.24), 0.44));
  strokeFeeder(wf.width + 14, rgbaFromHex(shade(pal.pathColor, -0.16), 0.68));
  strokeFeeder(wf.width + 6, cPal.rim);
  strokeFeeder(wf.width * 0.94, cPal.body);
  strokeFeeder(wf.width * 0.54, cPal.deep);

  // Flanking mossy crest boulders framing the waterfall spill lip
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = isOverview ? 2.0 : MAP_OUTLINE_WIDTH;
  for (const side of [-1, 1]) {
    const bx = side * (hw + 6);
    const by = -2;
    ctx.fillStyle = shade(pal.stoneColor, -0.12);
    ctx.beginPath();
    ctx.ellipse(bx, by, 10, 6.5, side * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.stoneLight;
    ctx.beginPath();
    ctx.ellipse(bx - 1.5, by - 1.5, 5.2, 3.2, side * 0.3, 0, Math.PI * 2);
    ctx.fill();

    if (!isOverview && map.waterKind !== 'lava' && map.waterKind !== 'ice') {
      ctx.fillStyle = shade(pal.foliageAlt, -0.08);
      ctx.beginPath();
      ctx.ellipse(bx + side * 2, by - 3.5, 4.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawStaticStream(
  ctx: CanvasRenderingContext2D,
  stream: StreamDef,
  map: ArenaMapDefinition,
  isOverview: boolean
) {
  const pts = stream.pts;
  if (pts.length < 2) return;
  const pal = map.palette;
  const cPal = getCascadePalette(map);
  const w = stream.width;
  const sRng = mulberry32(stream.seed + 37);

  const strokeCurve = (lw: number, col: string) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    traceSmoothCurvePts(ctx, pts);
    ctx.stroke();
  };

  strokeCurve(w * 2 + 26, rgbaFromHex(shade(pal.foliageMain, -0.22), 0.42));
  strokeCurve(w * 2 + 14, rgbaFromHex(shade(pal.pathColor, -0.15), 0.66));
  strokeCurve(w * 2 + 6, cPal.rim);
  strokeCurve(w * 2, cPal.body);
  strokeCurve(w * 1.12, cPal.deep);

  if (!isOverview) {
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    // Natural shallow boulders & shore reeds tucked along the brook banks
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const prev = pts[i - 1];
      const next = pts[i + 1];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const side = i % 2 === 0 ? 1 : -1;

      const bx = p.x + nx * side * (w + 6 + sRng() * 5);
      const by = p.y + ny * side * (w + 6 + sRng() * 5);
      ctx.fillStyle = i % 3 === 0 ? pal.stoneLight : pal.stoneColor;
      ctx.beginPath();
      ctx.ellipse(bx, by, 5.5 + sRng() * 3.5, 3.8 + sRng() * 2.2, sRng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Occasional submerged mid-stream stepping stone rock creating whitewater riffles
      if (i % 3 === 1) {
        const mx = p.x + nx * ((sRng() - 0.5) * w * 0.7);
        const my = p.y + ny * ((sRng() - 0.5) * w * 0.7);
        ctx.fillStyle = shade(pal.stoneColor, -0.12);
        ctx.beginPath();
        ctx.ellipse(mx, my, 4.8 + sRng() * 2.5, 3.4 + sRng() * 2, sRng() * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.stoneLight;
        ctx.beginPath();
        ctx.ellipse(mx - 1, my - 1, 2.5, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (map.waterKind !== 'lava' && map.waterKind !== 'ice') {
        const rx = p.x - nx * side * (w + 8);
        const ry = p.y - ny * side * (w + 8);
        drawLeafBlade(ctx, rx, ry, 7.2, 2.7, sRng() * Math.PI, pal.foliageAlt, pal.foliageMain, true);
      }
    }
  }
}

/**
 * Renders any rectangular region of the massive 9000x6000 world seamlessly.
 * Used by both lazy 512x512 LRU chunk caching and overview thumbnail generation.
 */
export function renderMapRegion(
  ctx: CanvasRenderingContext2D,
  world: MapWorldData,
  rx0: number,
  ry0: number,
  rw: number,
  rh: number,
  isOverview = false
) {
  const { map, w, h, islands, islets, docks, dividerKind, spawnCenter, river, bridges, lakes, streams, waterfalls, houses, circles, boxes, details, bushes } = world;
  const pal = map.palette;
  const rx1 = rx0 + rw;
  const ry1 = ry0 + rh;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const pad = 160;
  const visibleIslands = islands.filter((isl) =>
    intersectsRect(isl.x, isl.y, Math.max(isl.rx, isl.ry) + pad, rx0, ry0, rx1, ry1)
  );

  // 1A. DIVIDER SPACE BACKGROUND BETWEEN ISLANDS (Sea / Wide River / Deep Canyon / Dense Forest)
  if (dividerKind === 'sea' || dividerKind === 'wide_river') {
    const seaGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.45,
      w * 0.06,
      w * 0.5,
      h * 0.5,
      w * 0.72
    );
    seaGrad.addColorStop(0, shade(pal.waterColor, dividerKind === 'wide_river' ? -0.04 : -0.14));
    seaGrad.addColorStop(0.55, pal.waterDeep);
    seaGrad.addColorStop(1, shade(pal.waterDeep, -0.3));
    ctx.fillStyle = seaGrad;
    ctx.fillRect(rx0 - 2, ry0 - 2, rw + 4, rh + 4);

    // Seamless world-space bathymetry & current contour ribbons across open water
    const bandStep = isOverview ? 260 : 180;
    const yStart = Math.floor((ry0 - 80) / bandStep) * bandStep;
    const yEnd = ry1 + 80;
    const xStart = Math.floor((rx0 - 120) / 140) * 140;
    const xEnd = rx1 + 120;
    ctx.strokeStyle = rgbaFromHex(pal.waterColor, dividerKind === 'wide_river' ? 0.24 : 0.18);
    ctx.lineWidth = isOverview ? 28 : 18;
    for (let y = yStart; y <= yEnd; y += bandStep) {
      ctx.beginPath();
      for (let x = xStart; x <= xEnd; x += 140) {
        const wy =
          y +
          Math.sin(x * 0.0018 + y * 0.002 + map.seed) * 44 +
          Math.cos(x * 0.004 - map.seed * 0.3) * 18;
        if (x === xStart) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Scattered rocky sea stacks & mini green skerries outside walkable islands
    for (const sk of islets) {
      if (!intersectsRect(sk.x, sk.y, Math.max(sk.rx, sk.ry) + 70, rx0, ry0, rx1, ry1)) continue;
      ctx.fillStyle = rgbaFromHex(pal.waterColor, 0.36);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, sk, 34, 0, 0, isOverview ? 14 : 22);
      ctx.fill();

      ctx.fillStyle = rgbaFromHex(pal.waterRim, 0.42);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, sk, 16, 0, 0, isOverview ? 14 : 22);
      ctx.fill();

      // 3D dark sea-cliff shadow & faceted rocky skerry face
      ctx.fillStyle = shade(pal.stoneColor, -0.44);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = isOverview ? 2.2 : MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      appendWobblyIslandPath(ctx, sk, 5, 4, 12, isOverview ? 14 : 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = shade(pal.stoneLight, -0.02);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, sk, 0, 0, 0, isOverview ? 14 : 22);
      ctx.fill();
      ctx.stroke();

      // Sunlit NW facet highlight & dark rock fracture crack on sea stack
      ctx.strokeStyle = 'rgba(255, 252, 235, 0.36)';
      ctx.lineWidth = isOverview ? 2.5 : 1.1;
      ctx.beginPath();
      ctx.moveTo(sk.x - sk.rx * 0.48, sk.y - sk.ry * 0.18);
      ctx.lineTo(sk.x - sk.rx * 0.08, sk.y - sk.ry * 0.42);
      ctx.lineTo(sk.x + sk.rx * 0.28, sk.y - sk.ry * 0.14);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(14, 18, 28, 0.54)';
      ctx.lineWidth = isOverview ? 2.2 : 1.0;
      ctx.beginPath();
      ctx.moveTo(sk.x - sk.rx * 0.12, sk.y - sk.ry * 0.16);
      ctx.lineTo(sk.x + sk.rx * 0.18, sk.y + sk.ry * 0.22);
      ctx.lineTo(sk.x + sk.rx * 0.44, sk.y + sk.ry * 0.06);
      ctx.stroke();

      if (sk.hasTree) {
        ctx.fillStyle = pal.groundBase;
        ctx.beginPath();
        appendWobblyIslandPath(ctx, sk, -Math.min(sk.rx, sk.ry) * 0.25, 0, -2, isOverview ? 12 : 18);
        ctx.fill();

        const crownR = Math.min(sk.rx, sk.ry) * 0.36;
        ctx.fillStyle = pal.foliageMain;
        ctx.beginPath();
        ctx.arc(sk.x - 4, sk.y - 4, crownR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.foliageAlt;
        ctx.beginPath();
        ctx.arc(sk.x + crownR * 0.28, sk.y + crownR * 0.12, crownR * 0.68, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Coastal wooden docks & jetties projecting from beaches into water
    for (const dk of docks) {
      if (!intersectsRect(dk.x, dk.y, dk.len + 40, rx0, ry0, rx1, ry1)) continue;
      ctx.save();
      ctx.translate(dk.x, dk.y);
      ctx.rotate(dk.angle);
      ctx.fillStyle = 'rgba(8, 14, 24, 0.32)';
      ctx.fillRect(2, -13 + 6, dk.len, 26);

      ctx.fillStyle = shade(pal.bridgeColor, -0.14);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      for (let p = 0; p < dk.len; p += 10) {
        ctx.fillRect(p, -13, 8, 26);
        ctx.strokeRect(p, -13, 8, 26);
      }
      // Corner wooden mooring posts
      ctx.fillStyle = shade(pal.trunkColor, -0.1);
      [
        [dk.len - 5, -14],
        [dk.len - 5, 14],
        [dk.len * 0.45, -14],
        [dk.len * 0.45, 14],
      ].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }

    // Turquoise shallow reef halos, warm sandy beach coves & 3D craggy stone cliffs around every island
    for (const isl of visibleIslands) {
      ctx.fillStyle = rgbaFromHex(pal.waterColor, 0.46);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 86, 0, 0, isOverview ? 20 : 40);
      ctx.fill();

      ctx.fillStyle = rgbaFromHex(pal.waterRim, 0.54);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 40, 0, 0, isOverview ? 20 : 40);
      ctx.fill();

      // Deep coastal drop shadow in water
      ctx.fillStyle = rgbaFromHex(shade(pal.waterDeep, -0.38), 0.38);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 22, 8, 20, isOverview ? 20 : 40);
      ctx.fill();

      // Warm golden sandy beach cove shelf with sunlit shallow rim
      ctx.fillStyle = shade(pal.pathColor, 0.08);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 19, 0, 6, isOverview ? 22 : 44);
      ctx.fill();

      // Deep cliff base under-wall (steep craggy drop)
      ctx.fillStyle = shade(pal.stoneColor, -0.46);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = isOverview ? 2.4 : MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 14, 5, 24, isOverview ? 26 : 52);
      ctx.fill();
      ctx.stroke();

      // Mid-cliff faceted stone strata shelf
      ctx.fillStyle = shade(pal.stoneColor, -0.22);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 9, 2, 12, isOverview ? 26 : 52);
      ctx.fill();

      // 3D sculpted stone cliff blocks, vertical crag fissures & sunlit ridge facets along wall
      const cliffSegs = isOverview ? 30 : 60;
      const cliffRng = mulberry32(isl.seed + 901);
      for (let cs = 0; cs < cliffSegs; cs++) {
        const ca0 = (cs / cliffSegs) * Math.PI * 2;
        const ca1 = ((cs + 1) / cliffSegs) * Math.PI * 2;
        const caMid = (ca0 + ca1) * 0.5;
        const exposeScore = Math.sin(caMid) * 0.72 + Math.cos(caMid) * 0.42;
        if (exposeScore < -0.35) continue;

        const m0 = getWobblyRadiusMul(isl.seed, ca0, 0.14);
        const m1 = getWobblyRadiusMul(isl.seed, ca1, 0.14);
        const xTop0 = isl.x + Math.cos(ca0) * (isl.rx * m0 + 4);
        const yTop0 = isl.y + Math.sin(ca0) * (isl.ry * m0 + 4);
        const xTop1 = isl.x + Math.cos(ca1) * (isl.rx * m1 + 4);
        const yTop1 = isl.y + Math.sin(ca1) * (isl.ry * m1 + 4);
        const xBot1 = isl.x + 5 + Math.cos(ca1) * (isl.rx * m1 + 14);
        const yBot1 = isl.y + 23 + Math.sin(ca1) * (isl.ry * m1 + 14);
        const xBot0 = isl.x + 5 + Math.cos(ca0) * (isl.rx * m0 + 14);
        const yBot0 = isl.y + 23 + Math.sin(ca0) * (isl.ry * m0 + 14);

        // Alternating sunlit & shadowed angular cliff face planes
        const isLitFacet = (cs + Math.floor(cliffRng() * 2)) % 2 === 0;
        ctx.fillStyle = isLitFacet
          ? rgbaFromHex(shade(pal.stoneLight, -0.06), 0.52)
          : rgbaFromHex(shade(pal.stoneColor, -0.48), 0.62);
        ctx.beginPath();
        ctx.moveTo(xTop0, yTop0);
        ctx.lineTo(xTop1, yTop1);
        ctx.lineTo(xBot1, yBot1);
        ctx.lineTo(xBot0, yBot0);
        ctx.closePath();
        ctx.fill();

        // Horizontal sedimentary rock strata seam across the cliff face
        ctx.strokeStyle = 'rgba(10, 14, 24, 0.36)';
        ctx.lineWidth = isOverview ? 2.4 : 1.05;
        ctx.beginPath();
        ctx.moveTo((xTop0 + xBot0) * 0.5, (yTop0 + yBot0) * 0.5);
        ctx.lineTo((xTop1 + xBot1) * 0.5, (yTop1 + yBot1) * 0.5);
        ctx.stroke();

        // Vertical jagged cliff fracture crack & bright bevel
        const jx = (xTop0 + xBot0) * 0.5 + (cliffRng() - 0.5) * 4;
        const jy = (yTop0 + yBot0) * 0.5;
        ctx.strokeStyle = 'rgba(8, 12, 20, 0.58)';
        ctx.lineWidth = isOverview ? 3.2 : 1.35;
        ctx.beginPath();
        ctx.moveTo(xTop0, yTop0);
        ctx.lineTo(jx, jy);
        ctx.lineTo(xBot0, yBot0);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 250, 235, 0.24)';
        ctx.lineWidth = isOverview ? 2.2 : 0.9;
        ctx.beginPath();
        ctx.moveTo(xTop0 + 1.5, yTop0);
        ctx.lineTo(jx + 1.5, jy);
        ctx.stroke();

        // Coastal cliff-foot fallen boulders anchored at shoreline
        if (cs % 6 === 0 && !isOverview) {
          const brx = 7 + cliffRng() * 5;
          const bry = 4.5 + cliffRng() * 3.5;
          ctx.fillStyle = shade(pal.stoneColor, -0.15);
          ctx.strokeStyle = INK_COLOR;
          ctx.lineWidth = MAP_OUTLINE_WIDTH;
          ctx.beginPath();
          ctx.ellipse(xBot0 + 2, yBot0 + 2, brx, bry, caMid, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = shade(pal.stoneLight, 0.08);
          ctx.beginPath();
          ctx.ellipse(xBot0, yBot0 + 0.5, brx * 0.55, bry * 0.45, caMid, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sunlit upper rocky cliff crest rim
      ctx.fillStyle = shade(pal.stoneLight, -0.02);
      ctx.strokeStyle = 'rgba(18, 24, 38, 0.64)';
      ctx.lineWidth = isOverview ? 3.2 : MAP_OUTLINE_WIDTH * 1.5;
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 5, 0, 2, isOverview ? 22 : 44);
      ctx.fill();
      ctx.stroke();
    }
  } else if (dividerKind === 'deep_canyon') {
    const abyssGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      w * 0.05,
      w * 0.5,
      h * 0.5,
      w * 0.72
    );
    abyssGrad.addColorStop(0, shade(pal.stoneColor, -0.58));
    abyssGrad.addColorStop(0.55, shade(pal.groundEdge, -0.66));
    abyssGrad.addColorStop(1, '#0A0C14');
    ctx.fillStyle = abyssGrad;
    ctx.fillRect(rx0 - 2, ry0 - 2, rw + 4, rh + 4);

    // Deep canyon floor geological strata & glowing abyssal fissures
    const strataStep = 170;
    const yStart = Math.floor((ry0 - 90) / strataStep) * strataStep;
    const xStart = Math.floor((rx0 - 140) / 140) * 140;
    const xEnd = rx1 + 140;
    for (let y = yStart; y <= ry1 + 90; y += strataStep) {
      ctx.strokeStyle =
        map.waterKind === 'lava'
          ? 'rgba(255, 110, 35, 0.28)'
          : rgbaFromHex(pal.stoneColor, 0.16);
      ctx.lineWidth = map.waterKind === 'lava' ? (isOverview ? 10 : 4.5) : 14;
      ctx.beginPath();
      for (let x = xStart; x <= xEnd; x += 140) {
        const wy = y + Math.sin(x * 0.0022 + y * 0.003 + map.seed) * 38;
        if (x === xStart) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      if (map.waterKind === 'lava') {
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.42)';
        ctx.lineWidth = isOverview ? 3 : 1.4;
        ctx.stroke();
      }
    }

    // Deep canyon rock spires & crags rising out of the chasm floor
    for (const sk of islets) {
      if (!intersectsRect(sk.x, sk.y, Math.max(sk.rx, sk.ry) + 60, rx0, ry0, rx1, ry1)) continue;
      ctx.fillStyle = shade(pal.stoneColor, -0.5);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      appendWobblyIslandPath(ctx, sk, 10, 6, 36, isOverview ? 12 : 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = shade(pal.stoneColor, -0.24);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, sk, 0, 0, 0, isOverview ? 12 : 20);
      ctx.fill();
      ctx.stroke();
    }

    // Dramatic 3D stepped canyon cliff drops under each plateau island with faceted rock ribs & strata cracks
    for (const isl of visibleIslands) {
      ctx.fillStyle = 'rgba(4, 6, 12, 0.6)';
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 48, 15, 92, isOverview ? 22 : 42);
      ctx.fill();

      ctx.fillStyle = shade(pal.stoneColor, -0.48);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = isOverview ? 2.4 : MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 25, 8, 58, isOverview ? 22 : 44);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = shade(pal.stoneColor, -0.26);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 14, 4, 29, isOverview ? 24 : 44);
      ctx.fill();
      ctx.stroke();

      // Faceted vertical canyon wall buttresses & glowing abyss cracks
      const cSegs = isOverview ? 28 : 54;
      const cRng = mulberry32(isl.seed + 511);
      for (let cs = 0; cs < cSegs; cs++) {
        const ca0 = (cs / cSegs) * Math.PI * 2;
        const ca1 = ((cs + 1) / cSegs) * Math.PI * 2;
        if (Math.sin((ca0 + ca1) * 0.5) < -0.35) continue;
        const m0 = getWobblyRadiusMul(isl.seed, ca0, 0.14);
        const m1 = getWobblyRadiusMul(isl.seed, ca1, 0.14);
        const x0 = isl.x + Math.cos(ca0) * (isl.rx * m0 + 5);
        const y0 = isl.y + Math.sin(ca0) * (isl.ry * m0 + 5);
        const x1 = isl.x + Math.cos(ca1) * (isl.rx * m1 + 5);
        const y1 = isl.y + Math.sin(ca1) * (isl.ry * m1 + 5);
        const xb1 = isl.x + 8 + Math.cos(ca1) * (isl.rx * m1 + 25);
        const yb1 = isl.y + 56 + Math.sin(ca1) * (isl.ry * m1 + 25);
        const xb0 = isl.x + 8 + Math.cos(ca0) * (isl.rx * m0 + 25);
        const yb0 = isl.y + 56 + Math.sin(ca0) * (isl.ry * m0 + 25);

        ctx.fillStyle =
          cs % 2 === 0
            ? rgbaFromHex(shade(pal.stoneLight, -0.1), 0.34)
            : rgbaFromHex(shade(pal.stoneColor, -0.52), 0.52);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(xb1, yb1);
        ctx.lineTo(xb0, yb0);
        ctx.closePath();
        ctx.fill();

        const jx = (x0 + xb0) * 0.5 + (cRng() - 0.5) * 6;
        const jy = (y0 + yb0) * 0.5;
        ctx.strokeStyle = map.waterKind === 'lava' && cs % 4 === 0 ? 'rgba(255, 130, 40, 0.52)' : 'rgba(6, 10, 18, 0.62)';
        ctx.lineWidth = isOverview ? 3.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(jx, jy);
        ctx.lineTo(xb0, yb0);
        ctx.stroke();
      }

      ctx.fillStyle = shade(pal.stoneLight, -0.05);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 6, 0, 5, isOverview ? 22 : 44);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // dense_forest divider: dark primeval woodland floor under giant impenetrable forest walls
    const forestGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      w * 0.08,
      w * 0.5,
      h * 0.5,
      w * 0.72
    );
    forestGrad.addColorStop(0, shade(pal.foliageMain, -0.44));
    forestGrad.addColorStop(0.55, shade(pal.groundEdge, -0.42));
    forestGrad.addColorStop(1, shade(pal.foliageMain, -0.62));
    ctx.fillStyle = forestGrad;
    ctx.fillRect(rx0 - 2, ry0 - 2, rw + 4, rh + 4);

    // Mossy glade rim framing each walkable clearing island
    for (const isl of visibleIslands) {
      ctx.fillStyle = rgbaFromHex(shade(pal.foliageMain, -0.34), 0.72);
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 26, 4, 10, isOverview ? 20 : 40);
      ctx.fill();

      ctx.fillStyle = shade(pal.pathColor, -0.18);
      ctx.strokeStyle = 'rgba(18, 24, 34, 0.32)';
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      ctx.beginPath();
      appendWobblyIslandPath(ctx, isl, 8, 0, 0, isOverview ? 22 : 44);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Carved rocky cliff chutes & plunge basins behind cliff-edge waterfalls (outside island clip!)
  for (const wf of waterfalls) {
    if (wf.kind !== 'cliff') continue;
    if (!intersectsRect(wf.x, wf.y + wf.dropH * 0.5, wf.width + wf.dropH + 45, rx0, ry0, rx1, ry1)) continue;
    drawStaticWaterfallCliffChute(ctx, wf, map, isOverview);
  }

  // Spatial query helper for fast chunk rendering
  const queryIndices = (buckets: number[][], queryPad: number): number[] => {
    const g = world.grid;
    const minCx = Math.max(0, Math.floor((rx0 - queryPad) / g.cellSize));
    const maxCx = Math.min(g.cols - 1, Math.floor((rx1 + queryPad) / g.cellSize));
    const minCy = Math.max(0, Math.floor((ry0 - queryPad) / g.cellSize));
    const maxCy = Math.min(g.rows - 1, Math.floor((ry1 + queryPad) / g.cellSize));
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

  // 1B. CLIP WALKABLE TERRAIN STRICTLY INSIDE ISLANDS (merged seamlessly if touching!)
  const hasIslandClip = islands.length > 0;
  if (hasIslandClip && visibleIslands.length > 0) {
    ctx.save();
    ctx.beginPath();
    for (const isl of visibleIslands) {
      appendWobblyIslandPath(ctx, isl, 0, 0, 0, isOverview ? 22 : 44);
    }
    ctx.clip();
  }

  if (!hasIslandClip || visibleIslands.length > 0) {
    // RICH MULTI-STOP RADIAL GRADIENT TERRAIN INSIDE ISLANDS (world-space coords => zero chunk seams!)
    const bg = ctx.createRadialGradient(
      spawnCenter.x,
      spawnCenter.y,
      w * 0.05,
      w * 0.5,
      h * 0.5,
      w * 0.68
    );
    bg.addColorStop(0, shade(pal.groundBase, 0.14));
    bg.addColorStop(0.55, pal.groundBase);
    bg.addColorStop(1, pal.groundEdge);
    ctx.fillStyle = bg;
    ctx.fillRect(rx0 - 2, ry0 - 2, rw + 4, rh + 4);

    // 3D coastal terrain edge lighting inside island clip (lifts entire island plateau off sea/canyon)
    if (hasIslandClip && visibleIslands.length > 0) {
      const edgeBoost = isOverview ? 3.2 : 1;
      for (const isl of visibleIslands) {
        ctx.strokeStyle = 'rgba(255, 252, 232, 0.22)';
        ctx.lineWidth = 7 * edgeBoost;
        ctx.beginPath();
        appendWobblyIslandPath(ctx, isl, 0, 5 * edgeBoost * 0.5, 6 * edgeBoost * 0.5, isOverview ? 20 : 38);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(10, 14, 24, 0.24)';
        ctx.lineWidth = 8 * edgeBoost;
        ctx.beginPath();
        appendWobblyIslandPath(ctx, isl, 0, -5 * edgeBoost * 0.5, -6 * edgeBoost * 0.5, isOverview ? 20 : 38);
        ctx.stroke();
      }
    }

  // Sculpted 3D natural hills (variant 0) & sunken concave basins (variant 1) with biome-aware relief
  const ovBoost = isOverview ? 3.2 : 1;
  const hillSegs = isOverview ? 26 : 36;
  const isDesert = map.biome === 'desert_oasis';
  const isFrost = map.biome === 'frost_glacier';
  const isVolcanic = map.biome === 'volcanic_ember';

  for (const t of world.terraces) {
    if (!intersectsRect(t.x, t.y, Math.max(t.rx, t.ry) + 52, rx0, ry0, rx1, ry1)) continue;
    const hRng = mulberry32(t.seed + 13);
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rot);

    if (t.variant === 0) {
      // 1. Directional ambient occlusion ground contact shadow shifted down-right
      ctx.fillStyle = isOverview ? 'rgba(10, 14, 26, 0.28)' : 'rgba(10, 14, 26, 0.21)';
      traceWobblyShape(ctx, 20, 26, t.rx * 1.05, t.ry * 1.05, t.seed, hillSegs, 0.12);
      ctx.fill();

      // 2. Outer sculpted flank gradient (NW sunlit slope -> SE deep ambient-occluded shadow)
      const litCol = isFrost
        ? '#F2FAFF'
        : isDesert
          ? shade(pal.groundAlt, 0.32)
          : shade(pal.groundAlt, 0.26);
      const midCol = isVolcanic ? shade(pal.stoneColor, -0.1) : shade(pal.groundBase, 0.06);
      const darkCol = isVolcanic
        ? shade(pal.groundEdge, -0.34)
        : isFrost
          ? shade(pal.waterColor, -0.22)
          : shade(pal.groundEdge, -0.28);

      const hillGrad = ctx.createLinearGradient(-t.rx * 0.82, -t.ry * 0.82, t.rx * 0.82, t.ry * 0.82);
      hillGrad.addColorStop(0, rgbaFromHex(litCol, isOverview ? 0.82 : 0.72));
      hillGrad.addColorStop(0.5, rgbaFromHex(midCol, isOverview ? 0.58 : 0.46));
      hillGrad.addColorStop(1, rgbaFromHex(darkCol, isOverview ? 0.76 : 0.62));
      ctx.fillStyle = hillGrad;
      traceWobblyShape(ctx, 0, 0, t.rx, t.ry, t.seed, hillSegs, 0.12);
      ctx.fill();

      // Inner NW sunlit rim bevel + SE dark slope shadow crease
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = isFrost ? 'rgba(255, 255, 255, 0.52)' : 'rgba(255, 255, 240, 0.36)';
      ctx.lineWidth = 4.6 * ovBoost;
      traceWobblyShape(ctx, 5 * ovBoost * 0.55, 6 * ovBoost * 0.55, t.rx, t.ry, t.seed, hillSegs, 0.12);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(8, 12, 22, 0.34)';
      ctx.lineWidth = 5.2 * ovBoost;
      traceWobblyShape(ctx, -5 * ovBoost * 0.55, -6 * ovBoost * 0.55, t.rx, t.ry, t.seed, hillSegs, 0.12);
      ctx.stroke();

      if (isDesert) {
        // Desert wind-sculpted crescent slip-face shadow & sharp sunlit dune crest spine
        ctx.fillStyle = rgbaFromHex(shade(pal.groundEdge, -0.28), 0.44);
        ctx.beginPath();
        ctx.moveTo(-t.rx * 0.62, -t.ry * 0.2);
        ctx.quadraticCurveTo(0, -t.ry * 0.05, t.rx * 0.66, t.ry * 0.25);
        ctx.lineTo(t.rx * 0.72, t.ry * 0.85);
        ctx.lineTo(-t.rx * 0.72, t.ry * 0.85);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 248, 220, 0.58)';
        ctx.lineWidth = 2.2 * ovBoost;
        ctx.beginPath();
        ctx.moveTo(-t.rx * 0.64, -t.ry * 0.22);
        ctx.quadraticCurveTo(0, -t.ry * 0.06, t.rx * 0.66, t.ry * 0.24);
        ctx.stroke();
      }
      ctx.restore();

      // Crisp outer topographic contour border
      ctx.strokeStyle = isOverview ? 'rgba(18, 22, 34, 0.42)' : 'rgba(18, 22, 34, 0.26)';
      ctx.lineWidth = 1.15 * ovBoost;
      traceWobblyShape(ctx, 0, 0, t.rx, t.ry, t.seed, hillSegs, 0.12);
      ctx.stroke();

      // Directional terrain slope hachures on shaded lower-right flank
      const hachCount = isOverview ? 9 : 16;
      for (let hIdx = 0; hIdx < hachCount; hIdx++) {
        const ha = -0.24 + (hIdx / Math.max(1, hachCount - 1)) * (Math.PI * 0.88);
        const hm = getWobblyRadiusMul(t.seed, ha, 0.12);
        const x1h = Math.cos(ha) * t.rx * hm * 0.7;
        const y1h = Math.sin(ha) * t.ry * hm * 0.7;
        const x2h = Math.cos(ha) * t.rx * hm * 0.96;
        const y2h = Math.sin(ha) * t.ry * hm * 0.96;
        ctx.strokeStyle = isVolcanic ? 'rgba(255, 110, 40, 0.22)' : 'rgba(10, 14, 24, 0.24)';
        ctx.lineWidth = 1.2 * ovBoost;
        ctx.beginPath();
        ctx.moveTo(x1h, y1h);
        ctx.lineTo(x2h, y2h);
        ctx.stroke();
      }

      // 3. Secondary stepped terrace ridge (shifted toward upper-left sunlight)
      const midOffX = -t.rx * 0.065;
      const midOffY = -t.ry * 0.065;
      ctx.fillStyle = isOverview ? 'rgba(10, 14, 24, 0.2)' : 'rgba(10, 14, 24, 0.15)';
      traceWobblyShape(ctx, midOffX + 10, midOffY + 13, t.rx * 0.69, t.ry * 0.67, t.seed + 19, hillSegs - 4, 0.13);
      ctx.fill();

      const midGrad = ctx.createLinearGradient(-t.rx * 0.55, -t.ry * 0.55, t.rx * 0.55, t.ry * 0.55);
      midGrad.addColorStop(0, rgbaFromHex(litCol, isOverview ? 0.74 : 0.6));
      midGrad.addColorStop(1, rgbaFromHex(shade(darkCol, 0.12), isOverview ? 0.48 : 0.36));
      ctx.fillStyle = midGrad;
      traceWobblyShape(ctx, midOffX, midOffY, t.rx * 0.67, t.ry * 0.65, t.seed + 19, hillSegs - 4, 0.13);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 242, 0.3)';
      ctx.lineWidth = 1.2 * ovBoost;
      ctx.stroke();

      // 4. Upper sunlit hill crown plateau + subtle rocky outcrop stones along shoulder
      const peakX = -t.rx * 0.12;
      const peakY = -t.ry * 0.12;
      const peakGrad = ctx.createRadialGradient(
        peakX - t.rx * 0.08,
        peakY - t.ry * 0.08,
        4,
        peakX,
        peakY,
        Math.max(t.rx, t.ry) * 0.4
      );
      peakGrad.addColorStop(0, rgbaFromHex(shade(litCol, 0.12), isOverview ? 0.68 : 0.54));
      peakGrad.addColorStop(1, rgbaFromHex(litCol, 0.12));
      ctx.fillStyle = peakGrad;
      traceWobblyShape(ctx, peakX, peakY, t.rx * 0.37, t.ry * 0.36, t.seed + 43, 22, 0.14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 245, 0.28)';
      ctx.lineWidth = 0.95 * ovBoost;
      ctx.stroke();

      if (!isOverview && !isDesert) {
        // Subtle sunlit shoulder pebbles anchored along hill terrace step
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = MAP_OUTLINE_WIDTH;
        for (let rs = 0; rs < 3; rs++) {
          const sa = 0.4 + rs * 1.15 + hRng() * 0.4;
          const sx = Math.cos(sa) * t.rx * 0.65;
          const sy = Math.sin(sa) * t.ry * 0.65;
          ctx.fillStyle = rs % 2 === 0 ? pal.stoneLight : pal.stoneColor;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 5 + hRng() * 4, 3.4 + hRng() * 2.5, sa, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    } else {
      // Sunken concave valley / hollow basin: dark NW overhang shadow cast inward + sunlit SE inner wall
      const hollowGrad = ctx.createRadialGradient(
        t.rx * 0.11,
        t.ry * 0.11,
        t.ry * 0.08,
        0,
        0,
        Math.max(t.rx, t.ry) * 1.05
      );
      hollowGrad.addColorStop(0, rgbaFromHex(shade(pal.groundEdge, -0.38), isOverview ? 0.72 : 0.58));
      hollowGrad.addColorStop(0.6, rgbaFromHex(shade(pal.groundEdge, -0.18), isOverview ? 0.5 : 0.38));
      hollowGrad.addColorStop(1, rgbaFromHex(pal.groundBase, 0.1));
      ctx.fillStyle = hollowGrad;
      traceWobblyShape(ctx, 0, 0, t.rx, t.ry, t.seed, hillSegs, 0.13);
      ctx.fill();

      // Concave rim lighting: upper-left lip casts deep shadow into basin; lower-right inner wall catches sunlight
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = isOverview ? 'rgba(8, 12, 22, 0.48)' : 'rgba(8, 12, 22, 0.36)';
      ctx.lineWidth = 6.5 * ovBoost;
      traceWobblyShape(ctx, 6.5 * ovBoost * 0.55, 8.5 * ovBoost * 0.55, t.rx, t.ry, t.seed, hillSegs, 0.13);
      ctx.stroke();

      ctx.strokeStyle = isOverview ? 'rgba(255, 252, 235, 0.3)' : 'rgba(255, 252, 235, 0.22)';
      ctx.lineWidth = 3.2 * ovBoost;
      traceWobblyShape(ctx, -4.5 * ovBoost * 0.55, -5.5 * ovBoost * 0.55, t.rx, t.ry, t.seed, hillSegs, 0.13);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = isOverview ? 'rgba(16, 20, 32, 0.36)' : 'rgba(16, 20, 32, 0.24)';
      ctx.lineWidth = 1.05 * ovBoost;
      traceWobblyShape(ctx, 0, 0, t.rx, t.ry, t.seed, hillSegs, 0.13);
      ctx.stroke();

      // Recessed mid-step contour shelf
      ctx.fillStyle = rgbaFromHex(shade(pal.groundEdge, -0.3), isOverview ? 0.5 : 0.36);
      traceWobblyShape(ctx, t.rx * 0.06, t.ry * 0.06, t.rx * 0.6, t.ry * 0.58, t.seed + 31, 26, 0.14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10, 14, 24, 0.26)';
      ctx.lineWidth = 0.85 * ovBoost;
      ctx.stroke();

      // Deepest damp silt/moss basin floor
      ctx.fillStyle = rgbaFromHex(shade(pal.groundEdge, -0.42), isOverview ? 0.46 : 0.32);
      traceWobblyShape(ctx, t.rx * 0.1, t.ry * 0.1, t.rx * 0.32, t.ry * 0.3, t.seed + 57, 20, 0.15);
      ctx.fill();
    }

    ctx.restore();
  }

  // Organic feathered meadow / loam patches (soft radial transitions across slopes & flats)
  for (const p of world.patches) {
    if (!intersectsRect(p.x, p.y, Math.max(p.rx, p.ry) + 24, rx0, ry0, rx1, ry1)) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    const pCol =
      p.variant === 0
        ? pal.groundAlt
        : p.variant === 1
          ? shade(pal.groundBase, 0.16)
          : shade(pal.groundEdge, -0.1);
    const alpha = p.variant === 0 ? 0.4 : 0.2;
    if (isOverview) {
      ctx.fillStyle = rgbaFromHex(pCol, alpha);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const pGrad = ctx.createRadialGradient(0, 0, Math.min(p.rx, p.ry) * 0.15, 0, 0, Math.max(p.rx, p.ry));
      pGrad.addColorStop(0, rgbaFromHex(pCol, alpha));
      pGrad.addColorStop(0.75, rgbaFromHex(pCol, alpha * 0.65));
      pGrad.addColorStop(1, rgbaFromHex(pCol, 0));
      ctx.fillStyle = pGrad;
      traceWobblyShape(ctx, 0, 0, p.rx, p.ry, p.seed, 24, 0.18);
      ctx.fill();
    }
    ctx.restore();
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
    ctx.strokeStyle = rgbaFromHex(pal.glowColor, 0.18);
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
      ctx.fillStyle = rgbaFromHex(pal.glowColor, 0.44);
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
  } else if (map.biome === 'haunted_ruins' || map.stage === 3 || map.stage === 15) {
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

  // Per-chunk deterministic micro-speckle + lush fine meadow grass blade wisps (zero seams & zero memory!)
  if (!isOverview) {
    const isGrassyFloor =
      map.biome !== 'cyber_citadel' &&
      map.biome !== 'volcanic_ember' &&
      map.biome !== 'desert_oasis';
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
        if (isGrassyFloor) {
          for (let g = 0; g < 64; g++) {
            const gx = bx + sRng() * CHUNK_SIZE;
            const gy = by + sRng() * CHUNK_SIZE;
            const gh = 4.2 + sRng() * 4.5;
            ctx.strokeStyle =
              g % 3 === 0
                ? rgbaFromHex(pal.foliageAlt, 0.36)
                : rgbaFromHex(shade(pal.foliageMain, -0.15), 0.32);
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(gx - 2, gy);
            ctx.quadraticCurveTo(gx - 2.6, gy - gh * 0.6, gx - 3.4, gy - gh);
            ctx.moveTo(gx + 0.3, gy + 0.4);
            ctx.quadraticCurveTo(gx + 0.4, gy - gh * 0.65, gx + 0.9, gy - gh * 1.12);
            ctx.moveTo(gx + 2.4, gy + 0.2);
            ctx.quadraticCurveTo(gx + 3.1, gy - gh * 0.5, gx + 4.0, gy - gh * 0.85);
            ctx.stroke();
          }
        }
      }
    }
  }

  // 3. WINDING ORGANIC COBBLESTONE ROADS ON ISLANDS (precomputed)
  for (const road of world.roads) {
    drawPrecomputedRoad(ctx, road, pal);
  }

  // 4. GRAND CENTRAL SANCTUARY PLAZA ON MAIN STARTING ISLAND (spawnCenter)
  if (intersectsRect(spawnCenter.x, spawnCenter.y, 220, rx0, ry0, rx1, ry1)) {
    ctx.save();
    ctx.translate(spawnCenter.x, spawnCenter.y);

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
    ctx.fillStyle = rgbaFromHex(pal.glowColor, 0.27);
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
    ctx.strokeStyle = rgbaFromHex(pal.glowColor, 0.73);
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

  // 4b. SECONDARY ISLAND OUTPOST COURTYARDS (so outer islands look fortified & connected like the reference maps)
  for (let i = 1; i < visibleIslands.length; i++) {
    const isl = visibleIslands[i];
    if (isl.rx < 520 || !intersectsRect(isl.x, isl.y, 120, rx0, ry0, rx1, ry1)) continue;
    ctx.save();
    ctx.translate(isl.x, isl.y);

    ctx.fillStyle = shade(pal.stoneColor, -0.2);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.arc(0, 0, 106, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let s = 0; s < 12; s++) {
      const a0 = (s * Math.PI * 2) / 12;
      const a1 = a0 + Math.PI / 6;
      ctx.fillStyle = s % 2 === 0 ? shade(pal.stoneLight, -0.06) : pal.stoneColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 96, a0, a1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.stroke();
    }

    ctx.fillStyle = shade(pal.groundBase, 0.04);
    ctx.strokeStyle = INK_COLOR;
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = rgbaFromHex(pal.glowColor, 0.55);
    ctx.beginPath();
    ctx.arc(0, 0, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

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

  // 6a. WINDING FOREST & MOUNTAIN BROOKS + CLIFF WATERFALL FEEDER CHANNELS
  for (const stream of streams) {
    const xs = stream.pts.map((p) => p.x);
    const ys = stream.pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    if (maxX + 60 < rx0 || minX - 60 > rx1 || maxY + 60 < ry0 || minY - 60 > ry1) continue;
    drawStaticStream(ctx, stream, map, isOverview);
  }
  for (const wf of waterfalls) {
    if (wf.kind !== 'cliff') continue;
    if (!intersectsRect(wf.x, wf.y - wf.feedLen * 0.4, wf.feedLen + wf.width + 45, rx0, ry0, rx1, ry1)) continue;
    drawStaticWaterfallFeeder(ctx, wf, map, isOverview);
  }

  // 6b. NATURAL 3D MULTI-LOBED WATER PUDDLES & VERNAL POOLS (capillary mud banks, caustics & sky reflections)
  for (const pd of world.puddles) {
    const maxR = Math.max(pd.rx, pd.ry);
    if (!intersectsRect(pd.x, pd.y, maxR + 42, rx0, ry0, rx1, ry1)) continue;
    const pRng = mulberry32(pd.seed + 11);
    const pdSegs = isOverview ? 18 : 26;
    const pdBoost = isOverview ? 2.6 : 1;
    const hasLobe = pd.seed % 3 !== 0;
    const lobeX = pd.rx * (pd.seed % 2 === 0 ? 0.58 : -0.56);
    const lobeY = pd.ry * (pd.seed % 5 < 2 ? 0.38 : -0.36);
    const lobeRx = pd.rx * 0.52;
    const lobeRy = pd.ry * 0.5;

    const traceCompositePuddle = (scaleMul: number, offX = 0, offY = 0) => {
      traceWobblyShape(ctx, offX, offY, pd.rx * scaleMul, pd.ry * scaleMul, pd.seed, pdSegs, 0.2);
      if (hasLobe) {
        traceWobblyShape(
          ctx,
          offX + lobeX,
          offY + lobeY,
          lobeRx * scaleMul,
          lobeRy * scaleMul,
          pd.seed + 71,
          Math.max(12, pdSegs - 6),
          0.18
        );
      }
    };

    ctx.save();
    ctx.translate(pd.x, pd.y);
    ctx.rotate(pd.rot);

    // 1. Outer feathered capillary damp-soil halo
    ctx.fillStyle = rgbaFromHex(shade(pal.groundEdge, -0.36), isOverview ? 0.54 : 0.42);
    traceCompositePuddle(1.32);
    ctx.fill();

    // 2. Inner sculpted wet mud / silt bank shelf
    ctx.fillStyle = rgbaFromHex(shade(pal.pathColor, -0.2), isOverview ? 0.66 : 0.58);
    traceCompositePuddle(1.13);
    ctx.fill();

    // 3. Recessed sunken earth rim
    ctx.fillStyle = pal.waterRim;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH * (isOverview ? 1.8 : 1);
    traceCompositePuddle(1.04);
    ctx.fill();
    ctx.stroke();

    // 4. Translucent water surface gradient (sky-lit NW -> deeper pool SE)
    const pGrad = ctx.createRadialGradient(-pd.rx * 0.26, -pd.ry * 0.26, 2, 0, 0, maxR * 1.25);
    pGrad.addColorStop(0, shade(pal.waterColor, 0.34));
    pGrad.addColorStop(0.55, pal.waterColor);
    pGrad.addColorStop(1, pal.waterDeep);
    ctx.fillStyle = pGrad;
    traceCompositePuddle(1);
    ctx.fill();

    ctx.save();
    traceCompositePuddle(1);
    ctx.clip();

    // 2.5D concave bank overhang shadow along NW earth lip & glossy wet sunlit rim along SE edge
    ctx.strokeStyle = 'rgba(8, 12, 22, 0.48)';
    ctx.lineWidth = 4.5 * pdBoost;
    traceCompositePuddle(1, 3.2 * pdBoost * 0.6, 4.2 * pdBoost * 0.6);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 2.4 * pdBoost;
    traceCompositePuddle(1, -2.5 * pdBoost * 0.6, -3 * pdBoost * 0.6);
    ctx.stroke();

    // Deeper submerged mud/water basin pocket
    ctx.fillStyle = rgbaFromHex(pal.waterDeep, 0.56);
    traceWobblyShape(ctx, pd.rx * 0.08, pd.ry * 0.08, pd.rx * 0.56, pd.ry * 0.52, pd.seed + 5, 16, 0.18);
    ctx.fill();

    // Submerged pebbles, mossy silt & sunken leaves/caustics visible through clear water
    if (!isOverview) {
      ctx.fillStyle = rgbaFromHex(shade(pal.foliageMain, -0.22), 0.24);
      traceWobblyShape(ctx, -pd.rx * 0.12, pd.ry * 0.14, pd.rx * 0.34, pd.ry * 0.28, pd.seed + 19, 14, 0.2);
      ctx.fill();

      for (let st = 0; st < 4; st++) {
        ctx.fillStyle = rgbaFromHex(st % 2 === 0 ? pal.stoneLight : pal.stoneColor, 0.44);
        ctx.beginPath();
        ctx.ellipse(
          (pRng() - 0.45) * pd.rx * 0.9,
          (pRng() - 0.45) * pd.ry * 0.85,
          2.6 + pRng() * 3.8,
          1.8 + pRng() * 2.4,
          pRng() * 3,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Delicate underwater caustic light-web ribbons
      if (map.waterKind !== 'lava') {
        ctx.strokeStyle = 'rgba(220, 248, 255, 0.24)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(pd.rx * 0.06, -pd.ry * 0.04, pd.rx * 0.42, pd.ry * 0.26, 0.35, 0.2, 2.3);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(-pd.rx * 0.14, pd.ry * 0.12, pd.rx * 0.3, pd.ry * 0.18, -0.4, 3.1, 5.2);
        ctx.stroke();
      }
    }

    // Soft sky reflection mirror patch & crisp sunlit water glint arcs
    ctx.fillStyle = 'rgba(238, 250, 255, 0.26)';
    ctx.beginPath();
    ctx.ellipse(-pd.rx * 0.22, -pd.ry * 0.2, pd.rx * 0.38, pd.ry * 0.25, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.lineWidth = 1.25 * pdBoost;
    ctx.beginPath();
    ctx.ellipse(-pd.rx * 0.18, -pd.ry * 0.18, pd.rx * 0.54, pd.ry * 0.4, 0, -2.5, -0.55);
    ctx.stroke();

    if (map.waterKind === 'ice') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.15 * pdBoost;
      ctx.beginPath();
      ctx.moveTo(-pd.rx * 0.52, -4);
      ctx.lineTo(2, 6);
      ctx.lineTo(pd.rx * 0.46, -6);
      ctx.stroke();
    } else if (map.waterKind === 'lava') {
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(pd.rx, pd.ry) * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.beginPath();
      ctx.arc(-pd.rx * 0.28, -pd.ry * 0.24, 1.9 * pdBoost, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Small natural bank pebbles & shore reed tufts hugging puddle edge (close-up)
    if (!isOverview) {
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      for (let k = 0; k < 4; k++) {
        const ka = (k * Math.PI * 2) / 4 + pRng() * 0.8;
        const km = getWobblyRadiusMul(pd.seed, ka, 0.2);
        const kx = Math.cos(ka) * (pd.rx * km + 4);
        const ky = Math.sin(ka) * (pd.ry * km + 4);
        if (k === 0 && map.waterKind !== 'lava') {
          drawLeafBlade(ctx, kx, ky, 6.2, 2.3, ka + 0.4, pal.foliageAlt, null, true);
          drawLeafBlade(ctx, kx + 2, ky + 1, 5.0, 1.9, ka - 0.3, pal.foliageMain, null, true);
        } else {
          ctx.fillStyle = k % 2 === 0 ? pal.stoneLight : pal.stoneColor;
          ctx.beginPath();
          ctx.ellipse(kx, ky, 3.4, 2.3, ka, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  for (const lk of lakes) {
    if (!intersectsRect(lk.x, lk.y, Math.max(lk.rx, lk.ry) + 46, rx0, ry0, rx1, ry1)) continue;
    const lkRng = mulberry32(lk.seed);
    ctx.save();
    ctx.translate(lk.x, lk.y);
    ctx.rotate(lk.rot);

    // Organic lush wet-earth / muddy bank skirt hugging the lake's natural coves
    ctx.fillStyle = rgbaFromHex(shade(pal.foliageMain, -0.22), 0.34);
    traceWobblyShape(ctx, 0, 0, lk.rx + 32, lk.ry + 32, lk.seed, 44, 0.11);
    ctx.fill();

    ctx.fillStyle = rgbaFromHex(shade(pal.pathColor, -0.14), 0.65);
    traceWobblyShape(ctx, 0, 0, lk.rx + 17, lk.ry + 17, lk.seed, 44, 0.11);
    ctx.fill();

    ctx.fillStyle = pal.waterRim;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    traceWobblyShape(ctx, 0, 0, lk.rx + 6, lk.ry + 6, lk.seed, 44, 0.11);
    ctx.fill();
    ctx.stroke();

    // Main water basin with soft shallow-to-deep radial depth
    const lkGrad = ctx.createRadialGradient(-lk.rx * 0.16, -lk.ry * 0.16, 10, 0, 0, Math.max(lk.rx, lk.ry));
    lkGrad.addColorStop(0, shade(pal.waterColor, 0.08));
    lkGrad.addColorStop(0.62, pal.waterColor);
    lkGrad.addColorStop(1, shade(pal.waterDeep, -0.05));
    ctx.fillStyle = lkGrad;
    traceWobblyShape(ctx, 0, 0, lk.rx, lk.ry, lk.seed, 44, 0.11);
    ctx.fill();

    ctx.fillStyle = rgbaFromHex(pal.waterDeep, 0.78);
    traceWobblyShape(ctx, lk.rx * 0.04, lk.ry * 0.04, lk.rx * 0.7, lk.ry * 0.66, lk.seed + 7, 36, 0.12);
    ctx.fill();

    // Specular sunlit sheen arcs (0.5 lineWidth)
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = MAP_OUTLINE_WIDTH;
    ctx.beginPath();
    ctx.ellipse(-lk.rx * 0.12, -lk.ry * 0.12, lk.rx * 0.56, lk.ry * 0.5, 0, -2.4, -0.6);
    ctx.stroke();

    // Shoreline stones & reed tufts nestled cleanly in coves
    if (!isOverview) {
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = MAP_OUTLINE_WIDTH;
      for (let sh = 0; sh < 12; sh++) {
        const sa = (sh * Math.PI * 2) / 12 + lkRng() * 0.25;
        const sm = getWobblyRadiusMul(lk.seed, sa, 0.11);
        const sx = Math.cos(sa) * (lk.rx * sm + 8);
        const sy = Math.sin(sa) * (lk.ry * sm + 8);
        if (sh % 2 === 0) {
          ctx.fillStyle = sh % 4 === 0 ? pal.stoneLight : pal.stoneColor;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 6 + lkRng() * 4, 4 + lkRng() * 2.5, sa, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (map.waterKind !== 'lava') {
          drawLeafBlade(ctx, sx, sy, 8.5, 3.2, sa + 0.5, pal.foliageMain, pal.foliageAlt, true);
          drawLeafBlade(ctx, sx, sy, 7.2, 2.8, sa - 0.3, pal.foliageAlt, null, true);
        }
      }
    }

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

  // 6c. ROCKY TERRACE WATERFALL LEDGES POURING INTO LAKES
  for (const wf of waterfalls) {
    if (wf.kind !== 'terrace') continue;
    if (!intersectsRect(wf.x, wf.y, wf.feedLen + wf.dropH + wf.width + 40, rx0, ry0, rx1, ry1)) continue;
    drawStaticWaterfallFeeder(ctx, wf, map, isOverview);
  }

  } // close (!hasIslandClip || visibleIslands.length > 0) interior terrain block

  if (hasIslandClip && visibleIslands.length > 0) {
    ctx.restore(); // Release island interior clip so bridges & border props render freely!
  }

  // 7. WALKABLE BRIDGES (padded for bridge surroundings & approaches)
  for (const br of bridges) {
    if (!intersectsRect(br.x, br.y, Math.max(br.halfLen, br.halfWidth) + 78, rx0, ry0, rx1, ry1)) continue;
    drawBridge(ctx, br, map);
  }

  // 8. LOW BUSHES & FLOWER SHRUBS (Y-sorted for crisp 2.5D depth)
  if (!isOverview) {
    const bIdx = queryIndices(world.grid.bushes, 48).sort((a, b) => bushes[a].y - bushes[b].y);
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

  // 11. SOLID CIRCLES (Rocks, Stumps, Barrels, Crystals, Braziers, Towers, then Y-sorted 2.5D Trees)
  const cIdx = (
    isOverview
      ? Array.from({ length: circles.length }, (_, i) => i)
      : queryIndices(world.grid.circles, 165)
  ).sort((a, b) => circles[a].y - circles[b].y);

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
const MAX_CACHED_CHUNKS = 56;
const MAX_THUMB_CACHE = 75;

/** Prunes heavy world/chunk caches when switching stages so Map Studio stays low-memory */
export function pruneMapCaches(keepMapId?: string) {
  if (!keepMapId) {
    worldDataCache.clear();
    chunkCache.clear();
    return;
  }
  for (const key of worldDataCache.keys()) {
    if (key !== keepMapId) worldDataCache.delete(key);
  }
  for (const key of chunkCache.keys()) {
    if (!key.startsWith(`${keepMapId}_`)) chunkCache.delete(key);
  }
}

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

  // ---- 0. ANIMATED SEA / WIDE RIVER SHORELINE FOAM & OPEN WATER WAVELETS AROUND ISLANDS ----
  if (
    world.islands.length > 0 &&
    (world.dividerKind === 'sea' || world.dividerKind === 'wide_river')
  ) {
    const isRiverMode = world.dividerKind === 'wide_river';
    const segs = isWide ? 24 : 44;

    // Breathing shoreline foam rings lapping gently around every visible island coast
    for (const isl of world.islands) {
      if (!intersectsRect(isl.x, isl.y, Math.max(isl.rx, isl.ry) + 70, rx0, ry0, rx1, ry1)) continue;
      for (let r = 0; r < 2; r++) {
        const swell =
          12 +
          r * 17 +
          Math.sin(nowSec * (st.mode === 'lava' ? 1.2 : 2.1) + r * 2.2 + isl.seed) * 4.8;
        ctx.strokeStyle = r === 0 ? st.foamColor : st.foamSoft;
        ctx.lineWidth = (r === 0 ? 2.5 : 4.2) * strokeBoost;
        ctx.beginPath();
        appendWobblyIslandPath(ctx, isl, swell, 0, 0, segs);
        ctx.stroke();
      }
    }

    // Gentle surf foam & rushing whitewater boulder rapids around rocky sea stacks / river islets
    for (const sk of world.islets) {
      if (!intersectsRect(sk.x, sk.y, Math.max(sk.rx, sk.ry) + 85, rx0, ry0, rx1, ry1)) continue;
      const swell = 8 + Math.sin(nowSec * (isRiverMode ? 3.2 : 2.3) + sk.seed) * 3.4;
      ctx.strokeStyle = st.foamColor;
      ctx.lineWidth = (isRiverMode ? 2.4 : 2.0) * strokeBoost;
      ctx.beginPath();
      appendWobblyIslandPath(ctx, sk, swell, 0, 0, isWide ? 14 : 22);
      ctx.stroke();

      if (isRiverMode && st.mode !== 'ice') {
        const pulse = Math.sin(nowSec * 4.1 + sk.seed);
        const bowR = Math.max(sk.rx, sk.ry) * 0.72;
        ctx.save();
        ctx.translate(sk.x, sk.y);
        ctx.rotate(0.16);
        // Upstream churning bow wave crashing onto boulder islet
        ctx.strokeStyle = st.crestColor;
        ctx.lineWidth = (2.8 + pulse * 0.5) * strokeBoost;
        ctx.beginPath();
        ctx.arc(-sk.rx * 0.42, 0, bowR * 0.65 + pulse * 2.5, Math.PI * 0.62, Math.PI * 1.38);
        ctx.stroke();

        // Trailing V-shaped whitewater rapid plumes behind river rock
        for (let rp = 0; rp < 3; rp++) {
          const ph = (nowSec * 1.05 + rp * 0.33 + sk.seed * 0.01) % 1;
          const distX = sk.rx * 0.55 + ph * 96;
          const spreadY = sk.ry * 0.45 + ph * 38;
          ctx.globalAlpha = (1 - ph) * 0.62;
          ctx.strokeStyle = st.foamColor;
          ctx.lineWidth = (2.6 - ph * 1.1) * strokeBoost;
          ctx.beginPath();
          ctx.moveTo(distX - 18 * strokeBoost, -spreadY);
          ctx.quadraticCurveTo(distX + 6 * strokeBoost, 0, distX - 18 * strokeBoost, spreadY);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }
    }

    // Flowing open-water S-wave crests, rushing river currents & sunlit sparkles strictly OUTSIDE islands & islets
    const cellStep = isWide ? (isRiverMode ? 360 : 420) : isRiverMode ? 155 : 190;
    const minGx = Math.floor((rx0 - cellStep) / cellStep);
    const maxGx = Math.ceil((rx1 + cellStep) / cellStep);
    const minGy = Math.floor((ry0 - cellStep) / cellStep);
    const maxGy = Math.ceil((ry1 + cellStep) / cellStep);

    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const hVal = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233 + map.seed * 0.17));
        const laneSpeed = isRiverMode ? st.speed * (1.25 + (gy % 3) * 0.25) : 0;
        const flowOffset = isRiverMode ? (nowSec * laneSpeed) % cellStep : 0;
        const swellX = Math.sin(nowSec * 1.4 + gy * 1.7 + hVal * 6) * (isRiverMode ? 8 : 22);
        const swellY = Math.cos(nowSec * (isRiverMode ? 1.8 : 1.1) + gx * 1.3 + hVal * 5) * (isRiverMode ? 6 : 10);
        const wx = gx * cellStep + hVal * (cellStep * 0.72) + flowOffset + swellX;
        const wy = gy * cellStep + ((hVal * 97) % 1) * (cellStep * 0.72) + swellY;

        if (wx < rx0 - 60 || wx > rx1 + 60 || wy < ry0 - 60 || wy > ry1 + 60) continue;
        if (pointInAnyIsland(wx, wy, world.islands, 38) || pointInAnyIsland(wx, wy, world.islets, 28)) continue;

        const halfL = (isRiverMode ? 34 + (gx % 2) * 10 : 28) * strokeBoost;
        const amp = (isRiverMode ? 5.2 + (gx % 2) * 2.2 : 4.8 + (gx % 2) * 2.4) * strokeBoost;
        const shimmer = (isRiverMode ? 0.34 : 0.26) + 0.44 * (0.5 + 0.5 * Math.sin(nowSec * 2.4 + gx * 1.4 + gy * 2.1));

        ctx.save();
        ctx.translate(wx, wy);
        if (isRiverMode) ctx.rotate(0.16);
        ctx.globalAlpha = shimmer;
        ctx.strokeStyle = (gx + gy) % 2 === 0 ? st.crestColor : st.ribbonA;
        ctx.lineWidth = (isRiverMode ? 2.3 : 2.0) * strokeBoost;
        ctx.beginPath();
        ctx.moveTo(-halfL, amp * 0.45);
        ctx.bezierCurveTo(-halfL * 0.35, -amp, halfL * 0.35, amp, halfL, -amp * 0.45);
        ctx.stroke();

        // Extra rushing secondary current line in wide_river mode
        if (isRiverMode && (gx + gy) % 2 === 0 && st.mode !== 'ice') {
          ctx.strokeStyle = st.foamSoft;
          ctx.lineWidth = 1.6 * strokeBoost;
          ctx.beginPath();
          ctx.moveTo(-halfL * 0.7, -amp * 0.9);
          ctx.quadraticCurveTo(0, -amp * 1.5, halfL * 0.7, -amp * 0.9);
          ctx.stroke();
        }

        if ((gx + gy) % 3 === 0) {
          ctx.fillStyle = st.glintColor;
          ctx.beginPath();
          ctx.arc(0, 0, 1.9 * strokeBoost, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;

    // Animated whitewater pier wakes around bridges crossing wide rivers
    if (isRiverMode && st.mode !== 'ice') {
      for (const br of world.bridges) {
        if (!intersectsRect(br.x, br.y, Math.max(br.halfLen, br.halfWidth) + 120, rx0, ry0, rx1, ry1)) continue;
        const L = br.halfLen * 2;
        const W = br.halfWidth * 2;
        const pierOffsets = L > 190 ? [-L * 0.25, L * 0.25] : [0];
        ctx.save();
        ctx.translate(br.x, br.y);
        ctx.rotate(br.angle);
        const pulse = Math.sin(nowSec * 3.8 + br.x * 0.01);
        for (const px of pierOffsets) {
          ctx.strokeStyle = st.foamColor;
          ctx.lineWidth = (2.4 + pulse * 0.5) * strokeBoost;
          ctx.beginPath();
          ctx.arc(px, -(W / 2 + 10), 14 + pulse * 2, Math.PI + 0.35, -0.35);
          ctx.stroke();

          for (let w = 0; w < 2; w++) {
            const ph = (nowSec * 0.95 + w * 0.5 + Math.abs(px) * 0.005) % 1;
            const dist = W / 2 + 14 + ph * 56;
            const spread = 12 + ph * 24;
            ctx.globalAlpha = (1 - ph) * 0.52;
            ctx.strokeStyle = st.foamColor;
            ctx.lineWidth = (2.2 - ph * 1.0) * strokeBoost;
            ctx.beginPath();
            ctx.moveTo(px - spread, dist);
            ctx.quadraticCurveTo(px, dist - 10, px + spread, dist);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }
    }
  } else if (world.islands.length > 0 && world.dividerKind === 'deep_canyon') {
    // Subtle drifting canyon chasm mist & abyssal embers outside islands
    const cellStep = isWide ? 480 : 240;
    const minGx = Math.floor((rx0 - cellStep) / cellStep);
    const maxGx = Math.ceil((rx1 + cellStep) / cellStep);
    const minGy = Math.floor((ry0 - cellStep) / cellStep);
    const maxGy = Math.ceil((ry1 + cellStep) / cellStep);
    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const hVal = Math.abs(Math.sin(gx * 19.31 + gy * 47.17 + map.seed * 0.23));
        const wx = gx * cellStep + hVal * cellStep * 0.78 + Math.sin(nowSec * 0.7 + gy) * 18;
        const wy = gy * cellStep + ((hVal * 53) % 1) * cellStep * 0.78;
        if (pointInAnyIsland(wx, wy, world.islands, 56)) continue;
        ctx.fillStyle =
          map.waterKind === 'lava' ? 'rgba(255, 160, 64, 0.35)' : 'rgba(210, 224, 245, 0.14)';
        ctx.beginPath();
        ctx.ellipse(wx, wy, 26 * strokeBoost, 9 * strokeBoost, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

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

  // ---- 2. ANIMATED LAKES (organic coves + shoreline foam) ----
  for (const lk of world.lakes) {
    const maxR = Math.max(lk.rx, lk.ry);
    if (!intersectsRect(lk.x, lk.y, maxR + 36, rx0, ry0, rx1, ry1)) continue;

    ctx.save();
    ctx.translate(lk.x, lk.y);
    ctx.rotate(lk.rot);

    // Clip all interior ripples & foam strictly inside the organic cove shoreline
    traceWobblyShape(ctx, 0, 0, Math.max(8, lk.rx - 2), Math.max(8, lk.ry - 2), lk.seed, 42, 0.11);
    ctx.clip();

    // A. Breathing organic shoreline foam rings hugging the exact coves
    const foamRings = st.mode === 'ice' ? 1 : 2;
    for (let r = 0; r < foamRings; r++) {
      const shrink = 6 + r * 14 + Math.sin(nowSec * (st.mode === 'lava' ? 1.2 : 2.1) + r * 1.9 + lk.seed) * 4.5;
      const rx = Math.max(8, lk.rx - shrink);
      const ry = Math.max(8, lk.ry - shrink);
      ctx.strokeStyle = r === 0 ? st.foamColor : st.foamSoft;
      ctx.lineWidth = (r === 0 ? 2.6 : 4.0) * strokeBoost;
      ctx.beginPath();
      const segs = 42;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const baseM = getWobblyRadiusMul(lk.seed, a, 0.11);
        const wob =
          baseM *
          (1 +
            Math.sin(a * 7 + nowSec * 1.8 + lk.seed + r) * 0.018 +
            Math.cos(a * 5 - nowSec * 1.3 + r) * 0.012);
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

  // ---- 2b. ANIMATED SHALLOW PUDDLE SHIMMER & RAIN RIPPLES ----
  if (st.mode !== 'ice') {
    for (const pd of world.puddles) {
      const maxR = Math.max(pd.rx, pd.ry);
      if (!intersectsRect(pd.x, pd.y, maxR + 12, rx0, ry0, rx1, ry1)) continue;
      ctx.save();
      ctx.translate(pd.x, pd.y);
      ctx.rotate(pd.rot);
      traceWobblyShape(ctx, 0, 0, Math.max(4, pd.rx - 2), Math.max(4, pd.ry - 2), pd.seed, isWide ? 16 : 22, 0.2);
      ctx.clip();

      const phase = (nowSec * 0.42 + (pd.seed % 100) * 0.01) % 1;
      const rad = (3 + phase * Math.min(pd.rx, pd.ry) * 0.68) * (isWide ? 1.35 : 1);
      ctx.globalAlpha = Math.sin(phase * Math.PI) * (isWide ? 0.52 : 0.48);
      ctx.strokeStyle = st.rippleColor;
      ctx.lineWidth = (1.5 - phase * 0.6) * strokeBoost;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad, rad * 0.66, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Delicate shoreline shimmer
      ctx.globalAlpha = 0.28 + 0.18 * Math.sin(nowSec * 2.2 + pd.seed);
      ctx.strokeStyle = st.foamColor;
      ctx.lineWidth = 1.4 * strokeBoost;
      traceWobblyShape(ctx, 0, 0, Math.max(4, pd.rx - 4), Math.max(4, pd.ry - 4), pd.seed, isWide ? 14 : 20, 0.2);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  // ---- 2c. ANIMATED RUSHING FOREST & MOUNTAIN STREAMS ----
  if (world.streams.length > 0 && st.mode !== 'ice') {
    const cPal = getCascadePalette(map);
    for (const stream of world.streams) {
      if (stream.pts.length < 2) continue;
      const xs = stream.pts.map((p) => p.x);
      const ys = stream.pts.map((p) => p.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      if (maxX + 60 < rx0 || minX - 60 > rx1 || maxY + 60 < ry0 || minY - 60 > ry1) continue;

      const sSegs: {
        x0: number; y0: number; x1: number; y1: number;
        len: number; cum: number; tx: number; ty: number; nx: number; ny: number;
      }[] = [];
      let totalLen = 0;
      for (let i = 0; i < stream.pts.length - 1; i++) {
        const a = stream.pts[i];
        const b = stream.pts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const tx = dx / len;
        const ty = dy / len;
        sSegs.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, len, cum: totalLen, tx, ty, nx: -ty, ny: tx });
        totalLen += len;
      }
      if (totalLen < 20) continue;

      const flowSpeed = (cPal.isLava ? 34 : stream.isMountain ? 92 : 74);
      const wSpacing = isWide ? 110 : 48;
      const wCount = Math.ceil(totalLen / wSpacing);

      for (let i = 0; i < wCount; i++) {
        const speedMul = 0.85 + (i % 3) * 0.16;
        const travel = (i * wSpacing + nowSec * flowSpeed * speedMul) % totalLen;
        const sp = sampleRiverAtDist(sSegs, totalLen, travel);
        if (!intersectsRect(sp.x, sp.y, stream.width + 45, rx0, ry0, rx1, ry1)) continue;

        const laneOff = (((i * 0.6180339) % 1) - 0.5) * stream.width * 1.15;
        const wx = sp.x + sp.nx * laneOff;
        const wy = sp.y + sp.ny * laneOff;
        const halfL = (12 + (i % 3) * 5) * strokeBoost;
        const amp = (2.6 + (i % 2) * 1.4) * strokeBoost * (i % 2 === 0 ? 1 : -1);

        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(Math.atan2(sp.ty, sp.tx));
        ctx.globalAlpha = 0.42 + 0.42 * (0.5 + 0.5 * Math.sin(nowSec * 3.4 + i * 1.7));
        ctx.strokeStyle = i % 2 === 0 ? cPal.crest : cPal.foamSoft;
        ctx.lineWidth = (1.6 + (i % 2) * 0.5) * strokeBoost;
        ctx.beginPath();
        ctx.moveTo(-halfL, amp * 0.4);
        ctx.bezierCurveTo(-halfL * 0.35, -amp, halfL * 0.35, amp, halfL, -amp * 0.4);
        ctx.stroke();

        // Frothy whitewater riffle crest bubbling along fast mountain bends
        if (i % 3 === 0) {
          ctx.fillStyle = cPal.glint;
          ctx.beginPath();
          ctx.arc(halfL * 0.2, 0, 1.5 * strokeBoost, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
  }

  // ---- 2d. ANIMATED CASCADING WATERFALLS, FALLING FOAM STREAKS & PLUNGE MIST ----
  if (world.waterfalls.length > 0) {
    const cPal = getCascadePalette(map);
    for (const wf of world.waterfalls) {
      if (
        !intersectsRect(
          wf.x,
          wf.y + wf.dropH * 0.3,
          wf.width + wf.dropH + wf.feedLen + 50,
          rx0,
          ry0,
          rx1,
          ry1
        )
      ) {
        continue;
      }

      const hw = wf.width * 0.5;
      const drop = wf.dropH;
      const fallSpeed = cPal.isLava ? 28 : cPal.isIce ? 20 : 88;

      ctx.save();
      ctx.translate(wf.x, wf.y);

      // A. Feeder brook accelerating flow streaks entering crest
      const fx = Math.sin(wf.feedAngle) * wf.feedLen;
      const fy = -Math.cos(wf.feedAngle) * wf.feedLen;
      for (let f = 0; f < 3; f++) {
        const ph = (nowSec * (fallSpeed / 80) + f * 0.33 + wf.seed * 0.01) % 1;
        const px = fx * (1 - ph) + (f - 1) * (hw * 0.34);
        const py = fy * (1 - ph);
        ctx.strokeStyle = cPal.crest;
        ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.72;
        ctx.lineWidth = 1.7 * strokeBoost;
        ctx.beginPath();
        ctx.moveTo(px - fx * 0.14, py - fy * 0.14);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // B. Translucent vertical cascading water curtain clipped cleanly to waterfall chute
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-hw * 0.94, 0);
      ctx.quadraticCurveTo(0, -4, hw * 0.94, 0);
      ctx.lineTo(hw * 1.12, drop);
      ctx.quadraticCurveTo(0, drop + 7, -hw * 1.12, drop);
      ctx.closePath();
      ctx.clip();

      const sheetGrad = ctx.createLinearGradient(0, -2, 0, drop + 4);
      sheetGrad.addColorStop(0, cPal.bright);
      sheetGrad.addColorStop(0.42, cPal.body);
      sheetGrad.addColorStop(1, cPal.deep);
      ctx.fillStyle = sheetGrad;
      ctx.fillRect(-hw * 1.25, -6, wf.width * 1.25, drop + 18);

      // Vertical falling whitewater foam ribbons tumbling non-stop downward
      const streakCount = isWide ? 4 : 6;
      for (let s = 0; s < streakCount; s++) {
        const laneX = ((s / Math.max(1, streakCount - 1)) - 0.5) * wf.width * 0.86;
        const wobX = Math.sin(nowSec * 3.4 + s * 1.9 + wf.seed) * 1.6;
        const fallLen = 9 + (s % 3) * 4;
        const ph = ((nowSec * (fallSpeed / Math.max(18, drop)) + s * 0.27 + (wf.seed % 19) * 0.05) % 1);
        const yTop = ph * (drop + fallLen) - fallLen;

        ctx.strokeStyle = s % 2 === 0 ? cPal.foam : cPal.crest;
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(ph * Math.PI);
        ctx.lineWidth = (2.1 + (s % 2) * 0.9) * strokeBoost;
        ctx.beginPath();
        ctx.moveTo(laneX + wobX, yTop);
        ctx.lineTo(laneX * 1.12 + wobX, yTop + fallLen);
        ctx.stroke();

        // Falling mist droplet glint
        if (!isWide && s % 2 === 1) {
          const dy = ((ph + 0.5) % 1) * drop;
          ctx.fillStyle = cPal.glint;
          ctx.beginPath();
          ctx.arc(laneX * 1.06 - wobX, dy, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // C. Pulsing curved foamy crest roll arching over the cliff/terrace lip
      const crestPulse = Math.sin(nowSec * 5.2 + wf.seed) * 1.4;
      ctx.strokeStyle = cPal.foam;
      ctx.lineWidth = (3.4 + crestPulse * 0.3) * strokeBoost;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.94, 0);
      ctx.quadraticCurveTo(0, -4.5 + crestPulse * 0.5, hw * 0.94, 0);
      ctx.stroke();

      // D. Churning plunge pool foam rings & rising spray mist clouds at drop base
      if (!cPal.isIce) {
        const mistPulse = 0.5 + 0.5 * Math.sin(nowSec * 3.1 + wf.seed);
        ctx.fillStyle = cPal.mist;
        ctx.beginPath();
        ctx.ellipse(0, drop + 4, hw * (1.25 + mistPulse * 0.25), hw * (0.48 + mistPulse * 0.12), 0, 0, Math.PI * 2);
        ctx.fill();

        for (let r = 0; r < 2; r++) {
          const rPh = (nowSec * 0.95 + r * 0.5 + wf.seed * 0.01) % 1;
          ctx.globalAlpha = Math.sin(rPh * Math.PI) * 0.78;
          ctx.strokeStyle = cPal.foam;
          ctx.lineWidth = (2.4 - rPh * 0.9) * strokeBoost;
          ctx.beginPath();
          ctx.ellipse(
            0,
            drop + 4,
            hw * (0.65 + rPh * 0.9),
            hw * (0.24 + rPh * 0.32),
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }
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
  if (hit) {
    thumbMapCache.delete(key);
    thumbMapCache.set(key, hit);
    return hit;
  }

  const world = getMapWorldData(map);
  const off = document.createElement('canvas');
  off.width = tw;
  off.height = th;
  const ctx = off.getContext('2d');
  if (ctx) {
    ctx.scale(tw / WORLD_W, th / WORLD_H);
    renderArenaMapStatic(ctx, world, true);
  }
  if (thumbMapCache.size >= MAX_THUMB_CACHE) {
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

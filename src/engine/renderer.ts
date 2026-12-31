import { ANIMATION_MAP, DIRECTIONS } from '../data/presets';
import { AnimationState, CharacterConfig } from '../types/character';

/** Color manipulation helpers for rich cartoon cel-shading & lighting */
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [cl(r), cl(g), cl(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function shadeColor(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  if (amount >= 0) {
    return rgbToHex(
      r + (255 - r) * amount,
      g + (255 - g) * amount,
      b + (255 - b) * amount
    );
  }
  const f = 1 + amount;
  return rgbToHex(r * f, g * f, b * f);
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** Transforms fixed world top-left key light (-0.6, -0.8) into current rotated local space */
function getLocalLight(worldAngleRad: number): { lx: number; ly: number } {
  const wx = -0.6;
  const wy = -0.8;
  const c = Math.cos(-worldAngleRad);
  const s = Math.sin(-worldAngleRad);
  return {
    lx: wx * c - wy * s,
    ly: wx * s + wy * c,
  };
}

/** World-light-aware radial gradient with warm lit side and cool ambient shadow */
function makeLitGrad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  baseHex: string,
  lx: number,
  ly: number,
  highlight = 0.36,
  shadow = -0.28
): CanvasGradient {
  const hx = x + lx * r * 0.44;
  const hy = y + ly * r * 0.44;
  const g = ctx.createRadialGradient(hx, hy, r * 0.06, x, y, r * 1.18);
  g.addColorStop(0, shadeColor(baseHex, highlight));
  g.addColorStop(0.5, baseHex);
  g.addColorStop(0.86, shadeColor(baseHex, shadow));
  g.addColorStop(1, mixHex(shadeColor(baseHex, shadow * 1.18), '#231D42', 0.16));
  return g;
}

/** Draws soft additive light bloom */
function drawGlowBloom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 0.35
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(0.42, `${color}88`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  points: number,
  outerR: number,
  innerR: number,
  rotation = 0
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

type ExpressionMode = 'normal' | 'blink' | 'focused' | 'wince' | 'dead';

interface PoseState {
  offsetX: number;
  offsetY: number;
  bodyRot: number;
  headRot: number;
  headBobX: number;
  headScale: number;
  scaleX: number;
  scaleY: number;
  shadowScaleX: number;
  shadowScaleY: number;
  shadowAlpha: number;
  footRX: number;
  footRY: number;
  footLX: number;
  footLY: number;
  footRLift: number;
  footLLift: number;
  footRRot: number;
  footLRot: number;
  footSpread: number;
  gunX: number;
  gunY: number;
  gunRot: number;
  gunDetached: boolean;
  gunDropX: number;
  gunDropY: number;
  gunDropRot: number;
  gunDim: number;
  hideCore: boolean;
  boltPull: number;
  leftHandMode: 'foregrip' | 'mag_pull' | 'hip_grab' | 'insert' | 'bolt' | 'flail' | 'rest';
  foregripBlend: number; // 0 = foregrip, 1 = leftHandX/Y
  leftHandX: number;
  leftHandY: number;
  rightHandFlail: boolean;
  rightHandX: number;
  rightHandY: number;
  magEjectProgress: number;
  magInsertVisible: boolean;
  magInsertOffset: number;
  muzzleFlash: number;
  smokePuff: number;
  reloadGlint: number;
  insertRing: number;
  hitFlash: number;
  hitTint: number;
  hitStar: number;
  sweatDrop: number;
  dustPuff: number;
  dustCenterX: number;
  dustCenterY: number;
  dizzyPhase: number;
  expression: ExpressionMode;
  eyeOpen: number;
  capeWave: number;
  earFlutter: number;
  walkDustL: number;
  walkDustR: number;
  smearArc: number;
}

function defaultPose(): PoseState {
  return {
    offsetX: 0,
    offsetY: 0,
    bodyRot: 0,
    headRot: 0,
    headBobX: 0,
    headScale: 1,
    scaleX: 1,
    scaleY: 1,
    shadowScaleX: 1,
    shadowScaleY: 1,
    shadowAlpha: 0.25,
    footRX: 0,
    footRY: 8.2,
    footLX: 0,
    footLY: -8.2,
    footRLift: 0,
    footLLift: 0,
    footRRot: 0,
    footLRot: 0,
    footSpread: 0,
    gunX: 13.5,
    gunY: 11.2,
    gunRot: -0.05,
    gunDetached: false,
    gunDropX: 0,
    gunDropY: 0,
    gunDropRot: 0,
    gunDim: 0,
    hideCore: false,
    boltPull: 0,
    leftHandMode: 'foregrip',
    foregripBlend: 0,
    leftHandX: 22,
    leftHandY: 3,
    rightHandFlail: false,
    rightHandX: 16,
    rightHandY: 13,
    magEjectProgress: -1,
    magInsertVisible: false,
    magInsertOffset: 0,
    muzzleFlash: 0,
    smokePuff: 0,
    reloadGlint: 0,
    insertRing: 0,
    hitFlash: 0,
    hitTint: 0,
    hitStar: 0,
    sweatDrop: 0,
    dustPuff: 0,
    dustCenterX: 0,
    dustCenterY: 0,
    dizzyPhase: -1,
    expression: 'normal',
    eyeOpen: 1,
    capeWave: 0,
    earFlutter: 0,
    walkDustL: 0,
    walkDustR: 0,
    smearArc: 0,
  };
}

interface KeyframeSample {
  u: number;
  [key: string]: number;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/** Smoothly samples arbitrary numeric tracks across keyframes (Catmull-Rom or eased linear) */
function sampleTrack(
  keys: KeyframeSample[],
  u: number,
  cyclic: boolean,
  splineFields: Set<string>
): Record<string, number> {
  const n = keys.length;
  const clampedU = Math.max(0, Math.min(1, u));
  let idx = 0;
  for (let i = 0; i < n - 1; i++) {
    if (clampedU >= keys[i].u && clampedU <= keys[i + 1].u) {
      idx = i;
      break;
    }
  }
  const k1 = keys[idx];
  const k2 = keys[Math.min(n - 1, idx + 1)];
  const span = Math.max(1e-5, k2.u - k1.u);
  const t = Math.max(0, Math.min(1, (clampedU - k1.u) / span));
  const smoothT = t * t * (3 - 2 * t);

  const k0 =
    idx > 0
      ? keys[idx - 1]
      : cyclic
        ? keys[Math.max(0, n - 2)]
        : k1;
  const k3 =
    idx + 2 < n
      ? keys[idx + 2]
      : cyclic
        ? keys[Math.min(n - 1, 1)]
        : k2;

  const out: Record<string, number> = {};
  for (const prop of Object.keys(k1)) {
    if (prop === 'u') continue;
    const v0 = k0[prop] ?? k1[prop];
    const v1 = k1[prop];
    const v2 = k2[prop] ?? v1;
    const v3 = k3[prop] ?? v2;
    if (splineFields.has(prop)) {
      out[prop] = catmullRom(v0, v1, v2, v3, t);
    } else {
      out[prop] = v1 + (v2 - v1) * smoothT;
    }
  }
  return out;
}

const SPLINE_POSE_FIELDS = new Set([
  'offsetX',
  'offsetY',
  'bodyRot',
  'headRot',
  'headBobX',
  'headScale',
  'scaleX',
  'scaleY',
  'footRX',
  'footLX',
  'footRY',
  'footLY',
  'footSpread',
  'gunX',
  'gunY',
  'gunRot',
  'leftHandX',
  'leftHandY',
  'rightHandX',
  'rightHandY',
  'capeWave',
  'earFlutter',
  'gunDropX',
  'gunDropY',
  'gunDropRot',
]);

const SHOOT_KEYS: KeyframeSample[] = [
  {
    u: 0.0,
    offsetX: 0.7, scaleX: 1.022, scaleY: 0.978, headBobX: 0.25,
    gunX: 14.5, gunY: 11.2, gunRot: -0.04, bodyRot: 0.01, headRot: -0.01,
    footRX: -1.8, footLX: 3.8, muzzleFlash: 0, smokePuff: 0, reloadGlint: 0.5,
    capeWave: 0.3, earFlutter: 0.04, boltPull: 0, smearArc: 0,
  },
  {
    u: 0.06,
    offsetX: -1.8, scaleX: 0.955, scaleY: 1.042, headBobX: -0.35,
    gunX: 10.6, gunY: 11.55, gunRot: -0.105, bodyRot: -0.055, headRot: 0.045,
    footRX: -2.9, footLX: 4.5, muzzleFlash: 0.72, smokePuff: 0.08, reloadGlint: 0.12,
    capeWave: -0.95, earFlutter: -0.08, boltPull: 0.55, smearArc: 0.38,
  },
  {
    u: 0.14,
    offsetX: -5.0, scaleX: 0.895, scaleY: 1.088, headBobX: -1.1,
    gunX: 5.4, gunY: 11.9, gunRot: -0.17, bodyRot: -0.115, headRot: 0.095,
    footRX: -4.2, footLX: 5.2, muzzleFlash: 1.08, smokePuff: 0.25, reloadGlint: 0,
    capeWave: -2.2, earFlutter: -0.21, boltPull: 1.0, smearArc: 0.72,
  },
  {
    u: 0.32,
    offsetX: -2.8, scaleX: 0.945, scaleY: 1.045, headBobX: -0.5,
    gunX: 8.4, gunY: 11.55, gunRot: -0.125, bodyRot: -0.072, headRot: 0.055,
    footRX: -3.2, footLX: 4.6, muzzleFlash: 0.38, smokePuff: 0.78, reloadGlint: 0,
    capeWave: -1.3, earFlutter: -0.11, boltPull: 0.52, smearArc: 0.12,
  },
  {
    u: 0.54,
    offsetX: -0.6, scaleX: 0.99, scaleY: 1.01, headBobX: 0,
    gunX: 12.2, gunY: 11.25, gunRot: -0.068, bodyRot: -0.025, headRot: 0.015,
    footRX: -2.1, footLX: 4.0, muzzleFlash: 0, smokePuff: 0.92, reloadGlint: 0,
    capeWave: -0.4, earFlutter: -0.02, boltPull: 0.08, smearArc: 0,
  },
  {
    u: 0.76,
    offsetX: 1.0, scaleX: 1.028, scaleY: 0.982, headBobX: 0.35,
    gunX: 14.8, gunY: 11.15, gunRot: -0.028, bodyRot: 0.02, headRot: -0.015,
    footRX: -1.8, footLX: 3.8, muzzleFlash: 0, smokePuff: 0.42, reloadGlint: 0.2,
    capeWave: 0.5, earFlutter: 0.06, boltPull: 0, smearArc: 0,
  },
  {
    u: 1.0,
    offsetX: 0.7, scaleX: 1.022, scaleY: 0.978, headBobX: 0.25,
    gunX: 14.5, gunY: 11.2, gunRot: -0.04, bodyRot: 0.01, headRot: -0.01,
    footRX: -1.8, footLX: 3.8, muzzleFlash: 0, smokePuff: 0, reloadGlint: 0.5,
    capeWave: 0.3, earFlutter: 0.04, boltPull: 0, smearArc: 0,
  },
];

const RELOAD_KEYS: KeyframeSample[] = [
  {
    u: 0.0,
    gunX: 13.5, gunY: 11.0, gunRot: -0.06, bodyRot: 0, headRot: 0.02,
    scaleX: 1.0, scaleY: 1.0, foregripBlend: 0, leftHandX: 22, leftHandY: 3,
    magInsertOffset: -10, insertRing: 0, boltPull: 0, reloadGlint: 0,
    capeWave: 0.1, earFlutter: 0, smearArc: 0,
  },
  {
    u: 0.11,
    gunX: 11.8, gunY: 9.2, gunRot: -0.26, bodyRot: -0.08, headRot: 0.16,
    scaleX: 0.99, scaleY: 1.01, foregripBlend: 0.6, leftHandX: 19, leftHandY: 2.5,
    magInsertOffset: -10, insertRing: 0, boltPull: 0, reloadGlint: 0,
    capeWave: 0.35, earFlutter: 0.05, smearArc: 0,
  },
  {
    u: 0.22,
    gunX: 10.4, gunY: 8.4, gunRot: -0.36, bodyRot: -0.15, headRot: 0.24,
    scaleX: 0.97, scaleY: 1.03, foregripBlend: 1, leftHandX: 17.5, leftHandY: -1.5,
    magInsertOffset: -10, insertRing: 0, boltPull: 0, reloadGlint: 0,
    capeWave: 0.45, earFlutter: 0.09, smearArc: 0.2,
  },
  {
    u: 0.34,
    gunX: 10.0, gunY: 8.8, gunRot: -0.42, bodyRot: -0.2, headRot: 0.25,
    scaleX: 0.96, scaleY: 1.04, foregripBlend: 1, leftHandX: 11, leftHandY: -11.5,
    magInsertOffset: -10, insertRing: 0, boltPull: 0, reloadGlint: 0,
    capeWave: -0.2, earFlutter: 0.04, smearArc: 0.6,
  },
  {
    u: 0.46,
    gunX: 10.5, gunY: 8.9, gunRot: -0.36, bodyRot: -0.23, headRot: 0.18,
    scaleX: 0.965, scaleY: 1.035, foregripBlend: 1, leftHandX: -3.5, leftHandY: -16.5,
    magInsertOffset: -11, insertRing: 0, boltPull: 0, reloadGlint: 0,
    capeWave: -0.65, earFlutter: -0.05, smearArc: 0.85,
  },
  {
    u: 0.58,
    gunX: 10.7, gunY: 8.6, gunRot: -0.33, bodyRot: -0.13, headRot: 0.2,
    scaleX: 0.99, scaleY: 1.01, foregripBlend: 1, leftHandX: 15.5, leftHandY: -5.2,
    magInsertOffset: -9, insertRing: 0, boltPull: 0, reloadGlint: 0,
    capeWave: -0.2, earFlutter: 0.02, smearArc: 0.55,
  },
  {
    u: 0.70,
    gunX: 11.4, gunY: 9.5, gunRot: -0.24, bodyRot: -0.04, headRot: 0.13,
    scaleX: 1.045, scaleY: 0.96, foregripBlend: 1, leftHandX: 19.5, leftHandY: 3.0,
    magInsertOffset: 0, insertRing: 1.05, boltPull: 0, reloadGlint: 0.25,
    capeWave: 0.35, earFlutter: 0.07, smearArc: 0,
  },
  {
    u: 0.83,
    gunX: 11.9, gunY: 10.4, gunRot: -0.14, bodyRot: 0.05, headRot: 0.06,
    scaleX: 1.02, scaleY: 0.985, foregripBlend: 1, leftHandX: 10.8, leftHandY: 4.5,
    magInsertOffset: 0, insertRing: 0.15, boltPull: 1.0, reloadGlint: 1.0,
    capeWave: 0.7, earFlutter: 0.09, smearArc: 0,
  },
  {
    u: 0.93,
    gunX: 14.1, gunY: 11.25, gunRot: -0.035, bodyRot: 0.02, headRot: 0.01,
    scaleX: 1.01, scaleY: 0.992, foregripBlend: 0.35, leftHandX: 20, leftHandY: 3.2,
    magInsertOffset: 0, insertRing: 0, boltPull: 0.2, reloadGlint: 0.48,
    capeWave: 0.55, earFlutter: 0.05, smearArc: 0,
  },
  {
    u: 1.0,
    gunX: 13.5, gunY: 11.0, gunRot: -0.06, bodyRot: 0, headRot: 0.02,
    scaleX: 1.0, scaleY: 1.0, foregripBlend: 0, leftHandX: 22, leftHandY: 3,
    magInsertOffset: -10, insertRing: 0, boltPull: 0, reloadGlint: 0,
    capeWave: 0.1, earFlutter: 0, smearArc: 0,
  },
];

const HIT_KEYS: KeyframeSample[] = [
  {
    u: 0.0,
    offsetX: -1.5, offsetY: 0.2, scaleX: 0.97, scaleY: 1.03, headScale: 1.01,
    bodyRot: -0.06, headRot: -0.05, gunX: 12.6, gunY: 12.2, gunRot: 0.06,
    footRX: -1.5, footLX: 1.0, hitFlash: 0.45, hitTint: 0.25, hitStar: 0.55,
    sweatDrop: 0.4, capeWave: -0.7, earFlutter: -0.07, dustPuff: 0.15,
  },
  {
    u: 0.16,
    offsetX: -9.6, offsetY: 1.5, scaleX: 0.84, scaleY: 1.16, headScale: 1.045,
    bodyRot: -0.3, headRot: -0.26, gunX: 8.8, gunY: 16.0, gunRot: 0.36,
    footRX: -6.0, footLX: 4.0, hitFlash: 0.92, hitTint: 0.45, hitStar: 1.05,
    sweatDrop: 1.0, capeWave: -2.3, earFlutter: -0.22, dustPuff: 0.55,
  },
  {
    u: 0.36,
    offsetX: -6.8, offsetY: -1.0, scaleX: 0.905, scaleY: 1.095, headScale: 1.02,
    bodyRot: -0.21, headRot: -0.17, gunX: 10.1, gunY: 14.6, gunRot: 0.25,
    footRX: -4.4, footLX: 3.1, hitFlash: 0.22, hitTint: 0.48, hitStar: 0.48,
    sweatDrop: 0.78, capeWave: -1.45, earFlutter: -0.14, dustPuff: 0.65,
  },
  {
    u: 0.58,
    offsetX: -3.5, offsetY: -0.3, scaleX: 0.965, scaleY: 1.035, headScale: 1.005,
    bodyRot: -0.11, headRot: -0.08, gunX: 11.6, gunY: 12.8, gunRot: 0.11,
    footRX: -2.2, footLX: 1.6, hitFlash: 0, hitTint: 0.2, hitStar: 0,
    sweatDrop: 0.32, capeWave: -0.6, earFlutter: -0.05, dustPuff: 0.15,
  },
  {
    u: 0.80,
    offsetX: 0.4, offsetY: 0, scaleX: 1.025, scaleY: 0.98, headScale: 1.0,
    bodyRot: 0.015, headRot: 0.01, gunX: 13.8, gunY: 11.1, gunRot: -0.06,
    footRX: -0.3, footLX: 0.3, hitFlash: 0, hitTint: 0.04, hitStar: 0,
    sweatDrop: 0, capeWave: 0.2, earFlutter: 0.02, dustPuff: 0,
  },
  {
    u: 1.0,
    offsetX: -1.5, offsetY: 0.2, scaleX: 0.97, scaleY: 1.03, headScale: 1.01,
    bodyRot: -0.06, headRot: -0.05, gunX: 12.6, gunY: 12.2, gunRot: 0.06,
    footRX: -1.5, footLX: 1.0, hitFlash: 0.45, hitTint: 0.25, hitStar: 0.55,
    sweatDrop: 0.4, capeWave: -0.7, earFlutter: -0.07, dustPuff: 0.15,
  },
];

const DEATH_KEYS: KeyframeSample[] = [
  {
    u: 0.0,
    offsetX: -5.5, offsetY: 0, scaleX: 0.86, scaleY: 1.14, bodyRot: -0.16, headRot: -0.22,
    hitFlash: 0.9, hitStar: 1.05, sweatDrop: 1.0, hitTint: 0.3,
    gunX: 10.5, gunY: 15.5, gunRot: 0.42, gunDropX: 13, gunDropY: 18, gunDropRot: 0.42,
    leftHandX: 16, leftHandY: -10, rightHandX: 14, rightHandY: 16,
    footRX: 0, footLX: 0, footSpread: 0, capeWave: -2.0, dustPuff: 0,
    shadowScaleX: 1.0, shadowScaleY: 1.0, shadowAlpha: 0.25, gunDim: 0,
  },
  {
    u: 0.16,
    offsetX: -7.2, offsetY: -2.4, scaleX: 1.06, scaleY: 0.95, bodyRot: 0.42, headRot: -0.25,
    hitFlash: 0.2, hitStar: 0.35, sweatDrop: 0.6, hitTint: 0.42,
    gunX: 10.5, gunY: 15.5, gunRot: 0.42, gunDropX: 18.5, gunDropY: 25.5, gunDropRot: 0.95,
    leftHandX: 6, leftHandY: -22, rightHandX: 12, rightHandY: 21,
    footRX: 4.5, footLX: -5.5, footSpread: 1.5, capeWave: -1.4, dustPuff: 0,
    shadowScaleX: 1.1, shadowScaleY: 1.03, shadowAlpha: 0.23, gunDim: 0.3,
  },
  {
    u: 0.32,
    offsetX: -10.2, offsetY: -3.5, scaleX: 1.04, scaleY: 0.96, bodyRot: 0.92, headRot: -0.14,
    hitFlash: 0, hitStar: 0, sweatDrop: 0, hitTint: 0.22,
    gunX: 10.5, gunY: 15.5, gunRot: 0.42, gunDropX: 24.2, gunDropY: 31.2, gunDropRot: 1.65,
    leftHandX: 9, leftHandY: -25, rightHandX: 11, rightHandY: 24,
    footRX: 7.8, footLX: -8.8, footSpread: 4.2, capeWave: -0.5, dustPuff: 0.1,
    shadowScaleX: 1.24, shadowScaleY: 1.05, shadowAlpha: 0.21, gunDim: 0.65,
  },
  {
    u: 0.48,
    offsetX: -11.5, offsetY: -3.5, scaleX: 1.14, scaleY: 0.88, bodyRot: 1.38, headRot: -0.04,
    hitFlash: 0, hitStar: 0, sweatDrop: 0, hitTint: 0,
    gunX: 10.5, gunY: 15.5, gunRot: 0.42, gunDropX: 26, gunDropY: 33, gunDropRot: 2.06,
    leftHandX: 2, leftHandY: -23, rightHandX: 4, rightHandY: 23,
    footRX: -11, footLX: -11, footSpread: 6.5, capeWave: 0.2, dustPuff: 0.95,
    shadowScaleX: 1.44, shadowScaleY: 0.9, shadowAlpha: 0.18, gunDim: 0.95,
  },
  {
    u: 0.64,
    offsetX: -11.0, offsetY: -3.5, scaleX: 1.03, scaleY: 0.975, bodyRot: 1.46, headRot: 0,
    hitFlash: 0, hitStar: 0, sweatDrop: 0, hitTint: 0,
    gunX: 10.5, gunY: 15.5, gunRot: 0.42, gunDropX: 25.5, gunDropY: 33.5, gunDropRot: 2.12,
    leftHandX: -1, leftHandY: -21.5, rightHandX: 2, rightHandY: 21.5,
    footRX: -12.5, footLX: -12, footSpread: 7.6, capeWave: 0.08, dustPuff: 0.58,
    shadowScaleX: 1.46, shadowScaleY: 0.88, shadowAlpha: 0.18, gunDim: 0.95,
  },
  {
    u: 0.80,
    offsetX: -11.5, offsetY: -3.5, scaleX: 1.0, scaleY: 1.0, bodyRot: 1.5, headRot: 0,
    hitFlash: 0, hitStar: 0, sweatDrop: 0, hitTint: 0,
    gunX: 10.5, gunY: 15.5, gunRot: 0.42, gunDropX: 25.5, gunDropY: 33.5, gunDropRot: 2.12,
    leftHandX: -2, leftHandY: -21.5, rightHandX: 1, rightHandY: 21.5,
    footRX: -12.5, footLX: -12.5, footSpread: 8, capeWave: 0, dustPuff: 0.18,
    shadowScaleX: 1.48, shadowScaleY: 0.86, shadowAlpha: 0.18, gunDim: 0.95,
  },
  {
    u: 1.0,
    offsetX: -11.5, offsetY: -3.5, scaleX: 1.0, scaleY: 1.0, bodyRot: 1.5, headRot: 0,
    hitFlash: 0, hitStar: 0, sweatDrop: 0, hitTint: 0,
    gunX: 10.5, gunY: 15.5, gunRot: 0.42, gunDropX: 25.5, gunDropY: 33.5, gunDropRot: 2.12,
    leftHandX: -2, leftHandY: -21.5, rightHandX: 1, rightHandY: 21.5,
    footRX: -12.5, footLX: -12.5, footSpread: 8, capeWave: 0, dustPuff: 0,
    shadowScaleX: 1.48, shadowScaleY: 0.86, shadowAlpha: 0.18, gunDim: 0.95,
  },
];

function computePose(state: AnimationState, frame: number): PoseState {
  const p = defaultPose();
  const meta = ANIMATION_MAP[state];
  const count = meta.frameCount;

  if (state === 'idle') {
    const f = ((frame % count) + count) % count;
    const u = f / count;
    const t = u * Math.PI * 2;
    const breath = Math.sin(t) + Math.sin(t * 2 + 0.4) * 0.14;
    p.scaleX = 1 + breath * 0.03;
    p.scaleY = 1 - breath * 0.022;
    p.headBobX = breath * 0.9;
    p.headScale = 1 + breath * 0.012;
    p.gunX = 13.5 + breath * 1.15;
    p.gunY = 11.2 + Math.cos(t) * 0.58;
    p.gunRot = -0.05 + Math.sin(t - 0.65) * 0.04;
    p.headRot = Math.sin(t + 0.5) * 0.048;
    p.capeWave = Math.sin(t - 0.55) * 1.32 + Math.sin(t * 2 - 0.2) * 0.22;
    p.earFlutter = Math.sin(t - 0.85) * 0.085;
    p.footRX = 1.4 + Math.sin(t) * 0.45;
    p.footLX = -1.4 - Math.sin(t) * 0.45;
    // Smooth natural raised-cosine blink across u in [0.58, 0.78]
    if (u >= 0.58 && u <= 0.78) {
      const bPhase = (u - 0.58) / 0.2;
      p.eyeOpen = 0.5 * (1 + Math.cos(bPhase * Math.PI * 2));
      if (p.eyeOpen < 0.2) p.expression = 'blink';
    }
    return p;
  }

  if (state === 'walk') {
    const f = ((frame % count) + count) % count;
    const u = f / count;
    const t = u * Math.PI * 2;
    const stride = Math.sin(t);
    const bounce = 0.5 * (1 + Math.cos(t * 2));
    const liftRawR = Math.max(0, Math.cos(t));
    const liftRawL = Math.max(0, -Math.cos(t));
    p.footRX = stride * 12.0;
    p.footLX = -stride * 12.0;
    p.footRY = 8.2 + Math.cos(t) * 1.1;
    p.footLY = -8.2 - Math.cos(t) * 1.1;
    p.footRLift = liftRawR * liftRawR * (3 - 2 * liftRawR);
    p.footLLift = liftRawL * liftRawL * (3 - 2 * liftRawL);
    p.footRRot = stride * 0.08;
    p.footLRot = -stride * 0.08;
    p.bodyRot = stride * 0.128;
    p.headRot = -stride * 0.075;
    p.headBobX = bounce * 1.65 - 0.38;
    p.offsetX = bounce * 1.95 - 0.65;
    p.offsetY = stride * 1.28;
    p.scaleX = 1 + (1 - bounce) * 0.056;
    p.scaleY = 1 - (1 - bounce) * 0.038;
    p.gunX = 13.0 + bounce * 1.7;
    p.gunY = 11.2 + stride * 1.05;
    p.gunRot = -0.05 - stride * 0.068;
    p.capeWave = Math.sin(t - 0.85) * 2.35 + Math.sin(t * 2 - 0.4) * 0.42;
    p.earFlutter = Math.sin(t - 1.1) * 0.15;
    p.shadowScaleX = 1.03 - bounce * 0.075;
    p.shadowScaleY = 1.03 - bounce * 0.065;

    // Smooth continuous walk dust envelopes around foot contacts (u=0.25 and u=0.75)
    const dR = Math.max(0, 1 - Math.abs(u - 0.28) / 0.15);
    const dL = Math.max(0, 1 - Math.abs(u - 0.78) / 0.15);
    p.walkDustR = dR * dR * 0.86;
    p.walkDustL = dL * dL * 0.86;
    return p;
  }

  if (state === 'shoot') {
    const f = ((frame % count) + count) % count;
    const u = f / count;
    const s = sampleTrack(SHOOT_KEYS, u, true, SPLINE_POSE_FIELDS);
    p.expression = 'focused';
    p.offsetX = s.offsetX;
    p.scaleX = s.scaleX;
    p.scaleY = s.scaleY;
    p.headBobX = s.headBobX;
    p.gunX = s.gunX;
    p.gunY = s.gunY;
    p.gunRot = s.gunRot;
    p.bodyRot = s.bodyRot;
    p.headRot = s.headRot;
    p.footRX = s.footRX;
    p.footLX = s.footLX;
    p.muzzleFlash = Math.max(0, s.muzzleFlash);
    p.smokePuff = Math.max(0, s.smokePuff);
    p.reloadGlint = Math.max(0, s.reloadGlint);
    p.capeWave = s.capeWave;
    p.earFlutter = s.earFlutter;
    p.boltPull = Math.max(0, s.boltPull);
    p.smearArc = Math.max(0, s.smearArc);
    return p;
  }

  if (state === 'reload') {
    const f = ((frame % count) + count) % count;
    const u = f / count;
    const s = sampleTrack(RELOAD_KEYS, u, true, SPLINE_POSE_FIELDS);
    p.footRX = -1.8;
    p.footLX = 2.8;
    p.expression = u >= 0.48 && u <= 0.86 ? 'focused' : 'normal';
    p.gunX = s.gunX;
    p.gunY = s.gunY;
    p.gunRot = s.gunRot;
    p.bodyRot = s.bodyRot;
    p.headRot = s.headRot;
    p.scaleX = s.scaleX;
    p.scaleY = s.scaleY;
    p.foregripBlend = Math.max(0, Math.min(1, s.foregripBlend));
    p.leftHandMode =
      u < 0.08 || u >= 0.94
        ? 'foregrip'
        : u < 0.36
          ? 'mag_pull'
          : u < 0.52
            ? 'hip_grab'
            : u < 0.76
              ? 'insert'
              : 'bolt';
    p.leftHandX = s.leftHandX;
    p.leftHandY = s.leftHandY;
    p.hideCore = u >= 0.22 && u < 0.62;
    p.magInsertVisible = u >= 0.50 && u < 0.70;
    p.magInsertOffset = s.magInsertOffset;
    if (u >= 0.20 && u <= 0.56) {
      p.magEjectProgress = (u - 0.20) / 0.36;
    }
    p.insertRing = Math.max(0, s.insertRing);
    p.boltPull = Math.max(0, s.boltPull);
    p.reloadGlint = Math.max(0, s.reloadGlint);
    p.capeWave = s.capeWave;
    p.earFlutter = s.earFlutter;
    p.smearArc = Math.max(0, s.smearArc);
    return p;
  }

  if (state === 'hit') {
    const f = ((frame % count) + count) % count;
    const u = f / count;
    const s = sampleTrack(HIT_KEYS, u, true, SPLINE_POSE_FIELDS);
    p.expression = u <= 0.52 ? 'wince' : 'normal';
    p.offsetX = s.offsetX;
    p.offsetY = s.offsetY;
    p.scaleX = s.scaleX;
    p.scaleY = s.scaleY;
    p.headScale = s.headScale;
    p.bodyRot = s.bodyRot;
    p.headRot = s.headRot;
    p.gunX = s.gunX;
    p.gunY = s.gunY;
    p.gunRot = s.gunRot;
    p.footRX = s.footRX;
    p.footLX = s.footLX;
    p.hitFlash = Math.max(0, s.hitFlash);
    p.hitTint = Math.max(0, s.hitTint);
    p.hitStar = Math.max(0, s.hitStar);
    p.sweatDrop = Math.max(0, s.sweatDrop);
    p.capeWave = s.capeWave;
    p.earFlutter = s.earFlutter;
    p.dustPuff = Math.max(0, s.dustPuff);
    p.dustCenterX = -8.5;
    return p;
  }

  // Death (non-looping continuous track across [0, count - 1])
  const f = Math.max(0, Math.min(count - 1, frame));
  const u = f / Math.max(1, count - 1);
  const s = sampleTrack(DEATH_KEYS, u, false, SPLINE_POSE_FIELDS);
  p.offsetX = s.offsetX;
  p.offsetY = s.offsetY;
  p.scaleX = s.scaleX;
  p.scaleY = s.scaleY;
  p.bodyRot = s.bodyRot;
  p.headRot = s.headRot;
  p.gunX = s.gunX;
  p.gunY = s.gunY;
  p.gunRot = s.gunRot;
  p.gunDetached = u >= 0.08;
  p.gunDropX = s.gunDropX;
  p.gunDropY = s.gunDropY;
  p.gunDropRot = s.gunDropRot;
  p.gunDim = Math.max(0, s.gunDim);
  p.expression = u >= 0.22 ? 'dead' : 'wince';
  p.leftHandMode = u < 0.08 ? 'foregrip' : u < 0.44 ? 'flail' : 'rest';
  p.foregripBlend = u < 0.08 ? 0 : 1;
  p.leftHandX = s.leftHandX;
  p.leftHandY = s.leftHandY;
  p.rightHandFlail = u >= 0.08;
  p.rightHandX = s.rightHandX;
  p.rightHandY = s.rightHandY;
  p.footRX = s.footRX;
  p.footLX = s.footLX;
  p.footSpread = Math.max(0, s.footSpread);
  p.hitFlash = Math.max(0, s.hitFlash);
  p.hitStar = Math.max(0, s.hitStar);
  p.sweatDrop = Math.max(0, s.sweatDrop);
  p.hitTint = Math.max(0, s.hitTint);
  p.capeWave = s.capeWave;
  p.dustPuff = Math.max(0, s.dustPuff);
  p.dustCenterX = -9;
  p.dustCenterY = -2;
  p.shadowScaleX = s.shadowScaleX;
  p.shadowScaleY = s.shadowScaleY;
  p.shadowAlpha = s.shadowAlpha;
  if (u >= 0.56) {
    p.dizzyPhase = (u - 0.56) / 0.44;
  }
  return p;
}

/** Stylized cartoon boots with sole trim, strap buckle, heel gem, gloss, and lift scale */
function drawBoot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: number,
  color: string,
  trimColor: string,
  energyColor: string,
  outline: string,
  ow: number,
  lx: number,
  ly: number,
  lift = 0,
  variant = 0
) {
  ctx.save();
  ctx.translate(x + lift * 0.8, y);
  ctx.rotate(rot);
  const liftScale = 1 + lift * 0.075;
  ctx.scale(liftScale, liftScale);

  // Variant 4/5 adds glowing sole rim & mythic radiance
  if (variant >= 4) {
    drawGlowBloom(ctx, 1.5, 0, variant === 5 ? 13 : 10, energyColor, variant === 5 ? 0.36 : 0.25);
  }

  // Boot sole rim shadow
  ctx.fillStyle = variant >= 4 ? shadeColor(energyColor, -0.35) : shadeColor(color, -0.35);
  ctx.strokeStyle = outline;
  ctx.lineWidth = ow * 0.85;
  ctx.beginPath();
  ctx.ellipse(1.2, 0.4, 8.2, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Delicate sole tread grip notches
  ctx.strokeStyle = shadeColor(color, -0.48);
  ctx.lineWidth = ow * 0.42;
  [-3.8, -1.2, 1.4, 4.0].forEach((tx) => {
    ctx.beginPath();
    ctx.moveTo(tx, 3.8);
    ctx.lineTo(tx + 0.8, 4.5);
    ctx.stroke();
  });

  // Main upper boot
  ctx.fillStyle = makeLitGrad(ctx, 1, 0, 9.2, color, lx, ly, 0.34, -0.28);
  ctx.strokeStyle = outline;
  ctx.lineWidth = ow * 0.85;
  ctx.beginPath();
  ctx.moveTo(-5.8, -3.3);
  ctx.quadraticCurveTo(3.4, -4.7, 7.9, -2.7);
  ctx.quadraticCurveTo(10.2, 0, 7.9, 2.7);
  ctx.quadraticCurveTo(3.4, 4.7, -5.8, 3.3);
  ctx.quadraticCurveTo(-7.9, 0, -5.8, -3.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Delicate criss-cross boot laces & tiny metal eyelets
  ctx.strokeStyle = shadeColor(color, -0.4);
  ctx.lineWidth = ow * 0.45;
  ctx.beginPath();
  ctx.moveTo(0.2, -2.0);
  ctx.lineTo(3.8, 1.8);
  ctx.moveTo(0.2, 1.8);
  ctx.lineTo(3.8, -2.0);
  ctx.moveTo(-2.2, -1.8);
  ctx.lineTo(1.6, 1.9);
  ctx.stroke();

  ctx.fillStyle = trimColor;
  [[-2.2, -1.8], [-2.2, 1.8], [0.2, -2.0], [0.2, 1.8], [3.8, -2.0], [3.8, 1.8]].forEach(([ex, ey]) => {
    ctx.beginPath();
    ctx.arc(ex, ey, 0.55, 0, Math.PI * 2);
    ctx.fill();
  });

  // Variant 1 or 5: Winged heel fins (larger astral wings on Mythic)
  if (variant === 1 || variant === 5) {
    ctx.fillStyle = makeLitGrad(ctx, -4, 0, 5, variant === 5 ? energyColor : trimColor, lx, ly, 0.38, -0.2);
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow * 0.55;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(-2.5, side * 3.1);
      ctx.quadraticCurveTo(-6.6, side * (variant === 5 ? 7.2 : 6.2), -9.2, side * (variant === 5 ? 5.2 : 4.4));
      ctx.quadraticCurveTo(-5.2, side * 2.2, -2.5, side * 3.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  // Variant 2 or 5: Armored metal toe cap
  if (variant === 2 || variant === 5) {
    ctx.fillStyle = makeLitGrad(ctx, 5.5, 0, 4, trimColor, lx, ly, 0.4, -0.2);
    ctx.strokeStyle = shadeColor(trimColor, -0.45);
    ctx.lineWidth = ow * 0.48;
    ctx.beginPath();
    ctx.ellipse(5.8, 0, 2.9, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Metallic ankle strap with tinted interior stroke
  ctx.fillStyle = makeLitGrad(ctx, -3.5, 0, 4, trimColor, lx, ly, 0.36, -0.2);
  drawRoundedRect(ctx, -5.0, -3.2, variant === 3 || variant === 5 ? 3.8 : 2.9, 6.4, 1.4);
  ctx.fill();
  ctx.strokeStyle = shadeColor(trimColor, -0.4);
  ctx.lineWidth = ow * 0.46;
  ctx.stroke();

  // Variant 3 or 5: Fur/silk twin collar studs
  if (variant === 3 || variant === 5) {
    ctx.fillStyle = variant === 5 ? '#FFFFFF' : energyColor;
    ctx.beginPath();
    ctx.arc(-3.2, -1.6, 0.9, 0, Math.PI * 2);
    ctx.arc(-3.2, 1.6, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny glowing heel crystal
  ctx.fillStyle = energyColor;
  ctx.beginPath();
  ctx.arc(-5.8, 0, 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Toe cap glossy bead
  ctx.fillStyle = `rgba(255,255,255,${0.68 + lift * 0.14})`;
  ctx.beginPath();
  ctx.ellipse(4.8 + lx * 0.9, -0.6 + ly * 0.9, 2.3, 1.05, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Stylized contoured trousers / breeches & thigh greaves connecting waist to boots */
function drawPants(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  pose: PoseState,
  ow: number,
  lx: number,
  ly: number
) {
  const pantsColor = config.pantsColor ?? shadeColor(config.suitColor, -0.22);
  const trimColor = config.pantsTrimColor ?? config.trimColor;
  const variant = config.pantsVariant ?? 0;

  const drawLeg = (fx: number, fy: number, spreadSign: number) => {
    const hipX = -1.2;
    const hipY = spreadSign * 5.8;
    const kneeX = hipX + (fx - hipX) * 0.72;
    const kneeY = hipY + (fy + spreadSign * pose.footSpread * 0.4 - hipY) * 0.72;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer outline
    ctx.strokeStyle = config.outlineColor;
    ctx.lineWidth = (variant === 1 ? 10.6 : 9.4) + ow * 1.45;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();

    // Main shaded trousers fabric
    const legGrad = ctx.createLinearGradient(hipX, hipY, kneeX, kneeY);
    legGrad.addColorStop(0, shadeColor(pantsColor, -0.12));
    legGrad.addColorStop(0.55, pantsColor);
    legGrad.addColorStop(1, shadeColor(pantsColor, 0.14));
    ctx.strokeStyle = legGrad;
    ctx.lineWidth = variant === 1 ? 10.2 : 9.0;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.stroke();

    // Delicate tailoring contour seam along outer pant leg
    ctx.strokeStyle = shadeColor(pantsColor, -0.32);
    ctx.lineWidth = ow * 0.44;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY + spreadSign * 1.8);
    ctx.lineTo(kneeX, kneeY + spreadSign * 1.8);
    ctx.stroke();

    // Delicate knee articulation stitch
    ctx.strokeStyle = shadeColor(pantsColor, 0.28);
    ctx.lineWidth = ow * 0.42;
    ctx.beginPath();
    ctx.arc(kneeX, kneeY, 2.8, -0.8, 0.8);
    ctx.stroke();

    // Variant stripes / armor plates / glowing piping / mythic astral greaves
    if (variant === 0 || variant === 4) {
      ctx.strokeStyle = variant === 4 ? config.energyColor : trimColor;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY + spreadSign * 3.1);
      ctx.lineTo(kneeX, kneeY + spreadSign * 3.0);
      ctx.stroke();
    } else if (variant === 2) {
      // Armored thigh plate
      ctx.fillStyle = makeLitGrad(ctx, (hipX + kneeX) * 0.5, (hipY + kneeY) * 0.5, 4.5, trimColor, lx, ly, 0.36, -0.2);
      ctx.strokeStyle = shadeColor(trimColor, -0.4);
      ctx.lineWidth = ow * 0.5;
      ctx.beginPath();
      ctx.ellipse((hipX + kneeX) * 0.54, (hipY + kneeY) * 0.54 + spreadSign * 1.2, 3.6, 2.3, 0.25 * spreadSign, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (variant === 3) {
      // Quilted knee cuff trim
      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.arc(kneeX, kneeY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 1) {
      // Tunic flare hem edge
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(kneeX, kneeY, 4.2, -0.9, 0.9);
      ctx.stroke();
    } else if (variant === 5) {
      // Mythic astral piping + golden thigh crest
      ctx.strokeStyle = config.energyColor;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY + spreadSign * 3.2);
      ctx.lineTo(kneeX, kneeY + spreadSign * 3.1);
      ctx.stroke();
      ctx.fillStyle = trimColor;
      ctx.strokeStyle = config.outlineColor;
      ctx.lineWidth = ow * 0.45;
      drawStar(ctx, (hipX + kneeX) * 0.55, (hipY + kneeY) * 0.55 + spreadSign * 1.4, 4, 3.4, 1.4, 0);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  drawLeg(pose.footLX, pose.footLY, -1);
  drawLeg(pose.footRX, pose.footRY, 1);
}

/** Trailing fluid silk waist sash / ribbon tails for dynamic silhouette */
function drawWaistSash(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  pose: PoseState,
  ow: number,
  lx: number,
  ly: number
) {
  const wave = (config.showCapeFlutter ? pose.capeWave : pose.capeWave * 0.25) * 2.1;
  const { trimColor, outlineColor, energyColor } = config;
  ctx.save();
  [-1, 1].forEach((side, idx) => {
    const off = idx === 0 ? -4.2 : 4.2;
    const len = idx === 0 ? -18.5 : -15.5;
    ctx.fillStyle = makeLitGrad(ctx, -10, off, 8, trimColor, lx, ly, 0.3, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.72;
    ctx.beginPath();
    ctx.moveTo(-6, off - side * 1.8);
    ctx.quadraticCurveTo(len * 0.55, off + wave * (0.4 + idx * 0.15) - side * 3.0, len, off + wave + side * 1.2);
    ctx.quadraticCurveTo(len + 2.2, off + wave + side * 3.8, -6, off + side * 2.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ribbon tip gem stitch
    ctx.fillStyle = pose.gunDim > 0.5 ? '#4A5568' : energyColor;
    ctx.beginPath();
    ctx.arc(len + 2.0, off + wave * 0.85 + side * 1.8, 1.4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/** Slender curved cartoon sleeve with rim highlight and shadow */
function drawCartoonArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  bendSide: number,
  suitColor: string,
  trimColor: string,
  outline: string,
  ow: number,
  lx: number,
  ly: number
) {
  const mx = (sx + tx) * 0.5 + (ty - sy) * 0.14 * bendSide;
  const my = (sy + ty) * 0.5 - (tx - sx) * 0.14 * bendSide;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft cast shadow on torso underneath arm
  ctx.strokeStyle = 'rgba(22, 18, 42, 0.18)';
  ctx.lineWidth = 8.4;
  ctx.beginPath();
  ctx.moveTo(sx - lx * 1.4, sy - ly * 1.4);
  ctx.quadraticCurveTo(mx - lx * 1.4, my - ly * 1.4, tx - lx * 1.4, ty - ly * 1.4);
  ctx.stroke();

  ctx.strokeStyle = outline;
  ctx.lineWidth = 7.4 + ow * 1.4;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(mx, my, tx, ty);
  ctx.stroke();

  const armGrad = ctx.createLinearGradient(sx, sy, tx, ty);
  armGrad.addColorStop(0, shadeColor(suitColor, -0.14));
  armGrad.addColorStop(0.5, suitColor);
  armGrad.addColorStop(1, shadeColor(suitColor, 0.18));
  ctx.strokeStyle = armGrad;
  ctx.lineWidth = 7.0;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(mx, my, tx, ty);
  ctx.stroke();

  // Crisp lit rim highlight along light-facing side of arm
  ctx.strokeStyle = shadeColor(suitColor, 0.42);
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(sx + lx * 1.4, sy + ly * 1.4);
  ctx.quadraticCurveTo(mx + lx * 1.4, my + ly * 1.4, tx + lx * 1.2, ty + ly * 1.2);
  ctx.stroke();

  // Folded gauntlet wrist cuff with trim piping & twin brass micro-rivets
  const cuffX = tx - (tx - mx) * 0.27;
  const cuffY = ty - (ty - my) * 0.27;
  const armAng = Math.atan2(ty - my, tx - mx);
  ctx.save();
  ctx.translate(cuffX, cuffY);
  ctx.rotate(armAng);
  ctx.fillStyle = makeLitGrad(ctx, 0, 0, 3.8, trimColor, lx, ly, 0.36, -0.24);
  ctx.strokeStyle = outline;
  ctx.lineWidth = ow * 0.68;
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.55, 3.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cuff trim lip + twin brass rivets
  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = ow * 0.32;
  ctx.beginPath();
  ctx.arc(0.4, 0, 2.6, -0.9, 0.9);
  ctx.stroke();
  ctx.fillStyle = '#FFE4A0';
  [-2.0, 2.0].forEach((ry) => {
    ctx.beginPath();
    ctx.arc(-0.4, ry, 0.52, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
  ctx.restore();
}

/** High-craft cartoon gauntlet glove with armored backplate, micro-stitching, rivets, thumb gusset seam, and rarity filigree */
function drawHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  outline: string,
  ow: number,
  lx: number,
  ly: number,
  r = 4.2,
  variant = 0,
  energyColor = '#FFFFFF',
  angle = 0,
  handSide: -1 | 1 = 1,
  trimColor?: string
) {
  ctx.save();
  ctx.translate(x, y);
  if (variant >= 4) {
    drawGlowBloom(ctx, 0, 0, r * (variant === 5 ? 2.55 : 2.15), energyColor, variant === 5 ? 0.44 : 0.34);
  }
  ctx.rotate(angle);
  ctx.scale(1, handSide);

  // Transform world key-light into local rotated/mirrored glove space
  const cosA = Math.cos(-angle);
  const sinA = Math.sin(-angle);
  const localLx = lx * cosA - ly * sinA;
  const localLy = (lx * sinA + ly * cosA) * handSide;

  const accent = trimColor ?? energyColor;
  const darkSeam = shadeColor(color, -0.45);
  const plateDark = shadeColor(color, -0.22);
  const plateLit = shadeColor(color, 0.24);
  const stitchCol = shadeColor(color, 0.46);

  // 1. Sleek sculpted gauntlet mitten silhouette with integrated thumb contour (no protruding fingers)
  ctx.fillStyle = makeLitGrad(ctx, 0, 0, r * 1.12, color, localLx, localLy, 0.38, -0.28);
  ctx.strokeStyle = outline;
  ctx.lineWidth = ow * 0.86;
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.54);
  // Integrated thumb swell on inner side (-y)
  ctx.quadraticCurveTo(-r * 0.48, -r * 1.06, r * 0.08, -r * 0.96);
  ctx.quadraticCurveTo(r * 0.38, -r * 0.90, r * 0.48, -r * 0.68);
  // Tapered armored glove toe / knuckle dome
  ctx.quadraticCurveTo(r * 1.18, -r * 0.54, r * 1.14, 0);
  ctx.quadraticCurveTo(r * 1.16, r * 0.68, r * 0.36, r * 0.86);
  ctx.quadraticCurveTo(-r * 0.48, r * 0.94, -r * 0.82, r * 0.56);
  ctx.quadraticCurveTo(-r * 0.98, 0, -r * 0.82, -r * 0.54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Thumb gusset piping & wrist collar seam
  ctx.strokeStyle = darkSeam;
  ctx.lineWidth = Math.max(0.45, ow * 0.36);
  ctx.beginPath();
  ctx.moveTo(-r * 0.28, -r * 0.44);
  ctx.quadraticCurveTo(r * 0.04, -r * 0.56, r * 0.44, -r * 0.66);
  ctx.stroke();

  // 3. Inset sculpted leather / armored backhand knuckle plate
  const plateGrad = ctx.createLinearGradient(-r * 0.35, -r * 0.5, r * 0.72, r * 0.5);
  plateGrad.addColorStop(0, plateLit);
  plateGrad.addColorStop(0.55, color);
  plateGrad.addColorStop(1, plateDark);
  ctx.fillStyle = plateGrad;
  ctx.strokeStyle = darkSeam;
  ctx.lineWidth = Math.max(0.48, ow * 0.42);
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, -r * 0.40);
  ctx.quadraticCurveTo(r * 0.16, -r * 0.56, r * 0.66, -r * 0.40);
  ctx.quadraticCurveTo(r * 0.86, 0, r * 0.64, r * 0.44);
  ctx.quadraticCurveTo(r * 0.16, r * 0.58, -r * 0.34, r * 0.42);
  ctx.quadraticCurveTo(-r * 0.48, 0, -r * 0.34, -r * 0.40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Beveled sunlit rim highlight along upper edge of backhand plate
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)';
  ctx.lineWidth = Math.max(0.4, ow * 0.32);
  ctx.beginPath();
  ctx.moveTo(-r * 0.26, -r * 0.34);
  ctx.quadraticCurveTo(r * 0.18, -r * 0.48, r * 0.58, -r * 0.34);
  ctx.stroke();

  // 4. Fine saddle-stitching embroidery along outer glove perimeter
  ctx.save();
  ctx.strokeStyle = stitchCol;
  ctx.lineWidth = Math.max(0.36, ow * 0.30);
  ctx.setLineDash([1.0, 1.15]);
  ctx.beginPath();
  ctx.arc(r * 0.06, 0.05 * r, r * 0.72, -0.78, 0.88);
  ctx.stroke();
  ctx.restore();

  // 5. Twin subtle leather knuckle fold crease + metallic micro-rivets
  ctx.strokeStyle = darkSeam;
  ctx.lineWidth = Math.max(0.4, ow * 0.30);
  ctx.beginPath();
  ctx.arc(r * 0.18, 0, r * 0.44, -0.58, 0.58);
  ctx.stroke();

  const rivetColor = variant >= 4 ? '#FFE599' : variant === 2 ? '#F1F5F9' : accent;
  [
    [-r * 0.52, -r * 0.32],
    [-r * 0.52, r * 0.34],
  ].forEach(([rx, ry]) => {
    ctx.fillStyle = rivetColor;
    ctx.strokeStyle = darkSeam;
    ctx.lineWidth = Math.max(0.32, ow * 0.25);
    ctx.beginPath();
    ctx.arc(rx, ry, 0.54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // 6. Rarity craftsmanship variants (0..5)
  if (variant === 1) {
    // Uncommon: Fine V-chevron trim piping & inlaid center gem
    ctx.strokeStyle = energyColor;
    ctx.lineWidth = ow * 0.46;
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, -r * 0.34);
    ctx.lineTo(r * 0.42, 0);
    ctx.lineTo(-r * 0.14, r * 0.34);
    ctx.stroke();
    ctx.fillStyle = energyColor;
    ctx.beginPath();
    ctx.arc(r * 0.12, 0, 1.05, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 2) {
    // Rare: Beveled armored steel knuckle guard + 3 polished rivets
    ctx.fillStyle = makeLitGrad(ctx, r * 0.48, 0, r * 0.45, '#E2E8F0', localLx, localLy, 0.45, -0.25);
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(0.42, ow * 0.38);
    ctx.beginPath();
    ctx.moveTo(r * 0.32, -r * 0.46);
    ctx.quadraticCurveTo(r * 0.92, -r * 0.36, r * 0.94, 0);
    ctx.quadraticCurveTo(r * 0.92, r * 0.36, r * 0.32, r * 0.46);
    ctx.quadraticCurveTo(r * 0.46, 0, r * 0.32, -r * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    [-r * 0.25, 0, r * 0.25].forEach((ky) => {
      ctx.beginPath();
      ctx.arc(r * 0.56, ky, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (variant === 3) {
    // Epic: Glowing etched arcane rune arc & twin sigil nodes
    ctx.strokeStyle = energyColor;
    ctx.lineWidth = ow * 0.62;
    ctx.beginPath();
    ctx.arc(r * 0.08, 0, r * 0.40, -0.95, 0.95);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    [-r * 0.30, r * 0.30].forEach((sy) => {
      ctx.beginPath();
      ctx.arc(r * 0.28, sy, 0.68, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (variant === 4) {
    // Legendary: Gilded royal filigree arc & radiant central medallion
    ctx.strokeStyle = '#FFE082';
    ctx.lineWidth = ow * 0.58;
    ctx.beginPath();
    ctx.arc(r * 0.06, 0, r * 0.46, -1.05, 1.05);
    ctx.stroke();
    ctx.fillStyle = energyColor;
    ctx.strokeStyle = '#8A5200';
    ctx.lineWidth = Math.max(0.35, ow * 0.28);
    ctx.beginPath();
    ctx.arc(r * 0.14, 0, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (variant === 5) {
    // Mythic: Golden filigree frame, twin wing spurs & 4-point star jewel inlay
    ctx.strokeStyle = '#FFE599';
    ctx.lineWidth = ow * 0.62;
    ctx.beginPath();
    ctx.arc(r * 0.08, 0, r * 0.48, -1.15, 1.15);
    ctx.stroke();

    ctx.fillStyle = '#FFE8A3';
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(0.36, ow * 0.32);
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.10, s * r * 0.62);
      ctx.lineTo(-r * 0.52, s * r * 1.02);
      ctx.lineTo(r * 0.18, s * r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = energyColor;
    ctx.lineWidth = Math.max(0.35, ow * 0.3);
    drawStar(ctx, r * 0.16, 0, 4, 1.85, 0.72, 0);
    ctx.fill();
    ctx.stroke();
  }

  // 7. Glossy cartoon specular highlights on thumb & knuckle ridge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.arc(r * 0.12 + localLx * r * 0.24, localLy * r * 0.22, r * 0.21, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.beginPath();
  ctx.arc(-r * 0.14, -r * 0.72, r * 0.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Rich fantasy back gear including fluffy kitsune tail, floating runes, wings, halo, cape */
function drawBackGear(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  pose: PoseState,
  ow: number,
  cycleRad: number,
  lx: number,
  ly: number
) {
  const { backStyle, packColor, trimColor, energyColor, outlineColor, showCapeFlutter } = config;
  const wave = showCapeFlutter ? pose.capeWave : pose.capeWave * 0.25;
  const dimmed = pose.gunDim > 0.5;
  const activeEnergy = dimmed ? shadeColor(energyColor, -0.55) : energyColor;

  if (backStyle === 'tail') {
    ctx.save();
    const sway = wave * 2.9;
    if (!dimmed) {
      drawGlowBloom(ctx, -22, sway * 0.6, 20, energyColor, 0.28);
    }

    // Lush fluffy Fox / Kitsune Tail!
    const tailGrad = ctx.createLinearGradient(-5, 0, -35, sway);
    tailGrad.addColorStop(0, shadeColor(packColor, -0.1));
    tailGrad.addColorStop(0.55, packColor);
    tailGrad.addColorStop(0.75, '#FFF5E8');
    tailGrad.addColorStop(1, '#FFFFFF');

    ctx.fillStyle = tailGrad;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.92;
    ctx.beginPath();
    ctx.moveTo(-6, -4.5);
    ctx.quadraticCurveTo(-17, -15.5 + sway * 0.45, -31, -7.5 + sway);
    ctx.quadraticCurveTo(-37, -1 + sway * 1.1, -34, 4.5 + sway * 1.1);
    ctx.quadraticCurveTo(-36, 9 + sway, -28, 10.5 + sway * 0.85);
    ctx.quadraticCurveTo(-16, 13.5 + sway * 0.4, -6, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft fur tuft separation lines
    ctx.strokeStyle = shadeColor(packColor, -0.22);
    ctx.lineWidth = ow * 0.55;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, -4 + sway * 0.6);
    ctx.quadraticCurveTo(-27, -2 + sway * 0.8, -28, 2 + sway * 0.85);
    ctx.stroke();

    // Glossy lit rim along tail top curve
    ctx.strokeStyle = 'rgba(255,255,255,0.62)';
    ctx.lineWidth = ow * 0.6;
    ctx.beginPath();
    ctx.moveTo(-11, -7.5 + sway * 0.25);
    ctx.quadraticCurveTo(-20, -11.5 + sway * 0.5, -28, -5.5 + sway * 0.88);
    ctx.stroke();

    // Golden silk ribbon knot at tail base
    ctx.fillStyle = makeLitGrad(ctx, -8, 0, 5, trimColor, lx, ly, 0.35, -0.22);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.68;
    drawRoundedRect(ctx, -10.5, -4.8, 4.5, 9.6, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (backStyle === 'runes') {
    ctx.save();
    if (!dimmed) {
      drawGlowBloom(ctx, -15, 0, 25, energyColor, 0.42);
    }
    const baseSpin = cycleRad + wave * 0.08;
    // Arcane golden orbit arc
    ctx.strokeStyle = dimmed ? '#4A5568' : `${trimColor}AA`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(-11, 0, 17, Math.PI * 0.58, Math.PI * 1.42);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3 hovering faceted crystal rune shards behind shoulders
    [-0.58, 0, 0.58].forEach((offsetAng, idx) => {
      const a = Math.PI + offsetAng + Math.sin(baseSpin + idx * 1.4) * 0.1;
      const dist = idx === 1 ? 21.5 : 18.5;
      const rx = -5 + Math.cos(a) * dist;
      const ry = Math.sin(a) * dist;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(a);

      if (!dimmed) {
        drawGlowBloom(ctx, 0, 0, 9, energyColor, 0.45);
      }

      ctx.fillStyle = makeLitGrad(ctx, 0, 0, 7, activeEnergy, lx, ly, 0.5, -0.25);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.72;
      ctx.beginPath();
      ctx.moveTo(6.5, 0);
      ctx.lineTo(0, -3.5);
      ctx.lineTo(-5.5, 0);
      ctx.lineTo(0, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold rune collar + white facet shine
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(3.5, 0);
      ctx.lineTo(0, -1.6);
      ctx.lineTo(-2.0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.arc(-2.5, 0, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
    return;
  }

  if (backStyle === 'wings') {
    ctx.save();
    if (!dimmed) {
      drawGlowBloom(ctx, -15, 0, 28, energyColor, 0.36);
    }
    const flap = wave * 0.095;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(-8, side * 8);
      ctx.rotate(side * (-0.34 + flap));

      const wingGrad = ctx.createLinearGradient(0, 0, -29, side * 21);
      wingGrad.addColorStop(0, dimmed ? shadeColor(packColor, -0.35) : '#FFFFFF');
      wingGrad.addColorStop(0.36, dimmed ? shadeColor(packColor, -0.4) : packColor);
      wingGrad.addColorStop(1, dimmed ? shadeColor(packColor, -0.55) : shadeColor(energyColor, -0.05));
      ctx.fillStyle = wingGrad;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.88;
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.quadraticCurveTo(-11, side * 16, -28.5, side * 21.5);
      ctx.quadraticCurveTo(-21, side * 10.5, -25.5, side * 7.2);
      ctx.quadraticCurveTo(-17.5, side * 5.0, -22, side * 1.8);
      ctx.quadraticCurveTo(-10, -side * 1.8, 1, -side * 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Secondary inner luminous feather plume
      ctx.fillStyle = dimmed ? shadeColor(energyColor, -0.45) : 'rgba(255,255,255,0.82)';
      ctx.beginPath();
      ctx.moveTo(-2, side * 1.5);
      ctx.quadraticCurveTo(-10, side * 9.5, -21, side * 14);
      ctx.quadraticCurveTo(-14.5, side * 5.2, -13.5, side * 1.5);
      ctx.closePath();
      ctx.fill();

      // Gold wing clasp
      ctx.fillStyle = makeLitGrad(ctx, -1, 0, 5, trimColor, lx, ly, 0.36, -0.22);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.68;
      drawRoundedRect(ctx, -4.5, -3.0, 7.5, 6, 2.8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    ctx.fillStyle = makeLitGrad(ctx, -10, 0, 4, activeEnergy, lx, ly, 0.5, -0.2);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.7;
    ctx.beginPath();
    ctx.arc(-10, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (backStyle === 'halo') {
    ctx.save();
    ctx.translate(-15.5, 0);
    const spin = cycleRad * 0.25 + wave * 0.08;

    if (!dimmed) {
      drawGlowBloom(ctx, 0, 0, 23, energyColor, 0.46);
    }

    ctx.rotate(spin);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = activeEnergy;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 8.0, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = activeEnergy;
      ctx.lineWidth = 1.4;
      drawStar(ctx, Math.cos(a) * 12.2, Math.sin(a) * 12.2, 4, 4.0, 1.5, a);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (backStyle === 'cape') {
    ctx.save();
    const sway = wave * 2.5;
    const capeGrad = ctx.createLinearGradient(-6 + lx * 8, -15 + ly * 8, -35, 15);
    capeGrad.addColorStop(0, shadeColor(packColor, 0.24));
    capeGrad.addColorStop(0.55, packColor);
    capeGrad.addColorStop(1, shadeColor(packColor, -0.3));
    ctx.fillStyle = capeGrad;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.92;
    ctx.beginPath();
    ctx.moveTo(-6, -14.5);
    ctx.quadraticCurveTo(-22, -19.8 + sway * 0.45, -33, -13.5 + sway);
    ctx.quadraticCurveTo(-36, sway * 1.15, -33, 13.5 + sway);
    ctx.quadraticCurveTo(-22, 19.8 + sway * 0.45, -6, 14.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = shadeColor(packColor, -0.25);
    ctx.beginPath();
    ctx.moveTo(-9, -6.5);
    ctx.quadraticCurveTo(-20, -6 + sway * 0.6, -31, -3 + sway);
    ctx.lineTo(-31, 5.5 + sway);
    ctx.quadraticCurveTo(-20, 4 + sway * 0.6, -9, 5.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = shadeColor(packColor, 0.4);
    ctx.lineWidth = ow * 0.65;
    ctx.beginPath();
    ctx.moveTo(-11, -13 + sway * 0.15);
    ctx.quadraticCurveTo(-21, -17 + sway * 0.45, -31, -12.5 + sway * 0.9);
    ctx.stroke();

    ctx.strokeStyle = trimColor;
    ctx.lineWidth = ow * 0.78;
    ctx.beginPath();
    ctx.moveTo(-30.5, -11.5 + sway * 0.92);
    ctx.quadraticCurveTo(-33, sway * 1.05, -30.5, 11.5 + sway * 0.92);
    ctx.stroke();

    ctx.fillStyle = trimColor;
    drawStar(ctx, -20.5, sway * 0.55, 4, 4.0, 1.5, 0);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (backStyle === 'jetpack') {
    ctx.save();
    if (!dimmed) {
      drawGlowBloom(ctx, -28, 0, 18, energyColor, 0.4);
    }
    [-7.5, 7.5].forEach((ty) => {
      if (!dimmed) {
        ctx.fillStyle = energyColor;
        ctx.beginPath();
        ctx.moveTo(-23, ty - 3.2);
        ctx.lineTo(-33 - Math.abs(wave) * 1.7, ty);
        ctx.lineTo(-23, ty + 3.2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-23, ty - 1.5);
        ctx.lineTo(-28.5 - Math.abs(wave) * 0.9, ty);
        ctx.lineTo(-23, ty + 1.5);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = shadeColor(packColor, -0.22);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.85;
      drawRoundedRect(ctx, -23.5, ty - 3.6, 8.5, 7.2, 2.4);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = makeLitGrad(ctx, -14, 0, 14, packColor, lx, ly, 0.3, -0.25);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.92;
    drawRoundedRect(ctx, -20, -11.5, 12.5, 23, 4.8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = trimColor;
    drawRoundedRect(ctx, -17.5, -9, 7.5, 9, 2.2);
    ctx.fill();

    ctx.fillStyle = activeEnergy;
    drawRoundedRect(ctx, -16.8, -3.5, 3.8, 7, 1.8);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (backStyle === 'tanks') {
    ctx.save();
    if (!dimmed) {
      drawGlowBloom(ctx, -16, 0, 18, energyColor, 0.34);
    }
    [-6.5, 6.5].forEach((ty) => {
      ctx.fillStyle = makeLitGrad(ctx, -16, ty, 10, packColor, lx, ly, 0.28, -0.25);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.9;
      drawRoundedRect(ctx, -23, ty - 5.2, 15.5, 10.4, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = activeEnergy;
      drawRoundedRect(ctx, -18.5, ty - 3.6, 7.5, 7.2, 2.2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      drawRoundedRect(ctx, -17, ty - 2.6, 4.5, 1.8, 0.9);
      ctx.fill();

      ctx.fillStyle = trimColor;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.6;
      drawRoundedRect(ctx, -23.5, ty - 3.0, 3.5, 6, 1.4);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  // Adventurer Backpack
  ctx.save();
  ctx.fillStyle = makeLitGrad(ctx, -15, 0, 14, packColor, lx, ly, 0.28, -0.25);
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow * 0.92;
  drawRoundedRect(ctx, -21.5, -12.5, 14, 25, 5.2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F7E7C8';
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow * 0.68;
  drawRoundedRect(ctx, -22, -10.5, 5.5, 21, 2.6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = activeEnergy;
  ctx.beginPath();
  ctx.arc(-14.5, -12.5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = trimColor;
  drawRoundedRect(ctx, -19.5, -7.2, 11, 2.4, 1.2);
  ctx.fill();
  drawRoundedRect(ctx, -19.5, 4.8, 11, 2.4, 1.2);
  ctx.fill();
  ctx.restore();
}

function drawEnergyCore(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  energyColor: string,
  outline: string,
  ow: number,
  dim = 0,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const col = dim > 0 ? mixHex(energyColor, '#3b4252', dim) : energyColor;
  if (dim < 0.3) {
    drawGlowBloom(ctx, 0, 0, 10, energyColor, 0.45);
  }
  ctx.fillStyle = col;
  ctx.strokeStyle = outline;
  ctx.lineWidth = ow * 0.72;
  drawRoundedRect(ctx, -4.8, -3.0, 9.6, 6, 2.4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = dim > 0.6 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.9)';
  drawRoundedRect(ctx, -2.8, -1.7, 5.6, 1.9, 0.9);
  ctx.fill();
  ctx.restore();
}

/** Helper for weapon attachment mods so every variant has a distinct silhouette */
function drawWeaponModOverlay(
  ctx: CanvasRenderingContext2D,
  mod: CharacterConfig['weaponMod'],
  trimColor: string,
  energyColor: string,
  outlineColor: string,
  ow: number,
  lx: number,
  ly: number,
  dim: number,
  cycleRad: number
) {
  if (!mod || mod === 'none') return;
  const glowCol = dim > 0 ? mixHex(energyColor, '#414858', dim) : energyColor;

  if (mod === 'wings') {
    [-1, 1].forEach((side) => {
      ctx.fillStyle = makeLitGrad(ctx, 10, side * 7, 7, trimColor, lx, ly, 0.36, -0.22);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.65;
      ctx.beginPath();
      ctx.moveTo(10, side * 4.2);
      ctx.quadraticCurveTo(8, side * 12.2, 0.5, side * 10.6);
      ctx.quadraticCurveTo(6.2, side * 7.2, 5.5, side * 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (mod === 'scope') {
    ctx.fillStyle = shadeColor(trimColor, -0.15);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.68;
    drawRoundedRect(ctx, 7, -7.8, 12, 4.2, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = glowCol;
    ctx.beginPath();
    ctx.arc(17.5, -5.7, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (mod === 'orb') {
    const bob = Math.sin(cycleRad) * 1.15;
    if (dim < 0.4) drawGlowBloom(ctx, 4, -8.5 + bob, 9, energyColor, 0.45);
    ctx.fillStyle = glowCol;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.6;
    ctx.beginPath();
    ctx.arc(4, -8.5 + bob, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(3.3, -9.2 + bob, 1.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mod === 'spikes') {
    [-1, 1].forEach((side) => {
      ctx.fillStyle = trimColor;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.62;
      ctx.beginPath();
      ctx.moveTo(15, side * 4.4);
      ctx.lineTo(19, side * 9.5);
      ctx.lineTo(22.5, side * 4.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (mod === 'halo') {
    if (dim < 0.4) drawGlowBloom(ctx, 13, 0, 11, energyColor, 0.34);
    ctx.strokeStyle = glowCol;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(13, 0, 4.2, 11.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Sculpted pistol grip & stock tail so every model clearly reads as a crisp cartoon firearm */
function drawGunGripTail(
  ctx: CanvasRenderingContext2D,
  trimColor: string,
  bodyDark: string,
  outlineColor: string,
  ow: number,
  lx: number,
  ly: number
) {
  // Ergonomic angled stock / grip handle
  ctx.fillStyle = makeLitGrad(ctx, -5, 1.5, 6, bodyDark, lx, ly, 0.24, -0.26);
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow * 0.85;
  ctx.beginPath();
  ctx.moveTo(-2, -3.4);
  ctx.quadraticCurveTo(-8.5, -3.8, -9.6, 0.8);
  ctx.quadraticCurveTo(-8.8, 4.4, -2.5, 4.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Metallic grip pommel cap
  ctx.fillStyle = trimColor;
  ctx.strokeStyle = shadeColor(trimColor, -0.4);
  ctx.lineWidth = ow * 0.45;
  drawRoundedRect(ctx, -9.2, -1.6, 2.6, 4.2, 1.2);
  ctx.fill();
  ctx.stroke();
}

/** Crisp machined rivets, top-left slide bevel, and dynamic metallic sheen reflection */
function drawGunSlidePolish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seamColor: string,
  ow: number,
  cycleRad = 0,
  energyColor?: string
) {
  // Base specular slide bevel
  const sheenGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  const sweep = 0.5 + 0.35 * Math.sin(cycleRad);
  sheenGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheenGrad.addColorStop(Math.max(0.08, sweep - 0.14), 'rgba(255,255,255,0.44)');
  sheenGrad.addColorStop(sweep, 'rgba(255,255,255,0.88)');
  sheenGrad.addColorStop(Math.min(0.94, sweep + 0.14), 'rgba(255,255,255,0.42)');
  sheenGrad.addColorStop(1, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = sheenGrad;
  drawRoundedRect(ctx, x, y, w, h, h * 0.45);
  ctx.fill();

  // Subtle colored energy bounce rim if supplied
  if (energyColor) {
    ctx.strokeStyle = `${energyColor}55`;
    ctx.lineWidth = ow * 0.45;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h + 0.3);
    ctx.lineTo(x + w - 2, y + h + 0.3);
    ctx.stroke();
  }

  ctx.strokeStyle = seamColor;
  ctx.lineWidth = ow * 0.42;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y + h + 0.8);
  ctx.lineTo(x + w * 0.3, y + h + 3.2);
  ctx.moveTo(x + w * 0.72, y + h + 0.8);
  ctx.lineTo(x + w * 0.72, y + h + 3.2);
  ctx.stroke();
}

/** 16 distinct sculpted top-down stylized cartoon guns + attachment mods */
function drawFantasyWeapon(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  boltPull: number,
  dim: number,
  ow: number,
  hideCore: boolean,
  lx: number,
  ly: number,
  cycleRad: number
) {
  const { weaponStyle, weaponBodyColor, energyColor, outlineColor } = config;
  const trimColor = config.weaponTrimColor ?? config.trimColor;
  const glowCol = dim > 0 ? mixHex(energyColor, '#414858', dim) : energyColor;
  const bodyDark = shadeColor(weaponBodyColor, -0.26);
  const bodyLight = shadeColor(weaponBodyColor, 0.34);
  const seamCol = shadeColor(weaponBodyColor, -0.4);
  const trimSeam = shadeColor(trimColor, -0.42);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (weaponStyle === 'star_rifle') {
    if (!hideCore && dim < 0.5) drawGlowBloom(ctx, 21, 0, 20, energyColor, 0.42);
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    // Ornate carved receiver
    ctx.fillStyle = makeLitGrad(ctx, 7, 0, 15, weaponBodyColor, lx, ly, 0.3, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4, -4.6, 23, 9.2, 3.8);
    ctx.fill();
    ctx.stroke();
    drawGunSlidePolish(ctx, -1, -3.5, 16, 1.9, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

    // Swept gold starlock guard fins on receiver sides
    [-1, 1].forEach((side) => {
      ctx.fillStyle = makeLitGrad(ctx, 13, side * 5.2, 6, trimColor, lx, ly, 0.36, -0.22);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.65;
      ctx.beginPath();
      ctx.moveTo(8, side * 4.2);
      ctx.quadraticCurveTo(14, side * 8.4, 20, side * 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Sleek celestial barrel + golden filigree bands
    ctx.fillStyle = bodyDark;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.85;
    drawRoundedRect(ctx, 18, -2.7, 17.5, 5.4, 2.0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = trimSeam;
    ctx.lineWidth = ow * 0.45;
    drawRoundedRect(ctx, 22, -3.6, 2.8, 7.2, 1.2);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 32.5, -4.1, 4.2, 8.2, 1.6);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      ctx.strokeStyle = trimSeam;
      ctx.lineWidth = ow * 0.48;
      drawStar(ctx, 9.5, 0, 4, 4.6, 2.0, cycleRad * 0.25);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      drawStar(ctx, 9.5, 0, 4, 2.1, 0.9, 0);
      ctx.fill();

      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.arc(36.2, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.68;
    drawRoundedRect(ctx, 5 - boltPull * 4.0, -6.3, 4.0, 2.8, 1.1);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'twin_blaster') {
    if (!hideCore && dim < 0.5) drawGlowBloom(ctx, 22, 0, 19, energyColor, 0.4);
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    // Wide dual-feed pulse receiver
    ctx.fillStyle = makeLitGrad(ctx, 6, 0, 14, weaponBodyColor, lx, ly, 0.3, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4, -5.6, 20.5, 11.2, 3.8);
    ctx.fill();
    ctx.stroke();
    drawGunSlidePolish(ctx, -1, -4.3, 14, 1.8, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

    // Parallel twin pulse barrels
    [-3.1, 3.1].forEach((by) => {
      ctx.fillStyle = bodyDark;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.78;
      drawRoundedRect(ctx, 15, by - 2.1, 18.5, 4.2, 1.7);
      ctx.fill();
      ctx.stroke();

      if (!hideCore) {
        ctx.fillStyle = glowCol;
        drawRoundedRect(ctx, 31.2, by - 1.3, 2.8, 2.6, 1.0);
        ctx.fill();
      }
    });

    // Brass stabilizer bridge clamp
    ctx.fillStyle = makeLitGrad(ctx, 24, 0, 7, trimColor, lx, ly, 0.35, -0.22);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.72;
    drawRoundedRect(ctx, 22.5, -5.8, 4.5, 11.6, 1.8);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      [-2.2, 2.2].forEach((cy) => {
        ctx.fillStyle = glowCol;
        drawRoundedRect(ctx, 4.5, cy - 1.1, 8.5, 2.2, 1.0);
        ctx.fill();
      });
    }

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.68;
    drawRoundedRect(ctx, 4 - boltPull * 4.0, -7.0, 4.0, 2.8, 1.1);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'revolver') {
    if (!hideCore && dim < 0.5) drawGlowBloom(ctx, 18, 0, 17, energyColor, 0.38);
    // Flared vintage pistol grip
    ctx.fillStyle = makeLitGrad(ctx, -4.5, 1.8, 6.5, trimColor, lx, ly, 0.28, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.quadraticCurveTo(-8.5, -4.2, -9.8, 1.6);
    ctx.quadraticCurveTo(-8.0, 5.2, -1.0, 3.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy revolver frame
    ctx.fillStyle = makeLitGrad(ctx, 7, 0, 11, weaponBodyColor, lx, ly, 0.3, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -1.5, -4.4, 17.5, 8.8, 3.0);
    ctx.fill();
    ctx.stroke();

    // Oversized 6-chamber glowing energy cylinder
    ctx.fillStyle = makeLitGrad(ctx, 8, 0, 6.5, trimColor, lx, ly, 0.36, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.78;
    drawRoundedRect(ctx, 3.5, -6.2, 9.2, 12.4, 3.2);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      [-3.4, 0, 3.4].forEach((ry) => {
        ctx.fillStyle = glowCol;
        ctx.strokeStyle = trimSeam;
        ctx.lineWidth = ow * 0.4;
        ctx.beginPath();
        ctx.arc(8.1, ry, 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    // Heavy ribbed underlug barrel + front blade sight
    ctx.fillStyle = makeLitGrad(ctx, 24, 0, 11, bodyDark, lx, ly, 0.25, -0.25);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.86;
    drawRoundedRect(ctx, 15, -3.2, 19.5, 6.4, 2.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    drawRoundedRect(ctx, 17, -2.0, 14, 1.4, 0.7);
    ctx.fill();

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.58;
    drawRoundedRect(ctx, 30.5, -4.2, 3.2, 8.4, 1.2);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.arc(34.5, 0, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Exposed hammer spur
    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.65;
    drawRoundedRect(ctx, -2.5 - boltPull * 3.0, -5.8, 3.5, 2.6, 1.0);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'smg') {
    if (!hideCore && dim < 0.5) drawGlowBloom(ctx, 19, 0, 17, energyColor, 0.36);
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    // Side-mounted curved SMG magazine
    ctx.fillStyle = makeLitGrad(ctx, 12, 7, 7, trimColor, lx, ly, 0.32, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.78;
    ctx.beginPath();
    ctx.moveTo(9, 4.0);
    ctx.quadraticCurveTo(11, 11.5, 16.5, 12.2);
    ctx.lineTo(18.5, 9.0);
    ctx.quadraticCurveTo(14.5, 7.8, 13.5, 4.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Compact tactical receiver
    ctx.fillStyle = makeLitGrad(ctx, 7, 0, 13, weaponBodyColor, lx, ly, 0.3, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -3.5, -4.6, 21.5, 9.2, 3.2);
    ctx.fill();
    ctx.stroke();
    drawGunSlidePolish(ctx, -1, -3.5, 15, 1.8, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

    // Perforated barrel shroud
    ctx.fillStyle = bodyDark;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.82;
    drawRoundedRect(ctx, 17, -3.2, 13.5, 6.4, 2.2);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      [19.5, 23.5, 27.5].forEach((vx) => {
        ctx.fillStyle = glowCol;
        drawRoundedRect(ctx, vx, -1.5, 2.2, 3.0, 0.9);
        ctx.fill();
      });
    }

    // Snappy compensator muzzle
    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.68;
    drawRoundedRect(ctx, 30, -3.8, 4.0, 7.6, 1.4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bodyLight;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.65;
    drawRoundedRect(ctx, 4 - boltPull * 3.8, -6.2, 4.0, 2.6, 1.1);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'frost_cannon') {
    if (!hideCore && dim < 0.5) drawGlowBloom(ctx, 22, 0, 19, energyColor, 0.4);
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    // Chilled cryo tank cylinder on receiver side
    ctx.fillStyle = makeLitGrad(ctx, 8, -6, 6, glowCol, lx, ly, 0.48, -0.2);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.72;
    drawRoundedRect(ctx, 2, -8.2, 11, 4.6, 2.2);
    ctx.fill();
    ctx.stroke();

    // Receiver body
    ctx.fillStyle = makeLitGrad(ctx, 7, 0, 14, weaponBodyColor, lx, ly, 0.3, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4, -4.8, 21, 9.6, 3.6);
    ctx.fill();
    ctx.stroke();
    drawGunSlidePolish(ctx, -1, -3.6, 14, 1.7, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

    // Ribbed radiator barrel fins
    ctx.fillStyle = bodyDark;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.82;
    drawRoundedRect(ctx, 16, -3.4, 17, 6.8, 2.4);
    ctx.fill();
    ctx.stroke();

    [19, 23, 27].forEach((rx) => {
      ctx.fillStyle = trimColor;
      ctx.strokeStyle = trimSeam;
      ctx.lineWidth = ow * 0.42;
      drawRoundedRect(ctx, rx, -4.8, 2.3, 9.6, 1.0);
      ctx.fill();
      ctx.stroke();
    });

    // Flared ice-crystal muzzle bell
    ctx.fillStyle = glowCol;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.72;
    ctx.beginPath();
    ctx.moveTo(31, -4.4);
    ctx.lineTo(36, -6.2);
    ctx.lineTo(36, 6.2);
    ctx.lineTo(31, 4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'tesla_gun') {
    if (!hideCore && dim < 0.5) drawGlowBloom(ctx, 24, 0, 20, energyColor, 0.44);
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    // Brass-framed arc receiver
    ctx.fillStyle = makeLitGrad(ctx, 6, 0, 13, weaponBodyColor, lx, ly, 0.28, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4, -4.8, 19.5, 9.6, 3.6);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      ctx.strokeStyle = seamCol;
      ctx.lineWidth = ow * 0.48;
      drawRoundedRect(ctx, 3, -2.5, 9.5, 5.0, 2.0);
      ctx.fill();
      ctx.stroke();
    }

    // Central conductor rod
    ctx.fillStyle = bodyDark;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.78;
    drawRoundedRect(ctx, 14.5, -2.2, 18.5, 4.4, 1.8);
    ctx.fill();
    ctx.stroke();

    // 3 copper/gold induction coils
    [18, 23.5, 29].forEach((cx, idx) => {
      const w = 3.2 - idx * 0.25;
      const h = 11.4 - idx * 1.4;
      ctx.fillStyle = makeLitGrad(ctx, cx, 0, 6, trimColor, lx, ly, 0.36, -0.22);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.65;
      drawRoundedRect(ctx, cx - w / 2, -h / 2, w, h, 1.4);
      ctx.fill();
      ctx.stroke();
    });

    // Twin sparking emitter prongs at muzzle
    [-3.2, 3.2].forEach((py) => {
      ctx.fillStyle = trimColor;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.62;
      drawRoundedRect(ctx, 31.5, py - 1.3, 5.0, 2.6, 1.1);
      ctx.fill();
      ctx.stroke();
    });

    if (!hideCore) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(34.5, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'gatling') {
    if (!hideCore && dim < 0.5) drawGlowBloom(ctx, 25, 0, 20, energyColor, 0.36);
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    // Heavy drum magazine
    ctx.fillStyle = makeLitGrad(ctx, 6, 4.5, 9, trimColor, lx, ly, 0.3, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.85;
    ctx.beginPath();
    ctx.arc(6.5, 6.2, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Drum inner cap ring
    ctx.strokeStyle = trimSeam;
    ctx.lineWidth = ow * 0.45;
    ctx.beginPath();
    ctx.arc(6.5, 6.2, 3.2, 0, Math.PI * 2);
    ctx.stroke();

    // Receiver body
    ctx.fillStyle = makeLitGrad(ctx, 5, 0, 14, weaponBodyColor, lx, ly, 0.28, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4.5, -5.6, 20.5, 11.2, 3.6);
    ctx.fill();
    ctx.stroke();
    drawGunSlidePolish(ctx, -1.5, -4.2, 13.5, 1.8, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

    // Triple rotary barrels oscillating dynamically
    const spinShift = Math.sin(cycleRad * 2 + boltPull * 3) * 1.4;
    [-3.6, 0, 3.6].forEach((by, idx) => {
      const yPos = by + (idx === 1 ? spinShift * 0.5 : -spinShift * 0.35);
      ctx.fillStyle = idx === 1 ? bodyLight : bodyDark;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.72;
      drawRoundedRect(ctx, 15, yPos - 1.7, 21.5, 3.4, 1.4);
      ctx.fill();
      ctx.stroke();
    });

    // Rotary clamp collar + muzzle glow
    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.76;
    drawRoundedRect(ctx, 22, -5.8, 4.2, 11.6, 1.6);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 32, -5.4, 3.8, 10.8, 1.5);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.arc(36.5, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'sniper') {
    if (!hideCore && dim < 0.5) drawGlowBloom(ctx, 26, 0, 18, energyColor, 0.36);
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    // Long precision receiver
    ctx.fillStyle = makeLitGrad(ctx, 6, 0, 14, weaponBodyColor, lx, ly, 0.28, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4.5, -4.4, 21.5, 8.8, 3.2);
    ctx.fill();
    ctx.stroke();
    drawGunSlidePolish(ctx, -1.5, -3.3, 14, 1.6, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

    // Extended sleek barrel
    ctx.fillStyle = bodyDark;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.84;
    drawRoundedRect(ctx, 16, -2.5, 24.0, 5.0, 2.0);
    ctx.fill();
    ctx.stroke();

    // Muzzle brake
    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.72;
    drawRoundedRect(ctx, 35.0, -4.1, 5.2, 8.2, 1.8);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      drawRoundedRect(ctx, 18, -1.1, 15.5, 2.2, 1.0);
      ctx.fill();
    }
    drawWeaponModOverlay(ctx, config.weaponMod === 'none' ? 'scope' : config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'shotgun') {
    if (!hideCore && dim < 0.5) drawGlowBloom(ctx, 24, 0, 18, energyColor, 0.36);
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    // Chunky scatter receiver
    ctx.fillStyle = makeLitGrad(ctx, 6, 0, 14, weaponBodyColor, lx, ly, 0.28, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4.5, -5.2, 17.5, 10.4, 3.6);
    ctx.fill();
    ctx.stroke();
    drawGunSlidePolish(ctx, -1.5, -3.9, 11.5, 1.8, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

    // Twin wide flared barrels
    [-3.1, 3.1].forEach((by) => {
      ctx.fillStyle = bodyDark;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.8;
      drawRoundedRect(ctx, 11, by - 2.3, 18, 4.6, 1.6);
      ctx.fill();
      ctx.stroke();
    });

    // Flared brass muzzle funnel
    ctx.fillStyle = makeLitGrad(ctx, 30, 0, 8, trimColor, lx, ly, 0.35, -0.22);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.85;
    ctx.beginPath();
    ctx.moveTo(27, -6.0);
    ctx.lineTo(35.2, -8.0);
    ctx.lineTo(35.2, 8.0);
    ctx.lineTo(27, 6.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      drawRoundedRect(ctx, 31.2, -5.2, 3.4, 10.4, 1.4);
      ctx.fill();
    }
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'phoenix') {
    if (!hideCore && dim < 0.5) {
      drawGlowBloom(ctx, 21, 0, 21, energyColor, 0.44);
    }
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    ctx.fillStyle = makeLitGrad(ctx, 5, 0, 13, weaponBodyColor, lx, ly, 0.28, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4.5, -4.5, 20.5, 9.0, 3.8);
    ctx.fill();
    ctx.stroke();
    drawGunSlidePolish(ctx, -1, -3.4, 13, 1.7, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

    [-1, 1].forEach((side) => {
      ctx.fillStyle = makeLitGrad(ctx, 18, side * 6, 9, trimColor, lx, ly, 0.36, -0.22);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.76;
      ctx.beginPath();
      ctx.moveTo(10, side * 3.8);
      ctx.quadraticCurveTo(16, side * 12.2, 4, side * 11.8);
      ctx.quadraticCurveTo(11, side * 7.8, 6, side * 4.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = makeLitGrad(ctx, 25, 0, 11, trimColor, lx, ly, 0.36, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    ctx.beginPath();
    ctx.moveTo(14.5, -5.0);
    ctx.quadraticCurveTo(26, -6.8, 36.5, 0);
    ctx.quadraticCurveTo(26, 6.8, 14.5, 5.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      ctx.strokeStyle = trimSeam;
      ctx.lineWidth = ow * 0.48;
      ctx.beginPath();
      ctx.arc(16.5, 0, 3.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(15.6, -1.0, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = bodyLight;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.65;
    drawRoundedRect(ctx, 3.5 - boltPull * 4.2, -6.3, 4.2, 2.8, 1.1);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'prism') {
    if (!hideCore && dim < 0.5) {
      drawGlowBloom(ctx, 23, 0, 22, energyColor, 0.45);
    }
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    // Sculpted prism carbine receiver
    ctx.fillStyle = makeLitGrad(ctx, 4, 0, 12, weaponBodyColor, lx, ly, 0.3, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4.5, -4.5, 19.5, 9.0, 3.8);
    ctx.fill();
    ctx.stroke();
    drawGunSlidePolish(ctx, -1, -3.4, 12, 1.7, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

    // Armored accelerator shrouds framing spinning core + forward barrel rails
    [-1, 1].forEach((side) => {
      ctx.fillStyle = makeLitGrad(ctx, 22, side * 5.5, 10, trimColor, lx, ly, 0.38, -0.22);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.78;
      ctx.beginPath();
      ctx.moveTo(12, side * 4.5);
      ctx.lineTo(29, side * 7.2);
      ctx.lineTo(35.5, side * 3.6);
      ctx.lineTo(26, side * 4.4);
      ctx.lineTo(13, side * 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Precision inner barrel + glowing muzzle aperture
    ctx.fillStyle = bodyDark;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.72;
    drawRoundedRect(ctx, 27, -2.2, 8.8, 4.4, 1.5);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      const spin = cycleRad * 0.25;
      ctx.save();
      ctx.translate(22.5, 0);
      ctx.rotate(spin);
      ctx.fillStyle = glowCol;
      ctx.strokeStyle = trimSeam;
      ctx.lineWidth = ow * 0.52;
      drawStar(ctx, 0, 0, 4, 5.8, 2.8, 0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      drawStar(ctx, 0, 0, 4, 3.0, 1.2, Math.PI / 4);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.68;
    drawRoundedRect(ctx, 5 - boltPull * 4.0, -6.3, 4.0, 2.8, 1.1);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'dragon') {
    if (!hideCore && dim < 0.5) {
      drawGlowBloom(ctx, 22, 0, 18, energyColor, 0.38);
    }
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    ctx.fillStyle = makeLitGrad(ctx, 5, 0, 12, weaponBodyColor, lx, ly, 0.26, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4.5, -4.4, 18.5, 8.8, 3.8);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      drawRoundedRect(ctx, 6.0, -2.8, 8.2, 5.6, 2.2);
      ctx.fill();
      ctx.strokeStyle = seamCol;
      ctx.lineWidth = ow * 0.48;
      ctx.stroke();
    }

    ctx.fillStyle = makeLitGrad(ctx, 25, 0, 12, trimColor, lx, ly, 0.32, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    ctx.beginPath();
    ctx.moveTo(14.5, -5.4);
    ctx.lineTo(20, -9.2);
    ctx.lineTo(22.5, -5.2);
    ctx.lineTo(35.0, -6.2);
    ctx.lineTo(32.5, 0);
    ctx.lineTo(35.0, 6.2);
    ctx.lineTo(22.5, 5.2);
    ctx.lineTo(20, 9.2);
    ctx.lineTo(14.5, 5.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    [-3.1, 3.1].forEach((ey) => {
      ctx.fillStyle = glowCol;
      ctx.strokeStyle = trimSeam;
      ctx.lineWidth = ow * 0.42;
      ctx.beginPath();
      ctx.ellipse(23.5, ey, 2.1, 1.35, ey < 0 ? 0.3 : -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = glowCol;
    ctx.beginPath();
    ctx.arc(32, 0, 3.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = bodyLight;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.65;
    drawRoundedRect(ctx, 3.5 - boltPull * 4.2, -6.3, 4.2, 2.8, 1.1);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'crystal') {
    if (!hideCore && dim < 0.5) {
      drawGlowBloom(ctx, 20, 0, 19, energyColor, 0.42);
    }
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    ctx.fillStyle = makeLitGrad(ctx, 8, 0, 16, weaponBodyColor, lx, ly, 0.28, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4.5, -4.2, 24.5, 8.4, 3.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = trimColor;
    drawRoundedRect(ctx, 8, -5.4, 11.5, 10.8, 3);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.moveTo(9.5, 0);
      ctx.lineTo(13.8, -4.0);
      ctx.lineTo(18.2, 0);
      ctx.lineTo(13.8, 4.0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = trimSeam;
      ctx.lineWidth = ow * 0.48;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.moveTo(11.0, 0);
      ctx.lineTo(13.8, -2.1);
      ctx.lineTo(15.8, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.86;
    drawRoundedRect(ctx, 19.5, -3.1, 11.5, 6.2, 2.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = glowCol;
    ctx.beginPath();
    ctx.moveTo(28.5, -5.8);
    ctx.lineTo(36.2, -2.6);
    ctx.lineTo(36.2, 2.6);
    ctx.lineTo(28.5, 5.8);
    ctx.lineTo(31, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bodyLight;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.65;
    drawRoundedRect(ctx, 3.5 - boltPull * 4.2, -6.1, 4.2, 2.7, 1.1);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'alchemist') {
    if (!hideCore && dim < 0.5) {
      drawGlowBloom(ctx, 16, 0, 17, energyColor, 0.38);
    }
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    ctx.fillStyle = bodyDark;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4, -4.4, 13.5, 8.8, 3.6);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = makeLitGrad(ctx, 13, 0, 8, glowCol, lx, ly, 0.45, -0.22);
      drawRoundedRect(ctx, 6.5, -7.2, 13.5, 14.4, 5.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      drawRoundedRect(ctx, 8.8, -5.0, 8, 2.8, 1.3);
      ctx.fill();
    } else {
      ctx.fillStyle = bodyDark;
      drawRoundedRect(ctx, 7.5, -6, 11.5, 12, 4.5);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = trimSeam;
    ctx.lineWidth = ow * 0.48;
    drawRoundedRect(ctx, 9, -7.5, 2.8, 15.0, 1.2);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 15.5, -7.5, 2.8, 15.0, 1.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = weaponBodyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.86;
    ctx.beginPath();
    ctx.moveTo(19, -4.5);
    ctx.lineTo(33.5, -6.8);
    ctx.lineTo(33.5, 6.8);
    ctx.lineTo(19, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = glowCol;
    drawRoundedRect(ctx, 29.5, -4.8, 4.0, 9.6, 1.8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.65;
    drawRoundedRect(ctx, 2.5 - boltPull * 3.8, -6.3, 4.2, 2.8, 1.1);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  if (weaponStyle === 'railgun') {
    if (!hideCore && dim < 0.5) {
      drawGlowBloom(ctx, 23, 0, 18, energyColor, 0.38);
    }
    drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

    ctx.fillStyle = makeLitGrad(ctx, 4, 0, 12, weaponBodyColor, lx, ly, 0.28, -0.22);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    drawRoundedRect(ctx, -4.5, -5.0, 18.0, 10.0, 3.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = trimColor;
    ctx.beginPath();
    ctx.arc(3.5, -5.0, 4.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bodyLight;
    drawRoundedRect(ctx, 12.5, -5.5, 24, 3.5, 1.5);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 12.5, 2.0, 24, 3.5, 1.5);
    ctx.fill();
    ctx.stroke();

    if (!hideCore) {
      ctx.fillStyle = glowCol;
      drawRoundedRect(ctx, 11.5, -2.1, 23, 4.2, 1.5);
      ctx.fill();
      ctx.fillStyle = trimColor;
      [16, 22.5, 29].forEach((rx) => {
        drawRoundedRect(ctx, rx, -5.8, 2.5, 11.6, 1.0);
        ctx.fill();
        ctx.strokeStyle = trimSeam;
        ctx.lineWidth = ow * 0.42;
        ctx.stroke();
      });
    }

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.72;
    drawRoundedRect(ctx, 6 - boltPull * 4.8, -6.6, 4.2, 2.9, 1.1);
    ctx.fill();
    ctx.stroke();
    drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
    ctx.restore();
    return;
  }

  // Sleek Plasma Blaster
  if (!hideCore && dim < 0.5) {
    drawGlowBloom(ctx, 14, 0, 16, energyColor, 0.36);
  }
  drawGunGripTail(ctx, trimColor, bodyDark, outlineColor, ow, lx, ly);

  ctx.fillStyle = makeLitGrad(ctx, 10, 0, 17, weaponBodyColor, lx, ly, 0.28, -0.22);
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow * 0.88;
  drawRoundedRect(ctx, -4, -4.8, 29.5, 9.6, 4.0);
  ctx.fill();
  ctx.stroke();

  drawGunSlidePolish(ctx, -0.5, -3.5, 20.5, 2.4, seamCol, ow, cycleRad, hideCore ? undefined : glowCol);

  ctx.fillStyle = trimColor;
  ctx.strokeStyle = trimSeam;
  ctx.lineWidth = ow * 0.48;
  drawRoundedRect(ctx, 16, -6.1, 4.6, 12.2, 2.0);
  ctx.fill();
  ctx.stroke();

  if (!hideCore) {
    ctx.fillStyle = glowCol;
    drawRoundedRect(ctx, 4.5, -2.7, 10.0, 5.4, 2.4);
    ctx.fill();
    ctx.strokeStyle = seamCol;
    ctx.lineWidth = ow * 0.48;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    drawRoundedRect(ctx, 6.2, -1.6, 6.6, 1.6, 0.8);
    ctx.fill();
  } else {
    ctx.fillStyle = bodyDark;
    drawRoundedRect(ctx, 4.5, -2.7, 10.0, 5.4, 2.0);
    ctx.fill();
  }

  ctx.fillStyle = bodyDark;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow * 0.88;
  drawRoundedRect(ctx, 24.5, -4.4, 8.5, 8.8, 2.8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = glowCol;
  drawRoundedRect(ctx, 30.2, -2.8, 3.0, 5.6, 1.3);
  ctx.fill();

  ctx.fillStyle = trimColor;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow * 0.72;
  drawRoundedRect(ctx, 8 - boltPull * 4.5, -6.6, 4.2, 3.0, 1.2);
  ctx.fill();
  ctx.stroke();
  drawWeaponModOverlay(ctx, config.weaponMod, trimColor, energyColor, outlineColor, ow, lx, ly, dim, cycleRad);
  ctx.restore();
}

/** Resolve active shot style cleanly from config or gun shape */
function resolveShotStyle(config: CharacterConfig): NonNullable<CharacterConfig['shotStyle']> {
  if (config.shotStyle) return config.shotStyle;
  switch (config.weaponStyle) {
    case 'star_rifle':
    case 'prism':
      return 'star_nova';
    case 'dragon':
    case 'phoenix':
      return 'flame_wave';
    case 'alchemist':
    case 'frost_cannon':
      return 'bubble_orb';
    case 'railgun':
    case 'sniper':
      return 'piercing_beam';
    case 'shotgun':
    case 'gatling':
      return 'triple_fan';
    case 'twin_blaster':
      return 'twin_parallel';
    case 'revolver':
      return 'crescent_slash';
    case 'smg':
      return 'shuriken_spin';
    case 'tesla_gun':
      return 'homing_spark';
    default:
      return 'single_bolt';
  }
}

/** 10 unique cartoon muzzle FX tuned to each weapon's ShotStyle */
function drawMuzzleFX(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  mx: number,
  my: number,
  gunRot: number,
  mf: number,
  ow: number
) {
  const { energyColor, outlineColor } = config;
  const shot = resolveShotStyle(config);

  ctx.save();
  ctx.translate(mx + 3.5, my);
  ctx.rotate(gunRot);

  drawGlowBloom(ctx, 4, 0, 32 * mf, energyColor, 0.75);

  if (shot === 'triple_fan') {
    [-0.36, 0, 0.36].forEach((ang, i) => {
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = i === 1 ? '#FFFFFF' : energyColor;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.52;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(15 * mf, -3.4 * mf);
      ctx.lineTo(19 * mf, 0);
      ctx.lineTo(15 * mf, 3.4 * mf);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  } else if (shot === 'twin_parallel') {
    [-3.8, 3.8].forEach((oy) => {
      ctx.fillStyle = energyColor;
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.55;
      drawStar(ctx, 3, oy, 4, 11 * mf, 3.6 * mf, 0.25);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      drawStar(ctx, 3, oy, 4, 5.5 * mf, 2.0 * mf, 0);
      ctx.fill();
    });
  } else if (shot === 'star_nova') {
    ctx.fillStyle = energyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.6;
    drawStar(ctx, 4, 0, 8, 17.5 * mf, 5.5 * mf, 0.15);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    drawStar(ctx, 3, 0, 4, 11.5 * mf, 3.0 * mf, 0);
    ctx.fill();

    [
      { x: 15 * mf, y: -8.5 * mf, r: 3.0 * mf },
      { x: 18 * mf, y: 6.5 * mf, r: 2.5 * mf },
    ].forEach((sp) => {
      ctx.fillStyle = '#FFFFFF';
      drawStar(ctx, sp.x, sp.y, 4, sp.r, sp.r * 0.35, 0.4);
      ctx.fill();
    });
  } else if (shot === 'flame_wave') {
    ctx.fillStyle = energyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.62;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(9 * mf, -12 * mf, 22 * mf, -5 * mf);
    ctx.quadraticCurveTo(16 * mf, 0, 26 * mf, 0);
    ctx.quadraticCurveTo(16 * mf, 0, 22 * mf, 5 * mf);
    ctx.quadraticCurveTo(9 * mf, 12 * mf, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath();
    ctx.ellipse(7.5 * mf, 0, 7 * mf, 3.4 * mf, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (shot === 'piercing_beam') {
    ctx.strokeStyle = energyColor;
    ctx.lineWidth = 2.4 * mf;
    ctx.beginPath();
    ctx.ellipse(7 * mf, 0, 3.5 * mf, 12 * mf, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = energyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.55;
    ctx.beginPath();
    ctx.moveTo(0, -4 * mf);
    ctx.lineTo(30 * mf, 0);
    ctx.lineTo(0, 4 * mf);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(1, -1.8 * mf);
    ctx.lineTo(24 * mf, 0);
    ctx.lineTo(1, 1.8 * mf);
    ctx.closePath();
    ctx.fill();
  } else if (shot === 'bubble_orb') {
    ctx.fillStyle = energyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.6;
    drawStar(ctx, 3, 0, 6, 13 * mf, 5 * mf, 0);
    ctx.fill();
    ctx.stroke();

    [
      { x: 10 * mf, y: -7.5 * mf, r: 3.6 * mf },
      { x: 16 * mf, y: 4.5 * mf, r: 3.0 * mf },
      { x: 20 * mf, y: -2.0 * mf, r: 2.2 * mf },
    ].forEach((b) => {
      ctx.fillStyle = energyColor;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (shot === 'crescent_slash') {
    ctx.fillStyle = energyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.6;
    ctx.beginPath();
    ctx.arc(5 * mf, 0, 14 * mf, -1.15, 1.15);
    ctx.quadraticCurveTo(10 * mf, 0, 5 * mf + Math.cos(-1.15) * 14 * mf, Math.sin(-1.15) * 14 * mf);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2 * mf;
    ctx.beginPath();
    ctx.arc(5 * mf, 0, 11.5 * mf, -0.85, 0.85);
    ctx.stroke();
  } else if (shot === 'shuriken_spin') {
    ctx.fillStyle = energyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.62;
    drawStar(ctx, 11 * mf, 0, 4, 11.5 * mf, 3.8 * mf, (1 - mf) * 2.4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(11 * mf, 0, 3.0 * mf, 0, Math.PI * 2);
    ctx.fill();
  } else if (shot === 'homing_spark') {
    [-1, 1].forEach((side) => {
      ctx.strokeStyle = energyColor;
      ctx.lineWidth = 2.4 * mf;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(9 * mf, side * 9 * mf, 19 * mf, side * 2.5 * mf);
      ctx.stroke();
    });
    ctx.fillStyle = '#FFFFFF';
    drawStar(ctx, 18 * mf, 0, 4, 6.2 * mf, 2.0 * mf, 0);
    ctx.fill();
  } else {
    // single_bolt
    ctx.strokeStyle = energyColor;
    ctx.lineWidth = 2.0 * mf;
    ctx.beginPath();
    ctx.ellipse(9 * mf, 0, 4 * mf, 12 * mf, 0, -1.2, 1.2);
    ctx.stroke();

    ctx.fillStyle = energyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.65;
    drawStar(ctx, 3.5, 0, 6, 16.5 * mf, 6.2 * mf, 0.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    drawStar(ctx, 2.5, 0, 5, 9.0 * mf, 3.6 * mf, 0.5);
    ctx.fill();
  }

  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(-16, 11 + (1 - mf) * 12, 2.8, 1.5, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws luminous, ultra-delicate jewel eyes with eyelid curl, inner-glow iris,
 * rosy blush, tiny expressive mouth, and dynamic muzzle-flash eye gleam!
 */
function drawCartoonFacePeek(
  ctx: CanvasRenderingContext2D,
  expression: ExpressionMode,
  eyeColor: string,
  outline: string,
  ow: number,
  frontX = 11.4,
  muzzleFlash = 0,
  eyeOpen = 1
) {
  ctx.save();
  // Subtle forehead cast shadow under hair bangs / hat brim
  ctx.fillStyle = 'rgba(42, 24, 58, 0.12)';
  ctx.beginPath();
  ctx.ellipse(frontX - 1.5, 0, 5.2, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm rosy peach cheek blush + tiny glossy blush highlight dots
  ctx.fillStyle = 'rgba(255, 102, 134, 0.48)';
  ctx.beginPath();
  ctx.ellipse(frontX - 1.3, -8.6, 2.2, 3.4, 0.2, 0, Math.PI * 2);
  ctx.ellipse(frontX - 1.3, 8.6, 2.2, 3.4, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(frontX - 0.6, -8.0, 0.65, 0, Math.PI * 2);
  ctx.arc(frontX - 0.6, 8.0, 0.65, 0, Math.PI * 2);
  ctx.fill();

  // Delicate cartoon button nose with micro-gloss catchlight
  ctx.fillStyle = 'rgba(240, 115, 95, 0.45)';
  ctx.beginPath();
  ctx.arc(frontX + 1.9, 0, 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.beginPath();
  ctx.arc(frontX + 2.15, -0.25, 0.35, 0, Math.PI * 2);
  ctx.fill();

  // Delicate expressive mouth
  if (expression !== 'dead') {
    ctx.strokeStyle = shadeColor(outline, 0.22);
    ctx.lineWidth = ow * 0.72;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (expression === 'blink') {
      ctx.arc(frontX + 1.2, 0, 1.8, -0.65, 0.65);
    } else if (expression === 'wince') {
      ctx.moveTo(frontX + 0.8, -1.6);
      ctx.quadraticCurveTo(frontX + 1.8, -0.5, frontX + 1.1, 0.3);
      ctx.quadraticCurveTo(frontX + 0.4, 1.1, frontX + 1.6, 1.6);
    } else if (expression === 'focused') {
      ctx.moveTo(frontX + 1.1, -1.2);
      ctx.lineTo(frontX + 1.8, 1.2);
    } else {
      ctx.arc(frontX + 1.4, 0, 1.6, -0.55, 0.55);
    }
    ctx.stroke();
  }

  // Delicate expressive eyebrows
  [-4.8, 4.8].forEach((ey) => {
    const bx = frontX - 0.8;
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow * 0.72;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (expression === 'focused') {
      ctx.moveTo(bx - 1.2, ey - (ey < 0 ? -1.8 : 1.8));
      ctx.lineTo(bx + 1.8, ey + (ey < 0 ? -0.7 : 0.7));
    } else if (expression === 'wince') {
      ctx.moveTo(bx - 0.8, ey + (ey < 0 ? -1.2 : 1.2));
      ctx.lineTo(bx + 1.6, ey - (ey < 0 ? -1.0 : 1.0));
    } else if (expression === 'dead') {
      ctx.moveTo(bx - 1.0, ey - (ey < 0 ? -1.0 : 1.0));
      ctx.lineTo(bx + 1.2, ey + (ey < 0 ? -1.4 : 1.4));
    } else {
      ctx.arc(bx, ey, 3.8, ey < 0 ? -1.2 : 0.3, ey < 0 ? -0.3 : 1.2);
    }
    ctx.stroke();
  });

  [-4.8, 4.8].forEach((ey) => {
    const ex = frontX + 0.45;
    if (expression === 'blink' || eyeOpen < 0.2) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow * 0.88;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex - 0.5, ey, 2.6, -0.95, 0.95);
      ctx.stroke();
      return;
    }

    if (expression === 'wince') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow * 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (ey < 0) {
        ctx.moveTo(ex - 1.8, ey - 2.1);
        ctx.lineTo(ex + 1.9, ey);
        ctx.lineTo(ex - 1.8, ey + 2.0);
      } else {
        ctx.moveTo(ex - 1.8, ey - 2.0);
        ctx.lineTo(ex + 1.9, ey);
        ctx.lineTo(ex - 1.8, ey + 2.1);
      }
      ctx.stroke();
      return;
    }

    if (expression === 'dead') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow * 0.85;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 2.1, ey - 2.1);
      ctx.lineTo(ex + 2.1, ey + 2.1);
      ctx.moveTo(ex + 2.1, ey - 2.1);
      ctx.lineTo(ex - 2.1, ey + 2.1);
      ctx.stroke();
      return;
    }

    ctx.save();
    // Smooth eyelid closing squish along forward X-axis during soft blink
    if (eyeOpen < 0.99) {
      ctx.translate(ex, ey);
      ctx.scale(Math.max(0.25, eyeOpen), 1);
      ctx.translate(-ex, -ey);
    }

    // Lush Almond Sclera
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = shadeColor(outline, 0.15);
    ctx.lineWidth = ow * 0.52;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 3.05, 3.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Jewel-like multi-stop iris
    const irisGrad = ctx.createLinearGradient(ex - 0.6, ey, ex + 2.8, ey);
    irisGrad.addColorStop(0, shadeColor(eyeColor, -0.38));
    irisGrad.addColorStop(0.55, eyeColor);
    irisGrad.addColorStop(1, shadeColor(eyeColor, 0.52));
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ex + 0.72, ey, 2.25, 0, Math.PI * 2);
    ctx.fill();

    // Lower iris crescent shimmer
    ctx.fillStyle = shadeColor(eyeColor, 0.72);
    ctx.beginPath();
    ctx.arc(ex + 1.5, ey, 1.3, -0.95, 0.95);
    ctx.fill();

    // Crisp dark pupil
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(ex + 0.95, ey, 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Dual sparkling anime catchlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + 0.28, ey - 1.05, 1.05 + muzzleFlash * 0.32, 0, Math.PI * 2);
    ctx.arc(ex + 1.45, ey + 0.85, 0.54, 0, Math.PI * 2);
    ctx.fill();

    // Lower lash delicate touch
    ctx.strokeStyle = shadeColor(outline, 0.35);
    ctx.lineWidth = ow * 0.48;
    ctx.beginPath();
    ctx.arc(ex, ey, 3.25, 0.35, 0.95);
    ctx.stroke();

    // Sweeping upper lash line with subtle curled outer wing
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow * 0.86;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ex, ey, 3.3, -1.0, 1.0);
    ctx.stroke();

    const lashSide = ey < 0 ? -1 : 1;
    ctx.lineWidth = ow * 0.62;
    ctx.beginPath();
    ctx.moveTo(ex + 0.2, ey + lashSide * 3.2);
    ctx.quadraticCurveTo(ex + 1.3, ey + lashSide * 4.5, ex + 0.3, ey + lashSide * 5.0);
    ctx.stroke();

    if (expression === 'focused') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow * 0.82;
      ctx.beginPath();
      if (ey < 0) {
        ctx.moveTo(ex - 2.1, ey - 3.8);
        ctx.lineTo(ex + 2.0, ey - 1.4);
      } else {
        ctx.moveTo(ex - 2.1, ey + 3.8);
        ctx.lineTo(ex + 2.0, ey + 1.4);
      }
      ctx.stroke();
    }
    ctx.restore();
  });
  ctx.restore();
}

/** Cute floating companion spirit familiar hovering beside the hero */
function drawCompanionSpirit(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  pose: PoseState,
  state: AnimationState,
  cycleRad: number,
  worldAngleRad: number,
  ow: number
) {
  const { energyColor, trimColor, outlineColor } = config;
  const bob = Math.sin(cycleRad) * 2.25;
  const reactX = state === 'shoot' ? pose.muzzleFlash * 4.5 : state === 'hit' ? -4.5 : 0;
  const cx = -15.5 + reactX;
  const cy = -22.5 + bob;
  const { lx, ly } = getLocalLight(worldAngleRad);
  const dimmed = state === 'death';

  ctx.save();
  ctx.translate(cx, cy);

  // Soft floor shadow beneath companion
  if (config.showShadow) {
    ctx.fillStyle = 'rgba(20, 20, 38, 0.16)';
    ctx.beginPath();
    ctx.ellipse(2.5, 4.5, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!dimmed) {
    drawGlowBloom(ctx, 0, 0, 14, energyColor, 0.48);
  }

  // Tiny fluttering fairy/spirit wings
  const wingFlap = Math.sin(cycleRad * 2) * 0.25;
  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.translate(-3.5, side * 4.2);
    ctx.rotate(side * (-0.35 + wingFlap));
    ctx.fillStyle = dimmed ? '#8A94A8' : 'rgba(255,255,255,0.88)';
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.62;
    ctx.beginPath();
    ctx.ellipse(-2.5, side * 2.2, 4.6, 2.4, side * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Spirit body sphere
  const spiritBase = dimmed ? '#747F94' : mixHex('#FFFFFF', energyColor, 0.48);
  ctx.fillStyle = makeLitGrad(ctx, 0, 0, 6.5, spiritBase, lx, ly, 0.45, -0.2);
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow * 0.78;
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tiny gold halo/horn gem on top
  ctx.fillStyle = dimmed ? '#555E70' : trimColor;
  drawStar(ctx, -1, 0, 4, 2.8, 1.1, cycleRad * 0.25);
  ctx.fill();

  // Cute reactive spirit eyes peeking forward
  [-2.1, 2.1].forEach((ey) => {
    if (dimmed || pose.expression === 'wince') {
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(2.4, ey - 0.9);
      ctx.lineTo(4.0, ey + 0.9);
      ctx.moveTo(4.0, ey - 0.9);
      ctx.lineTo(2.4, ey + 0.9);
      ctx.stroke();
    } else if (pose.expression === 'blink') {
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(3.0, ey, 1.1, -0.8, 0.8);
      ctx.stroke();
    } else {
      ctx.fillStyle = outlineColor;
      ctx.beginPath();
      ctx.arc(3.3, ey, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(3.0, ey - 0.4, 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // React sparkle when shooting
  if (state === 'shoot' && pose.muzzleFlash > 0.3) {
    ctx.fillStyle = '#FFFFFF';
    drawStar(ctx, 7.5, -4, 4, 3.2, 1.1, 0);
    ctx.fill();
  }

  ctx.restore();
}

/** Draws the head with fixed world-space 3D key light, rim light, and new styles */
function drawHead(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  pose: PoseState,
  worldAngleRad: number,
  ow: number
) {
  const { headStyle, headColor, skinColor, visorColor, trimColor, energyColor, outlineColor } = config;
  const hitWhite = pose.hitFlash;

  ctx.save();
  ctx.translate(pose.headBobX, 0);
  ctx.rotate(pose.headRot);
  ctx.scale(pose.headScale, pose.headScale);

  const { lx, ly } = getLocalLight(worldAngleRad + pose.headRot);
  const lightAng = Math.atan2(ly, lx);

  if (headStyle === 'valkyrie') {
    // Celestial billowing plume
    const pw = pose.capeWave * 2.2;
    const plumeGrad = ctx.createLinearGradient(0, 0, -28, pw);
    plumeGrad.addColorStop(0, shadeColor(visorColor, 0.38));
    plumeGrad.addColorStop(1, shadeColor(energyColor, -0.15));
    ctx.fillStyle = plumeGrad;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.85;
    ctx.beginPath();
    ctx.moveTo(-2, -3.2);
    ctx.quadraticCurveTo(-15, -9.5 + pw * 0.55, -28, -2 + pw);
    ctx.quadraticCurveTo(-21, 3.5 + pw * 0.8, -24.5, 6.8 + pw);
    ctx.quadraticCurveTo(-12, 7 + pw * 0.4, -2, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Swept golden Valkyrie ear-wings with pearl pin
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(1.5, side * 13.4);
      ctx.rotate(side * (0.28 + pose.earFlutter * 0.65));
      ctx.fillStyle = makeLitGrad(ctx, -3, side * 4, 10, '#FFFFFF', lx, ly, 0.35, -0.2);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.84;
      ctx.beginPath();
      ctx.moveTo(4.5, -side * 1.5);
      ctx.quadraticCurveTo(-2, side * 12, -13, side * 12.5);
      ctx.quadraticCurveTo(-7, side * 4.5, -10.5, side * 2.2);
      ctx.quadraticCurveTo(-5, side * 0.8, -3.5, -side * 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tinted feather vane lines
      ctx.strokeStyle = shadeColor('#DCE7F7', -0.25);
      ctx.lineWidth = ow * 0.42;
      ctx.beginPath();
      ctx.moveTo(-1, side * 3.5);
      ctx.quadraticCurveTo(-5, side * 7.5, -10.5, side * 10.5);
      ctx.stroke();

      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.ellipse(0, side * 2.8, 3.8, 1.8, side * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Head base
    ctx.fillStyle = makeLitGrad(ctx, 2.2, 0, 15, skinColor, lx, ly, 0.24, -0.18);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.ellipse(2.2, 0, 15.0, 14.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCartoonFacePeek(ctx, pose.expression, visorColor, outlineColor, ow, 11.4, pose.muzzleFlash, pose.eyeOpen);

    // Silky hair with scalloped curtain bangs & tinted inner strand lines
    ctx.fillStyle = hitWhite > 0.5 ? '#FFFFFF' : makeLitGrad(ctx, -1, 0, 15, headColor, lx, ly, 0.35, -0.24);
    ctx.beginPath();
    ctx.arc(0.2, 0, 14.8, Math.PI * 0.42, Math.PI * 1.58);
    ctx.quadraticCurveTo(8, -9.2, 11.5, -5.2);
    ctx.quadraticCurveTo(8.5, -1.8, 6.2, 0);
    ctx.quadraticCurveTo(8.5, 1.8, 11.5, 5.2);
    ctx.quadraticCurveTo(8, 9.2, Math.cos(Math.PI * 0.42) * 14.8 + 0.2, Math.sin(Math.PI * 0.42) * 14.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tinted inner hair lock curves
    ctx.strokeStyle = shadeColor(headColor, -0.32);
    ctx.lineWidth = ow * 0.46;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(-6, side * 3);
      ctx.quadraticCurveTo(2, side * 6.5, 9.2, side * 4.5);
      ctx.stroke();
    });

    // Segmented glossy anime hair shine
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = ow * 0.92;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0.2, 0, 10.6, lightAng - 0.72, lightAng + 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.2, 0, 10.6, lightAng + 0.35, lightAng + 0.62);
    ctx.stroke();

    // Winged golden Valkyrie diadem + star crest
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 4.0 + ow * 0.45;
    ctx.beginPath();
    ctx.arc(1.8, 0, 11.2, -1.2, 1.2);
    ctx.stroke();

    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(1.8, 0, 11.2, -1.2, 1.2);
    ctx.stroke();

    // Delicate pearl inlay dots on diadem wings
    ctx.fillStyle = '#FFFFFF';
    [-0.9, -0.45, 0.45, 0.9].forEach((a) => {
      const px = 1.8 + Math.cos(a) * 11.2;
      const py = Math.sin(a) * 11.2;
      ctx.beginPath();
      ctx.arc(px, py, 0.75, 0, Math.PI * 2);
      ctx.fill();
    });

    if (pose.expression !== 'dead') {
      drawGlowBloom(ctx, 13.8, 0, 10, energyColor, 0.46);
    }
    ctx.fillStyle = pose.expression === 'dead' ? '#4A5568' : energyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.52;
    drawStar(ctx, 13.8, 0, 4, 4.4, 1.9, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (headStyle === 'cat') {
    // Flowing ninja-cat scarf tails
    const sw = pose.capeWave * 2.2;
    ctx.fillStyle = makeLitGrad(ctx, -14, sw * 0.5, 10, trimColor, lx, ly, 0.3, -0.22);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.8;
    ctx.beginPath();
    ctx.moveTo(-9, -3.5);
    ctx.quadraticCurveTo(-19, -7.8 + sw * 0.6, -26, -3.5 + sw);
    ctx.quadraticCurveTo(-22, 0.5 + sw * 0.8, -24, 3.8 + sw * 0.9);
    ctx.quadraticCurveTo(-16, 4.2 + sw * 0.4, -9, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pointy Cat Ears with inner coral-pink lining & cute gold ear ring on left ear!
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(0.5, side * 11.2);
      ctx.rotate(side * (0.36 + pose.earFlutter));
      ctx.fillStyle = makeLitGrad(ctx, -2, side * 4, 9, headColor, lx, ly, 0.3, -0.24);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.88;
      ctx.beginPath();
      ctx.moveTo(4.8, -side * 3.0);
      ctx.quadraticCurveTo(0, side * 9.5, -8.8, side * 9.8);
      ctx.quadraticCurveTo(-5.8, side * 1.5, -4.5, -side * 3.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF9EB5';
      ctx.beginPath();
      ctx.moveTo(1.6, -side * 0.6);
      ctx.quadraticCurveTo(-1.2, side * 5.2, -5.8, side * 6.0);
      ctx.quadraticCurveTo(-3.6, side * 1.2, -2.2, -side * 0.6);
      ctx.closePath();
      ctx.fill();

      if (side < 0) {
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-5.6, side * 6.4, 2.1, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Head base
    ctx.fillStyle = makeLitGrad(ctx, 2.2, 0, 15, skinColor, lx, ly, 0.22, -0.18);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.ellipse(2.2, 0, 14.8, 13.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCartoonFacePeek(ctx, pose.expression, visorColor, outlineColor, ow, 11.4, pose.muzzleFlash, pose.eyeOpen);

    // Delicate cat whiskers peeking from sides of cheeks
    ctx.strokeStyle = shadeColor(outlineColor, 0.28);
    ctx.lineWidth = ow * 0.44;
    ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(8.5, side * 6.8);
      ctx.lineTo(13.2, side * 9.2);
      ctx.moveTo(8.0, side * 8.2);
      ctx.lineTo(12.5, side * 11.2);
      ctx.stroke();
    });

    // Sleek Cat-Hood Mask & Forehead Bell/Gem
    ctx.fillStyle = hitWhite > 0.5 ? '#FFFFFF' : makeLitGrad(ctx, -0.5, 0, 15, headColor, lx, ly, 0.32, -0.24);
    ctx.beginPath();
    ctx.arc(0, 0, 14.8, Math.PI * 0.42, Math.PI * 1.58);
    ctx.quadraticCurveTo(6.5, -8.2, 10.5, -3.5);
    ctx.quadraticCurveTo(8, 0, 10.5, 3.5);
    ctx.quadraticCurveTo(6.5, 8.2, Math.cos(Math.PI * 0.42) * 14.8, Math.sin(Math.PI * 0.42) * 14.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accent collar stripe & glowing forehead cat-bell
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = ow * 0.72;
    ctx.beginPath();
    ctx.arc(0, 0, 11.2, -1.2, 1.2);
    ctx.stroke();

    if (pose.expression !== 'dead') {
      drawGlowBloom(ctx, 6.0, 0, 8, energyColor, 0.38);
    }
    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.58;
    ctx.beginPath();
    ctx.arc(6.0, 0, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Delicate bell slit and clapper hole
    ctx.strokeStyle = shadeColor(trimColor, -0.45);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(5.0, -1.1);
    ctx.lineTo(7.0, -1.1);
    ctx.stroke();
    ctx.fillStyle = shadeColor(trimColor, -0.5);
    ctx.beginPath();
    ctx.arc(6.0, 0.4, 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = ow * 0.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-0.5, 0, 10.2, lightAng - 0.65, lightAng + 0.55);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (headStyle === 'crown') {
    const pw = pose.capeWave * 2.0;
    const plumeGrad = ctx.createLinearGradient(0, 0, -27, pw);
    plumeGrad.addColorStop(0, shadeColor(visorColor, 0.3));
    plumeGrad.addColorStop(1, shadeColor(visorColor, -0.15));
    ctx.fillStyle = plumeGrad;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -3.0);
    ctx.quadraticCurveTo(-14, -8.5 + pw * 0.6, -26, -1.5 + pw);
    ctx.quadraticCurveTo(-20, 3.5 + pw * 0.8, -23.5, 6.2 + pw);
    ctx.quadraticCurveTo(-11, 6.5 + pw * 0.4, 0, 3.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = ow * 0.5;
    ctx.beginPath();
    ctx.moveTo(-4, -0.8);
    ctx.quadraticCurveTo(-13, -3.5 + pw * 0.5, -21, 0 + pw * 0.85);
    ctx.stroke();

    [-1, 1].forEach((side) => {
      ctx.fillStyle = makeLitGrad(ctx, 2, side * 15, 4.5, skinColor, lx, ly, 0.2, -0.2);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.78;
      ctx.beginPath();
      ctx.ellipse(2, side * 15.6, 4.2, 2.3, side * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = makeLitGrad(ctx, 2.2, 0, 15, skinColor, lx, ly, 0.22, -0.18);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.ellipse(2.2, 0, 15.2, 14.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCartoonFacePeek(ctx, pose.expression, visorColor, outlineColor, ow, 11.4, pose.muzzleFlash, pose.eyeOpen);

    ctx.fillStyle = hitWhite > 0.5 ? '#FFFFFF' : makeLitGrad(ctx, -1, 0, 15, headColor, lx, ly, 0.34, -0.25);
    ctx.beginPath();
    ctx.arc(0.2, 0, 14.8, Math.PI * 0.44, Math.PI * 1.56);
    ctx.quadraticCurveTo(7.5, -8.5, 11.2, -4.8);
    ctx.quadraticCurveTo(8, -1.5, 6.2, 0);
    ctx.quadraticCurveTo(8, 1.5, 11.2, 4.8);
    ctx.quadraticCurveTo(7.5, 8.5, Math.cos(Math.PI * 0.44) * 14.8 + 0.2, Math.sin(Math.PI * 0.44) * 14.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tinted inner hair lock curves
    ctx.strokeStyle = shadeColor(headColor, -0.28);
    ctx.lineWidth = ow * 0.45;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(-5.5, side * 3.0);
      ctx.quadraticCurveTo(2.0, side * 6.4, 9.2, side * 4.4);
      ctx.stroke();
    });

    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = ow * 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0.2, 0, 10.6, lightAng - 0.75, lightAng + 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.2, 0, 10.6, lightAng + 0.35, lightAng + 0.65);
    ctx.stroke();

    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 4.0 + ow * 0.45;
    ctx.beginPath();
    ctx.arc(1.2, 0, 11.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(1.2, 0, 11.4, 0, Math.PI * 2);
    ctx.stroke();

    // Pearl & gold scalloped crown tips
    [-0.78, -0.38, 0, 0.38, 0.78].forEach((a, idx) => {
      const px = 1.2 + Math.cos(a) * 13.4;
      const py = Math.sin(a) * 13.4;
      ctx.fillStyle = idx % 2 === 1 ? '#FFF8EE' : makeLitGrad(ctx, px, py, 3, trimColor, lx, ly, 0.4, -0.2);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.52;
      ctx.beginPath();
      ctx.arc(px, py, a === 0 ? 3.1 : idx % 2 === 1 ? 1.7 : 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Delicate gemstone cabochons (ruby, sapphire, emerald) studded on crown band
    const crownGems = ['#FF4D6D', '#48CAE4', '#52B788', '#FFB703', '#C77DFF'];
    [-0.78, -0.38, 0, 0.38, 0.78].forEach((a, idx) => {
      const px = 1.2 + Math.cos(a) * 11.4;
      const py = Math.sin(a) * 11.4;
      ctx.fillStyle = crownGems[idx % crownGems.length];
      ctx.beginPath();
      ctx.arc(px, py, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px + 0.3, py - 0.3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    });

    if (pose.expression !== 'dead') {
      drawGlowBloom(ctx, 14.5, 0, 9, energyColor, 0.42);
    }
    ctx.fillStyle = pose.expression === 'dead' ? '#4A5568' : energyColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.52;
    ctx.beginPath();
    ctx.moveTo(14.0, -2.8);
    ctx.lineTo(17.8, 0);
    ctx.lineTo(14.0, 2.8);
    ctx.lineTo(11.4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (headStyle === 'fox') {
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(-1, side * 11.8);
      ctx.rotate(side * (0.46 + pose.earFlutter));
      ctx.fillStyle = makeLitGrad(ctx, -3, side * 5, 11, headColor, lx, ly, 0.3, -0.24);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.92;
      ctx.beginPath();
      ctx.moveTo(5.5, -side * 3.5);
      ctx.quadraticCurveTo(0, side * 10.5, -10.5, side * 11.5);
      ctx.quadraticCurveTo(-6.5, side * 1.2, -5.0, -side * 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF5E4';
      ctx.beginPath();
      ctx.moveTo(1.8, -side * 0.8);
      ctx.quadraticCurveTo(-1.8, side * 5.8, -7.2, side * 7.2);
      ctx.quadraticCurveTo(-4.2, side * 1.2, -2.5, -side * 0.8);
      ctx.closePath();
      ctx.fill();

      // Fluffy white inner-ear tuft detail lines
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = ow * 0.42;
      ctx.beginPath();
      ctx.moveTo(-1.2, side * 2.2);
      ctx.lineTo(-4.8, side * 4.5);
      ctx.moveTo(-2.5, side * 1.5);
      ctx.lineTo(-6.0, side * 3.5);
      ctx.stroke();
      ctx.restore();
    });

    ctx.fillStyle = makeLitGrad(ctx, 2.2, 0, 15, skinColor, lx, ly, 0.22, -0.18);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.ellipse(2.2, 0, 15.0, 14.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCartoonFacePeek(ctx, pose.expression, visorColor, outlineColor, ow, 11.4, pose.muzzleFlash, pose.eyeOpen);

    // Delicate vermilion kitsune forehead magatama mark
    ctx.fillStyle = '#E85D2A';
    ctx.beginPath();
    ctx.arc(13.2, 0, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.arc(13.5, 0, 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hitWhite > 0.5 ? '#FFFFFF' : makeLitGrad(ctx, -1, 0, 15, headColor, lx, ly, 0.32, -0.24);
    ctx.beginPath();
    ctx.arc(0, 0, 15.0, Math.PI * 0.44, Math.PI * 1.56);
    ctx.quadraticCurveTo(6.2, -8.2, 9.8, -4.4);
    ctx.quadraticCurveTo(7.2, -1.2, 10.6, 0);
    ctx.quadraticCurveTo(7.2, 1.2, 9.8, 4.4);
    ctx.quadraticCurveTo(6.2, 8.2, Math.cos(Math.PI * 0.44) * 15.0, Math.sin(Math.PI * 0.44) * 15.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tinted fur/hair parting curves + delicate ear-ribbon accent
    ctx.strokeStyle = shadeColor(headColor, -0.32);
    ctx.lineWidth = ow * 0.44;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(-4.5, side * 2.5);
      ctx.quadraticCurveTo(1.5, side * 5.8, 8.2, side * 4.2);
      ctx.stroke();
    });

    if (pose.expression !== 'dead') {
      drawGlowBloom(ctx, 5.2, 0, 8, visorColor, 0.42);
    }
    ctx.fillStyle = pose.expression === 'dead' ? '#4A5568' : visorColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.58;
    ctx.beginPath();
    ctx.arc(5.2, 0, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = ow * 0.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-0.5, 0, 10.5, lightAng - 0.65, lightAng + 0.65);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (headStyle === 'visor') {
    [-1, 1].forEach((side) => {
      ctx.fillStyle = makeLitGrad(ctx, 0, side < 0 ? -15.5 : 15.5, 6, trimColor, lx, ly, 0.3, -0.22);
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = ow * 0.8;
      drawRoundedRect(ctx, -4.5, side < 0 ? -18.2 : 13.2, 9.5, 5.0, 2.3);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = hitWhite > 0.5 ? '#FFFFFF' : makeLitGrad(ctx, 0.5, 0, 16, headColor, lx, ly, 0.3, -0.24);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.ellipse(0.5, 0, 16.0, 15.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(3.2, 0, 12.8, -Math.PI * 0.43, Math.PI * 0.43);
    ctx.quadraticCurveTo(6.0, 0, 3.2 + Math.cos(-Math.PI * 0.43) * 12.8, Math.sin(-Math.PI * 0.43) * 12.8);
    ctx.closePath();

    const vGrad = ctx.createLinearGradient(4, -12, 16, 12);
    vGrad.addColorStop(0, shadeColor(visorColor, 0.34));
    vGrad.addColorStop(0.5, visorColor);
    vGrad.addColorStop(1, shadeColor(visorColor, -0.3));
    ctx.fillStyle = pose.expression === 'dead' ? '#2C3240' : vGrad;
    ctx.fill();
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.88;
    ctx.stroke();
    ctx.clip();

    [-4.5, 4.5].forEach((vy) => {
      if (pose.expression === 'dead') {
        ctx.strokeStyle = '#FF6B6B';
        ctx.lineWidth = ow * 0.68;
        ctx.beginPath();
        ctx.moveTo(9.8, vy - 1.8);
        ctx.lineTo(13.0, vy + 1.8);
        ctx.moveTo(13.0, vy - 1.8);
        ctx.lineTo(9.8, vy + 1.8);
        ctx.stroke();
      } else if (pose.expression === 'blink') {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = ow * 0.65;
        ctx.beginPath();
        ctx.moveTo(11.2, vy - 1.8);
        ctx.lineTo(11.2, vy + 1.8);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(11.4, vy, 1.7, pose.expression === 'wince' ? 0.85 : 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Delicate futuristic holographic HUD reticle & waveform inside visor glass
    if (pose.expression !== 'dead') {
      ctx.strokeStyle = `${energyColor}77`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(6.5, -4.5);
      ctx.lineTo(8.5, -4.5);
      ctx.lineTo(9.5, -2.8);
      ctx.lineTo(11.5, -2.8);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(12.2, -2.8, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(3.8, -0.8, 9.8, -0.68, -0.06);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.65;
    drawRoundedRect(ctx, -12, -3.0, 15, 6.0, 2.8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.ellipse(lx * 6, ly * 6, 4.2, 2.4, lightAng, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (headStyle === 'cap') {
    const sw = pose.capeWave * 2.0;
    ctx.fillStyle = visorColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.78;
    ctx.beginPath();
    ctx.moveTo(-9, -4.0);
    ctx.quadraticCurveTo(-18.5, -7.2 + sw * 0.7, -24, -3.5 + sw);
    ctx.lineTo(-20.5, 1.8 + sw * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = makeLitGrad(ctx, 2.6, 0, 14.5, skinColor, lx, ly, 0.22, -0.18);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.ellipse(2.6, 0, 14.6, 13.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCartoonFacePeek(ctx, pose.expression, visorColor, outlineColor, ow, 11.2, pose.muzzleFlash, pose.eyeOpen);

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.85;
    drawRoundedRect(ctx, -4.0, -17.2, 8.2, 4.6, 2.2);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, -4.0, 12.6, 8.2, 4.6, 2.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = shadeColor(headColor, -0.18);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.92;
    ctx.beginPath();
    ctx.ellipse(8.2, 0, 8.8, 10.6, 0, -Math.PI * 0.52, Math.PI * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = makeLitGrad(ctx, -1.5, 0, 14, headColor, lx, ly, 0.3, -0.24);
    ctx.beginPath();
    ctx.ellipse(-1.5, 0, 14.4, 13.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp crown panel seams & visor highlight arc
    ctx.strokeStyle = shadeColor(headColor, -0.35);
    ctx.lineWidth = ow * 0.45;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-2, 0);
    ctx.stroke();

    // Delicate ventilation eyelet studs on side panels
    ctx.fillStyle = shadeColor(trimColor, -0.3);
    [[-8, -8], [-8, 8]].forEach(([vx, vy]) => {
      ctx.beginPath();
      ctx.arc(vx, vy, 0.85, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = ow * 0.72;
    ctx.beginPath();
    ctx.arc(6.8, 0, 7.6, -0.75, 0.25);
    ctx.stroke();

    ctx.fillStyle = visorColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.55;
    ctx.beginPath();
    ctx.arc(7.4, 0, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Delicate embroidered star crest on cap front
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 0.6;
    drawStar(ctx, 7.4, 0, 4, 1.8, 0.75, 0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = trimColor;
    ctx.beginPath();
    ctx.arc(-2, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (headStyle === 'wizard') {
    ctx.fillStyle = makeLitGrad(ctx, 3, 0, 14.5, skinColor, lx, ly, 0.22, -0.18);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.ellipse(3.0, 0, 14.6, 13.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCartoonFacePeek(ctx, pose.expression, energyColor, outlineColor, ow, 11.4, pose.muzzleFlash, pose.eyeOpen);

    ctx.save();
    ctx.translate(-2.0, 0);
    ctx.fillStyle = makeLitGrad(ctx, 0.5, 0, 19.5, headColor, lx, ly, 0.28, -0.26);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.94;
    ctx.beginPath();
    ctx.ellipse(0.5, 0, 19.2, 19.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = trimColor;
    ctx.lineWidth = ow * 0.6;
    ctx.beginPath();
    ctx.ellipse(0.5, 0, 16.8, 16.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Delicate embroidered constellation runes along hat brim
    [0.6, 1.3, 2.0, 2.7, -0.6, -1.3, -2.0, -2.7].forEach((ang, idx) => {
      const rx = 0.5 + Math.cos(ang) * 16.8;
      const ry = Math.sin(ang) * 16.8;
      ctx.fillStyle = idx % 2 === 0 ? '#FFE899' : trimColor;
      ctx.beginPath();
      ctx.arc(rx, ry, idx % 2 === 0 ? 0.9 : 0.65, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = shadeColor(headColor, -0.22);
    ctx.beginPath();
    ctx.ellipse(-1, 0, 15.0, 15.0, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = trimColor;
    drawStar(ctx, 8, -11.5, 4, 2.8, 1.1, 0.3);
    ctx.fill();
    drawStar(ctx, -9.5, 12.2, 4, 2.5, 1.0, 0);
    ctx.fill();

    ctx.fillStyle = trimColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.72;
    ctx.beginPath();
    ctx.arc(0, 0, 11.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (pose.expression !== 'dead') {
      drawGlowBloom(ctx, 12, 0, 10, energyColor, 0.44);
    }
    ctx.fillStyle = pose.expression === 'dead' ? '#4A5568' : energyColor;
    ctx.beginPath();
    ctx.moveTo(9.8, -3.4);
    ctx.lineTo(16.2, 0);
    ctx.lineTo(9.8, 3.4);
    ctx.lineTo(7.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = makeLitGrad(ctx, -6, 0, 14, shadeColor(headColor, 0.14), lx, ly, 0.28, -0.22);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.92;
    ctx.beginPath();
    ctx.moveTo(8.8, -6.5);
    ctx.quadraticCurveTo(-7.5, -12, -23.5, -3.5 + pose.capeWave * 1.5);
    ctx.quadraticCurveTo(-9, 8.8, 8.8, 6.5);
    ctx.quadraticCurveTo(11.5, 0, 8.8, -6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pose.expression === 'dead' ? '#4A5568' : trimColor;
    drawStar(ctx, -23, -3 + pose.capeWave * 1.45, 4, 3.8, 1.5, 0.2);
    ctx.fill();

    ctx.strokeStyle = shadeColor(headColor, 0.4);
    ctx.lineWidth = ow * 0.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5.5, -3.0);
    ctx.quadraticCurveTo(-4.5, -5.2, -13, -2.2 + pose.capeWave * 0.8);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    return;
  }

  // Silky Sculpted Hair + Forehead Goggles
  [-1, 1].forEach((side) => {
    ctx.fillStyle = makeLitGrad(ctx, 1.5, side * 15, 4, skinColor, lx, ly, 0.2, -0.2);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.78;
    ctx.beginPath();
    ctx.arc(1.5, side * 15.0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.fillStyle = makeLitGrad(ctx, 2.2, 0, 15, skinColor, lx, ly, 0.22, -0.18);
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow;
  ctx.beginPath();
  ctx.ellipse(2.2, 0, 15.2, 14.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawCartoonFacePeek(ctx, pose.expression, visorColor, outlineColor, ow, 11.4, pose.muzzleFlash, pose.eyeOpen);

  ctx.fillStyle = hitWhite > 0.5 ? '#FFFFFF' : makeLitGrad(ctx, -1, 0, 15, headColor, lx, ly, 0.34, -0.26);
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow;
  ctx.beginPath();
  ctx.arc(0.2, 0, 14.8, Math.PI * 0.44, Math.PI * 1.56);
  ctx.quadraticCurveTo(7.5, -8.8, 10.6, -5.8);
  ctx.quadraticCurveTo(8, -2.5, 6.2, -1.5);
  ctx.quadraticCurveTo(10, 0, 12.2, 0.2);
  ctx.quadraticCurveTo(9, 2.2, 6.5, 2.5);
  ctx.quadraticCurveTo(8.5, 4.5, 10.6, 5.8);
  ctx.quadraticCurveTo(7.5, 8.8, Math.cos(Math.PI * 0.44) * 14.8 + 0.2, Math.sin(Math.PI * 0.44) * 14.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Delicate animated hair wisp (ahoge) fluttering at crown
  ctx.save();
  ctx.translate(1.2, 0);
  const ahogeFlutter = Math.sin(pose.earFlutter * 2.5) * 0.22;
  ctx.rotate(ahogeFlutter);
  ctx.strokeStyle = shadeColor(headColor, -0.32);
  ctx.lineWidth = ow * 0.72;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(5.2, -6.5, 3.0, -13.0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = ow * 0.42;
  ctx.beginPath();
  ctx.moveTo(1.2, -2.5);
  ctx.quadraticCurveTo(4.5, -6.2, 2.6, -11.0);
  ctx.stroke();
  ctx.restore();

  // Tinted inner hair lock curves + cute gold hair clips with pearl centers
  ctx.strokeStyle = shadeColor(headColor, -0.34);
  ctx.lineWidth = ow * 0.46;
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(-5, side * 2.8);
    ctx.quadraticCurveTo(2, side * 6.0, 9.0, side * 4.5);
    ctx.stroke();
  });

  ctx.fillStyle = trimColor;
  ctx.strokeStyle = shadeColor(trimColor, -0.4);
  ctx.lineWidth = ow * 0.42;
  drawRoundedRect(ctx, 2.5, 6.8, 4.4, 2.2, 1.0);
  ctx.fill();
  ctx.stroke();
  // Tiny pearl dot on hair clip
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(4.7, 7.9, 0.65, 0, Math.PI * 2);
  ctx.fill();

  [
    { x: -11.8, y: -8.8, a: -2.4 + pose.earFlutter * 0.5 },
    { x: -14.2, y: 0, a: Math.PI + pose.earFlutter * 0.4 },
    { x: -11.8, y: 8.8, a: 2.4 + pose.earFlutter * 0.5 },
  ].forEach((sp) => {
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(sp.a);
    ctx.fillStyle = hitWhite > 0.5 ? '#FFFFFF' : shadeColor(headColor, 0.08);
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -4.2);
    ctx.quadraticCurveTo(5, -2.5, 8.0, 0);
    ctx.quadraticCurveTo(5, 2.5, 0, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = ow * 0.88;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-0.5, 0, 10.2, lightAng - 0.7, lightAng + 0.12);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-0.5, 0, 10.2, lightAng + 0.34, lightAng + 0.65);
  ctx.stroke();

  ctx.fillStyle = '#313746';
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = ow * 0.6;
  drawRoundedRect(ctx, 2.2, -10.8, 5.0, 21.6, 2.3);
  ctx.fill();
  ctx.stroke();

  [-5.4, 5.4].forEach((gy) => {
    ctx.fillStyle = pose.expression === 'dead' ? '#4A5568' : visorColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = ow * 0.55;
    drawRoundedRect(ctx, 3.0, gy - 3.6, 5.0, 7.2, 2.4);
    ctx.fill();
    ctx.stroke();
    if (pose.expression !== 'dead') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(5.1, gy - 1.3, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.restore();
}

/** Top-down hat/helmet ornamental crest detail driven by Inventory hat model */
function drawHatVariantOverlay(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  pose: PoseState,
  ow: number,
  lx: number,
  ly: number
) {
  const variant = config.hatVariant ?? 0;
  if (variant === 0) return;

  ctx.save();
  ctx.translate(pose.headBobX, 0);
  ctx.rotate(pose.headRot);

  const trim = config.trimColor;
  const gem = pose.expression === 'dead' ? '#4A5568' : config.visorColor;

  if (variant === 1) {
    // Center metallic crest pin & glowing forehead jewel
    ctx.fillStyle = makeLitGrad(ctx, 5, 0, 5, trim, lx, ly, 0.4, -0.2);
    ctx.strokeStyle = config.outlineColor;
    ctx.lineWidth = ow * 0.58;
    drawStar(ctx, 3.2, 0, 4, 5.2, 2.2, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gem;
    ctx.beginPath();
    ctx.arc(3.5, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 2) {
    // Swept side plume / wing fin on left-rear crown
    ctx.fillStyle = makeLitGrad(ctx, -6, -11, 8, gem, lx, ly, 0.36, -0.2);
    ctx.strokeStyle = config.outlineColor;
    ctx.lineWidth = ow * 0.65;
    ctx.beginPath();
    ctx.moveTo(0, -10.5);
    ctx.quadraticCurveTo(-11, -18.5, -18.5, -12.5);
    ctx.quadraticCurveTo(-9, -8.5, -3, -8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (variant === 3) {
    // Illuminated headband halo arc across crown
    ctx.strokeStyle = gem;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 12.2, -1.25, 1.25);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(12.2, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 4) {
    // Double regal crown chevron trim
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -9.5);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(-4, 9.5);
    ctx.moveTo(-8.5, -7.2);
    ctx.lineTo(-2.0, 0);
    ctx.lineTo(-8.5, 7.2);
    ctx.stroke();
  } else if (variant === 5) {
    // Mythic celestial crown: twin swept side plumes + blazing brow star
    [-1, 1].forEach((side) => {
      ctx.fillStyle = makeLitGrad(ctx, -6, side * 12, 8, gem, lx, ly, 0.4, -0.2);
      ctx.strokeStyle = config.outlineColor;
      ctx.lineWidth = ow * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, side * 10.8);
      ctx.quadraticCurveTo(-11, side * 19.5, -19.5, side * 13.0);
      ctx.quadraticCurveTo(-9, side * 8.5, -3, side * 8.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    drawGlowBloom(ctx, 4.5, 0, 9, gem, 0.45);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.1;
    drawStar(ctx, 4.5, 0, 4, 5.4, 2.0, 0);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Main deterministic 90° top-down cartoon character renderer with world-space
 * directional key light, cast shadows, rim light, waist sash, custom muzzle FX,
 * and optional floating companion spirit.
 */
export function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cellSize: number,
  config: CharacterConfig,
  state: AnimationState,
  dirIndex: number,
  frameIndex: number,
  overrideAngleRad?: number
) {
  const dir = DIRECTIONS[dirIndex % 8];
  const angleRad = overrideAngleRad ?? dir.angleRad;
  const scale = cellSize / 128;
  const ow = config.outlineWidth;
  const pose = computePose(state, frameIndex);
  const animMeta = ANIMATION_MAP[state];
  const cycleRad = animMeta.loop
    ? ((((frameIndex % animMeta.frameCount) + animMeta.frameCount) % animMeta.frameCount) /
        animMeta.frameCount) *
      Math.PI *
      2
    : (Math.max(0, Math.min(animMeta.frameCount - 1, frameIndex)) /
        Math.max(1, animMeta.frameCount - 1)) *
      Math.PI *
      2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Soft walk puffs
  if (pose.walkDustL > 0 || pose.walkDustR > 0) {
    ctx.save();
    ctx.rotate(angleRad);
    if (pose.walkDustL > 0) {
      ctx.fillStyle = `rgba(242, 246, 252, ${pose.walkDustL * 0.72})`;
      ctx.beginPath();
      ctx.arc(-12, -10, 4.8 + (1 - pose.walkDustL) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pose.walkDustR > 0) {
      ctx.fillStyle = `rgba(242, 246, 252, ${pose.walkDustR * 0.72})`;
      ctx.beginPath();
      ctx.arc(-12, 10, 4.8 + (1 - pose.walkDustR) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Impact/knockout dust puffs
  if (pose.dustPuff > 0) {
    ctx.save();
    ctx.rotate(angleRad);
    ctx.translate(pose.dustCenterX, pose.dustCenterY);
    const alpha = pose.dustPuff * 0.75;
    const rad = 14 + (1 - pose.dustPuff) * 18;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const rx = Math.cos(a) * rad * 0.75;
      const ry = Math.sin(a) * rad * 0.75;
      ctx.fillStyle = `rgba(240, 243, 248, ${alpha})`;
      ctx.beginPath();
      ctx.arc(rx, ry, 6 + pose.dustPuff * 5.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // World-space directional ground shadow + dynamic muzzle illumination shift
  if (config.showShadow) {
    ctx.save();
    const flashShift = pose.muzzleFlash * 2.4;
    ctx.translate(3.4, 4.6);
    ctx.rotate(angleRad);
    ctx.translate(pose.offsetX * 0.8 - flashShift, pose.offsetY * 0.8);
    ctx.rotate(pose.bodyRot * 0.7);
    const shGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, 27);
    shGrad.addColorStop(0, `rgba(18, 18, 36, ${pose.shadowAlpha * 1.1})`);
    shGrad.addColorStop(0.65, `rgba(18, 18, 36, ${pose.shadowAlpha * 0.48})`);
    shGrad.addColorStop(1, 'rgba(18, 18, 36, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 25.0 * pose.shadowScaleX, 26.0 * pose.shadowScaleY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Optional soft fantasy aura, floor ring, & orbiting stardust motes
  if (config.showAura && state !== 'death') {
    ctx.save();
    drawGlowBloom(ctx, 0, 0, 36, config.energyColor, 0.28);

    // Faint magic sigil floor circle (seamless loop at 1/3 revolution)
    ctx.strokeStyle = `${config.energyColor}44`;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 26.5, cycleRad / 3, cycleRad / 3 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 3; i++) {
      const orbitA = cycleRad / 3 + (i * Math.PI * 2) / 3;
      const ox = Math.cos(orbitA) * 26.5;
      const oy = Math.sin(orbitA) * 24.5;
      drawGlowBloom(ctx, ox, oy, 8.0, config.energyColor, 0.48);
      ctx.fillStyle = i === 0 ? '#FFFFFF' : config.energyColor;
      ctx.strokeStyle = config.outlineColor;
      ctx.lineWidth = 0.85;
      drawStar(ctx, ox, oy, 4, i === 0 ? 4.2 : 3.1, 1.2, orbitA);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.rotate(angleRad);

  const { lx, ly } = getLocalLight(angleRad + pose.bodyRot);

  // Detached dropped weapon (death animation)
  if (pose.gunDetached) {
    ctx.save();
    ctx.translate(pose.gunDropX, pose.gunDropY);
    ctx.rotate(pose.gunDropRot);
    if (config.showShadow) {
      ctx.fillStyle = 'rgba(20, 22, 36, 0.22)';
      ctx.beginPath();
      ctx.ellipse(13 - lx * 1.4, 2.5 - ly * 1.4, 16.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFantasyWeapon(ctx, config, 0, pose.gunDim, ow * 0.92, false, lx, ly, cycleRad);
    ctx.restore();
  }

  // Body squash & stretch transform
  ctx.save();
  ctx.translate(pose.offsetX, pose.offsetY);
  ctx.rotate(pose.bodyRot);
  ctx.scale(pose.scaleX, pose.scaleY);

  // 1A. Dynamic Foot Contact & Weapon Cast Shadows right beneath the boots
  if (config.showShadow) {
    const drawFootShadow = (fx: number, fy: number, frot: number, lift: number) => {
      ctx.save();
      ctx.translate(fx + 1.8 - lx * (1.2 + lift * 2.5), fy + 2.0 - ly * (1.2 + lift * 2.5));
      ctx.rotate(frot);
      const rx = 8.4 + lift * 2.8;
      const ry = 4.6 + lift * 1.4;
      const alpha = Math.max(0.14, 0.34 - lift * 0.16);
      const fg = ctx.createRadialGradient(0, 0, 1.5, 0, 0, rx);
      fg.addColorStop(0, `rgba(16, 16, 32, ${alpha})`);
      fg.addColorStop(0.65, `rgba(16, 16, 32, ${alpha * 0.55})`);
      fg.addColorStop(1, 'rgba(16, 16, 32, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawFootShadow(pose.footLX, pose.footLY - pose.footSpread * 0.5, pose.footLRot - pose.footSpread * 0.04, pose.footLLift);
    drawFootShadow(pose.footRX, pose.footRY + pose.footSpread * 0.5, pose.footRRot + pose.footSpread * 0.04, pose.footRLift);

    if (!pose.gunDetached) {
      ctx.save();
      ctx.translate(pose.gunX + 13 - lx * 3.0, pose.gunY + 1.5 - ly * 3.0);
      ctx.rotate(pose.gunRot);
      const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
      wg.addColorStop(0, 'rgba(18, 18, 34, 0.18)');
      wg.addColorStop(1, 'rgba(18, 18, 34, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 1B. Contoured Trousers/Pants + Boots shaded by world light with stride lift
  drawPants(ctx, config, pose, ow, lx, ly);
  const shoeTrim = config.shoeTrimColor ?? config.trimColor;
  const shoeVar = config.shoesVariant ?? 0;
  drawBoot(ctx, pose.footLX, pose.footLY - pose.footSpread * 0.5, pose.footLRot - pose.footSpread * 0.04, config.bootColor, shoeTrim, config.energyColor, config.outlineColor, ow * 0.92, lx, ly, pose.footLLift, shoeVar);
  drawBoot(ctx, pose.footRX, pose.footRY + pose.footSpread * 0.5, pose.footRRot + pose.footSpread * 0.04, config.bootColor, shoeTrim, config.energyColor, config.outlineColor, ow * 0.92, lx, ly, pose.footRLift, shoeVar);

  // 2. Trailing silk waist sash + back gear
  drawWaistSash(ctx, config, pose, ow, lx, ly);
  drawBackGear(ctx, config, pose, ow, cycleRad, lx, ly);

  // 3. Sleek Sculpted Torso with specular armor sheen, colored energy bounce, collar & brooch
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-8.2, -13.5);
  ctx.quadraticCurveTo(0, -19.2, 8.2, -13.5);
  ctx.quadraticCurveTo(11.0, 0, 8.2, 13.5);
  ctx.quadraticCurveTo(0, 19.2, -8.2, 13.5);
  ctx.quadraticCurveTo(-11.0, 0, -8.2, -13.5);
  ctx.closePath();
  ctx.fillStyle = pose.hitFlash > 0.55 ? '#FFFFFF' : makeLitGrad(ctx, 0, 0, 18, config.suitColor, lx, ly, 0.36, -0.26);
  ctx.fill();

  // Dynamic clipped specular light reflection sweep across torso armor
  if (pose.hitFlash <= 0.55) {
    ctx.save();
    ctx.clip();
    const sheenPhase = Math.sin(cycleRad + pose.bodyRot * 3) * 3.5;
    const armorSheen = ctx.createLinearGradient(-12 + lx * 6, -16 + sheenPhase, 12 + lx * 6, 14 + sheenPhase);
    armorSheen.addColorStop(0, 'rgba(255,255,255,0)');
    armorSheen.addColorStop(0.42, 'rgba(255,255,255,0.06)');
    armorSheen.addColorStop(0.5, 'rgba(255,255,255,0.34)');
    armorSheen.addColorStop(0.58, 'rgba(255,255,255,0.06)');
    armorSheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = armorSheen;
    ctx.fillRect(-14, -22, 28, 44);

    // Subtle colored energy reflection on gun-side chest armor
    const reflAlpha = pose.muzzleFlash > 0 ? 0.36 : 0.14;
    const energyBounce = ctx.createRadialGradient(8, 12, 1, 6, 10, 16);
    energyBounce.addColorStop(0, config.energyColor);
    energyBounce.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = reflAlpha;
    ctx.fillStyle = energyBounce;
    ctx.fillRect(-14, -22, 28, 44);
    ctx.restore();
  }
  ctx.strokeStyle = config.outlineColor;
  ctx.lineWidth = ow;
  ctx.stroke();
  ctx.restore();

  // Crisp world-lit armor rim highlight
  const chestLightAng = Math.atan2(ly, lx);
  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = ow * 0.56;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 13.0, chestLightAng - 0.65, chestLightAng + 0.45);
  ctx.stroke();

  // Subtle curved tunic seam highlight
  ctx.strokeStyle = shadeColor(config.suitColor, 0.35);
  ctx.lineWidth = ow * 0.48;
  ctx.beginPath();
  ctx.arc(1.5, 0, 12.2, -0.95, 0.95);
  ctx.stroke();

  // Delicate micro-rivets along armor lateral seams
  ctx.fillStyle = shadeColor(config.trimColor, 0.35);
  ctx.strokeStyle = config.outlineColor;
  ctx.lineWidth = ow * 0.4;
  [-10.5, -5.5, 0, 5.5, 10.5].forEach((ry) => {
    ctx.beginPath();
    ctx.arc(-7.8, ry, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Delicate engraved scrollwork line on chest
  ctx.strokeStyle = `${config.trimColor}88`;
  ctx.lineWidth = ow * 0.45;
  ctx.beginPath();
  ctx.moveTo(3.2, -8.5);
  ctx.quadraticCurveTo(6.5, -4.0, 7.8, 0);
  ctx.quadraticCurveTo(6.5, 4.0, 3.2, 8.5);
  ctx.stroke();

  // Sculpted Collar Trim with metallic specular streak + Forward Chest Brooch
  ctx.fillStyle = makeLitGrad(ctx, 5, 0, 11, config.trimColor, lx, ly, 0.38, -0.22);
  ctx.strokeStyle = shadeColor(config.trimColor, -0.4);
  ctx.lineWidth = ow * 0.55;
  drawRoundedRect(ctx, 4.0, -10.8, 5.0, 21.6, 2.5);
  ctx.fill();
  ctx.stroke();

  // Delicate filigree stitching along collar edge
  ctx.fillStyle = '#FFFFFF';
  [-8.0, -4.0, 0, 4.0, 8.0].forEach((cy) => {
    ctx.beginPath();
    ctx.arc(4.6, cy, 0.55, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  drawRoundedRect(ctx, 4.8, -7.2 + Math.sin(cycleRad) * 1.4, 1.8, 6.2, 0.9);
  ctx.fill();

  // Peeking chest scarf jewel with glossy facet dot
  ctx.fillStyle = pose.gunDim > 0.5 ? '#4A5568' : config.energyColor;
  ctx.strokeStyle = config.outlineColor;
  ctx.lineWidth = ow * 0.52;
  ctx.beginPath();
  ctx.arc(9.8, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(10.3, -0.6, 0.75, 0, Math.PI * 2);
  ctx.fill();

  // Tailored waist belt with metallic engraved buckle & gemstone
  ctx.fillStyle = shadeColor(config.suitColor, -0.32);
  ctx.strokeStyle = config.outlineColor;
  ctx.lineWidth = ow * 0.5;
  drawRoundedRect(ctx, -7.5, -8.5, 3.2, 17.0, 1.4);
  ctx.fill();
  ctx.stroke();

  // Central brass belt buckle with gem inlay
  ctx.fillStyle = makeLitGrad(ctx, -6.2, 0, 3.5, config.trimColor, lx, ly, 0.42, -0.22);
  ctx.strokeStyle = shadeColor(config.trimColor, -0.45);
  ctx.lineWidth = ow * 0.45;
  drawRoundedRect(ctx, -7.6, -3.2, 3.6, 6.4, 1.2);
  ctx.fill();
  ctx.stroke();

  // Micro buckle gem
  ctx.fillStyle = config.energyColor;
  ctx.beginPath();
  ctx.arc(-5.8, 0, 0.95, 0, Math.PI * 2);
  ctx.fill();

  // Shirt armor/pattern variants (0..4) driven by Inventory shirt model
  const shirtVar = config.shirtVariant ?? 0;
  if (shirtVar === 1) {
    // V-armor breastplate chevron
    ctx.strokeStyle = config.trimColor;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(7.5, 0);
    ctx.lineTo(0, 11);
    ctx.stroke();
  } else if (shirtVar === 2) {
    // Double tactical shoulder-to-waist harness straps
    ctx.fillStyle = shadeColor(config.trimColor, -0.15);
    drawRoundedRect(ctx, -5, -9.2, 10.5, 2.4, 1.1);
    ctx.fill();
    drawRoundedRect(ctx, -5, 6.8, 10.5, 2.4, 1.1);
    ctx.fill();
  } else if (shirtVar === 3) {
    // Diagonal royal sash across torso
    ctx.strokeStyle = config.trimColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(7, 11);
    ctx.stroke();
  } else if (shirtVar === 4) {
    // Illuminated chest core medallion
    drawGlowBloom(ctx, 2.8, 0, 9, config.energyColor, 0.38);
    ctx.fillStyle = pose.gunDim > 0.5 ? '#4A5568' : config.energyColor;
    ctx.strokeStyle = config.trimColor;
    ctx.lineWidth = 1.2;
    drawStar(ctx, 2.8, 0, 4, 4.4, 1.8, 0);
    ctx.fill();
    ctx.stroke();
  } else if (shirtVar === 5) {
    // Mythic mantle crest: gilded chest wing V-plate + central radiant star
    ctx.strokeStyle = config.trimColor;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -13);
    ctx.lineTo(7.2, 0);
    ctx.lineTo(-2, 13);
    ctx.stroke();
    drawGlowBloom(ctx, 2.5, 0, 12, config.energyColor, 0.48);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = config.trimColor;
    ctx.lineWidth = 1.3;
    drawStar(ctx, 2.5, 0, 4, 5.2, 2.0, cycleRad * 0.25);
    ctx.fill();
    ctx.stroke();
  }

  // Sleek Contoured Shoulder Caps with metallic specular gloss & energy bounce rim
  [-13.8, 13.8].forEach((py) => {
    const side = py < 0 ? -1 : 1;
    ctx.save();
    ctx.translate(0.5, py);
    ctx.rotate(side * -0.18);
    ctx.fillStyle =
      pose.hitFlash > 0.55
        ? '#FFFFFF'
        : makeLitGrad(ctx, 0, 0, 7.2, shadeColor(config.suitColor, 0.16), lx, ly, 0.42, -0.24);
    ctx.strokeStyle = config.outlineColor;
    ctx.lineWidth = ow * 0.82;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.0, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pauldron glossy specular highlight pill
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.beginPath();
    ctx.ellipse(lx * 1.9, ly * 1.5, 2.6, 1.15, chestLightAng, 0, Math.PI * 2);
    ctx.fill();

    // Pauldron micro-rivet studs
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(lx * 0.8 - 1.2, ly * 0.8 - 2.2, 0.65, 0, Math.PI * 2);
    ctx.arc(lx * 0.8 - 1.2, ly * 0.8 + 2.2, 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = config.trimColor;
    ctx.lineWidth = ow * 0.72;
    ctx.beginPath();
    ctx.arc(0, 0, 3.9, side < 0 ? -2.2 : 0.7, side < 0 ? -0.7 : 2.2);
    ctx.stroke();

    // Extra colored reflection glint on gun-side pauldron when firing
    if (side > 0 && pose.muzzleFlash > 0.1) {
      ctx.strokeStyle = config.energyColor;
      ctx.globalAlpha = pose.muzzleFlash * 0.65;
      ctx.lineWidth = ow * 0.7;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, -0.8, 0.8);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = pose.gunDim > 0.5 ? '#4A5568' : config.energyColor;
    ctx.beginPath();
    ctx.arc(0.8, side * 1.8, 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 4. Arms, Stylized Guns & Custom Weapon Muzzle FX
  if (!pose.gunDetached) {
    if (pose.smearArc > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(255,255,255,${pose.smearArc * 0.45})`;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(5, -5, 17, -2.2, -0.3);
      ctx.stroke();
      ctx.restore();
    }

    const gloveCol = config.gloveColor ?? config.trimColor;
    const gloveVar = config.glovesVariant ?? 0;

    const rGripX = pose.gunX + Math.cos(pose.gunRot) * 4.5 - Math.sin(pose.gunRot) * 2.2;
    const rGripY = pose.gunY + Math.sin(pose.gunRot) * 4.5 + Math.cos(pose.gunRot) * 2.2;
    drawCartoonArm(ctx, 1.5, 13.8, rGripX, rGripY, 1, config.suitColor, gloveCol, config.outlineColor, ow, lx, ly);

    ctx.save();
    ctx.translate(pose.gunX, pose.gunY);
    ctx.rotate(pose.gunRot);
    drawFantasyWeapon(ctx, config, pose.boltPull, pose.gunDim, ow, pose.hideCore, lx, ly, cycleRad);

    // Dynamic metallic & energy specular highlight sweep along the gun barrel
    if (pose.gunDim < 0.6) {
      const shimmerX = 6 + (0.5 + 0.5 * Math.sin(cycleRad)) * 20;
      const barrelRefl = ctx.createLinearGradient(shimmerX - 7, -3.2, shimmerX + 7, -1.2);
      barrelRefl.addColorStop(0, 'rgba(255,255,255,0)');
      barrelRefl.addColorStop(0.5, pose.muzzleFlash > 0 ? '#FFFFFF' : 'rgba(255,255,255,0.72)');
      barrelRefl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = barrelRefl;
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, -2.2);
      ctx.lineTo(31, -2.2);
      ctx.stroke();

      if (pose.muzzleFlash > 0 || pose.reloadGlint > 0) {
        ctx.strokeStyle = config.energyColor;
        ctx.globalAlpha = Math.max(pose.muzzleFlash * 0.72, pose.reloadGlint * 0.55);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(15, 2.2);
        ctx.lineTo(33, 2.2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    if (pose.insertRing > 0) {
      ctx.strokeStyle = config.energyColor;
      ctx.lineWidth = 2.2 * pose.insertRing;
      ctx.beginPath();
      ctx.arc(11.5, 0, 7 + (1 - pose.insertRing) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (pose.magInsertVisible) {
      drawEnergyCore(ctx, 10.5, pose.magInsertOffset, config.energyColor, config.outlineColor, ow, 0, 0.95);
    }
    ctx.restore();

    const gunWorldHandX = pose.gunX + Math.cos(pose.gunRot) * 16 - Math.sin(pose.gunRot) * -2.8;
    const gunWorldHandY = pose.gunY + Math.sin(pose.gunRot) * 16 + Math.cos(pose.gunRot) * -2.8;
    const targetLX = gunWorldHandX + (pose.leftHandX - gunWorldHandX) * pose.foregripBlend;
    const targetLY = gunWorldHandY + (pose.leftHandY - gunWorldHandY) * pose.foregripBlend;

    drawCartoonArm(ctx, 1, -14.2, targetLX, targetLY, -1, config.suitColor, gloveCol, config.outlineColor, ow, lx, ly);

    if (pose.leftHandMode === 'insert' && pose.magInsertOffset < -1) {
      drawEnergyCore(ctx, targetLX + 2, targetLY + 1, config.energyColor, config.outlineColor, ow, 0, 0.88);
    }
    const leftHandAngle =
      pose.foregripBlend < 0.42
        ? pose.gunRot + 0.18
        : Math.atan2(targetLY - -14.2, targetLX - 1);
    drawHand(
      ctx,
      targetLX,
      targetLY,
      gloveCol,
      config.outlineColor,
      ow * 0.9,
      lx,
      ly,
      4.35,
      gloveVar,
      config.energyColor,
      leftHandAngle,
      -1,
      config.trimColor
    );
    drawHand(
      ctx,
      rGripX,
      rGripY,
      gloveCol,
      config.outlineColor,
      ow * 0.9,
      lx,
      ly,
      4.25,
      gloveVar,
      config.energyColor,
      pose.gunRot,
      1,
      config.trimColor
    );

    const barrelLen =
      config.weaponStyle === 'sniper'
        ? 40
        : config.weaponStyle === 'railgun' ||
            config.weaponStyle === 'gatling' ||
            config.weaponStyle === 'star_rifle' ||
            config.weaponStyle === 'tesla_gun'
          ? 37
          : config.weaponStyle === 'crystal' ||
              config.weaponStyle === 'phoenix' ||
              config.weaponStyle === 'prism' ||
              config.weaponStyle === 'frost_cannon'
            ? 36
            : config.weaponStyle === 'dragon' ||
                config.weaponStyle === 'shotgun' ||
                config.weaponStyle === 'revolver' ||
                config.weaponStyle === 'twin_blaster'
              ? 35
              : 34;
    const mx = pose.gunX + Math.cos(pose.gunRot) * barrelLen;
    const my = pose.gunY + Math.sin(pose.gunRot) * barrelLen;

    // Colored bounce light onto right shoulder & cheek
    const bounceAlpha = pose.muzzleFlash > 0 ? 0.56 : pose.insertRing > 0 ? 0.45 : 0.22;
    drawGlowBloom(ctx, pose.gunX + 12, pose.gunY - 4, 24, config.energyColor, bounceAlpha);

    if (pose.smokePuff > 0) {
      const sp = 1 - pose.smokePuff;
      ctx.save();
      ctx.translate(mx + 4 + sp * 10, my);
      ctx.fillStyle = `rgba(242, 246, 252, ${pose.smokePuff * 0.68})`;
      ctx.beginPath();
      ctx.arc(0, -2.5 * sp, 4.2 + sp * 5, 0, Math.PI * 2);
      ctx.arc(5 * sp, 3.5 * sp, 3.5 + sp * 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (pose.muzzleFlash > 0) {
      drawMuzzleFX(ctx, config, mx, my, pose.gunRot, pose.muzzleFlash, ow);
    }

    if (pose.reloadGlint > 0) {
      ctx.save();
      const gx = state === 'shoot' ? mx : pose.gunX + 10.5;
      const gy = state === 'shoot' ? my : pose.gunY - 5.5;
      ctx.translate(gx, gy);
      drawGlowBloom(ctx, 0, 0, 14 * pose.reloadGlint, config.energyColor, 0.55);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = config.energyColor;
      ctx.lineWidth = 1.5;
      drawStar(ctx, 0, 0, 4, 9.0 * pose.reloadGlint, 2.1 * pose.reloadGlint, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    const gloveCol = config.gloveColor ?? config.trimColor;
    const gloveVar = config.glovesVariant ?? 0;
    drawCartoonArm(ctx, 1, -15.5, pose.leftHandX, pose.leftHandY, -1, config.suitColor, gloveCol, config.outlineColor, ow, lx, ly);
    drawCartoonArm(ctx, 1, 15.5, pose.rightHandX, pose.rightHandY, 1, config.suitColor, gloveCol, config.outlineColor, ow, lx, ly);
    const leftAngle = Math.atan2(pose.leftHandY - -15.5, pose.leftHandX - 1);
    const rightAngle = Math.atan2(pose.rightHandY - 15.5, pose.rightHandX - 1);
    drawHand(ctx, pose.leftHandX, pose.leftHandY, gloveCol, config.outlineColor, ow * 0.9, lx, ly, 4.5, gloveVar, config.energyColor, leftAngle, -1, config.trimColor);
    drawHand(ctx, pose.rightHandX, pose.rightHandY, gloveCol, config.outlineColor, ow * 0.9, lx, ly, 4.5, gloveVar, config.energyColor, rightAngle, 1, config.trimColor);
  }

  // Ejected spent energy magazine during reload
  if (pose.magEjectProgress >= 0) {
    const t = pose.magEjectProgress;
    const ex = 15 - t * 13;
    const ey = -9 - t * 25;
    const erot = t * Math.PI * 2.5;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * 0.72);
    ctx.translate(ex, ey);
    ctx.rotate(erot);
    drawEnergyCore(ctx, 0, 0, config.energyColor, config.outlineColor, ow, 0.72, 0.88);
    ctx.restore();
  }

  // Directional head-to-shoulder cast shadow opposite world key light
  ctx.fillStyle = 'rgba(20, 16, 40, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-lx * 2.6 + pose.headBobX, -ly * 2.6, 15.5, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 5. Head with world-space directional lighting & rim highlight + hat ornament
  drawHead(ctx, config, pose, angleRad + pose.bodyRot, ow);
  drawHatVariantOverlay(ctx, config, pose, ow, lx, ly);

  // Dynamic warm/colored flash light illuminating front of character when firing
  if (pose.muzzleFlash > 0) {
    drawGlowBloom(ctx, 18, 4, 24 * pose.muzzleFlash, config.energyColor, 0.35 * pose.muzzleFlash);
  }

  if (pose.sweatDrop > 0) {
    ctx.save();
    ctx.globalAlpha = pose.sweatDrop;
    ctx.translate(-7.5, -17.5 - (1 - pose.sweatDrop) * 5);
    ctx.fillStyle = '#78DAFF';
    ctx.strokeStyle = config.outlineColor;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -4.0);
    ctx.quadraticCurveTo(3.0, 0.8, 0, 3.5);
    ctx.quadraticCurveTo(-3.0, 0.8, 0, -4.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (pose.hitTint > 0) {
    ctx.fillStyle = `rgba(255, 68, 68, ${pose.hitTint * 0.32})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end body transform

  // 6. Optional floating spirit companion orbiting hero's shoulder
  if (config.showCompanion) {
    drawCompanionSpirit(ctx, config, pose, state, cycleRad, angleRad, ow);
  }

  if (pose.hitStar > 0) {
    ctx.save();
    ctx.translate(9, 0);
    drawGlowBloom(ctx, 0, 0, 18 * pose.hitStar, '#FFE066', 0.48);
    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = '#E85D2A';
    ctx.lineWidth = 1.8;
    drawStar(ctx, 0, 0, 6, 16 * pose.hitStar, 6.2 * pose.hitStar, 0.4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    drawStar(ctx, 0, 0, 5, 8.5 * pose.hitStar, 3.2 * pose.hitStar, 0.2);
    ctx.fill();
    ctx.restore();
  }

  if (pose.dizzyPhase >= 0) {
    ctx.save();
    ctx.translate(-11.5, -14.5);
    const orbit = pose.dizzyPhase * Math.PI * 2;
    const starAlpha = pose.dizzyPhase >= 0.95 ? 0.48 : 0.95;
    ctx.globalAlpha = starAlpha;
    [0, 2.1, 4.2].forEach((offset) => {
      const a = orbit + offset;
      const sx = Math.cos(a) * 13.5;
      const sy = Math.sin(a) * 6.2;
      drawGlowBloom(ctx, sx, sy, 6.5, '#FFD166', 0.45);
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = config.outlineColor;
      ctx.lineWidth = 1.2;
      drawStar(ctx, sx, sy, 5, 4.4, 1.9, a * 0.5);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  ctx.restore(); // end dir rotation
  ctx.restore(); // end center/scale
}

export interface WeaponIconParams {
  weaponStyle: CharacterConfig['weaponStyle'];
  weaponMod?: CharacterConfig['weaponMod'];
  bodyColor: string;
  trimColor: string;
  energyColor: string;
  outlineColor?: string;
}

/** Renders an isolated, framed icon preview of any weapon + mod matching the in-hand model */
export function drawWeaponIcon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  params: WeaponIconParams
) {
  ctx.clearRect(0, 0, width, height);

  const [er, eg, eb] = hexToRgb(params.energyColor);
  const bgGlow = ctx.createRadialGradient(
    width * 0.54,
    height * 0.5,
    1,
    width * 0.54,
    height * 0.5,
    Math.max(width, height) * 0.52
  );
  bgGlow.addColorStop(0, `rgba(${er}, ${eg}, ${eb}, 0.24)`);
  bgGlow.addColorStop(0.55, `rgba(${er}, ${eg}, ${eb}, 0.07)`);
  bgGlow.addColorStop(1, `rgba(${er}, ${eg}, ${eb}, 0)`);
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, width, height);

  const previewConfig: CharacterConfig = {
    id: 'weapon-preview',
    name: 'weapon-preview',
    suitColor: params.bodyColor,
    trimColor: params.trimColor,
    skinColor: '#FFE0C8',
    headColor: params.bodyColor,
    visorColor: params.energyColor,
    bootColor: params.bodyColor,
    packColor: params.bodyColor,
    weaponBodyColor: params.bodyColor,
    weaponTrimColor: params.trimColor,
    energyColor: params.energyColor,
    outlineColor: params.outlineColor || '#1D2233',
    outlineWidth: 1.4,
    headStyle: 'visor',
    weaponStyle: params.weaponStyle,
    weaponMod: params.weaponMod ?? 'none',
    backStyle: 'pack',
    showShadow: false,
    showCapeFlutter: false,
  };

  const scale = Math.min((width - 6) / 56, (height - 6) / 36);

  ctx.save();
  ctx.translate(width * 0.5, height * 0.52);
  ctx.scale(scale, scale);
  ctx.rotate(-0.2);
  ctx.translate(-14.2, 0);
  drawFantasyWeapon(ctx, previewConfig, 0, 0, 1.25, false, -0.65, -0.75, 0.55);
  ctx.restore();
}


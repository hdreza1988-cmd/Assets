/**
 * Shared cartoon cel-shading, fantasy ornament & delicate-ink drawing utilities.
 * Matches the main heroes' crisp 0.5px ink outline, warm top-left key light,
 * multi-stop jewel eyes, iridescent highlights, and imaginative micro-details.
 */

export const HERO_OUTLINE = '#21253B';
export const ENEMY_OUTLINE_WIDTH = 0.5;

export type EnemyState = 'idle' | 'walk' | 'attack' | 'hit' | 'death';
export type EnemyEyeMood = 'angry' | 'focused' | 'happy' | 'crazy' | 'wince' | 'dead' | 'cute' | 'stern';

export interface EnemyDrawCtx {
  ctx: CanvasRenderingContext2D;
  rad: number;
  t: number; // animation clock
  lx: number; // local light dir x
  ly: number; // local light dir y
  ow: number; // delicate cartoon outline width (0.5)
  outline: string; // tinted deep outline color
  body: string; // vibrant cartoon body tone
  accent: string; // vibrant accent color
  eye: string; // expressive eye color
  energy: string; // glowing energy color
  state: EnemyState;
  isAttack: boolean;
  isHit: boolean;
  isDead: boolean;
  isWalk: boolean;
  attackProgress: number;
  mood: EnemyEyeMood;
}

export function hexToRgb(hex: string): [number, number, number] {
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

export function rgbToHex(r: number, g: number, b: number): string {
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

export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/**
 * Ensures dark enemy colors become lush, jewel-toned, vibrant cartoon hues
 * matching the lively stylized palette of the main characters.
 */
export function liftCartoonTone(hex: string, minLum = 0.34): string {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum >= minLum) return hex;
  const lift = Math.min(0.7, (minLum - lum) * 1.7 + 0.14);
  const maxC = Math.max(r, g, b);
  const boostR = maxC === 0 ? 78 : r + (r - lum * 255) * 0.5;
  const boostG = maxC === 0 ? 90 : g + (g - lum * 255) * 0.5;
  const boostB = maxC === 0 ? 132 : b + (b - lum * 255) * 0.5;
  return shadeColor(rgbToHex(boostR, boostG, boostB), lift);
}

/** Transforms world top-left key light (-0.6, -0.8) into enemy local space */
export function getLocalLight(worldAngleRad: number): { lx: number; ly: number } {
  const wx = -0.6;
  const wy = -0.8;
  const c = Math.cos(-worldAngleRad);
  const s = Math.sin(-worldAngleRad);
  return {
    lx: wx * c - wy * s,
    ly: wx * s + wy * c,
  };
}

/** Tinted deep indigo-plum outline matching the main characters */
export function makeTintedOutline(baseHex: string): string {
  return mixHex(shadeColor(baseHex, -0.58), HERO_OUTLINE, 0.55);
}

/** Painterly cel-shaded radial gradient with warm lit side & cool plum-violet bounce */
export function makeCartoonGrad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  baseHex: string,
  lx: number,
  ly: number,
  highlight = 0.46,
  shadow = -0.25
): CanvasGradient {
  const safeR = Math.max(1, r);
  const hx = x + lx * safeR * 0.42;
  const hy = y + ly * safeR * 0.42;
  const g = ctx.createRadialGradient(hx, hy, safeR * 0.04, x, y, safeR * 1.2);
  g.addColorStop(0, shadeColor(baseHex, highlight));
  g.addColorStop(0.45, baseHex);
  g.addColorStop(0.84, shadeColor(baseHex, shadow));
  g.addColorStop(1, mixHex(shadeColor(baseHex, shadow * 1.12), '#2D2152', 0.24));
  return g;
}

/** Crisp rounded rectangle path */
export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Draws soft additive light bloom */
export function drawGlowBloom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 0.36
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, radius));
  g.addColorStop(0, color);
  g.addColorStop(0.4, `${color}80`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1, radius), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Glossy cartoon pill highlight + twin micro-dots */
export function drawGlossPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle = -0.5,
  alpha = 0.65
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(0.55, rx), Math.max(0.38, ry), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rx * 1.48, ry * 0.25, Math.max(0.42, ry * 0.72), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Star polygon path */
export function drawStarPath(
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

/** Delicate 4-point twinkling fantasy star sparkle */
export function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color = '#FFFFFF',
  rot = 0,
  alpha = 0.9
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  drawStarPath(ctx, 0, 0, 4, r, r * 0.28);
  ctx.fill();
  ctx.restore();
}

/** Faceted fantasy crystal/gem shard with crisp lit & dark plane split */
export function drawCrystalShard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  halfW: number,
  angle: number,
  color: string,
  d: EnemyDrawCtx
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineJoin = 'round';
  // Bright left facet
  ctx.fillStyle = shadeColor(color, 0.34);
  ctx.beginPath();
  ctx.moveTo(0, -halfW);
  ctx.lineTo(len, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  // Deeper right facet
  ctx.fillStyle = shadeColor(color, -0.18);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.lineTo(0, halfW);
  ctx.closePath();
  ctx.fill();
  // Crisp highlight edge + 0.5 ink outline
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -halfW * 0.72);
  ctx.lineTo(len * 0.88, 0);
  ctx.stroke();

  ctx.strokeStyle = d.outline;
  ctx.lineWidth = d.ow;
  ctx.beginPath();
  ctx.moveTo(0, -halfW);
  ctx.lineTo(len, 0);
  ctx.lineTo(0, halfW);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/** Multi-layered fantasy energy core / jewel orb with spinning shimmer ring */
export function drawEnergyCore(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  coreColor: string,
  ringColor: string,
  d: EnemyDrawCtx
) {
  ctx.save();
  ctx.translate(x, y);
  drawGlowBloom(ctx, 0, 0, r * 2.5, coreColor, 0.68);
  // Subtle rotating bezel ring
  ctx.save();
  ctx.rotate(d.t * 3.0);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 0.95;
  ctx.setLineDash([r * 0.85, r * 0.55]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Jewel body
  ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, r, coreColor, d.lx, d.ly, 0.65, -0.2);
  ctx.strokeStyle = d.outline;
  ctx.lineWidth = d.ow;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Inner diamond glint
  drawSparkle(ctx, -r * 0.12, -r * 0.12, r * 0.62, '#FFFFFF', 0.2, 0.95);
  ctx.restore();
}

/** Delicate arcane/cyber circle drawn on the ground beneath elites & bosses */
export function drawGroundSigil(
  ctx: CanvasRenderingContext2D,
  rad: number,
  t: number,
  color: string,
  style: 'arcane' | 'tech' | 'cosmic' | 'bio' = 'arcane',
  alpha = 0.42
) {
  ctx.save();
  ctx.rotate(t * (style === 'tech' ? -0.9 : 0.75));
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.9;
  const r = rad * 1.24;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  if (style === 'tech') {
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      ctx.lineTo(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18);
      ctx.stroke();
    }
  } else if (style === 'cosmic') {
    drawStarPath(ctx, 0, 0, 6, r * 1.08, r * 0.72, 0);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      drawSparkle(ctx, Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12, 3.0, '#FFFFFF', a);
    }
  } else if (style === 'bio') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.6 + Math.sin(t * 4 + i) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Arcane diamond + runes
    drawStarPath(ctx, 0, 0, 4, r * 1.05, r * 0.68, 0);
    ctx.stroke();
    ctx.setLineDash([2.5, 3.5]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/** Delicate floating halo ring with orbiting micro-gems */
export function drawHaloRing(
  ctx: CanvasRenderingContext2D,
  r: number,
  color: string,
  d: EnemyDrawCtx,
  gemCount = 3,
  gemColor = '#FFFFFF'
) {
  ctx.save();
  ctx.rotate(d.t * 1.8);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < gemCount; i++) {
    const a = (i * Math.PI * 2) / gemCount;
    const gx = Math.cos(a) * r;
    const gy = Math.sin(a) * r;
    ctx.fillStyle = gemColor;
    ctx.strokeStyle = d.outline;
    ctx.lineWidth = d.ow;
    ctx.beginPath();
    ctx.arc(gx, gy, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawSparkle(ctx, gx, gy, 3.6, gemColor, a, 0.8);
  }
  ctx.restore();
}

/** Delicate sci-fi glowing hairline circuit seam on armor plates */
export function drawCircuitTrace(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  xm: number,
  ym: number,
  x2: number,
  y2: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.85;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(xm, ym);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x2, y2, 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Cute chunky metallic rivet with crisp 0.5px outline */
export function drawRivet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 1.8,
  baseColor = '#8A9CC0',
  outline = HERO_OUTLINE
) {
  ctx.save();
  ctx.fillStyle = shadeColor(baseColor, 0.25);
  ctx.strokeStyle = outline;
  ctx.lineWidth = ENEMY_OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draws a cartoon gear path */
export function drawGearPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  teeth: number,
  outerR: number,
  innerR: number,
  rot = 0
) {
  ctx.beginPath();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = rot + i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.72;
    if (i === 0) ctx.moveTo(cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR);
    else ctx.lineTo(cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR);
    ctx.lineTo(cx + Math.cos(a1) * outerR, cy + Math.sin(a1) * outerR);
    ctx.lineTo(cx + Math.cos(a2) * outerR, cy + Math.sin(a2) * outerR);
    ctx.lineTo(cx + Math.cos(a3) * innerR, cy + Math.sin(a3) * innerR);
  }
  ctx.closePath();
}

/** Delicate cel-shaded oval with warm lit crescent, cool rim shadow & glossy highlight */
export function drawCelOval(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  d: EnemyDrawCtx,
  rot = 0,
  gloss = true,
  highlight = 0.45
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, Math.max(rx, ry), fill, d.lx, d.ly, highlight, -0.24);
  ctx.strokeStyle = d.outline;
  ctx.lineWidth = d.ow;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner soft cel-shadow crescent + bright top-left rim glow
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = shadeColor(fill, -0.32);
  ctx.lineWidth = Math.max(1.2, Math.min(rx, ry) * 0.25);
  ctx.beginPath();
  ctx.ellipse(-d.lx * rx * 0.14, -d.ly * ry * 0.14, rx * 0.94, ry * 0.94, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = Math.max(0.85, Math.min(rx, ry) * 0.12);
  ctx.beginPath();
  ctx.ellipse(d.lx * rx * 0.1, d.ly * ry * 0.1, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.stroke();

  if (gloss) {
    drawGlossPill(ctx, -rx * 0.28, -ry * 0.34, rx * 0.28, ry * 0.13, -0.45, 0.58);
  }
  ctx.restore();
}

/** Delicate cel-shaded beveled rounded box (0.5px outline) */
export function drawCelBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  d: EnemyDrawCtx,
  owScale = 1
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.fillStyle = makeCartoonGrad(ctx, cx, cy, Math.max(w, h) * 0.62, fill, d.lx, d.ly, 0.4, -0.24);
  ctx.strokeStyle = d.outline;
  ctx.lineWidth = d.ow * Math.min(1.2, owScale);
  ctx.lineJoin = 'round';
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  ctx.fillRect(x, y, w, Math.max(1.2, h * 0.28));
  ctx.fillStyle = 'rgba(26,18,52,0.16)';
  ctx.fillRect(x, y + h * 0.74, w, h * 0.26);
  // Crisp hairline bevel shine
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(x + r * 0.6, y + 1);
  ctx.lineTo(x + w - r * 0.6, y + 1);
  ctx.stroke();
  ctx.restore();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

/** Cute bouncy boot/foot with delicate toe cap & 0.5px ink */
export function drawCartoonFoot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  trim: string,
  d: EnemyDrawCtx,
  rot = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  drawCelOval(ctx, 0, 0, rx, ry, color, d, 0, true, 0.36);
  ctx.fillStyle = trim;
  ctx.strokeStyle = d.outline;
  ctx.lineWidth = d.ow;
  ctx.beginPath();
  ctx.ellipse(rx * 0.42, 0, rx * 0.42, ry * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Cute chunky hand/glove with delicate cuff trim & 0.5px ink */
export function drawCartoonHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  d: EnemyDrawCtx,
  cuffColor?: string
) {
  ctx.save();
  ctx.translate(x, y);
  if (cuffColor) {
    ctx.fillStyle = cuffColor;
    ctx.strokeStyle = d.outline;
    ctx.lineWidth = d.ow;
    roundRectPath(ctx, -r * 1.15, -r * 0.75, r * 0.9, r * 1.5, r * 0.4);
    ctx.fill();
    ctx.stroke();
  }
  drawCelOval(ctx, 0, 0, r, r * 0.92, color, d, 0, true, 0.42);
  ctx.restore();
}

/** Ultra-delicate hero-grade jewel eyes with luminous iris, crescent shimmer, & crisp 0.5px ink */
export function drawCartoonEyes(
  ctx: CanvasRenderingContext2D,
  frontX: number,
  spacingY: number,
  eyeRadius: number,
  eyeColor: string,
  d: EnemyDrawCtx,
  options?: {
    mood?: EnemyEyeMood;
    scleraColor?: string;
    glow?: boolean;
    brows?: boolean;
    browColor?: string;
    blush?: boolean;
    mouth?: 'none' | 'fangs' | 'grin' | 'o' | 'stitch' | 'smirk' | 'drool';
  }
) {
  const mood = d.isDead ? 'dead' : d.isHit ? 'wince' : options?.mood ?? d.mood;
  const sclera = options?.scleraColor ?? '#FFFFFF';
  const showBrows = options?.brows ?? true;
  const browColor = options?.browColor ?? d.outline;
  const eyList = [-spacingY, spacingY];

  ctx.save();

  // Warm rosy blush + glossy highlight dot
  if (options?.blush && !d.isDead) {
    ctx.fillStyle = 'rgba(255, 108, 146, 0.48)';
    [-spacingY * 1.48, spacingY * 1.48].forEach((by) => {
      ctx.beginPath();
      ctx.ellipse(frontX - eyeRadius * 0.42, by, eyeRadius * 0.54, eyeRadius * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(frontX - eyeRadius * 0.25, by - eyeRadius * 0.15, Math.max(0.45, eyeRadius * 0.18), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 108, 146, 0.48)';
    });
  }

  for (const ey of eyList) {
    if (mood === 'dead') {
      ctx.strokeStyle = d.outline;
      ctx.lineWidth = Math.max(0.8, eyeRadius * 0.36);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(frontX - eyeRadius * 0.62, ey - eyeRadius * 0.62);
      ctx.lineTo(frontX + eyeRadius * 0.62, ey + eyeRadius * 0.62);
      ctx.moveTo(frontX + eyeRadius * 0.62, ey - eyeRadius * 0.62);
      ctx.lineTo(frontX - eyeRadius * 0.62, ey + eyeRadius * 0.62);
      ctx.stroke();
      continue;
    }

    if (mood === 'wince') {
      ctx.strokeStyle = d.outline;
      ctx.lineWidth = Math.max(0.85, eyeRadius * 0.38);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const sgn = ey < 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(frontX - eyeRadius * 0.55, ey - eyeRadius * 0.68 * sgn);
      ctx.lineTo(frontX + eyeRadius * 0.65, ey);
      ctx.lineTo(frontX - eyeRadius * 0.55, ey + eyeRadius * 0.68 * sgn);
      ctx.stroke();
      continue;
    }

    // Lush almond sclera with delicate 0.5px contour
    ctx.fillStyle = sclera;
    ctx.strokeStyle = d.outline;
    ctx.lineWidth = d.ow;
    ctx.beginPath();
    ctx.ellipse(frontX, ey, eyeRadius * 0.9, eyeRadius * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Jewel multi-stop iris gradient
    const irisR = eyeRadius * (mood === 'crazy' ? (ey < 0 ? 0.54 : 0.78) : 0.68);
    const irisGrad = ctx.createLinearGradient(frontX - irisR, ey, frontX + irisR, ey);
    irisGrad.addColorStop(0, shadeColor(eyeColor, -0.38));
    irisGrad.addColorStop(0.55, eyeColor);
    irisGrad.addColorStop(1, shadeColor(eyeColor, 0.58));
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(frontX + eyeRadius * 0.22, ey, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Lower iris crescent shimmer (exact match with heroes!)
    ctx.fillStyle = shadeColor(eyeColor, 0.74);
    ctx.beginPath();
    ctx.arc(frontX + eyeRadius * 0.38, ey, irisR * 0.56, -0.95, 0.95);
    ctx.fill();

    // Crisp pupil
    ctx.fillStyle = d.outline;
    ctx.beginPath();
    ctx.arc(frontX + eyeRadius * 0.3, ey, irisR * 0.44, 0, Math.PI * 2);
    ctx.fill();

    // Twin crisp star-bright catchlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(frontX + eyeRadius * 0.38, ey - eyeRadius * 0.32, eyeRadius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(frontX - eyeRadius * 0.08, ey + eyeRadius * 0.28, eyeRadius * 0.14, 0, Math.PI * 2);
    ctx.fill();

    if (options?.glow) {
      drawGlowBloom(ctx, frontX + eyeRadius * 0.15, ey, eyeRadius * 2.2, eyeColor, 0.4);
    }

    // Delicate expressive eyebrows
    if (showBrows) {
      ctx.strokeStyle = browColor;
      ctx.lineWidth = Math.max(0.7, eyeRadius * 0.32);
      ctx.lineCap = 'round';
      ctx.beginPath();
      const bx = frontX - eyeRadius * 0.26;
      if (mood === 'angry' || mood === 'stern') {
        const innerOff = ey < 0 ? eyeRadius * 0.45 : -eyeRadius * 0.45;
        const outerOff = ey < 0 ? -eyeRadius * 0.95 : eyeRadius * 0.95;
        ctx.moveTo(bx - eyeRadius * 0.18, ey + outerOff);
        ctx.lineTo(bx + eyeRadius * 0.85, ey + innerOff);
      } else if (mood === 'focused') {
        const innerOff = ey < 0 ? eyeRadius * 0.25 : -eyeRadius * 0.25;
        const outerOff = ey < 0 ? -eyeRadius * 0.72 : eyeRadius * 0.72;
        ctx.moveTo(bx - eyeRadius * 0.1, ey + outerOff);
        ctx.lineTo(bx + eyeRadius * 0.75, ey + innerOff);
      } else if (mood === 'crazy') {
        const raise = ey < 0 ? -eyeRadius * 1.1 : eyeRadius * 0.65;
        ctx.moveTo(bx - eyeRadius * 0.2, ey + raise);
        ctx.lineTo(bx + eyeRadius * 0.7, ey + raise * 0.65);
      } else {
        ctx.arc(bx, ey, eyeRadius * 1.05, ey < 0 ? -1.2 : 0.3, ey < 0 ? -0.3 : 1.2);
      }
      ctx.stroke();
    }
  }

  // Expressive delicate mouths
  const mouth = options?.mouth ?? 'none';
  if (mouth !== 'none' && !d.isDead) {
    const mx = frontX + eyeRadius * 1.08;
    ctx.strokeStyle = d.outline;
    ctx.lineWidth = Math.max(0.55, d.ow * 1.15);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (mouth === 'fangs') {
      ctx.beginPath();
      ctx.arc(mx - eyeRadius * 0.3, 0, spacingY * 0.62, -0.78, 0.78);
      ctx.stroke();
      [-spacingY * 0.34, spacingY * 0.34].forEach((fy) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(mx + eyeRadius * 0.05, fy - eyeRadius * 0.22);
        ctx.lineTo(mx + eyeRadius * 0.62, fy);
        ctx.lineTo(mx + eyeRadius * 0.05, fy + eyeRadius * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (mouth === 'grin') {
      ctx.fillStyle = '#331A38';
      ctx.beginPath();
      ctx.ellipse(mx, 0, eyeRadius * 0.56, spacingY * 0.62, 0, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(mx - 0.5, -spacingY * 0.42, eyeRadius * 0.34, spacingY * 0.84, 1);
      ctx.fill();
    } else if (mouth === 'o') {
      ctx.fillStyle = '#3E1C42';
      ctx.beginPath();
      ctx.ellipse(mx, 0, eyeRadius * 0.5, eyeRadius * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mouth === 'stitch') {
      ctx.beginPath();
      ctx.moveTo(mx - eyeRadius * 0.15, -spacingY * 0.58);
      ctx.lineTo(mx + eyeRadius * 0.15, spacingY * 0.58);
      ctx.stroke();
      [-spacingY * 0.32, 0, spacingY * 0.32].forEach((sy) => {
        ctx.beginPath();
        ctx.moveTo(mx - eyeRadius * 0.42, sy);
        ctx.lineTo(mx + eyeRadius * 0.42, sy);
        ctx.stroke();
      });
    } else if (mouth === 'smirk') {
      ctx.beginPath();
      ctx.moveTo(mx - eyeRadius * 0.1, -spacingY * 0.3);
      ctx.quadraticCurveTo(mx + eyeRadius * 0.48, spacingY * 0.15, mx - eyeRadius * 0.05, spacingY * 0.45);
      ctx.stroke();
    } else if (mouth === 'drool') {
      ctx.beginPath();
      ctx.arc(mx - eyeRadius * 0.25, 0, spacingY * 0.5, -0.7, 0.7);
      ctx.stroke();
      ctx.fillStyle = d.energy;
      ctx.beginPath();
      ctx.ellipse(mx + eyeRadius * 0.36, spacingY * 0.22, eyeRadius * 0.32, eyeRadius * 0.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** Glossy high-tech curved visor with crisp 0.5px rim & glowing LED optics */
export function drawRobotVisor(
  ctx: CanvasRenderingContext2D,
  frontX: number,
  widthX: number,
  heightY: number,
  eyeColor: string,
  d: EnemyDrawCtx,
  mode: 'twin' | 'cyclops' | 'slit' = 'twin'
) {
  ctx.save();
  // Glossy dark curved glass lens
  const vg = ctx.createLinearGradient(frontX - widthX * 0.5, -heightY * 0.5, frontX + widthX * 0.5, heightY * 0.5);
  vg.addColorStop(0, '#2B3759');
  vg.addColorStop(0.5, '#171E33');
  vg.addColorStop(1, '#261D42');
  ctx.fillStyle = vg;
  ctx.strokeStyle = d.outline;
  ctx.lineWidth = d.ow;
  roundRectPath(ctx, frontX - widthX * 0.5, -heightY * 0.5, widthX, heightY, Math.min(widthX, heightY) * 0.5);
  ctx.fill();
  ctx.stroke();

  if (d.isDead) {
    ctx.strokeStyle = shadeColor(eyeColor, -0.3);
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    [-heightY * 0.22, heightY * 0.22].forEach((ey) => {
      ctx.beginPath();
      ctx.moveTo(frontX - 1.8, ey - 1.8);
      ctx.lineTo(frontX + 1.8, ey + 1.8);
      ctx.moveTo(frontX + 1.8, ey - 1.8);
      ctx.lineTo(frontX - 1.8, ey + 1.8);
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  if (mode === 'cyclops') {
    const r = Math.min(widthX, heightY) * 0.36;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(frontX + 0.5, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shadeColor(eyeColor, 0.72);
    ctx.beginPath();
    ctx.arc(frontX + 0.5, 0, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(frontX + r * 0.25, -r * 0.34, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    drawGlowBloom(ctx, frontX + 0.5, 0, r * 3.0, eyeColor, 0.62);
  } else if (mode === 'slit') {
    const scan = Math.sin(d.t * 4.5) * (heightY * 0.22);
    ctx.fillStyle = shadeColor(eyeColor, -0.15);
    roundRectPath(ctx, frontX - widthX * 0.22, -heightY * 0.36, widthX * 0.44, heightY * 0.72, 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(frontX, scan, Math.min(widthX, heightY) * 0.22, 0, Math.PI * 2);
    ctx.fill();
    drawGlowBloom(ctx, frontX, scan, heightY * 0.95, eyeColor, 0.68);
  } else {
    const offset = heightY * 0.24;
    const rx = Math.max(1.4, widthX * 0.22);
    const ry = Math.max(1.7, heightY * 0.16);
    [-offset, offset].forEach((ey) => {
      const tilt = d.isHit ? 0 : ey < 0 ? 0.3 : -0.3;
      ctx.save();
      ctx.translate(frontX + 0.4, ey);
      ctx.rotate(tilt);
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(rx * 0.22, -ry * 0.25, Math.max(0.55, rx * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    drawGlowBloom(ctx, frontX + 0.4, 0, heightY * 0.98, eyeColor, 0.52);
  }

  // Glossy curved glass reflection streak
  ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  ctx.lineWidth = 0.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(frontX - widthX * 0.28, -heightY * 0.35);
  ctx.lineTo(frontX + widthX * 0.12, -heightY * 0.38);
  ctx.stroke();
  ctx.restore();
}

/** Iridescent stained-glass fluttering wings with delicate veins & 0.5px ink */
export function drawBugWings(
  ctx: CanvasRenderingContext2D,
  d: EnemyDrawCtx,
  color: string,
  span: number,
  speed = 18
) {
  const flutter = Math.sin(d.t * speed) * 0.36;
  const pairs = [
    { x: d.rad * 0.05, a: -1.32 + flutter, len: span * 1.0, wid: span * 0.36 },
    { x: d.rad * 0.05, a: 1.32 - flutter, len: span * 1.0, wid: span * 0.36 },
    { x: -d.rad * 0.25, a: -1.92 - flutter * 0.75, len: span * 0.78, wid: span * 0.28 },
    { x: -d.rad * 0.25, a: 1.92 + flutter * 0.75, len: span * 0.78, wid: span * 0.28 },
  ];
  pairs.forEach((w) => {
    ctx.save();
    ctx.translate(w.x, 0);
    ctx.rotate(w.a);
    const wg = ctx.createLinearGradient(0, 0, w.len, 0);
    wg.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    wg.addColorStop(0.5, `${color}99`);
    wg.addColorStop(1, `${shadeColor(color, 0.25)}55`);
    ctx.fillStyle = wg;
    ctx.strokeStyle = d.outline;
    ctx.lineWidth = d.ow;
    ctx.beginPath();
    ctx.ellipse(w.len * 0.56, 0, w.len * 0.54, w.wid * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iridescent wing filigree veins + micro-sparkle
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(w.len * 0.14, 0);
    ctx.quadraticCurveTo(w.len * 0.48, -w.wid * 0.14, w.len * 0.88, 0);
    ctx.moveTo(w.len * 0.42, -w.wid * 0.04);
    ctx.lineTo(w.len * 0.64, w.wid * 0.28);
    ctx.moveTo(w.len * 0.42, -w.wid * 0.04);
    ctx.lineTo(w.len * 0.64, -w.wid * 0.28);
    ctx.stroke();
    ctx.restore();
  });
}

/** Billowing ornate cape/cloak with golden/accent filigree trim & 0.5px ink */
export function drawCapeTail(
  ctx: CanvasRenderingContext2D,
  d: EnemyDrawCtx,
  color: string,
  trimColor: string,
  length = d.rad * 1.18,
  halfWidth = d.rad * 0.74
) {
  const wave = Math.sin(d.t * 4.2) * d.rad * 0.14;
  ctx.save();
  ctx.fillStyle = makeCartoonGrad(ctx, -length * 0.45, 0, length, color, d.lx, d.ly, 0.28, -0.3);
  ctx.strokeStyle = d.outline;
  ctx.lineWidth = d.ow;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-d.rad * 0.2, -halfWidth);
  ctx.quadraticCurveTo(-length * 0.72, -halfWidth * 1.14 + wave * 0.5, -length, -halfWidth * 0.84 + wave);
  ctx.quadraticCurveTo(-length * 0.8, -halfWidth * 0.25 + wave * 0.8, -length * 1.08, wave * 0.5);
  ctx.quadraticCurveTo(-length * 0.8, halfWidth * 0.25 + wave * 0.8, -length, halfWidth * 0.84 + wave);
  ctx.quadraticCurveTo(-length * 0.72, halfWidth * 1.14 + wave * 0.5, -d.rad * 0.2, halfWidth);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ornate trim band + subtle sparkle embroidery
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = Math.max(1.4, d.rad * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-length * 0.9, -halfWidth * 0.72 + wave * 0.9);
  ctx.quadraticCurveTo(-length * 0.76, wave * 0.5, -length * 0.9, halfWidth * 0.72 + wave * 0.9);
  ctx.stroke();

  // Tiny twinkling embroidery dots along cloak
  ctx.fillStyle = shadeColor(trimColor, 0.45);
  ctx.beginPath();
  ctx.arc(-length * 0.62, -halfWidth * 0.36 + wave * 0.3, 1.1, 0, Math.PI * 2);
  ctx.arc(-length * 0.62, halfWidth * 0.36 + wave * 0.3, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Ornate jeweled royal crown seen from 90° top-down (0.5px ink) */
export function drawTopCrown(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  goldHex: string,
  gemHex: string,
  d: EnemyDrawCtx
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, r * 1.35, goldHex, d.lx, d.ly, 0.52, -0.22);
  ctx.strokeStyle = d.outline;
  ctx.lineWidth = d.ow;
  ctx.lineJoin = 'round';
  drawStarPath(ctx, 0, 0, 6, r * 1.25, r * 0.72, 0);
  ctx.fill();
  ctx.stroke();

  // Tiny crown tip pearls
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.fillStyle = '#FFF9DB';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 1.22, Math.sin(a) * r * 1.22, Math.max(1.0, r * 0.14), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Center jewel with star glint
  ctx.fillStyle = gemHex;
  ctx.beginPath();
  ctx.arc(r * 0.62, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawSparkle(ctx, r * 0.62, -r * 0.08, r * 0.24, '#FFFFFF', 0.2, 0.95);
  ctx.restore();
}

/** Delicate orbiting dizzy stars on death (0.5px ink) */
export function drawDizzyStars(ctx: CanvasRenderingContext2D, rad: number, t: number, outline: string) {
  for (let i = 0; i < 3; i++) {
    const a = t * 4.2 + (i * Math.PI * 2) / 3;
    const sx = Math.cos(a) * rad * 0.85;
    const sy = Math.sin(a) * rad * 0.62 - rad * 0.25;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a * 1.5);
    ctx.fillStyle = '#FFE05C';
    ctx.strokeStyle = outline;
    ctx.lineWidth = ENEMY_OUTLINE_WIDTH;
    drawStarPath(ctx, 0, 0, 5, 4.8, 2.0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/** Crisp comic hit starburst flash (0.5px ink) */
export function drawHitBurst(ctx: CanvasRenderingContext2D, rad: number, outline: string) {
  ctx.save();
  ctx.translate(-rad * 0.35, -rad * 0.35);
  ctx.fillStyle = '#FFF07C';
  ctx.strokeStyle = outline;
  ctx.lineWidth = ENEMY_OUTLINE_WIDTH;
  drawStarPath(ctx, 0, 0, 7, rad * 0.56, rad * 0.22, 0.3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

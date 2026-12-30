import { DIRECTIONS } from '../data/presets';
import { EnemyDefinition } from '../types/enemy';

/** Color manipulation helpers for rich cel-shading & world-directional lighting */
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

/** Transforms fixed top-left world key light (-0.6, -0.8) into enemy local space */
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

/** World-light-aware radial gradient with warm lit side, base tone, and cool ambient bounce */
function makeLitGrad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  baseHex: string,
  lx: number,
  ly: number,
  highlight = 0.38,
  shadow = -0.32
): CanvasGradient {
  const hx = x + lx * r * 0.44;
  const hy = y + ly * r * 0.44;
  const g = ctx.createRadialGradient(hx, hy, r * 0.06, x, y, r * 1.22);
  g.addColorStop(0, shadeColor(baseHex, highlight));
  g.addColorStop(0.48, baseHex);
  g.addColorStop(0.84, shadeColor(baseHex, shadow));
  g.addColorStop(1, mixHex(shadeColor(baseHex, shadow * 1.15), '#181A26', 0.22));
  return g;
}

/** Draws soft additive light bloom */
function drawGlowBloom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 0.45
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(0.45, `${color}99`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draws sharp metallic or chitinous specular bevel edge */
function drawBevelHighlight(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = '#FFFFFF',
  width = 1.6,
  alpha = 0.65
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

/** Draws miniature metal rivet/screw */
function drawRivet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size = 2.4,
  baseColor = '#1F2937'
) {
  ctx.save();
  ctx.fillStyle = shadeColor(baseColor, -0.4);
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shadeColor(baseColor, 0.45);
  ctx.beginPath();
  ctx.arc(x - 0.5, y - 0.5, size * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Star polygon helper for magical or celestial effects */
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

/**
 * Procedural 90° Top-Down Enemy Renderer with Character-Grade Cel Shading & Rich Micro-Details
 */
export function drawEnemyFrame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  enemy: EnemyDefinition,
  dirIndex = 2,
  frame = 0,
  overrideAngleRad?: number,
  state: 'idle' | 'walk' | 'attack' | 'hit' | 'death' = 'idle',
  attackProgress = 0
) {
  const dir = DIRECTIONS[dirIndex % 8];
  const angleRad = overrideAngleRad ?? dir.angleRad;
  const { lx, ly } = getLocalLight(angleRad);
  const rad = enemy.size;
  const animTime = frame * 0.14;
  const isDead = state === 'death';
  const isHit = state === 'hit';
  const isAttack = state === 'attack';

  // Breathing / hover bob
  const isHover =
    enemy.shapeModel.includes('drone') ||
    enemy.shapeModel.includes('wasp') ||
    enemy.shapeModel.includes('core') ||
    enemy.shapeModel.includes('phantom') ||
    enemy.shapeModel.includes('elemental') ||
    enemy.shapeModel.includes('omega') ||
    enemy.shapeModel.includes('swarm');
  const hoverY = isHover ? Math.sin(animTime * 2.8) * 3.5 : 0;
  const breath = isDead ? 1.0 : 1.0 + Math.sin(animTime * 2.2) * 0.035;

  ctx.save();
  ctx.translate(cx, cy + hoverY);

  // 1. DUAL-LAYER GROUND PENUMBRA SHADOW
  ctx.save();
  const shadowOffsetY = isHover ? 6.5 : 4.2;
  const shadowSpread = isHover ? 1.35 : 1.15;
  const shadowAlpha = isHover ? 0.22 : 0.36;

  // Outer soft ambient occlusion
  ctx.translate(3.0, shadowOffsetY);
  ctx.fillStyle = `rgba(10, 14, 24, ${shadowAlpha * 0.6})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rad * shadowSpread * 1.18, rad * shadowSpread * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep contact shadow core
  ctx.fillStyle = `rgba(8, 10, 18, ${shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rad * 0.92, rad * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. FACING ROTATION & ANIMATION STRETCH
  ctx.save();
  ctx.rotate(angleRad);
  ctx.scale(breath, breath);

  // Attack recoil or forward lunge
  if (isAttack || attackProgress > 0) {
    const lunge = (attackProgress > 0 ? attackProgress : Math.sin(animTime * 6)) * 4.5;
    ctx.translate(lunge, 0);
  }

  // Hit reaction / Death fading
  if (isHit) {
    ctx.filter = 'brightness(2.2) drop-shadow(0 0 8px #FFFFFF)';
  } else if (isDead) {
    ctx.globalAlpha = 0.55;
    ctx.filter = 'grayscale(0.85) contrast(0.9)';
  }

  const { bodyColor, accentColor, eyeColor, energyColor, shapeModel, category } = enemy;

  // OUTLINE STYLES MATCHING HERO STANDARDS
  const OUTLINE_DARK = '#0D111A';
  const OUTLINE_THICK = 2.2;

  // =========================================================================
  // CATEGORY 1: CYBER-MECHS (High-Tech Armored Machinery & Glowing Circuits)
  // =========================================================================
  if (category === 'cyber_mech') {
    if (shapeModel === 'spider_quad') {
      // 4 Heavy Articulated Hydraulic Spider Legs
      const legStride = Math.sin(animTime * 3.5) * 0.42;
      [
        { a: -0.92 + legStride, d: rad * 1.45 },
        { a: 0.92 - legStride, d: rad * 1.45 },
        { a: -2.25 - legStride, d: rad * 1.45 },
        { a: 2.25 + legStride, d: rad * 1.45 },
      ].forEach((leg) => {
        const lxCoord = Math.cos(leg.a) * leg.d;
        const lyCoord = Math.sin(leg.a) * leg.d;

        // Thigh piston
        ctx.strokeStyle = '#181E29';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(lxCoord * 0.55, lyCoord * 0.65);
        ctx.stroke();

        // Hydraulic silver rod
        ctx.strokeStyle = '#D1D5DB';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(lxCoord * 0.25, lyCoord * 0.3);
        ctx.lineTo(lxCoord * 0.65, lyCoord * 0.75);
        ctx.stroke();

        // Shin & footpad
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(lxCoord * 0.55, lyCoord * 0.65);
        ctx.lineTo(lxCoord, lyCoord);
        ctx.stroke();

        // Magnetic footpad
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(lxCoord, lyCoord, 3.2, 0, Math.PI * 2);
        ctx.fill();
        drawBevelHighlight(ctx, lxCoord - 1, lyCoord - 1, lxCoord + 1, lyCoord + 1, '#FFFFFF', 1.2);
      });

      // Armored Hexagonal Hull Chassis
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.95, rad * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Top Armor Plate with Rivets
      ctx.fillStyle = shadeColor(bodyColor, 0.15);
      ctx.beginPath();
      ctx.ellipse(-rad * 0.1, 0, rad * 0.65, rad * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      drawRivet(ctx, -rad * 0.5, -rad * 0.3, 2.2, bodyColor);
      drawRivet(ctx, -rad * 0.5, rad * 0.3, 2.2, bodyColor);

      // Twin Pod Missile Launchers
      [-rad * 0.52, rad * 0.52].forEach((py) => {
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = OUTLINE_DARK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(rad * 0.05, py - 4.5, 12, 9, 2.5);
        ctx.fill();
        ctx.stroke();

        // 3 Red Micro-Missile warheads inside pod
        [-2.5, 0, 2.5].forEach((my) => {
          ctx.fillStyle = energyColor;
          ctx.beginPath();
          ctx.arc(rad * 0.05 + 10, py + my, 1.4, 0, Math.PI * 2);
          ctx.fill();
        });
      });

      // Front Optic Lens with Scanning Laser Eye
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(rad * 0.5, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(rad * 0.55, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, rad * 0.55, 0, 11, eyeColor, 0.85);

      // Specular Glint
      drawBevelHighlight(ctx, -rad * 0.4, -rad * 0.55, rad * 0.3, -rad * 0.65, '#FFFFFF', 1.8, 0.7);
    } else if (shapeModel === 'roller_orb') {
      // Armored Spherical Juggernaut with Spinning Gyro Ring
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.45, -0.35);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Spinning Outer Hazard Gear Tread
      ctx.save();
      ctx.rotate(animTime * 4.5);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.76, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Core Power Reactor Ring
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Blinking Danger Optic
      const pulse = Math.sin(animTime * 8) > 0 ? 1 : 0.45;
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, 0, 0, 14, eyeColor, 0.9 * pulse);

      // Curved Specular Gloss
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.65, -2.1, -1.1);
      ctx.stroke();
    } else if (shapeModel === 'drone_tri') {
      // Aerodynamic Stealth Triangular Drone
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.moveTo(rad * 1.3, 0);
      ctx.lineTo(-rad * 0.85, -rad * 0.95);
      ctx.lineTo(-rad * 0.45, 0);
      ctx.lineTo(-rad * 0.85, rad * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dual Wingtip Jet Turbines with Thrust Flame
      [-rad * 0.72, rad * 0.72].forEach((ty) => {
        ctx.fillStyle = '#1F2937';
        ctx.beginPath();
        ctx.roundRect(-rad * 0.85, ty - 3.5, 9, 7, 2);
        ctx.fill();

        // Pulsing Jet Flame
        const flameLen = 8 + Math.sin(animTime * 12) * 3;
        ctx.fillStyle = energyColor;
        ctx.beginPath();
        ctx.moveTo(-rad * 0.85, ty - 2);
        ctx.lineTo(-rad * 0.85 - flameLen, ty);
        ctx.lineTo(-rad * 0.85, ty + 2);
        ctx.closePath();
        ctx.fill();
        drawGlowBloom(ctx, -rad * 0.85 - 4, ty, 8, energyColor, 0.75);
      });

      // Front Scanning Visor Sensor
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.moveTo(rad * 0.6, -5);
      ctx.lineTo(rad * 1.15, 0);
      ctx.lineTo(rad * 0.6, 5);
      ctx.closePath();
      ctx.fill();
      drawGlowBloom(ctx, rad * 0.85, 0, 10, eyeColor, 0.8);
      drawBevelHighlight(ctx, -rad * 0.6, -rad * 0.65, rad * 0.9, 0, '#FFFFFF', 1.8, 0.75);
    } else if (shapeModel === 'sniper_mech') {
      // Long-Barreled Railgun Tripod Platform
      // Stabilizer Outriggers
      [-rad * 0.6, rad * 0.6].forEach((oy) => {
        ctx.strokeStyle = '#27272A';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(-rad * 0.2, 0);
        ctx.lineTo(-rad * 0.7, oy);
        ctx.stroke();
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(-rad * 0.7, oy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Hull
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.ellipse(-rad * 0.15, 0, rad * 0.75, rad * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Extended Heavy Railgun Barrel
      ctx.fillStyle = '#18181B';
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(0, -3.5, rad * 1.5, 7, 2);
      ctx.fill();
      ctx.stroke();

      // Magnetic Induction Coils along barrel
      [rad * 0.4, rad * 0.75, rad * 1.1].forEach((bx) => {
        ctx.fillStyle = energyColor;
        ctx.fillRect(bx, -4.5, 3.2, 9);
        drawGlowBloom(ctx, bx, 0, 5, energyColor, 0.6);
      });

      // Precision Scope Lens Reflection
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(rad * 0.15, -6, 3.5, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, rad * 0.15, -6, 7, eyeColor, 0.8);
    } else if (shapeModel === 'tesla_core') {
      // Floating Electromagnetic Induction Sphere
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.5, -0.3);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Triple Orbiting Copper Induction Rings
      for (let i = 0; i < 3; i++) {
        const ringRot = animTime * (3 + i * 1.5) + (i * Math.PI) / 3;
        ctx.save();
        ctx.rotate(ringRot);
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad * 1.15, rad * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Crackling lightning spark along ring
        const sparkX = Math.cos(animTime * 8 + i) * rad * 1.15;
        const sparkY = Math.sin(animTime * 8 + i) * rad * 0.45;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 2.2, 0, Math.PI * 2);
        ctx.fill();
        drawGlowBloom(ctx, sparkX, sparkY, 8, energyColor, 0.85);
        ctx.restore();
      }

      // Blinding High-Voltage Core
      ctx.fillStyle = energyColor;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, 0, 0, 18, energyColor, 0.95);
    } else {
      // General Heavy / Behemoth / Pyro / Mortar Mech Platform
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.roundRect(-rad * 0.85, -rad * 0.85, rad * 1.7, rad * 1.7, 7);
      ctx.fill();
      ctx.stroke();

      // Heavy Reinforced Shoulder Pauldrons
      [-rad * 0.82, rad * 0.82].forEach((sy) => {
        ctx.fillStyle = accentColor;
        ctx.strokeStyle = OUTLINE_DARK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-rad * 0.4, sy - 5, rad * 0.95, 10, 3);
        ctx.fill();
        ctx.stroke();
        drawRivet(ctx, 0, sy, 2.0, accentColor);
      });

      // Heavy Weapon Barrels / Cannons
      ctx.fillStyle = '#181E29';
      ctx.beginPath();
      ctx.roundRect(rad * 0.35, -rad * 0.48, rad * 0.8, 6, 2);
      ctx.roundRect(rad * 0.35, rad * 0.48 - 6, rad * 0.8, 6, 2);
      ctx.fill();

      // Center Cockpit Dome with Glowing Visor
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(rad * 0.15, 0, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.ellipse(rad * 0.2, 0, 4.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, rad * 0.2, 0, 13, eyeColor, 0.85);

      // Highlight bevels on armor plate edges
      drawBevelHighlight(ctx, -rad * 0.75, -rad * 0.8, rad * 0.65, -rad * 0.8, '#FFFFFF', 1.8, 0.6);
    }
  }

  // =========================================================================
  // CATEGORY 2: ALIEN XENOIDS (Bioluminescent Chitin, Carapaces & Pustules)
  // =========================================================================
  else if (category === 'alien_swarm') {
    if (shapeModel === 'acid_slug' || shapeModel === 'pustule_sporer') {
      // Undulating Translucent Grub Body with Organic Slime Sheen
      const wiggle = Math.sin(animTime * 3.6) * 3.5;
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.42, -0.32);
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.ellipse(-rad * 0.55 + wiggle * 0.3, 0, rad * 0.65, rad * 0.5, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 0, rad * 0.88, rad * 0.7, 0, 0, Math.PI * 2);
      ctx.ellipse(rad * 0.55, 0, rad * 0.75, rad * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pulsing Bioluminescent Acid Blisters / Pustules
      [
        { x: -rad * 0.25, y: -rad * 0.35, r: 4.8 },
        { x: 0.15, y: rad * 0.32, r: 5.6 },
        { x: -rad * 0.45, y: rad * 0.22, r: 3.8 },
      ].forEach((p) => {
        const pulseR = p.r + Math.sin(animTime * 5 + p.x) * 1.2;
        ctx.fillStyle = energyColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pulseR, 0, Math.PI * 2);
        ctx.fill();
        drawGlowBloom(ctx, p.x, p.y, pulseR * 2.2, energyColor, 0.65);
        // Specular glistening shine on blister
        drawBevelHighlight(ctx, p.x - 1.5, p.y - 1.5, p.x - 0.5, p.y - 0.5, '#FFFFFF', 1.4, 0.85);
      });

      // Serrated Organic Mandibles
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(rad * 0.95, -7);
      ctx.lineTo(rad * 1.45, -2);
      ctx.moveTo(rad * 0.95, 7);
      ctx.lineTo(rad * 1.45, 2);
      ctx.stroke();

      // Cluster of 4 Alien Eyes
      [
        { y: -4.5, r: 2.4 },
        { y: 4.5, r: 2.4 },
        { y: -2.0, r: 1.8 },
        { y: 2.0, r: 1.8 },
      ].forEach((ey) => {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(rad * 0.88, ey.y, ey.r, 0, Math.PI * 2);
        ctx.fill();
      });
      drawGlowBloom(ctx, rad * 0.9, 0, 9, eyeColor, 0.7);
    } else if (shapeModel === 'void_stalker') {
      // Sleek Crescent-Headed Xenomorph with Bioluminescent Stripes
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.45, -0.38);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      // Swept-back elongated crescent skull
      ctx.moveTo(rad * 1.35, 0);
      ctx.quadraticCurveTo(rad * 0.3, -rad * 1.05, -rad * 0.95, -rad * 0.55);
      ctx.quadraticCurveTo(-rad * 1.25, 0, -rad * 0.95, rad * 0.55);
      ctx.quadraticCurveTo(rad * 0.3, rad * 1.05, rad * 1.35, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bioluminescent Tiger Stripes on Carapace
      ctx.strokeStyle = energyColor;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      [-rad * 0.5, -rad * 0.15, rad * 0.2].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx, -rad * 0.5);
        ctx.lineTo(sx + 5, 0);
        ctx.lineTo(sx, rad * 0.5);
        ctx.stroke();
      });

      // Dual Razor Mantis Scythe Claws
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rad * 0.6, -rad * 0.5);
      ctx.lineTo(rad * 1.3, -rad * 0.85);
      ctx.lineTo(rad * 1.55, -rad * 0.3);
      ctx.moveTo(rad * 0.6, rad * 0.5);
      ctx.lineTo(rad * 1.3, rad * 0.85);
      ctx.lineTo(rad * 1.55, rad * 0.3);
      ctx.stroke();

      // Barbed Stinger Tail on back
      ctx.strokeStyle = shadeColor(bodyColor, -0.3);
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.8, 0);
      ctx.quadraticCurveTo(-rad * 1.4, -4, -rad * 1.6, 0);
      ctx.stroke();

      // Glowing predatory eye slits
      ctx.fillStyle = eyeColor;
      [-4.5, 4.5].forEach((ey) => {
        ctx.beginPath();
        ctx.ellipse(rad * 0.95, ey, 3.2, 1.4, 0.2 * Math.sign(ey), 0, Math.PI * 2);
        ctx.fill();
      });
      drawGlowBloom(ctx, rad * 0.95, 0, 11, eyeColor, 0.8);
      drawBevelHighlight(ctx, -rad * 0.4, -rad * 0.7, rad * 0.8, -rad * 0.4, '#FFFFFF', 1.8, 0.7);
    } else if (shapeModel === 'hive_drone' || shapeModel === 'plasma_wasp') {
      // 4 Rapidly Fluttering Translucent Wings
      const wingFlutter = Math.sin(animTime * 18) * 0.45;
      [
        { a: -1.25 + wingFlutter, len: rad * 1.55 },
        { a: 1.25 - wingFlutter, len: rad * 1.55 },
        { a: -1.85 - wingFlutter, len: rad * 1.2 },
        { a: 1.85 + wingFlutter, len: rad * 1.2 },
      ].forEach((w) => {
        const wx = Math.cos(w.a) * w.len;
        const wy = Math.sin(w.a) * w.len;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.strokeStyle = energyColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(wx * 0.55, wy * 0.55, w.len * 0.55, w.len * 0.22, w.a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Thorax & Glowing Abdomen Chamber
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.ellipse(-rad * 0.3, 0, rad * 0.65, rad * 0.48, 0, 0, Math.PI * 2);
      ctx.ellipse(rad * 0.35, 0, rad * 0.55, rad * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bio-Plasma Abdomen Bulb
      ctx.fillStyle = energyColor;
      ctx.beginPath();
      ctx.arc(-rad * 0.65, 0, rad * 0.35, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, -rad * 0.65, 0, rad * 0.75, energyColor, 0.85);

      // Giant Emerald / Amber Compound Eyes
      [-5, 5].forEach((ey) => {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(rad * 0.65, ey, 4.2, 0, Math.PI * 2);
        ctx.fill();
        drawBevelHighlight(ctx, rad * 0.6, ey - 2, rad * 0.72, ey - 0.5, '#FFFFFF', 1.3);
      });
    } else {
      // Armored Scarab / Tentacle Horror / Hive Sovereign
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.moveTo(rad * 1.3, 0);
      ctx.quadraticCurveTo(rad * 0.4, -rad * 0.95, -rad * 0.9, -rad * 0.55);
      ctx.quadraticCurveTo(-rad * 1.15, 0, -rad * 0.9, rad * 0.55);
      ctx.quadraticCurveTo(rad * 0.4, rad * 0.95, rad * 1.3, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Giant Horn / Carapace Crest
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rad * 0.8, -5);
      ctx.lineTo(rad * 1.55, 0);
      ctx.lineTo(rad * 0.8, 5);
      ctx.stroke();

      // Glowing Dorsal Spine Gems
      [-rad * 0.5, -rad * 0.1, rad * 0.3].forEach((sx) => {
        ctx.fillStyle = energyColor;
        ctx.beginPath();
        ctx.arc(sx, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
      drawGlowBloom(ctx, rad * 0.8, 0, 12, eyeColor, 0.7);
      drawBevelHighlight(ctx, -rad * 0.4, -rad * 0.65, rad * 0.65, -rad * 0.4, '#FFFFFF', 1.8, 0.7);
    }
  }

  // =========================================================================
  // CATEGORY 3: ANCIENT MYSTICS (Runic Stonework, Occult Robes & Magic Halos)
  // =========================================================================
  else if (category === 'ancient_mystic') {
    if (shapeModel === 'stone_golem') {
      // Chiseled Ancient Granite Monolith with Glowing Inscribed Runes
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.35, -0.35);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.85, -rad * 0.85);
      ctx.lineTo(rad * 0.85, -rad * 0.7);
      ctx.lineTo(rad * 1.0, rad * 0.7);
      ctx.lineTo(-rad * 0.9, rad * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crack lines in stone
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.4, -rad * 0.6);
      ctx.lineTo(-rad * 0.1, -rad * 0.2);
      ctx.lineTo(rad * 0.3, -rad * 0.3);
      ctx.stroke();

      // Ancient Glowing Runic Glyph Inscription
      ctx.strokeStyle = energyColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(rad * 0.45, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-rad * 0.45, 0);
      ctx.closePath();
      ctx.moveTo(0, -8);
      ctx.lineTo(0, 8);
      ctx.stroke();
      drawGlowBloom(ctx, 0, 0, 16, energyColor, 0.85);

      // Floating Detached Stone Fists (floating at sides)
      [-rad * 0.9, rad * 0.9].forEach((fy) => {
        const fistBob = Math.sin(animTime * 3 + fy) * 2;
        ctx.fillStyle = shadeColor(bodyColor, 0.15);
        ctx.strokeStyle = OUTLINE_DARK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(rad * 0.4, fy + fistBob - 6, 12, 12, 3);
        ctx.fill();
        ctx.stroke();
        drawRivet(ctx, rad * 0.4 + 6, fy + fistBob, 2.0, bodyColor);
      });
    } else if (shapeModel === 'frost_elemental') {
      // Jagged Floating Glacial Ice Cluster
      ctx.save();
      ctx.rotate(animTime * 0.8);
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.6, -0.25);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      drawStar(ctx, 0, 0, 6, rad * 1.05, rad * 0.55);
      ctx.fill();
      ctx.stroke();

      // Orbiting Sub-Zero Frost Needles
      for (let i = 0; i < 4; i++) {
        const fa = animTime * 3 + (i * Math.PI) / 2;
        const fx = Math.cos(fa) * rad * 1.35;
        const fy = Math.sin(fa) * rad * 1.35;
        ctx.fillStyle = energyColor;
        drawStar(ctx, fx, fy, 4, 4.5, 1.8, fa);
        ctx.fill();
        drawGlowBloom(ctx, fx, fy, 8, energyColor, 0.7);
      }
      ctx.restore();

      // Diamond-Faceted Pure Ice Core
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, 0, 0, 16, energyColor, 0.95);
    } else {
      // Occult Sorcerer / Lich / Necromancer / Dark Knight
      // Flowing Velvet Cloak & Cowl
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Flowing Dark Hood / Cowl
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.45, -rad * 0.75);
      ctx.quadraticCurveTo(rad * 0.8, 0, -rad * 0.45, rad * 0.75);
      ctx.closePath();
      ctx.fill();

      // Glowing Spectral Eyes from dark void of hood
      [-4.5, 4.5].forEach((ey) => {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(rad * 0.3, ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
        drawGlowBloom(ctx, rad * 0.3, ey, 8, eyeColor, 0.9);
      });

      // Triple Orbiting Soul Wisps
      for (let i = 0; i < 3; i++) {
        const oa = animTime * 2.8 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(oa) * rad * 1.25;
        const oy = Math.sin(oa) * rad * 1.25;
        ctx.fillStyle = energyColor;
        drawStar(ctx, ox, oy, 4, 4.2, 1.5, oa);
        ctx.fill();
        drawGlowBloom(ctx, ox, oy, 9, energyColor, 0.75);
      }
      drawBevelHighlight(ctx, -rad * 0.4, -rad * 0.7, rad * 0.4, -rad * 0.5, '#FFFFFF', 1.6, 0.65);
    }
  }

  // =========================================================================
  // CATEGORY 4: PLAGUE MUTANTS (Grotesque Flesh, Bone Spikes & Toxic Vats)
  // =========================================================================
  else if (category === 'plague_mutant') {
    // Asymmetric Bloated Fleshy Torso with Veins & Gas Boils
    ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.3, -0.32);
    ctx.strokeStyle = '#270A0A';
    ctx.lineWidth = OUTLINE_THICK;
    ctx.beginPath();
    ctx.ellipse(0, 0, rad * 0.96, rad * 0.82, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rusted Meat Hook / Giant Cleaver / Scythe Arm
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rad * 0.7, -rad * 0.4);
    ctx.lineTo(rad * 1.4, -rad * 0.65);
    ctx.lineTo(rad * 1.55, -rad * 0.3);
    ctx.moveTo(rad * 0.7, rad * 0.4);
    ctx.lineTo(rad * 1.4, rad * 0.65);
    ctx.stroke();

    // Swollen Toxic Bile Pustules with Specular Drops
    [
      { x: -rad * 0.28, y: -rad * 0.3, r: 5.2 },
      { x: 0.22, y: rad * 0.38, r: 5.8 },
      { x: -rad * 0.4, y: rad * 0.15, r: 4.2 },
    ].forEach((b) => {
      const pulseR = b.r + Math.sin(animTime * 6 + b.x) * 1.2;
      ctx.fillStyle = energyColor;
      ctx.beginPath();
      ctx.arc(b.x, b.y, pulseR, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, b.x, b.y, pulseR * 2.0, energyColor, 0.6);
      drawBevelHighlight(ctx, b.x - 1.5, b.y - 1.5, b.x - 0.5, b.y - 0.5, '#FFFFFF', 1.4, 0.85);
    });

    // Surgical Sutures / Stitches across rotting skin
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-rad * 0.5, -rad * 0.1);
    ctx.lineTo(rad * 0.3, 0);
    ctx.stroke();
    [-rad * 0.3, -rad * 0.1, rad * 0.1].forEach((stX) => {
      ctx.beginPath();
      ctx.moveTo(stX, -4);
      ctx.lineTo(stX, 4);
      ctx.stroke();
    });

    // Feral Bloodshot Eyes
    [-4.5, 4.5].forEach((ey) => {
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(rad * 0.72, ey, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    drawGlowBloom(ctx, rad * 0.72, 0, 9, eyeColor, 0.8);
  }

  // =========================================================================
  // CATEGORY 5: SHADOW SYNDICATE & COSMIC CULT (Cyber-Ninjas, Void Blades)
  // =========================================================================
  else {
    if (shapeModel === 'omega_void') {
      // Cosmic Singularity Event Horizon Boss
      ctx.save();
      ctx.rotate(animTime * 1.2);

      // Swirling Dark Matter Accretion Ring
      const gVoid = ctx.createRadialGradient(0, 0, rad * 0.3, 0, 0, rad * 1.35);
      gVoid.addColorStop(0, '#000000');
      gVoid.addColorStop(0.5, energyColor);
      gVoid.addColorStop(0.85, accentColor);
      gVoid.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gVoid;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting Planetary Fragments
      for (let i = 0; i < 5; i++) {
        const pa = animTime * 2.5 + (i * Math.PI * 2) / 5;
        const px = Math.cos(pa) * rad * 1.15;
        const py = Math.sin(pa) * rad * 1.15;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fill();
        drawGlowBloom(ctx, px, py, 7, energyColor, 0.8);
      }
      ctx.restore();

      // Blinding Central Cosmic Eye
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, 0, 0, 18, eyeColor, 0.95);
    } else {
      // Stealth Cyber-Ninja / Shock Trooper / Void Assassin
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.45, -0.32);
      ctx.strokeStyle = OUTLINE_DARK;
      ctx.lineWidth = OUTLINE_THICK;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.88, rad * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing Neon Energy Blade / Katana
      ctx.strokeStyle = energyColor;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rad * 0.45, -rad * 0.72);
      ctx.lineTo(rad * 1.45, -rad * 0.22);
      ctx.stroke();
      drawGlowBloom(ctx, rad * 1.25, -rad * 0.32, 10, energyColor, 0.85);

      // Trailing Blade Arc
      ctx.strokeStyle = `${energyColor}66`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rad * 0.6, -rad * 0.5, 14, -0.8, 0.4);
      ctx.stroke();

      // Sleek Single-Strip High-Tech Tactical Visor
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.roundRect(rad * 0.48, -6, 5, 12, 2.5);
      ctx.fill();
      drawGlowBloom(ctx, rad * 0.52, 0, 12, eyeColor, 0.9);

      // Syndicate Pauldron Rank Insignias
      ctx.fillStyle = accentColor;
      [-rad * 0.55, rad * 0.55].forEach((py) => {
        ctx.beginPath();
        ctx.arc(-rad * 0.45, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
        drawRivet(ctx, -rad * 0.45, py, 1.8, accentColor);
      });

      // Metallic Specular Rim Glint
      drawBevelHighlight(ctx, -rad * 0.4, -rad * 0.68, rad * 0.4, -rad * 0.55, '#FFFFFF', 1.8, 0.75);
    }
  }

  // =========================================================================
  // 3. ATTACK CHARGE & MUZZLE FLARE EFFECT
  // =========================================================================
  if (isAttack || attackProgress > 0) {
    const flashSize = rad * (1.3 + attackProgress * 0.9);
    drawGlowBloom(ctx, rad * 1.05, 0, flashSize, energyColor, 0.95);

    // Muzzle blast spikes
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(rad * 0.9, 0);
    ctx.lineTo(rad * 1.05 + flashSize * 0.6, 0);
    ctx.moveTo(rad * 1.0, -flashSize * 0.3);
    ctx.lineTo(rad * 1.0, flashSize * 0.3);
    ctx.stroke();
  }

  ctx.restore(); // end facing rotation
  ctx.restore(); // end center translate
}

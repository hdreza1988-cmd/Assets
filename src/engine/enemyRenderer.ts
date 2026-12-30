import { DIRECTIONS } from '../data/presets';
import { EnemyDefinition } from '../types/enemy';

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

function shadeColor(hex: string, amount: number): string {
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

function makeLitGrad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  baseHex: string,
  lx: number,
  ly: number,
  highlight = 0.35,
  shadow = -0.28
): CanvasGradient {
  const hx = x + lx * r * 0.44;
  const hy = y + ly * r * 0.44;
  const g = ctx.createRadialGradient(hx, hy, r * 0.08, x, y, r * 1.15);
  g.addColorStop(0, shadeColor(baseHex, highlight));
  g.addColorStop(0.55, baseHex);
  g.addColorStop(1, shadeColor(baseHex, shadow));
  return g;
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 0.4
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(0.5, `${color}88`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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

/**
 * Procedural 90° Top-Down Enemy Renderer for all 50 unique Enemy Models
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
  const lx = -0.55;
  const ly = -0.75;
  const rad = enemy.size;
  const animTime = frame * 0.12;
  const isDead = state === 'death';
  const isHit = state === 'hit';
  const isAttack = state === 'attack';

  ctx.save();
  ctx.translate(cx, cy);

  // 1. Directional ground contact shadow
  ctx.save();
  ctx.translate(3.0, 4.5);
  ctx.fillStyle = 'rgba(15, 18, 30, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rad * 1.15, rad * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rotate to facing angle
  ctx.save();
  ctx.rotate(angleRad);

  // If hit, flash white
  if (isHit) {
    ctx.filter = 'brightness(1.8) drop-shadow(0 0 6px #FFFFFF)';
  } else if (isDead) {
    ctx.globalAlpha = 0.65;
    ctx.filter = 'grayscale(0.8)';
  }

  const { bodyColor, accentColor, eyeColor, energyColor, shapeModel, category } = enemy;

  // Specific Procedural Top-Down Model Geometry
  if (category === 'cyber_mech') {
    // ---------------- MECH SHAPES ----------------
    if (shapeModel === 'spider_quad') {
      // 4 articulated walking spider legs
      const legStride = Math.sin(animTime * 3) * 0.35;
      [
        { a: -0.85 + legStride, d: rad * 1.35 },
        { a: 0.85 - legStride, d: rad * 1.35 },
        { a: -2.3 - legStride, d: rad * 1.35 },
        { a: 2.3 + legStride, d: rad * 1.35 },
      ].forEach((leg) => {
        const lx = Math.cos(leg.a) * leg.d;
        const ly = Math.sin(leg.a) * leg.d;
        ctx.strokeStyle = '#1F2937';
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(lx * 0.55, ly * 0.7);
        ctx.lineTo(lx, ly);
        ctx.stroke();

        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(lx, ly, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Chassis hull
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.9, rad * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Twin missile pod mounts
      [-rad * 0.45, rad * 0.45].forEach((py) => {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.roundRect(rad * 0.15, py - 3, 10, 6, 2);
        ctx.fill();
        ctx.stroke();
      });

      // Central glowing red sensor eye
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(rad * 0.45, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      drawGlow(ctx, rad * 0.45, 0, 8, eyeColor, 0.6);
    } else if (shapeModel === 'roller_orb') {
      // Rolling spherical bomb
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.4, -0.3);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hazard hazard stripes / ring
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.65, animTime * 4, animTime * 4 + Math.PI * 1.5);
      ctx.stroke();

      // Blinking red central danger eye
      const blink = Math.sin(animTime * 8) > 0 ? 1 : 0.4;
      ctx.fillStyle = eyeColor;
      ctx.globalAlpha = blink;
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawGlow(ctx, 0, 0, 12, eyeColor, 0.7 * blink);
    } else if (shapeModel === 'drone_tri') {
      // Sleek triangular sentinel drone
      const bob = Math.sin(animTime * 3) * 1.8;
      ctx.translate(0, bob);
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rad * 1.15, 0);
      ctx.lineTo(-rad * 0.85, -rad * 0.85);
      ctx.lineTo(-rad * 0.45, 0);
      ctx.lineTo(-rad * 0.85, rad * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wingthrusters
      [-rad * 0.65, rad * 0.65].forEach((ty) => {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.ellipse(-rad * 0.75, ty, 3.5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        drawGlow(ctx, -rad * 0.85, ty, 6, energyColor, 0.5);
      });

      // Front visor scanner
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(rad * 0.5, -4);
      ctx.lineTo(rad * 1.05, 0);
      ctx.lineTo(rad * 0.5, 4);
      ctx.stroke();
      drawGlow(ctx, rad * 0.85, 0, 9, eyeColor, 0.65);
    } else {
      // General heavy/boss mech (Cyber Behemoth, Shield Enforcer, Siege Mortar)
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.roundRect(-rad * 0.8, -rad * 0.8, rad * 1.6, rad * 1.6, 6);
      ctx.fill();
      ctx.stroke();

      // Reinforced shoulder armor plates
      [-rad * 0.75, rad * 0.75].forEach((sy) => {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.roundRect(-rad * 0.3, sy - 4, rad * 0.9, 8, 3);
        ctx.fill();
        ctx.stroke();
      });

      // Dual cannons / weapon barrels
      ctx.fillStyle = '#1F2937';
      ctx.beginPath();
      ctx.roundRect(rad * 0.4, -rad * 0.45, rad * 0.75, 4.5, 2);
      ctx.roundRect(rad * 0.4, rad * 0.45 - 4.5, rad * 0.75, 4.5, 2);
      ctx.fill();

      // Central cockpit / laser eye
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.ellipse(rad * 0.25, 0, 4.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGlow(ctx, rad * 0.25, 0, 11, eyeColor, 0.6);
    }
  } else if (category === 'alien_swarm') {
    // ---------------- ALIEN SWARM SHAPES ----------------
    if (shapeModel === 'acid_slug' || shapeModel === 'pustule_sporer') {
      // Undulating segmented grub / slug body
      const wiggle = Math.sin(animTime * 3) * 3.5;
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(-rad * 0.55 + wiggle * 0.3, 0, rad * 0.65, rad * 0.45, 0, 0, Math.PI * 2);
      ctx.ellipse(0, 0, rad * 0.85, rad * 0.65, 0, 0, Math.PI * 2);
      ctx.ellipse(rad * 0.55, 0, rad * 0.75, rad * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing acid blisters / pustules on back
      [
        { x: -rad * 0.2, y: -rad * 0.3, r: 3.5 },
        { x: 0.1, y: rad * 0.25, r: 4.2 },
        { x: -rad * 0.4, y: rad * 0.2, r: 3.0 },
      ].forEach((p) => {
        ctx.fillStyle = energyColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        drawGlow(ctx, p.x, p.y, p.r * 2.2, energyColor, 0.5);
      });

      // Front mandibles & multi-eyes
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(rad * 0.9, -6);
      ctx.lineTo(rad * 1.35, -2);
      ctx.moveTo(rad * 0.9, 6);
      ctx.lineTo(rad * 1.35, 2);
      ctx.stroke();

      // Clusters of yellow/red alien eyes
      [-3.5, 3.5].forEach((ey) => {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(rad * 0.85, ey, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Chitinous xenomorph / scarab / hive queen with sharp carapaces
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = '#022C22';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rad * 1.25, 0);
      ctx.quadraticCurveTo(rad * 0.4, -rad * 0.9, -rad * 0.85, -rad * 0.5);
      ctx.quadraticCurveTo(-rad * 1.1, 0, -rad * 0.85, rad * 0.5);
      ctx.quadraticCurveTo(rad * 0.4, rad * 0.9, rad * 1.25, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Horn or chitin crest
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rad * 0.7, -4);
      ctx.lineTo(rad * 1.45, 0);
      ctx.lineTo(rad * 0.7, 4);
      ctx.stroke();

      // Alien glowing spine ridge
      [-rad * 0.5, -rad * 0.1, rad * 0.3].forEach((sx) => {
        ctx.fillStyle = energyColor;
        ctx.beginPath();
        ctx.arc(sx, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });
      drawGlow(ctx, rad * 0.7, 0, 10, eyeColor, 0.6);
    }
  } else if (category === 'ancient_mystic') {
    // ---------------- ANCIENT MYSTIC SHAPES ----------------
    if (shapeModel === 'stone_golem') {
      // Rugged faceted stone block shoulders & rune chest
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.8, -rad * 0.8);
      ctx.lineTo(rad * 0.8, -rad * 0.65);
      ctx.lineTo(rad * 0.95, rad * 0.65);
      ctx.lineTo(-rad * 0.85, rad * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing carved rune symbols
      ctx.strokeStyle = energyColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(rad * 0.4, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-rad * 0.4, 0);
      ctx.closePath();
      ctx.stroke();
      drawGlow(ctx, 0, 0, 12, energyColor, 0.55);

      // Stone fists
      [-rad * 0.85, rad * 0.85].forEach((fy) => {
        ctx.fillStyle = shadeColor(bodyColor, 0.15);
        ctx.beginPath();
        ctx.arc(rad * 0.45, fy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else {
      // Robed wizard / Lich King / Phantom / Knight
      // Flowing ghostly or magical aura mantle
      ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly);
      ctx.strokeStyle = '#1E1B4B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Flowing hood / cowl
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.4, -rad * 0.7);
      ctx.quadraticCurveTo(rad * 0.7, 0, -rad * 0.4, rad * 0.7);
      ctx.closePath();
      ctx.fill();

      // Glowing spectral eyes from dark hood
      [-4.0, 4.0].forEach((ey) => {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(rad * 0.25, ey, 2.5, 0, Math.PI * 2);
        ctx.fill();
        drawGlow(ctx, rad * 0.25, ey, 7, eyeColor, 0.8);
      });

      // Floating mystic orbs orbiting
      for (let i = 0; i < 3; i++) {
        const oa = animTime * 3 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(oa) * rad * 1.15;
        const oy = Math.sin(oa) * rad * 1.15;
        ctx.fillStyle = energyColor;
        drawStar(ctx, ox, oy, 4, 3.5, 1.2, oa);
        ctx.fill();
      }
    }
  } else if (category === 'plague_mutant') {
    // ---------------- PLAGUE MUTANT SHAPES ----------------
    // Asymmetric bloated fleshy torso with stitches & boils
    ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.25, -0.28);
    ctx.strokeStyle = '#270A0A';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 0, rad * 0.95, rad * 0.8, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Grotesque bone spikes or meat hooks
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(rad * 0.7, -rad * 0.4);
    ctx.lineTo(rad * 1.25, -rad * 0.6);
    ctx.moveTo(rad * 0.7, rad * 0.4);
    ctx.lineTo(rad * 1.25, rad * 0.6);
    ctx.stroke();

    // Yellowish pus / slime boils
    [
      { x: -rad * 0.25, y: -rad * 0.25, r: 4.5 },
      { x: 0.2, y: rad * 0.35, r: 5.0 },
    ].forEach((b) => {
      ctx.fillStyle = energyColor;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Bloodshot or feral glowing eyes
    [-4, 4].forEach((ey) => {
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(rad * 0.65, ey, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // ---------------- SHADOW SYNDICATE SHAPES ----------------
    // Stealth tactical cyber-suit with glowing visor bar & energy blades
    ctx.fillStyle = makeLitGrad(ctx, 0, 0, rad, bodyColor, lx, ly, 0.35, -0.25);
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, rad * 0.85, rad * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sharp katana or tactical energy blade
    ctx.strokeStyle = energyColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(rad * 0.4, -rad * 0.65);
    ctx.lineTo(rad * 1.35, -rad * 0.2);
    ctx.stroke();
    drawGlow(ctx, rad * 1.1, -rad * 0.3, 8, energyColor, 0.6);

    // Sleek single-strip or dual tactical visor
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.roundRect(rad * 0.45, -5.5, 4.5, 11, 2);
    ctx.fill();
    drawGlow(ctx, rad * 0.5, 0, 10, eyeColor, 0.75);

    // Syndicate shoulder rank badges
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(-rad * 0.5, -rad * 0.5, 3.2, 0, Math.PI * 2);
    ctx.arc(-rad * 0.5, rad * 0.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Attack muzzle / charge glow flash if attacking
  if (isAttack || attackProgress > 0) {
    const flashSize = rad * (1.2 + attackProgress * 0.8);
    drawGlow(ctx, rad * 0.9, 0, flashSize, energyColor, 0.8);
  }

  ctx.restore(); // end dir rotation
  ctx.restore(); // end center translate
}

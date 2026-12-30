import { DIRECTIONS } from '../data/presets';
import { DragonBossDefinition, DragonVisualSpec } from '../types/dragon';
import {
  drawCelBox,
  drawCelOval,
  drawCircuitTrace,
  drawCrystalShard,
  drawDizzyStars,
  drawEnergyCore,
  drawGearPath,
  drawGlossPill,
  drawGlowBloom,
  drawGroundSigil,
  drawHaloRing,
  drawHitBurst,
  drawSparkle,
  drawStarPath,
  drawTopCrown,
  ENEMY_OUTLINE_WIDTH,
  EnemyDrawCtx,
  getLocalLight,
  HERO_OUTLINE,
  liftCartoonTone,
  makeCartoonGrad,
  makeTintedOutline,
  shadeColor,
} from './enemies/shared';

function drawDragonAura(
  ctx: CanvasRenderingContext2D,
  spec: DragonVisualSpec,
  d: EnemyDrawCtx
) {
  const { rad, t, outline, ow, glow } = { rad: d.rad, t: d.t, outline: d.outline, ow: d.ow, glow: spec.glowColor };
  switch (spec.auraExtra) {
    case 'solar_wheel': {
      ctx.save();
      ctx.rotate(t * 1.1);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.32, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        drawCrystalShard(ctx, Math.cos(a) * rad * 1.18, Math.sin(a) * rad * 1.18, rad * 0.34, rad * 0.1, a, '#FFE066', d);
      }
      ctx.restore();
      break;
    }
    case 'snowflakes': {
      for (let i = 0; i < 6; i++) {
        const a = t * 1.2 + (i * Math.PI * 2) / 6;
        const x = Math.cos(a) * rad * 1.36;
        const y = Math.sin(a) * rad * 1.36;
        drawSparkle(ctx, x, y, 4.4, '#FFFFFF', a * 1.4, 0.9);
        drawSparkle(ctx, x, y, 2.8, '#7CE7FF', a + 0.5, 0.85);
      }
      break;
    }
    case 'blossoms': {
      for (let i = 0; i < 6; i++) {
        const a = t * 1.4 + (i * Math.PI * 2) / 6;
        const x = Math.cos(a) * rad * 1.38;
        const y = Math.sin(a) * rad * 1.38;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a * 2);
        ctx.fillStyle = i % 2 === 0 ? '#FFB3C6' : '#FFF3B0';
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        drawStarPath(ctx, 0, 0, 5, 4.2, 2.1);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'gears': {
      [-1, 1].forEach((s, i) => {
        ctx.save();
        ctx.translate(-rad * 0.55, s * rad * 1.05);
        ctx.rotate(t * (i === 0 ? 1.8 : -1.8));
        ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, rad * 0.36, '#FFD166', d.lx, d.ly, 0.45, -0.25);
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        drawGearPath(ctx, 0, 0, 8, rad * 0.36, rad * 0.24);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      break;
    }
    case 'moons': {
      for (let i = 0; i < 3; i++) {
        const a = t * 1.5 + (i * Math.PI * 2) / 3;
        const x = Math.cos(a) * rad * 1.34;
        const y = Math.sin(a) * rad * 1.34;
        drawEnergyCore(ctx, x, y, rad * 0.14, '#E0E7FF', '#FFE066', d);
      }
      break;
    }
    case 'lightning_ring': {
      ctx.save();
      ctx.rotate(t * 2.2);
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16;
        const rr = rad * (1.26 + (i % 2 === 0 ? 0.12 : -0.06));
        const x = Math.cos(a) * rr;
        const y = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'floating_crystals': {
      for (let i = 0; i < 4; i++) {
        const a = t * 1.6 + (i * Math.PI) / 2;
        drawCrystalShard(ctx, Math.cos(a) * rad * 1.24, Math.sin(a) * rad * 1.24, rad * 0.34, rad * 0.12, a, glow, d);
      }
      break;
    }
    case 'mini_drones': {
      for (let i = 0; i < 3; i++) {
        const a = t * 2.2 + (i * Math.PI * 2) / 3;
        const dx = Math.cos(a) * rad * 1.32;
        const dy = Math.sin(a) * rad * 1.32;
        drawCelOval(ctx, dx, dy, rad * 0.17, rad * 0.14, '#5A6D94', d, a, true, 0.5);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(dx + Math.cos(a) * rad * 0.08, dy + Math.sin(a) * rad * 0.08, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'double_astrolabe': {
      drawHaloRing(ctx, rad * 1.38, `${spec.trimColor}CC`, d, 6, glow);
      ctx.save();
      ctx.scale(1, -1);
      drawHaloRing(ctx, rad * 1.12, `${glow}AA`, d, 4, '#FFFFFF');
      ctx.restore();
      break;
    }
    case 'cloud_puffs': {
      for (let i = 0; i < 5; i++) {
        const a = t * 0.9 + (i * Math.PI * 2) / 5;
        drawCelOval(ctx, Math.cos(a) * rad * 1.18, Math.sin(a) * rad * 1.18, rad * 0.28, rad * 0.22, '#F0F9FF', d, a, true, 0.6);
      }
      break;
    }
    default:
      break;
  }
}

function drawDragonWings(
  ctx: CanvasRenderingContext2D,
  spec: DragonVisualSpec,
  d: EnemyDrawCtx
) {
  const { rad, t, ow, outline } = d;
  const span = rad * spec.wingSpan;
  const flap = Math.sin(t * 5.2) * 0.16 + (d.isAttack ? 0.14 : 0);
  const pCol = liftCartoonTone(spec.primaryColor, 0.34);
  const sCol = liftCartoonTone(spec.secondaryColor, 0.48);

  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.translate(rad * 0.12, side * rad * 0.32);
    ctx.rotate(side * flap);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (spec.wingStyle === 'feathered') {
      // 3 layered radiant feathered phoenix/angelic dragon wing tiers!
      for (let i = 0; i < 3; i++) {
        const len = span * (1.0 - i * 0.18);
        const wid = rad * (0.28 - i * 0.04);
        const ang = side * (1.42 + i * 0.34);
        ctx.save();
        ctx.rotate(ang);
        const fg = ctx.createLinearGradient(0, 0, len, 0);
        fg.addColorStop(0, pCol);
        fg.addColorStop(0.6, sCol);
        fg.addColorStop(1, spec.glowColor);
        ctx.fillStyle = fg;
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.55, -wid * side, len, 0);
        ctx.quadraticCurveTo(len * 0.65, wid * 0.7 * side, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Subtle wing sparkle
      drawSparkle(ctx, -span * 0.18, side * span * 0.88, 3.6, '#FFFFFF', 0.25, 0.85);
    } else if (spec.wingStyle === 'crystal') {
      // Faceted stained-glass diamond prism wings!
      for (let i = 0; i < 3; i++) {
        const ang = side * (1.36 + i * 0.36);
        const len = span * (0.98 - i * 0.16);
        drawCrystalShard(ctx, 0, 0, len, rad * 0.2, ang, i === 1 ? sCol : pCol, d);
      }
      drawSparkle(ctx, -span * 0.12, side * span * 0.76, 4.2, '#FFFFFF', 0.3, 0.92);
    } else if (spec.wingStyle === 'holo_mech') {
      // Futuristic angular cyber-dragon jet wings with glowing plasma vents!
      ctx.fillStyle = makeCartoonGrad(ctx, -span * 0.2, side * span * 0.6, span, pCol, d.lx, d.ly, 0.48, -0.22);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.22, 0);
      ctx.lineTo(rad * 0.35, side * span * 0.96);
      ctx.lineTo(-rad * 0.25, side * span * 0.86);
      ctx.lineTo(-rad * 0.58, side * span * 0.45);
      ctx.lineTo(-rad * 0.48, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing plasma trailing fin
      ctx.fillStyle = `${spec.glowColor}88`;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.1, side * span * 0.84);
      ctx.lineTo(-rad * 0.52, side * span * 0.94);
      ctx.lineTo(-rad * 0.62, side * span * 0.35);
      ctx.closePath();
      ctx.fill();
      drawCircuitTrace(ctx, rad * 0.08, side * rad * 0.2, rad * 0.12, side * span * 0.52, -rad * 0.18, side * span * 0.74, spec.glowColor);
    } else if (spec.wingStyle === 'butterfly') {
      // Whimsical spotted fairy/moth dragon wings!
      const wg = ctx.createRadialGradient(0, side * span * 0.45, 2, 0, side * span * 0.5, span * 0.72);
      wg.addColorStop(0, '#FFFFFF');
      wg.addColorStop(0.45, sCol);
      wg.addColorStop(1, pCol);
      ctx.fillStyle = wg;
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      // Upper big petal
      ctx.beginPath();
      ctx.ellipse(-rad * 0.02, side * span * 0.56, rad * 0.46, span * 0.52, side * -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Lower cute petal
      ctx.beginPath();
      ctx.ellipse(-rad * 0.44, side * span * 0.42, rad * 0.32, span * 0.34, side * -0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glowing eye-spot ornament
      drawCelOval(ctx, -rad * 0.06, side * span * 0.7, rad * 0.16, rad * 0.13, spec.trimColor, d, 0, false);
      drawSparkle(ctx, -rad * 0.06, side * span * 0.7, 3.0, '#FFFFFF', 0.2);
    } else if (spec.wingStyle === 'cloud') {
      // Fluffy sculpted sky-cloud spirit wings!
      [
        { x: rad * 0.06, y: side * span * 0.36, r: rad * 0.38 },
        { x: -rad * 0.14, y: side * span * 0.64, r: rad * 0.34 },
        { x: -rad * 0.38, y: side * span * 0.52, r: rad * 0.3 },
        { x: -rad * 0.24, y: side * span * 0.24, r: rad * 0.32 },
      ].forEach((c) => {
        drawCelOval(ctx, c.x, c.y, c.r, c.r * 0.88, sCol, d, 0, true, 0.58);
      });
    } else if (spec.wingStyle === 'blade') {
      // Sleek razor interceptor wings!
      drawCrystalShard(ctx, 0, 0, span * 1.04, rad * 0.22, side * 1.56, pCol, d);
      drawCrystalShard(ctx, -rad * 0.18, side * rad * 0.18, span * 0.76, rad * 0.15, side * 1.98, spec.trimColor, d);
    } else if (spec.wingStyle === 'nebula') {
      // Starlight galaxy wings sprinkled with twinkling stardust!
      const ng = ctx.createLinearGradient(0, 0, -rad * 0.4, side * span);
      ng.addColorStop(0, pCol);
      ng.addColorStop(0.55, sCol);
      ng.addColorStop(1, spec.glowColor);
      ctx.fillStyle = ng;
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.22, 0);
      ctx.quadraticCurveTo(rad * 0.48, side * span * 0.75, -rad * 0.18, side * span * 1.04);
      ctx.quadraticCurveTo(-rad * 0.34, side * span * 0.62, -rad * 0.68, side * span * 0.78);
      ctx.quadraticCurveTo(-rad * 0.52, side * span * 0.36, -rad * 0.58, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Twinkling constellation dots
      drawSparkle(ctx, -rad * 0.08, side * span * 0.72, 3.8, '#FFFFFF', 0.2, 0.95);
      drawSparkle(ctx, -rad * 0.34, side * span * 0.5, 2.8, '#FFE066', 0.5, 0.9);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(rad * 0.08, side * span * 0.45, 1.4, 0, Math.PI * 2);
      ctx.arc(-rad * 0.22, side * span * 0.88, 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Classic sculpted cartoon bat-dragon wing with glossy bone arm & claw tip!
      ctx.fillStyle = makeCartoonGrad(ctx, -rad * 0.2, side * span * 0.5, span * 0.9, sCol, d.lx, d.ly, 0.42, -0.25);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.2, 0);
      ctx.quadraticCurveTo(rad * 0.42, side * span * 0.7, -rad * 0.14, side * span * 1.02);
      ctx.quadraticCurveTo(-rad * 0.26, side * span * 0.66, -rad * 0.56, side * span * 0.78);
      ctx.quadraticCurveTo(-rad * 0.46, side * span * 0.44, -rad * 0.72, side * span * 0.44);
      ctx.quadraticCurveTo(-rad * 0.52, side * span * 0.18, -rad * 0.48, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Leading wing bone arm
      ctx.strokeStyle = pCol;
      ctx.lineWidth = Math.max(2.4, rad * 0.14);
      ctx.beginPath();
      ctx.moveTo(rad * 0.18, 0);
      ctx.quadraticCurveTo(rad * 0.28, side * span * 0.56, -rad * 0.14, side * span * 0.98);
      ctx.stroke();
      // Cute golden thumb-claw on wing bend
      drawCrystalShard(ctx, rad * 0.18, side * span * 0.44, rad * 0.26, rad * 0.08, side * 0.45, spec.trimColor, d);
    }

    ctx.restore();
  });
}

function drawDragonTail(
  ctx: CanvasRenderingContext2D,
  spec: DragonVisualSpec,
  d: EnemyDrawCtx
) {
  const { rad, t, ow, outline } = d;
  const wave = Math.sin(t * 4.0) * rad * 0.26;
  const pCol = liftCartoonTone(spec.primaryColor, 0.34);
  const segCount = spec.archetype === 'eastern_lung' ? 7 : 4;
  let lastX = -rad * 0.52;
  let lastY = 0;

  for (let i = 1; i <= segCount; i++) {
    const f = i / segCount;
    const tx = -rad * (0.52 + f * (spec.archetype === 'eastern_lung' ? 1.18 : 0.88));
    const ty = Math.sin(t * 4.0 - i * 0.75) * rad * (0.14 + f * 0.26);
    const sr = rad * (0.36 - f * 0.22);
    drawCelOval(ctx, tx, ty, Math.max(3, sr * 1.18), Math.max(2.6, sr), pCol, d, 0, i % 2 === 1, 0.48);
    // Cute dorsal spine gem on tail
    if (i < segCount) {
      drawCelOval(ctx, tx, ty, Math.max(1.6, sr * 0.4), Math.max(1.6, sr * 0.4), spec.trimColor, d, 0, false);
    }
    lastX = tx;
    lastY = ty;
  }

  // Tail tip ornament!
  ctx.save();
  ctx.translate(lastX, lastY);
  const tipAngle = Math.PI + wave * 0.015;
  ctx.rotate(tipAngle);

  if (spec.tailStyle === 'flame_plume') {
    drawGlowBloom(ctx, rad * 0.22, 0, rad * 0.58, spec.glowColor, 0.72);
    ctx.fillStyle = '#FF7B00';
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow;
    drawStarPath(ctx, rad * 0.18, 0, 5, rad * 0.36, rad * 0.18, t * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF07C';
    ctx.beginPath();
    ctx.arc(rad * 0.14, 0, rad * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.tailStyle === 'crystal_spike') {
    drawCrystalShard(ctx, -rad * 0.06, 0, rad * 0.54, rad * 0.18, 0, spec.glowColor, d);
  } else if (spec.tailStyle === 'fan_blossom') {
    [-0.5, 0, 0.5].forEach((a) => {
      drawCelOval(ctx, Math.cos(a) * rad * 0.24, Math.sin(a) * rad * 0.24, rad * 0.26, rad * 0.14, spec.secondaryColor, d, a, true, 0.56);
    });
  } else if (spec.tailStyle === 'jet_thruster') {
    drawCelBox(ctx, -rad * 0.08, -rad * 0.15, rad * 0.32, rad * 0.3, 3, '#4B5675', d);
    drawGlowBloom(ctx, rad * 0.35, 0, rad * 0.45, spec.glowColor, 0.78);
    drawSparkle(ctx, rad * 0.34, 0, 4.2, '#FFFFFF', t * 4);
  } else if (spec.tailStyle === 'crescent_blade') {
    drawCrystalShard(ctx, 0, -rad * 0.08, rad * 0.48, rad * 0.12, -0.45, spec.trimColor, d);
    drawCrystalShard(ctx, 0, rad * 0.08, rad * 0.48, rad * 0.12, 0.45, spec.trimColor, d);
  } else if (spec.tailStyle === 'fluffy_cloud') {
    drawCelOval(ctx, rad * 0.14, 0, rad * 0.32, rad * 0.28, '#FFFFFF', d, 0, true, 0.65);
  } else if (spec.tailStyle === 'stinger_star') {
    ctx.fillStyle = spec.trimColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow;
    drawStarPath(ctx, rad * 0.16, 0, 4, rad * 0.38, rad * 0.13, t * 2);
    ctx.fill();
    ctx.stroke();
    drawSparkle(ctx, rad * 0.16, 0, 3.8, '#FFFFFF', -t * 2);
  } else {
    // Classic spade dragon tail
    ctx.fillStyle = spec.trimColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.moveTo(0, -rad * 0.22);
    ctx.lineTo(rad * 0.42, 0);
    ctx.lineTo(0, rad * 0.22);
    ctx.lineTo(rad * 0.1, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawDragonHorns(
  ctx: CanvasRenderingContext2D,
  spec: DragonVisualSpec,
  d: EnemyDrawCtx,
  headX: number
) {
  const { rad, ow, outline } = d;
  [-1, 1].forEach((s) => {
    ctx.save();
    ctx.translate(headX - rad * 0.06, s * rad * 0.28);
    if (spec.hornStyle === 'antler_branch') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.11 + ow * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-rad * 0.36, s * rad * 0.36);
      ctx.lineTo(-rad * 0.64, s * rad * 0.56);
      ctx.moveTo(-rad * 0.36, s * rad * 0.36);
      ctx.lineTo(-rad * 0.22, s * rad * 0.62);
      ctx.stroke();
      ctx.strokeStyle = spec.trimColor;
      ctx.lineWidth = rad * 0.09;
      ctx.stroke();
    } else if (spec.hornStyle === 'crystal_crown') {
      drawCrystalShard(ctx, 0, 0, rad * 0.68, rad * 0.14, s * 2.28, spec.trimColor, d);
      drawCrystalShard(ctx, -rad * 0.08, s * rad * 0.06, rad * 0.42, rad * 0.1, s * 1.85, spec.glowColor, d);
    } else if (spec.hornStyle === 'mech_fins') {
      drawCrystalShard(ctx, 0, 0, rad * 0.72, rad * 0.13, s * 2.48, spec.trimColor, d);
    } else if (spec.hornStyle === 'crescent_moon') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.13 + ow * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-rad * 0.18, s * rad * 0.22, rad * 0.34, s > 0 ? -0.4 : -2.2, s > 0 ? 2.2 : 0.4);
      ctx.stroke();
      ctx.strokeStyle = spec.trimColor;
      ctx.lineWidth = rad * 0.11;
      ctx.stroke();
    } else if (spec.hornStyle === 'halo_spikes') {
      drawCrystalShard(ctx, 0, 0, rad * 0.58, rad * 0.13, s * 2.02, '#FFD166', d);
    } else if (spec.hornStyle === 'lightning_zigzag') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.11 + ow * 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-rad * 0.26, s * rad * 0.28);
      ctx.lineTo(-rad * 0.12, s * rad * 0.42);
      ctx.lineTo(-rad * 0.46, s * rad * 0.68);
      ctx.stroke();
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = rad * 0.09;
      ctx.stroke();
    } else if (spec.hornStyle === 'double_ram') {
      drawCelOval(ctx, -rad * 0.18, s * rad * 0.24, rad * 0.26, rad * 0.16, spec.trimColor, d, s * 0.45, true, 0.5);
    } else {
      // Classic curved royal dragon horns
      drawCrystalShard(ctx, 0, 0, rad * 0.62, rad * 0.14, s * 2.38, spec.trimColor, d);
    }
    ctx.restore();
  });
}

function drawDragonHeadAndEyes(
  ctx: CanvasRenderingContext2D,
  spec: DragonVisualSpec,
  d: EnemyDrawCtx
) {
  const { rad, t, ow, outline } = d;
  const pCol = liftCartoonTone(spec.primaryColor, 0.34);
  const headX = rad * (spec.archetype === 'eastern_lung' ? 0.58 : spec.archetype === 'wyvern_sleek' ? 0.52 : 0.46);
  const snoutLen = rad * (spec.archetype === 'tank_brute' ? 0.46 : 0.58);
  const headW = rad * (spec.archetype === 'tank_brute' ? 0.46 : 0.42);

  // Cute billowing mane collar
  if (spec.mane) {
    for (let i = -2; i <= 2; i++) {
      const my = i * rad * 0.22;
      drawCelOval(ctx, headX - rad * 0.36, my, rad * 0.22, rad * 0.17, spec.secondaryColor, d, i * 0.22, true, 0.56);
    }
  }

  // Flowing glowing Eastern dragon whiskers!
  if (spec.whiskers) {
    const ww = Math.sin(t * 5.2) * rad * 0.12;
    [-1, 1].forEach((s) => {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.0 + ow * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(headX + snoutLen * 0.72, s * rad * 0.22);
      ctx.quadraticCurveTo(headX + snoutLen * 0.9, s * rad * 0.78 + ww, headX - rad * 0.15, s * rad * 0.96 - ww);
      ctx.stroke();
      ctx.strokeStyle = spec.trimColor;
      ctx.lineWidth = 2.0;
      ctx.stroke();
    });
  }

  // Horns behind skull
  drawDragonHorns(ctx, spec, d, headX);

  // Sculpted dragon snout & cheek crest
  drawCelOval(ctx, headX + snoutLen * 0.42, 0, snoutLen * 0.68, headW * 0.68, pCol, d, 0, true, 0.5);
  // Broad glossy skull dome
  drawCelOval(ctx, headX, 0, headW * 1.12, headW * 0.98, pCol, d, 0, true, 0.54);

  // Royal jeweled crown!
  if (spec.crowned) {
    drawTopCrown(ctx, headX - rad * 0.14, 0, rad * 0.26, '#FFD166', spec.glowColor, d);
  }

  // Cute glowing dragon nostrils + tiny puff of elemental smoke!
  const puff = 0.65 + Math.sin(t * 6) * 0.35;
  [-rad * 0.11, rad * 0.11].forEach((ny) => {
    ctx.fillStyle = shadeColor(pCol, -0.45);
    ctx.beginPath();
    ctx.ellipse(headX + snoutLen * 0.85, ny, 1.8, 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!d.isDead) {
      ctx.fillStyle = `${spec.glowColor}88`;
      ctx.beginPath();
      ctx.arc(headX + snoutLen * 1.05 + puff * 2, ny * 1.4, 1.8 * puff, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Gorgeous hero-grade dragon jewel eyes!
  const eySpacing = headW * 0.52;
  const ex = headX + headW * 0.4;
  [-eySpacing, eySpacing].forEach((ey) => {
    if (d.isDead) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ex - 2.6, ey - 2.6);
      ctx.lineTo(ex + 2.6, ey + 2.6);
      ctx.moveTo(ex + 2.6, ey - 2.6);
      ctx.lineTo(ex - 2.6, ey + 2.6);
      ctx.stroke();
      return;
    }
    if (d.isHit) {
      const sgn = ey < 0 ? 1 : -1;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ex - 2.5, ey - 2.6 * sgn);
      ctx.lineTo(ex + 2.8, ey);
      ctx.lineTo(ex - 2.5, ey + 2.6 * sgn);
      ctx.stroke();
      return;
    }
    const er = Math.max(2.8, rad * 0.145);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.ellipse(ex, ey, er * 0.92, er * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Luminous iris + dragon slit pupil!
    const ig = ctx.createLinearGradient(ex - er, ey, ex + er, ey);
    ig.addColorStop(0, shadeColor(spec.glowColor, -0.35));
    ig.addColorStop(0.55, spec.glowColor);
    ig.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(ex + er * 0.22, ey, er * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(ex + er * 0.28, ey, er * 0.22, er * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    // Twin star catchlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + er * 0.36, ey - er * 0.34, er * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - er * 0.08, ey + er * 0.28, er * 0.14, 0, Math.PI * 2);
    ctx.fill();
    drawGlowBloom(ctx, ex + er * 0.2, ey, er * 2.2, spec.glowColor, 0.42);
    // Expressive regal brow ridge
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const sgn = ey < 0 ? 1 : -1;
    ctx.moveTo(ex - er * 0.45, ey - sgn * er * 0.95);
    ctx.lineTo(ex + er * 0.72, ey + sgn * er * 0.36);
    ctx.stroke();
  });

  // Dramatic elemental dragon breath cone on attack!
  if (d.isAttack && !d.isDead) {
    const prog = d.attackProgress > 0 ? d.attackProgress : 0.75;
    const bx = headX + snoutLen * 0.95;
    const len = rad * (1.2 + prog * 0.75);
    const bg = ctx.createLinearGradient(bx, 0, bx + len, 0);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(0.32, spec.glowColor);
    bg.addColorStop(1, `${spec.glowColor}00`);
    drawGlowBloom(ctx, bx + len * 0.35, 0, len * 0.85, spec.glowColor, 0.78);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(bx, -rad * 0.12);
    ctx.quadraticCurveTo(bx + len * 0.5, -rad * 0.45 * prog, bx + len, -rad * 0.28);
    ctx.lineTo(bx + len * 1.12, 0);
    ctx.lineTo(bx + len, rad * 0.28);
    ctx.quadraticCurveTo(bx + len * 0.5, rad * 0.45 * prog, bx, rad * 0.12);
    ctx.closePath();
    ctx.fill();
    drawSparkle(ctx, bx + len * 0.55, Math.sin(t * 15) * rad * 0.15, 5.2, '#FFFFFF', t * 4);
  }
}

/**
 * Draws any of the 50 bespoke Fantasy/Sci-Fi/Cartoon Dragon Bosses!
 * Strictly uses delicate 0.5px tinted cartoon outlines matching the heroes.
 */
export function drawDragonBossFrame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  boss: DragonBossDefinition,
  dirIndex = 2,
  frame = 0,
  overrideAngleRad?: number,
  state: 'idle' | 'walk' | 'attack' | 'hit' | 'death' = 'idle',
  attackProgress = 0
) {
  const dir = DIRECTIONS[dirIndex % 8];
  const angleRad = overrideAngleRad ?? dir.angleRad;
  const { lx, ly } = getLocalLight(angleRad);
  const rad = boss.size;
  const t = frame * 0.14;
  const isDead = state === 'death';
  const isHit = state === 'hit';
  const isAttack = state === 'attack' || attackProgress > 0.05;
  const isWalk = state === 'walk';
  const spec = boss.dragonSpec;

  const hoverY = isDead ? 0 : Math.sin(t * 2.5) * 3.4;
  const scaleBreath = isDead ? 1 : 1 + Math.sin(t * 2.2) * 0.03;

  ctx.save();
  ctx.translate(cx, cy + hoverY);

  // Soft plum-navy ground contact shadow
  ctx.save();
  ctx.translate(3, 8 - hoverY * 0.45);
  ctx.fillStyle = isDead ? 'rgba(26, 18, 48, 0.16)' : 'rgba(26, 18, 48, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rad * 1.18, rad * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Grand magic sigil beneath every Dragon Boss
  if (!isDead) {
    drawGlowBloom(ctx, 0, 0, rad * 1.75, spec.glowColor, 0.24);
    drawGroundSigil(
      ctx,
      rad * 1.12,
      t,
      spec.glowColor,
      boss.clan === 'cyber_mecha' ? 'tech' : boss.clan === 'cosmic_mythic' ? 'cosmic' : boss.clan === 'nature_storm' ? 'bio' : 'arcane',
      0.58
    );
  }

  ctx.save();
  ctx.rotate(angleRad);
  ctx.scale(isHit ? 0.9 : scaleBreath, isHit ? 1.12 : 1 / scaleBreath);
  if (isAttack) ctx.translate(4.5, 0);
  else if (isHit) ctx.translate(-3.5, 0);
  if (isDead) ctx.globalAlpha = 0.68;

  const liftedPrimary = liftCartoonTone(spec.primaryColor, 0.34);
  const ow = ENEMY_OUTLINE_WIDTH; // strict 0.5px hero outline!
  const outline = makeTintedOutline(liftedPrimary) || HERO_OUTLINE;

  const d: EnemyDrawCtx = {
    ctx,
    rad,
    t,
    lx,
    ly,
    ow,
    outline,
    body: liftedPrimary,
    accent: spec.trimColor,
    eye: spec.glowColor,
    energy: spec.glowColor,
    state,
    isAttack,
    isHit,
    isDead,
    isWalk,
    attackProgress,
    mood: 'angry',
  };

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (isHit) ctx.filter = 'brightness(1.5) contrast(1.08)';

  // 1. Rear fantasy aura wheel / snowflakes / blossoms / gears / astrolabes
  if (!isDead) drawDragonAura(ctx, spec, d);

  // 2. Undulating multi-segment dragon tail
  drawDragonTail(ctx, spec, d);

  // 3. Sweeping flapping wings
  drawDragonWings(ctx, spec, d);

  // 4. Sturdy clawed dragon feet / shoulders
  const footSwing = isWalk ? Math.sin(t * 4.8) * 3.2 : 0;
  [-1, 1].forEach((s) => {
    drawCelOval(ctx, rad * 0.24 + footSwing * s, s * rad * 0.56, rad * 0.24, rad * 0.19, liftedPrimary, d, s * 0.3, true, 0.44);
    drawCelOval(ctx, -rad * 0.28 - footSwing * s, s * rad * 0.52, rad * 0.22, rad * 0.17, liftedPrimary, d, s * -0.25, true, 0.42);
  });

  // Optional twin shoulder cyber plasma cannons!
  if (spec.twinCannon) {
    [-rad * 0.66, rad * 0.66].forEach((cy) => {
      drawCelBox(ctx, -rad * 0.08, cy - rad * 0.14, rad * 0.72, rad * 0.28, 4, '#475569', d);
      drawEnergyCore(ctx, rad * 0.68, cy, rad * 0.13, spec.glowColor, '#FFD166', d);
    });
  }

  // 5. Muscular Dragon Torso + Layered Dorsal Spine Gems!
  const torsoRx = rad * (spec.archetype === 'tank_brute' ? 0.78 : spec.archetype === 'eastern_lung' ? 0.66 : 0.72);
  const torsoRy = rad * (spec.archetype === 'tank_brute' ? 0.68 : spec.archetype === 'wyvern_sleek' ? 0.48 : 0.56);
  drawCelOval(ctx, -rad * 0.06, 0, torsoRx, torsoRy, liftedPrimary, d, 0, true, 0.48);

  // Glowing dorsal energy stripe & gem row
  [-rad * 0.44, -rad * 0.16, rad * 0.12].forEach((gx) => {
    drawCrystalShard(ctx, gx - rad * 0.06, 0, rad * 0.26, rad * 0.1, Math.PI, spec.trimColor, d);
  });
  // Glowing heart jewel core between wings!
  drawEnergyCore(ctx, -rad * 0.1, 0, rad * 0.18, spec.glowColor, spec.trimColor, d);

  // 6. Sculpted Head, Horns, Crown, Whiskers, Eyes & Elemental Breath!
  drawDragonHeadAndEyes(ctx, spec, d);

  ctx.filter = 'none';

  // Comic hit starburst
  if (isHit && !isDead) {
    drawHitBurst(ctx, rad, outline);
  }

  ctx.restore(); // end rotation

  // World-upright ambient twinkling magic sparkles / dizzy stars on death
  if (!isDead) {
    for (let i = 0; i < 4; i++) {
      const a = t * 1.1 + (i * Math.PI) / 2;
      drawSparkle(ctx, Math.cos(a) * rad * 1.48, Math.sin(a) * rad * 1.25, 3.8, i % 2 === 0 ? '#FFFFFF' : spec.glowColor, a * 1.6, 0.75);
    }
  } else {
    drawDizzyStars(ctx, rad, t, HERO_OUTLINE);
  }

  ctx.restore(); // end center translate
}

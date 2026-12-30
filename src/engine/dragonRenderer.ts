import { DIRECTIONS } from '../data/presets';
import { DragonBossDefinition, DragonClan, DragonVisualSpec } from '../types/dragon';
import {
  drawCelBox,
  drawCelOval,
  drawCircuitTrace,
  drawCrystalShard,
  drawDizzyStars,
  drawEnergyCore,
  drawGearPath,
  drawGlowBloom,
  drawGroundSigil,
  drawHaloRing,
  drawHitBurst,
  drawPauldron,
  drawRivet,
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
  mixHex,
  roundRectPath,
  shadeColor,
} from './enemies/shared';

/** Draws jagged lightning arc polyline between two local points */
function drawLightningArc(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  seed: number,
  jaggedness = 5.5
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const segs = 5;
  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 1; i < segs; i++) {
    const f = i / segs;
    const jitter = Math.sin(seed * 9.7 + i * 3.9) * jaggedness;
    pts.push({
      x: x1 + dx * f + nx * jitter,
      y: y1 + dy * f + ny * jitter,
    });
  }
  pts.push({ x: x2, y: y2 });

  // Outer electric bloom
  ctx.strokeStyle = `${color}88`;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Crisp bright core
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

/** Glowing magma / lightning / cosmic cracks across armor & scales */
function drawElementalFissures(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  glowColor: string,
  clan: DragonClan,
  t: number
) {
  const pulse = 0.72 + Math.sin(t * 4.5) * 0.28;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = pulse;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawCrack = (pts: [number, number][]) => {
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  };

  if (clan === 'cosmic_mythic') {
    // Glowing arcane spiral runes etched on shoulders
    [-1, 1].forEach((s) => {
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.1; a += 0.35) {
        const rr = (a / (Math.PI * 3.1)) * ry * 0.36;
        const px = -rx * 0.05 + Math.cos(a) * rr;
        const py = s * ry * 0.56 + Math.sin(a) * rr;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
  } else {
    // Branching magma or lightning fissures radiating from spine
    [-1, 1].forEach((s) => {
      drawCrack([
        [rx * 0.16, s * ry * 0.16],
        [-rx * 0.06, s * ry * 0.44],
        [-rx * 0.34, s * ry * 0.62],
      ]);
      drawCrack([
        [-rx * 0.06, s * ry * 0.44],
        [rx * 0.24, s * ry * 0.68],
      ]);
    });
  }
  ctx.restore();
}

function drawDragonAura(
  ctx: CanvasRenderingContext2D,
  spec: DragonVisualSpec,
  d: EnemyDrawCtx,
  clan: DragonClan
) {
  const { rad, t, outline, ow } = d;
  const glow = spec.glowColor;

  switch (spec.auraExtra) {
    case 'solar_wheel': {
      // Ornate golden spear-tipped celestial wheel behind the dragon
      ctx.save();
      ctx.rotate(t * 0.85);
      drawGlowBloom(ctx, 0, 0, rad * 1.55, '#FFD166', 0.22);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.32, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = spec.trimColor;
      ctx.lineWidth = 0.9;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        drawCrystalShard(
          ctx,
          Math.cos(a) * rad * 1.18,
          Math.sin(a) * rad * 1.18,
          rad * (i % 2 === 0 ? 0.42 : 0.26),
          rad * 0.11,
          a,
          i % 2 === 0 ? '#FFE066' : spec.glowColor,
          d
        );
      }
      ctx.restore();
      break;
    }
    case 'snowflakes': {
      for (let i = 0; i < 6; i++) {
        const a = t * 1.1 + (i * Math.PI * 2) / 6;
        const x = Math.cos(a) * rad * 1.38;
        const y = Math.sin(a) * rad * 1.38;
        drawSparkle(ctx, x, y, 4.6, '#FFFFFF', a * 1.4, 0.9);
        drawSparkle(ctx, x, y, 3.0, '#7CE7FF', a + 0.5, 0.85);
      }
      break;
    }
    case 'blossoms': {
      for (let i = 0; i < 6; i++) {
        const a = t * 1.3 + (i * Math.PI * 2) / 6;
        const x = Math.cos(a) * rad * 1.38;
        const y = Math.sin(a) * rad * 1.38;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a * 2);
        ctx.fillStyle = i % 2 === 0 ? '#FFB3C6' : '#FFF3B0';
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        drawStarPath(ctx, 0, 0, 5, 4.6, 2.2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'gears': {
      [-1, 1].forEach((s, i) => {
        ctx.save();
        ctx.translate(-rad * 0.58, s * rad * 1.06);
        ctx.rotate(t * (i === 0 ? 1.8 : -1.8));
        ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, rad * 0.4, '#FFD166', d.lx, d.ly, 0.45, -0.25);
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        drawGearPath(ctx, 0, 0, 8, rad * 0.4, rad * 0.26);
        ctx.fill();
        ctx.stroke();
        drawEnergyCore(ctx, 0, 0, rad * 0.12, glow, '#FFFFFF', d);
        ctx.restore();
      });
      break;
    }
    case 'moons': {
      for (let i = 0; i < 3; i++) {
        const a = t * 1.45 + (i * Math.PI * 2) / 3;
        const x = Math.cos(a) * rad * 1.36;
        const y = Math.sin(a) * rad * 1.36;
        drawEnergyCore(ctx, x, y, rad * 0.16, '#E0E7FF', '#FFE066', d);
      }
      break;
    }
    case 'lightning_ring': {
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const a1 = t * 2.4 + (i * Math.PI * 2) / 6;
        const a2 = a1 + (Math.PI * 2) / 6;
        const r1 = rad * (1.24 + Math.sin(t * 7 + i) * 0.08);
        const r2 = rad * (1.28 + Math.cos(t * 6 + i) * 0.08);
        drawLightningArc(
          ctx,
          Math.cos(a1) * r1,
          Math.sin(a1) * r1,
          Math.cos(a2) * r2,
          Math.sin(a2) * r2,
          glow,
          t * 5 + i,
          4.2
        );
      }
      ctx.restore();
      break;
    }
    case 'floating_crystals': {
      for (let i = 0; i < 4; i++) {
        const a = t * 1.4 + (i * Math.PI) / 2;
        const bob = Math.sin(t * 3.5 + i) * 2.5;
        drawCrystalShard(
          ctx,
          Math.cos(a) * (rad * 1.26 + bob),
          Math.sin(a) * (rad * 1.26 + bob),
          rad * 0.38,
          rad * 0.13,
          a,
          glow,
          d
        );
      }
      break;
    }
    case 'mini_drones': {
      // Escort mini cyber-wyvern interceptor drones orbiting the boss
      for (let i = 0; i < 3; i++) {
        const a = t * 2.0 + (i * Math.PI * 2) / 3;
        const dx = Math.cos(a) * rad * 1.38;
        const dy = Math.sin(a) * rad * 1.38;
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(a + Math.PI / 2);
        // Swept cyber delta-wings
        ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, rad * 0.24, '#475569', d.lx, d.ly, 0.45, -0.2);
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        ctx.beginPath();
        ctx.moveTo(rad * 0.22, 0);
        ctx.lineTo(-rad * 0.14, -rad * 0.26);
        ctx.lineTo(-rad * 0.06, 0);
        ctx.lineTo(-rad * 0.14, rad * 0.26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        drawGlowBloom(ctx, -rad * 0.1, 0, rad * 0.2, glow, 0.8);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(rad * 0.08, 0, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'double_astrolabe': {
      if (clan === 'cosmic_mythic') {
        // Swirling Cosmic Galaxy Vortex halo behind Bahamut / Void Emperor
        ctx.save();
        ctx.rotate(t * 0.7);
        drawGlowBloom(ctx, 0, 0, rad * 1.7, spec.secondaryColor, 0.26);
        for (let arm = 0; arm < 3; arm++) {
          ctx.save();
          ctx.rotate((arm * Math.PI * 2) / 3);
          const ag = ctx.createLinearGradient(rad * 0.9, 0, rad * 1.48, rad * 0.6);
          ag.addColorStop(0, `${spec.secondaryColor}CC`);
          ag.addColorStop(0.55, `${glow}AA`);
          ag.addColorStop(1, `${spec.trimColor}00`);
          ctx.strokeStyle = ag;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, rad * 1.32, 0, 1.35);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
      drawHaloRing(ctx, rad * 1.42, `${spec.trimColor}DD`, d, 8, glow);
      ctx.save();
      ctx.scale(1, -1);
      drawHaloRing(ctx, rad * 1.15, `${glow}AA`, d, 4, '#FFFFFF');
      ctx.restore();
      break;
    }
    case 'cloud_puffs': {
      for (let i = 0; i < 5; i++) {
        const a = t * 0.9 + (i * Math.PI * 2) / 5;
        drawCelOval(ctx, Math.cos(a) * rad * 1.2, Math.sin(a) * rad * 1.2, rad * 0.28, rad * 0.22, '#F0F9FF', d, a, true, 0.6);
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
  d: EnemyDrawCtx,
  clan: DragonClan
) {
  const { rad, t, ow, outline } = d;
  const span = rad * spec.wingSpan;
  const flap = Math.sin(t * 5.0) * 0.16 + (d.isAttack ? 0.16 : 0);
  const pCol = liftCartoonTone(spec.primaryColor, 0.34);
  const sCol = liftCartoonTone(spec.secondaryColor, 0.48);

  [-1, 1].forEach((side) => {
    ctx.save();
    ctx.translate(rad * 0.12, side * rad * 0.32);
    ctx.rotate(side * flap);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (spec.wingStyle === 'feathered') {
      // Armored celestial shoulder wing-mount + 4 layered radiant plumes!
      for (let i = 0; i < 4; i++) {
        const len = span * (1.04 - i * 0.16);
        const wid = rad * (0.29 - i * 0.035);
        const ang = side * (1.34 + i * 0.29);
        ctx.save();
        ctx.rotate(ang);
        const fg = ctx.createLinearGradient(0, 0, len, 0);
        fg.addColorStop(0, pCol);
        fg.addColorStop(0.55, sCol);
        fg.addColorStop(1, spec.glowColor);
        ctx.fillStyle = fg;
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.56, -wid * side, len, 0);
        ctx.quadraticCurveTo(len * 0.65, wid * 0.65 * side, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Feather rachis highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.62)';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(len * 0.14, 0);
        ctx.lineTo(len * 0.88, 0);
        ctx.stroke();
        ctx.restore();
      }
      drawSparkle(ctx, -span * 0.18, side * span * 0.9, 4.0, '#FFFFFF', 0.25, 0.9);
    } else if (spec.wingStyle === 'crystal') {
      // Dramatic multi-tiered faceted sapphire/ice crystal fan wings (Hellfrost style)!
      for (let i = 0; i < 5; i++) {
        const ang = side * (1.18 + i * 0.24);
        const len = span * (1.08 - Math.abs(i - 1.5) * 0.12);
        const hw = rad * (0.19 - i * 0.015);
        drawCrystalShard(ctx, 0, 0, len, hw, ang, i % 2 === 0 ? sCol : pCol, d);
      }
      drawGlowBloom(ctx, -span * 0.1, side * span * 0.62, rad * 0.65, spec.glowColor, 0.35);
      drawSparkle(ctx, -span * 0.12, side * span * 0.84, 4.6, '#FFFFFF', 0.3, 0.95);
    } else if (spec.wingStyle === 'holo_mech') {
      // Sleek cyber-stealth mech wing frame + shoulder turbine + glowing vents + perforated mesh!
      ctx.fillStyle = makeCartoonGrad(ctx, -span * 0.15, side * span * 0.56, span, pCol, d.lx, d.ly, 0.44, -0.24);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.24, 0);
      ctx.lineTo(rad * 0.42, side * span * 0.98);
      ctx.lineTo(-rad * 0.16, side * span * 0.92);
      ctx.lineTo(-rad * 0.45, side * span * 0.62);
      ctx.lineTo(-rad * 0.68, side * span * 0.48);
      ctx.lineTo(-rad * 0.48, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Perforated cyber energy membrane + glowing vents
      const vg = ctx.createLinearGradient(0, side * span * 0.25, -rad * 0.5, side * span * 0.95);
      vg.addColorStop(0, `${spec.glowColor}CC`);
      vg.addColorStop(1, `${spec.trimColor}44`);
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.moveTo(rad * 0.05, side * span * 0.35);
      ctx.lineTo(rad * 0.24, side * span * 0.9);
      ctx.lineTo(-rad * 0.48, side * span * 0.94);
      ctx.lineTo(-rad * 0.62, side * span * 0.42);
      ctx.closePath();
      ctx.fill();

      // Three glowing plasma thruster vanes
      for (let v = 0; v < 3; v++) {
        const vx = rad * (0.14 - v * 0.16);
        const vy = side * span * (0.48 + v * 0.16);
        drawCelBox(ctx, vx - rad * 0.06, vy - rad * 0.05, rad * 0.14, rad * 0.1, 2, spec.glowColor, d);
      }

      // Circular jet-turbine intake on wing elbow!
      drawCelOval(ctx, rad * 0.14, side * rad * 0.24, rad * 0.18, rad * 0.18, '#334155', d, 0, false);
      drawEnergyCore(ctx, rad * 0.14, side * rad * 0.24, rad * 0.09, spec.glowColor, '#FFFFFF', d);

      drawCircuitTrace(ctx, rad * 0.12, side * rad * 0.28, rad * 0.18, side * span * 0.56, -rad * 0.14, side * span * 0.82, spec.glowColor);
    } else if (spec.wingStyle === 'butterfly') {
      const wg = ctx.createRadialGradient(0, side * span * 0.45, 2, 0, side * span * 0.5, span * 0.72);
      wg.addColorStop(0, '#FFFFFF');
      wg.addColorStop(0.45, sCol);
      wg.addColorStop(1, pCol);
      ctx.fillStyle = wg;
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.ellipse(-rad * 0.02, side * span * 0.56, rad * 0.48, span * 0.54, side * -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-rad * 0.44, side * span * 0.42, rad * 0.34, span * 0.36, side * -0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCelOval(ctx, -rad * 0.06, side * span * 0.7, rad * 0.17, rad * 0.14, spec.trimColor, d, 0, false);
      drawSparkle(ctx, -rad * 0.06, side * span * 0.7, 3.4, '#FFFFFF', 0.2);
    } else if (spec.wingStyle === 'cloud') {
      [
        { x: rad * 0.06, y: side * span * 0.36, r: rad * 0.4 },
        { x: -rad * 0.14, y: side * span * 0.65, r: rad * 0.36 },
        { x: -rad * 0.4, y: side * span * 0.52, r: rad * 0.32 },
        { x: -rad * 0.24, y: side * span * 0.24, r: rad * 0.33 },
      ].forEach((c) => {
        drawCelOval(ctx, c.x, c.y, c.r, c.r * 0.88, sCol, d, 0, true, 0.58);
      });
    } else if (spec.wingStyle === 'blade') {
      drawCrystalShard(ctx, 0, 0, span * 1.08, rad * 0.22, side * 1.54, pCol, d);
      drawCrystalShard(ctx, -rad * 0.16, side * rad * 0.16, span * 0.82, rad * 0.15, side * 1.92, spec.trimColor, d);
      drawCrystalShard(ctx, -rad * 0.28, side * rad * 0.26, span * 0.56, rad * 0.11, side * 2.24, spec.glowColor, d);
    } else if (spec.wingStyle === 'nebula') {
      // Cosmic galaxy dragon wings with dark void core, glowing nebula eddies & constellations!
      const ng = ctx.createLinearGradient(0, 0, -rad * 0.4, side * span);
      ng.addColorStop(0, shadeColor(pCol, -0.35));
      ng.addColorStop(0.5, sCol);
      ng.addColorStop(1, spec.glowColor);
      ctx.fillStyle = ng;
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.24, 0);
      ctx.quadraticCurveTo(rad * 0.52, side * span * 0.78, -rad * 0.18, side * span * 1.08);
      ctx.quadraticCurveTo(-rad * 0.34, side * span * 0.64, -rad * 0.7, side * span * 0.82);
      ctx.quadraticCurveTo(-rad * 0.54, side * span * 0.4, -rad * 0.62, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cosmic spiral vortex spot inside wing
      drawGlowBloom(ctx, -rad * 0.14, side * span * 0.64, rad * 0.46, spec.secondaryColor, 0.7);
      drawSparkle(ctx, -rad * 0.14, side * span * 0.64, 4.4, '#FFFFFF', t * 1.5, 0.96);
      drawSparkle(ctx, -rad * 0.38, side * span * 0.46, 3.0, '#FFE066', -t * 1.2, 0.92);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(rad * 0.1, side * span * 0.42, 1.5, 0, Math.PI * 2);
      ctx.arc(-rad * 0.24, side * span * 0.88, 1.3, 0, Math.PI * 2);
      ctx.arc(-rad * 0.42, side * span * 0.68, 1.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Sculpted armored bat-dragon wings with scalloped membrane, glowing elemental ribs & elbow claw!
      const bg = ctx.createLinearGradient(0, 0, -rad * 0.35, side * span);
      bg.addColorStop(0, pCol);
      bg.addColorStop(0.58, sCol);
      bg.addColorStop(1, mixHex(sCol, spec.glowColor, 0.45));
      ctx.fillStyle = bg;
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.22, 0);
      ctx.quadraticCurveTo(rad * 0.46, side * span * 0.72, -rad * 0.14, side * span * 1.06);
      ctx.quadraticCurveTo(-rad * 0.26, side * span * 0.68, -rad * 0.58, side * span * 0.82);
      ctx.quadraticCurveTo(-rad * 0.48, side * span * 0.46, -rad * 0.74, side * span * 0.46);
      ctx.quadraticCurveTo(-rad * 0.54, side * span * 0.2, -rad * 0.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner glowing wing ribs (fire fissures / lightning veins)
      ctx.strokeStyle = spec.fissureGlow || clan === 'fire_solar' ? `${spec.glowColor}CC` : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(rad * 0.14, side * rad * 0.12);
      ctx.lineTo(-rad * 0.52, side * span * 0.76);
      ctx.moveTo(rad * 0.1, side * rad * 0.1);
      ctx.lineTo(-rad * 0.68, side * span * 0.44);
      ctx.stroke();

      // Leading wing bone arm + armored elbow claw
      ctx.strokeStyle = pCol;
      ctx.lineWidth = Math.max(2.6, rad * 0.15);
      ctx.beginPath();
      ctx.moveTo(rad * 0.2, 0);
      ctx.quadraticCurveTo(rad * 0.3, side * span * 0.58, -rad * 0.14, side * span * 1.02);
      ctx.stroke();
      drawCrystalShard(ctx, rad * 0.2, side * span * 0.46, rad * 0.28, rad * 0.09, side * 0.45, spec.trimColor, d);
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
  const segCount = spec.archetype === 'eastern_lung' ? 7 : 5;
  const isMecha = spec.wingStyle === 'holo_mech' || Boolean(spec.visorJaw);
  let lastX = -rad * 0.52;
  let lastY = 0;

  for (let i = 1; i <= segCount; i++) {
    const f = i / segCount;
    const tx = -rad * (0.52 + f * (spec.archetype === 'eastern_lung' ? 1.24 : 0.94));
    const ty = Math.sin(t * 4.0 - i * 0.75) * rad * (0.14 + f * 0.25);
    const sr = rad * (0.36 - f * 0.22);

    if (isMecha) {
      // Articulated armored mech vertebrae with glowing reactor seam
      drawCelBox(ctx, tx - sr * 0.9, ty - sr * 0.8, sr * 1.8, sr * 1.6, 3, shadeColor(pCol, -0.1), d);
      ctx.fillStyle = spec.glowColor;
      ctx.fillRect(tx - 1, ty - sr * 0.5, 2, sr);
    } else {
      drawCelOval(ctx, tx, ty, Math.max(3, sr * 1.18), Math.max(2.6, sr), pCol, d, 0, i % 2 === 1, 0.48);
    }
    // Jagged dorsal spine crystal/fin on tail vertebrae
    if (i < segCount) {
      drawCrystalShard(ctx, tx, ty, Math.max(4, sr * 0.95), Math.max(1.8, sr * 0.32), Math.PI, spec.trimColor, d);
    }
    lastX = tx;
    lastY = ty;
  }

  // Tail tip weapon/ornament!
  ctx.save();
  ctx.translate(lastX, lastY);
  const tipAngle = Math.PI + wave * 0.015;
  ctx.rotate(tipAngle);

  if (spec.spikedMaceTail) {
    // Heavy spiked sci-fi/obsidian mace ball tail (Image 12 Sci-Fi Dragon!)
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + t * 1.2;
      drawCrystalShard(ctx, rad * 0.14, 0, rad * 0.36, rad * 0.09, a, spec.trimColor, d);
    }
    drawCelOval(ctx, rad * 0.14, 0, rad * 0.24, rad * 0.24, shadeColor(pCol, -0.2), d, 0, true, 0.48);
    drawEnergyCore(ctx, rad * 0.14, 0, rad * 0.11, spec.glowColor, '#FFFFFF', d);
  } else if (spec.tailStyle === 'flame_plume') {
    drawGlowBloom(ctx, rad * 0.22, 0, rad * 0.62, spec.glowColor, 0.75);
    ctx.fillStyle = '#FF7B00';
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow;
    drawStarPath(ctx, rad * 0.18, 0, 5, rad * 0.38, rad * 0.18, t * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF07C';
    ctx.beginPath();
    ctx.arc(rad * 0.14, 0, rad * 0.17, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.tailStyle === 'crystal_spike') {
    drawCrystalShard(ctx, -rad * 0.04, 0, rad * 0.56, rad * 0.18, 0, spec.glowColor, d);
    drawCrystalShard(ctx, -rad * 0.02, -rad * 0.08, rad * 0.36, rad * 0.11, -0.45, spec.trimColor, d);
    drawCrystalShard(ctx, -rad * 0.02, rad * 0.08, rad * 0.36, rad * 0.11, 0.45, spec.trimColor, d);
  } else if (spec.tailStyle === 'fan_blossom') {
    [-0.5, 0, 0.5].forEach((a) => {
      drawCelOval(ctx, Math.cos(a) * rad * 0.24, Math.sin(a) * rad * 0.24, rad * 0.28, rad * 0.15, spec.secondaryColor, d, a, true, 0.56);
    });
  } else if (spec.tailStyle === 'jet_thruster') {
    // Circular turbine ring-cannon tail (Image 3 Mecha Dragon!)
    drawGlowBloom(ctx, rad * 0.28, 0, rad * 0.46, spec.glowColor, 0.72);
    drawCelOval(ctx, rad * 0.16, 0, rad * 0.24, rad * 0.24, '#475569', d, 0, false);
    drawEnergyCore(ctx, rad * 0.18, 0, rad * 0.13, spec.glowColor, '#FFFFFF', d);
    drawSparkle(ctx, rad * 0.36, 0, 4.2, '#FFFFFF', t * 4);
  } else if (spec.tailStyle === 'crescent_blade') {
    drawCrystalShard(ctx, 0, -rad * 0.08, rad * 0.5, rad * 0.12, -0.45, spec.trimColor, d);
    drawCrystalShard(ctx, 0, rad * 0.08, rad * 0.5, rad * 0.12, 0.45, spec.trimColor, d);
  } else if (spec.tailStyle === 'fluffy_cloud') {
    drawCelOval(ctx, rad * 0.14, 0, rad * 0.34, rad * 0.28, '#FFFFFF', d, 0, true, 0.65);
  } else if (spec.tailStyle === 'stinger_star') {
    ctx.fillStyle = spec.trimColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow;
    drawStarPath(ctx, rad * 0.16, 0, 4, rad * 0.4, rad * 0.14, t * 2);
    ctx.fill();
    ctx.stroke();
    drawSparkle(ctx, rad * 0.16, 0, 3.8, '#FFFFFF', -t * 2);
  } else {
    ctx.fillStyle = spec.trimColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow;
    ctx.beginPath();
    ctx.moveTo(0, -rad * 0.24);
    ctx.lineTo(rad * 0.46, 0);
    ctx.lineTo(0, rad * 0.24);
    ctx.lineTo(rad * 0.12, 0);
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
      ctx.lineWidth = rad * 0.12 + ow * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-rad * 0.38, s * rad * 0.38);
      ctx.lineTo(-rad * 0.68, s * rad * 0.58);
      ctx.moveTo(-rad * 0.38, s * rad * 0.38);
      ctx.lineTo(-rad * 0.22, s * rad * 0.66);
      ctx.stroke();
      ctx.strokeStyle = spec.trimColor;
      ctx.lineWidth = rad * 0.095;
      ctx.stroke();
      drawSparkle(ctx, -rad * 0.68, s * rad * 0.58, 3.2, spec.glowColor, 0.2);
    } else if (spec.hornStyle === 'crystal_crown') {
      drawCrystalShard(ctx, 0, 0, rad * 0.74, rad * 0.15, s * 2.24, spec.trimColor, d);
      drawCrystalShard(ctx, -rad * 0.08, s * rad * 0.06, rad * 0.46, rad * 0.11, s * 1.82, spec.glowColor, d);
    } else if (spec.hornStyle === 'mech_fins') {
      // Swept glowing optic blade antennas (Images 3 & 10)
      drawCrystalShard(ctx, 0, 0, rad * 0.76, rad * 0.14, s * 2.48, spec.trimColor, d);
      ctx.strokeStyle = spec.glowColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-rad * 0.56, s * rad * 0.42);
      ctx.stroke();
    } else if (spec.hornStyle === 'crescent_moon') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.14 + ow * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-rad * 0.18, s * rad * 0.22, rad * 0.36, s > 0 ? -0.4 : -2.2, s > 0 ? 2.2 : 0.4);
      ctx.stroke();
      ctx.strokeStyle = spec.trimColor;
      ctx.lineWidth = rad * 0.11;
      ctx.stroke();
    } else if (spec.hornStyle === 'halo_spikes') {
      // Swept golden solar/royal crown horns with luminous tips (Image 2)
      drawCrystalShard(ctx, 0, 0, rad * 0.66, rad * 0.14, s * 2.02, '#FFD166', d);
      drawGlowBloom(ctx, -rad * 0.28, s * rad * 0.54, rad * 0.26, spec.glowColor, 0.55);
    } else if (spec.hornStyle === 'lightning_zigzag') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.12 + ow * 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-rad * 0.28, s * rad * 0.3);
      ctx.lineTo(-rad * 0.14, s * rad * 0.44);
      ctx.lineTo(-rad * 0.5, s * rad * 0.72);
      ctx.stroke();
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = rad * 0.095;
      ctx.stroke();
    } else if (spec.hornStyle === 'double_ram') {
      drawCelOval(ctx, -rad * 0.18, s * rad * 0.24, rad * 0.28, rad * 0.17, spec.trimColor, d, s * 0.45, true, 0.5);
      drawCrystalShard(ctx, -rad * 0.24, s * rad * 0.32, rad * 0.36, rad * 0.1, s * 2.6, spec.glowColor, d);
    } else {
      drawCrystalShard(ctx, 0, 0, rad * 0.68, rad * 0.15, s * 2.38, spec.trimColor, d);
    }
    ctx.restore();
  });
}

function drawBossForelimbsAndArmor(
  ctx: CanvasRenderingContext2D,
  spec: DragonVisualSpec,
  d: EnemyDrawCtx,
  clan: DragonClan
) {
  const { rad, t, ow, outline } = d;
  const pCol = liftCartoonTone(spec.primaryColor, 0.34);
  const footSwing = d.isWalk ? Math.sin(t * 4.8) * 3.4 : 0;
  const isMecha = spec.wingStyle === 'holo_mech' || Boolean(spec.visorJaw);

  // Rear sturdy dragon legs (with glowing piston turbine joints on mecha!)
  [-1, 1].forEach((s) => {
    const rx = -rad * 0.3 - footSwing * s;
    const ry = s * rad * 0.54;
    drawCelOval(ctx, rx, ry, rad * 0.23, rad * 0.18, pCol, d, s * -0.25, true, 0.42);
    if (isMecha) {
      drawEnergyCore(ctx, rx, ry, rad * 0.08, spec.glowColor, '#FFFFFF', d);
    }
  });

  // Front armored shoulder pauldrons & reaching 3-clawed dragon gauntlets!
  [-1, 1].forEach((s) => {
    const sx = rad * 0.22 + footSwing * s * 0.7;
    const sy = s * rad * 0.56;
    const reachX = sx + rad * (d.isAttack ? 0.38 : 0.28);
    const reachY = sy + s * rad * 0.12;

    // Arm forearm
    ctx.strokeStyle = outline;
    ctx.lineWidth = rad * 0.22 + ow * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(reachX, reachY);
    ctx.stroke();
    ctx.strokeStyle = shadeColor(pCol, 0.06);
    ctx.lineWidth = rad * 0.22;
    ctx.stroke();

    // Ornate shoulder pauldron (crystal, gilded, or spiked mech)
    drawPauldron(
      ctx,
      sx - rad * 0.04,
      sy * 0.88,
      rad * 0.22,
      isMecha ? '#475569' : shadeColor(pCol, -0.08),
      spec.trimColor,
      spec.glowColor,
      d
    );

    // 3 sharp dragon claws radiating from gauntlet hand
    [-0.36, 0, 0.36].forEach((ca) => {
      drawCrystalShard(
        ctx,
        reachX + rad * 0.04,
        reachY,
        rad * 0.22,
        rad * 0.055,
        ca + s * 0.18,
        spec.trimColor,
        d
      );
    });
    drawCelOval(ctx, reachX, reachY, rad * 0.14, rad * 0.13, pCol, d, 0, true, 0.45);

    // Held blazing Sun/Arcane Energy Orbs in dragon claws (Image 2 Cygames Solar Dragon!)
    if (spec.clawOrbs && !d.isDead) {
      const ox = reachX + rad * 0.22;
      const oy = reachY + s * rad * 0.04;
      drawEnergyCore(ctx, ox, oy, rad * 0.17, spec.glowColor, '#FFFFFF', d);
      drawSparkle(ctx, ox, oy, 4.4, '#FFFFFF', t * 3 + s, 0.92);
    }
  });

  // Back-mounted glowing amber plasma fuel cylinders (Image 7 Gun-Mecha Dragon!)
  if (spec.fuelCells) {
    [-1, 1].forEach((s) => {
      for (let c = 0; c < 3; c++) {
        const fx = -rad * (0.18 + c * 0.13);
        const fy = s * rad * (0.36 + c * 0.05);
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(s * 0.45);
        drawCelBox(ctx, -rad * 0.06, -rad * 0.12, rad * 0.12, rad * 0.24, 3, spec.glowColor, d);
        drawGlowBloom(ctx, 0, 0, rad * 0.2, spec.glowColor, 0.52);
        ctx.restore();
      }
    });
  }

  // Twin shoulder cyber rail-cannons
  if (spec.twinCannon) {
    [-rad * 0.68, rad * 0.68].forEach((cy) => {
      drawCelBox(ctx, -rad * 0.06, cy - rad * 0.13, rad * 0.72, rad * 0.26, 4, '#475569', d);
      drawRivet(ctx, rad * 0.12, cy, 1.5, '#94A3B8', outline);
      drawEnergyCore(ctx, rad * 0.68, cy, rad * 0.13, spec.glowColor, '#FFD166', d);
    });
  }

  // Crackling electric arc-lightning jumping across storm & tesla shoulders
  if ((clan === 'nature_storm' || spec.auraExtra === 'lightning_ring') && !d.isDead) {
    drawLightningArc(ctx, rad * 0.12, -rad * 0.54, -rad * 0.25, -rad * 0.34, spec.glowColor, t * 8, 3.4);
    drawLightningArc(ctx, rad * 0.12, rad * 0.54, -rad * 0.25, rad * 0.34, spec.glowColor, t * 8 + 2, 3.4);
  }
}

function drawDragonHeadAndEyes(
  ctx: CanvasRenderingContext2D,
  spec: DragonVisualSpec,
  d: EnemyDrawCtx,
  clan: DragonClan
) {
  const { rad, t, ow, outline } = d;
  const pCol = liftCartoonTone(spec.primaryColor, 0.34);
  const headX = rad * (spec.archetype === 'eastern_lung' ? 0.6 : spec.archetype === 'wyvern_sleek' ? 0.54 : 0.48);
  const snoutLen = rad * (spec.archetype === 'tank_brute' ? 0.48 : 0.6);
  const headW = rad * (spec.archetype === 'tank_brute' ? 0.46 : 0.42);

  // Flowing mane & storm chin-fur collar (Images 1, 6, 11)
  if (spec.mane) {
    for (let i = -2; i <= 2; i++) {
      const my = i * rad * 0.22;
      drawCelOval(ctx, headX - rad * 0.36, my, rad * 0.24, rad * 0.18, spec.secondaryColor, d, i * 0.24, true, 0.56);
    }
  }

  // Flowing glowing Eastern dragon whiskers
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

  // Fierce horned snout OR angular armored mecha rail-jaw (Images 3 & 7)
  if (spec.visorJaw) {
    drawCelBox(
      ctx,
      headX + rad * 0.08,
      -headW * 0.64,
      snoutLen * 0.98,
      headW * 1.28,
      5,
      shadeColor(pCol, -0.14),
      d
    );
    // Glowing cyber side-visor strip along snout!
    [-1, 1].forEach((s) => {
      ctx.strokeStyle = spec.glowColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(headX + rad * 0.14, s * headW * 0.48);
      ctx.lineTo(headX + snoutLen * 0.94, s * headW * 0.34);
      ctx.stroke();
      // Glowing circular ear-gyro on cyber dragon head (Image 10!)
      drawEnergyCore(ctx, headX - rad * 0.04, s * headW * 0.88, rad * 0.11, spec.glowColor, '#FFFFFF', d);
    });
  } else {
    // Sculpted dragon jaw + glowing side fangs
    drawCelOval(ctx, headX + snoutLen * 0.44, 0, snoutLen * 0.7, headW * 0.68, pCol, d, 0, true, 0.5);
    [-1, 1].forEach((s) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(headX + snoutLen * 0.42, s * headW * 0.52);
      ctx.lineTo(headX + snoutLen * 0.62, s * headW * 0.74);
      ctx.lineTo(headX + snoutLen * 0.72, s * headW * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  // Broad armored skull dome
  drawCelOval(ctx, headX, 0, headW * 1.14, headW * 0.98, pCol, d, 0, true, 0.54);

  // Forehead glowing arcane/storm rune diamond crest (Images 6 & 11!)
  if (spec.foreheadRune && !d.isDead) {
    drawGlowBloom(ctx, headX + headW * 0.25, 0, rad * 0.26, spec.glowColor, 0.62);
    drawCrystalShard(ctx, headX + headW * 0.05, 0, rad * 0.26, rad * 0.09, 0, spec.glowColor, d);
    drawSparkle(ctx, headX + headW * 0.18, 0, 3.0, '#FFFFFF', 0.2);
  }

  // Royal jeweled crown
  if (spec.crowned) {
    drawTopCrown(ctx, headX - rad * 0.16, 0, rad * 0.26, '#FFD166', spec.glowColor, d);
  }

  // Glowing dragon nostrils + subtle elemental wisps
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

  // Hero-grade luminous dragon jewel eyes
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
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + er * 0.36, ey - er * 0.34, er * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - er * 0.08, ey + er * 0.28, er * 0.14, 0, Math.PI * 2);
    ctx.fill();
    drawGlowBloom(ctx, ex + er * 0.2, ey, er * 2.4, spec.glowColor, 0.45);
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
    const len = rad * (1.28 + prog * 0.82);
    const bg = ctx.createLinearGradient(bx, 0, bx + len, 0);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(0.28, spec.glowColor);
    bg.addColorStop(0.75, `${spec.secondaryColor}88`);
    bg.addColorStop(1, `${spec.glowColor}00`);
    drawGlowBloom(ctx, bx + len * 0.35, 0, len * 0.9, spec.glowColor, 0.8);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(bx, -rad * 0.12);
    ctx.quadraticCurveTo(bx + len * 0.5, -rad * 0.48 * prog, bx + len, -rad * 0.3);
    ctx.lineTo(bx + len * 1.14, 0);
    ctx.lineTo(bx + len, rad * 0.3);
    ctx.quadraticCurveTo(bx + len * 0.5, rad * 0.48 * prog, bx, rad * 0.12);
    ctx.closePath();
    ctx.fill();

    // Inner bright core stream
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(bx + len * 0.34, 0, len * 0.32, rad * 0.11 * prog, 0, 0, Math.PI * 2);
    ctx.fill();

    if (clan === 'nature_storm' || spec.auraExtra === 'lightning_ring') {
      drawLightningArc(ctx, bx, 0, bx + len * 0.95, Math.sin(t * 14) * rad * 0.18, spec.glowColor, t * 12, 4.5);
    }
    drawSparkle(ctx, bx + len * 0.58, Math.sin(t * 15) * rad * 0.15, 5.4, '#FFFFFF', t * 4);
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
  ctx.fillStyle = isDead ? 'rgba(26, 18, 48, 0.16)' : 'rgba(26, 18, 48, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rad * 1.24, rad * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Grand magic sigil beneath every Dragon Boss
  if (!isDead) {
    drawGlowBloom(ctx, 0, 0, rad * 1.8, spec.glowColor, 0.25);
    drawGroundSigil(
      ctx,
      rad * 1.15,
      t,
      spec.glowColor,
      boss.clan === 'cyber_mecha' ? 'tech' : boss.clan === 'cosmic_mythic' ? 'cosmic' : boss.clan === 'nature_storm' ? 'bio' : 'arcane',
      0.6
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

  // 1. Rear fantasy aura wheel / cosmic galaxy vortex / lightning / escort drones
  if (!isDead) drawDragonAura(ctx, spec, d, boss.clan);

  // 2. Articulated spine-crested dragon tail + mace/turbine/crystal tip
  drawDragonTail(ctx, spec, d);

  // 3. Sweeping flapping wings (crystal fan, cyber turbine stealth, cosmic nebula, celestial feathers, scalloped bat)
  drawDragonWings(ctx, spec, d, boss.clan);

  // 4. Armored pauldrons, piston legs, 3-clawed gauntlets, held solar orbs, fuel cells & cannons
  drawBossForelimbsAndArmor(ctx, spec, d, boss.clan);

  // 5. Muscular Sculpted Torso, Ribbed Belly Plates, Elemental Fissures & Spine Crest
  const torsoRx = rad * (spec.archetype === 'tank_brute' ? 0.8 : spec.archetype === 'eastern_lung' ? 0.68 : 0.74);
  const torsoRy = rad * (spec.archetype === 'tank_brute' ? 0.7 : spec.archetype === 'wyvern_sleek' ? 0.5 : 0.58);
  drawCelOval(ctx, -rad * 0.06, 0, torsoRx, torsoRy, liftedPrimary, d, 0, true, 0.48);

  // Armored chest/neck segmented plates (Mecha furnace slits or Dragon scale chevrons)
  const isMecha = spec.wingStyle === 'holo_mech' || Boolean(spec.visorJaw);
  if (isMecha) {
    for (let p = -1; p <= 2; p++) {
      const px = p * rad * 0.17 - rad * 0.08;
      ctx.fillStyle = spec.glowColor;
      ctx.beginPath();
      roundRectPath(ctx, px, -torsoRy * 0.48, rad * 0.06, torsoRy * 0.96, 1.5);
      ctx.fill();
    }
  } else {
    // Ribbed golden/secondary scale plating across torso
    ctx.strokeStyle = `${spec.secondaryColor}88`;
    ctx.lineWidth = 1.3;
    for (let p = -1; p <= 1; p++) {
      ctx.beginPath();
      ctx.arc(-rad * 0.08 + p * rad * 0.18, 0, torsoRy * 0.62, -1.05, 1.05);
      ctx.stroke();
    }
  }

  // Magma / lightning / cosmic arcane fissures across torso & shoulders
  if (spec.fissureGlow && !isDead) {
    drawElementalFissures(ctx, -rad * 0.06, 0, torsoRx, torsoRy, spec.glowColor, boss.clan, t);
  }

  // Graduated dorsal spine crystal/obsidian crest row
  [-rad * 0.48, -rad * 0.22, rad * 0.04, rad * 0.26].forEach((gx, idx) => {
    drawCrystalShard(
      ctx,
      gx,
      0,
      rad * (0.28 - idx * 0.025),
      rad * 0.1,
      Math.PI,
      idx % 2 === 0 ? spec.trimColor : spec.secondaryColor,
      d
    );
  });

  // Faceted diamond or energy core between wings (Hellfrost / Cyber reactor heart)
  if (boss.clan === 'frost_crystal' || spec.wingStyle === 'crystal') {
    ctx.save();
    ctx.translate(-rad * 0.1, 0);
    ctx.fillStyle = spec.glowColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = ow;
    drawStarPath(ctx, 0, 0, 4, rad * 0.24, rad * 0.13);
    ctx.fill();
    ctx.stroke();
    drawSparkle(ctx, 0, 0, 4.4, '#FFFFFF', t * 2);
    ctx.restore();
  } else {
    drawEnergyCore(ctx, -rad * 0.1, 0, rad * 0.19, spec.glowColor, spec.trimColor, d);
  }

  // 6. Sculpted Head, Horns, Forehead Rune, Visor-Jaw / Fangs, Crown & Elemental Breath!
  drawDragonHeadAndEyes(ctx, spec, d, boss.clan);

  ctx.filter = 'none';

  if (isHit && !isDead) {
    drawHitBurst(ctx, rad, outline);
  }

  ctx.restore(); // end rotation

  // World-upright ambient twinkling magic sparkles / dizzy stars on death
  if (!isDead) {
    for (let i = 0; i < 4; i++) {
      const a = t * 1.1 + (i * Math.PI) / 2;
      drawSparkle(ctx, Math.cos(a) * rad * 1.5, Math.sin(a) * rad * 1.28, 4.0, i % 2 === 0 ? '#FFFFFF' : spec.glowColor, a * 1.6, 0.78);
    }
  } else {
    drawDizzyStars(ctx, rad, t, HERO_OUTLINE);
  }

  ctx.restore(); // end center translate
}

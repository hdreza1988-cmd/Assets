import { EnemyShapeModel } from '../../types/enemy';
import {
  drawCartoonEyes,
  drawCelOval,
  drawCrescentCrest,
  drawCrystalShard,
  drawCurvedHorns,
  drawEnergyCore,
  drawFantasyWings,
  drawFlowingRibbon,
  drawGlowBloom,
  drawHaloRing,
  drawSparkle,
  drawStarPath,
  drawTopCrown,
  EnemyDrawCtx,
  makeCartoonGrad,
} from './shared';

export function drawAlienSwarm(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, ow, outline, accent, eye, energy, isWalk } = d;
  const wiggle = Math.sin(t * (isWalk ? 6.2 : 3.2));

  switch (shape) {
    case 'acid_slug': {
      // Jade Dew-Slime Sprite with translucent lotus-leaf crown & sparkling golden dew orbs
      const tailW = wiggle * rad * 0.16;
      drawCelOval(ctx, -rad * 0.72, tailW, rad * 0.38, rad * 0.3, '#1FA364', d, 0, true, 0.52);
      drawCelOval(ctx, -rad * 0.36, tailW * 0.5, rad * 0.56, rad * 0.48, '#34D399', d, 0, true, 0.55);
      drawCelOval(ctx, rad * 0.12, 0, rad * 0.72, rad * 0.64, '#6EE7B7', d, 0, true, 0.62);

      // Cute floating lotus leaf hat + glowing pink bud
      drawCelOval(ctx, -rad * 0.18, 0, rad * 0.44, rad * 0.38, '#2DD4BF', d, 0.25, true, 0.56);
      drawCelOval(ctx, -rad * 0.2, 0, rad * 0.18, rad * 0.16, '#FBCFE8', d, 0, false);

      // Glowing golden dew bubbles
      [
        { x: -rad * 0.42, y: -rad * 0.34, r: rad * 0.16 },
        { x: -rad * 0.14, y: rad * 0.38, r: rad * 0.18 },
      ].forEach((b, i) => {
        const pr = b.r * (1 + Math.sin(t * 5 + i) * 0.14);
        drawEnergyCore(ctx, b.x, b.y, pr, '#D9FF54', '#FFFFFF', d);
      });

      // Delicate curling glowing antennae
      drawCurvedHorns(ctx, rad * 0.48, rad * 0.3, rad * 0.52, -rad * 0.26, '#86EFAC', '#FEF08A', d);

      drawCartoonEyes(ctx, rad * 0.46, rad * 0.28, rad * 0.21, eye, d, {
        mood: 'happy',
        blush: true,
        mouth: 'drool',
      });
      break;
    }

    case 'spine_crawler': {
      // Rose-Quartz Thorn-Beetle with overlapping emerald petal plates & amethyst crystal quills
      for (let i = 0; i < 3; i++) {
        const bx = (-0.5 + i * 0.46) * rad;
        const step = Math.sin(t * 6.5 + i * 2) * rad * 0.14;
        [-1, 1].forEach((s) => {
          ctx.strokeStyle = outline;
          ctx.lineWidth = rad * 0.13 + ow * 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx, s * rad * 0.45);
          ctx.lineTo(bx + step, s * rad * 1.12);
          ctx.stroke();
          ctx.strokeStyle = '#6EE7B7';
          ctx.lineWidth = rad * 0.11;
          ctx.stroke();
        });
      }

      // Radiating faceted rose-quartz & amethyst crystal spines
      [-2.45, -1.78, -1.15, 1.15, 1.78, 2.45, Math.PI].forEach((ang, i) => {
        drawCrystalShard(
          ctx,
          Math.cos(ang) * rad * 0.54,
          Math.sin(ang) * rad * 0.54,
          rad * (i % 2 === 0 ? 0.68 : 0.52),
          rad * 0.17,
          ang,
          i % 2 === 0 ? '#F472B6' : accent,
          d
        );
      });

      drawCelOval(ctx, 0, 0, rad * 0.84, rad * 0.74, '#3B9E75', d, 0, true, 0.48);
      drawCelOval(ctx, -rad * 0.14, 0, rad * 0.56, rad * 0.44, '#6EE7B7', d, 0, true, 0.56);
      drawEnergyCore(ctx, -rad * 0.22, 0, rad * 0.18, '#F9A8D4', '#FFFFFF', d);

      drawCurvedHorns(ctx, rad * 0.44, rad * 0.34, rad * 0.48, -rad * 0.16, '#F472B6', '#FFE4E6', d);
      drawCartoonEyes(ctx, rad * 0.46, rad * 0.3, rad * 0.2, '#FF5768', d, {
        mood: 'angry',
        mouth: 'fangs',
      });
      break;
    }

    case 'void_stalker': {
      // Nebula Mantis-Fae with stained-glass cosmos wings, glowing comet tail & crescent scythes
      drawFantasyWings(ctx, d, rad * 1.28, '#8B5CF6', '#F472B6', 'fairy', 10.5);
      drawFlowingRibbon(ctx, -rad * 0.42, 0, rad * 1.38, rad * 0.14, '#7C3AED', '#F472B6', d, 0);

      // Crescent moon scythe claws
      [-1, 1].forEach((s) => {
        ctx.fillStyle = makeCartoonGrad(ctx, rad * 0.88, s * rad * 0.6, rad * 0.62, '#C084FC', d.lx, d.ly, 0.58, -0.16);
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        ctx.beginPath();
        ctx.moveTo(rad * 0.24, s * rad * 0.4);
        ctx.quadraticCurveTo(rad * 1.0, s * rad * 1.02, rad * 1.44, s * rad * 0.22);
        ctx.quadraticCurveTo(rad * 0.9, s * rad * 0.58, rad * 0.42, s * rad * 0.24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      drawCelOval(ctx, -rad * 0.08, 0, rad * 0.72, rad * 0.56, '#4C1D95', d, 0, true, 0.5);
      drawCelOval(ctx, rad * 0.22, 0, rad * 0.48, rad * 0.46, '#7C3AED', d, 0, true, 0.54);
      drawSparkle(ctx, -rad * 0.25, 0, rad * 0.22, '#FEF08A', t, 0.95);
      drawCurvedHorns(ctx, rad * 0.36, rad * 0.26, rad * 0.56, -rad * 0.24, '#C084FC', '#FFFFFF', d);

      drawCartoonEyes(ctx, rad * 0.44, rad * 0.24, rad * 0.19, '#F472B6', d, {
        mood: 'focused',
        scleraColor: '#1E1038',
        glow: true,
        browColor: '#E9D5FF',
      });
      break;
    }

    case 'hive_drone': {
      // Lantern-Moth Sprite with fluffy collar, big stained-glass wings & golden honey lantern
      drawFantasyWings(ctx, d, rad * 1.42, '#FDE047', '#F472B6', 'fairy', 14);
      drawEnergyCore(ctx, -rad * 0.68, 0, rad * 0.32, '#FBBF24', '#FFFFFF', d);
      drawCelOval(ctx, -rad * 0.16, 0, rad * 0.64, rad * 0.54, '#D97706', d, 0, true, 0.52);

      // Soft cream fluffy moth mane
      [-rad * 0.34, 0, rad * 0.34].forEach((my) => {
        drawCelOval(ctx, rad * 0.16, my, rad * 0.26, rad * 0.24, '#FFFBEB', d, 0, true, 0.7);
      });
      drawCelOval(ctx, rad * 0.34, 0, rad * 0.42, rad * 0.4, '#78350F', d, 0, true, 0.42);
      drawCurvedHorns(ctx, rad * 0.38, rad * 0.22, rad * 0.52, -rad * 0.26, '#FDE047', '#FFFFFF', d);

      drawCartoonEyes(ctx, rad * 0.48, rad * 0.22, rad * 0.17, '#FDE047', d, {
        mood: 'cute',
        blush: true,
        mouth: 'o',
      });
      break;
    }

    case 'armored_scarab': {
      // Royal Emerald Jewel-Scarab with gold filigree wing-cases & majestic stag horns
      drawCurvedHorns(ctx, rad * 0.45, rad * 0.34, rad * 0.88, -rad * 0.34, '#FFD166', '#FEF08A', d);
      drawCelOval(ctx, -rad * 0.08, 0, rad * 0.92, rad * 0.8, '#059669', d, 0, true, 0.54);
      // Split jeweled elytra seam & golden crown inlay
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.96, 0);
      ctx.lineTo(rad * 0.42, 0);
      ctx.stroke();
      drawCrescentCrest(ctx, rad * 0.28, 0, rad * 0.54, '#FFD166', d);
      drawEnergyCore(ctx, -rad * 0.38, 0, rad * 0.2, '#34D399', '#FFFFFF', d);

      drawCartoonEyes(ctx, rad * 0.5, rad * 0.28, rad * 0.18, '#FEF08A', d, {
        mood: 'stern',
        scleraColor: '#064E3B',
        glow: true,
      });
      break;
    }

    case 'web_weaver': {
      // Silk-Star Weaver Spirit with graceful velvet-gold legs & luminous crescent abdomen
      for (let i = 0; i < 4; i++) {
        const ang = -1.2 + i * 0.58;
        const step = Math.sin(t * 7 + i * 1.4) * 0.12;
        [-1, 1].forEach((s) => {
          const a = s * (ang + step);
          ctx.strokeStyle = outline;
          ctx.lineWidth = rad * 0.13 + ow * 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(Math.cos(a) * rad * 0.9, Math.sin(a) * rad * 0.98, Math.cos(a) * rad * 1.38, Math.sin(a) * rad * 1.24);
          ctx.stroke();
          ctx.strokeStyle = i % 2 === 0 ? '#DDD6FE' : '#F472B6';
          ctx.lineWidth = rad * 0.09;
          ctx.stroke();
        });
      }

      drawCelOval(ctx, -rad * 0.44, 0, rad * 0.58, rad * 0.52, '#6D28D9', d, 0, true, 0.5);
      drawCrescentCrest(ctx, -rad * 0.48, 0, rad * 0.32, '#FEF08A', d);
      drawCelOval(ctx, rad * 0.22, 0, rad * 0.46, rad * 0.44, '#4C1D95', d, 0, true, 0.52);
      drawCartoonEyes(ctx, rad * 0.42, rad * 0.22, rad * 0.17, '#F0ABFC', d, {
        mood: 'happy',
        blush: true,
        glow: true,
      });
      break;
    }

    case 'tentacle_beast': {
      // Abyssal Coral-Krakenling with translucent jellyfish bell & 6 graceful glowing ribbons
      for (let i = 0; i < 6; i++) {
        const py = (-0.65 + (i / 5) * 1.3) * rad;
        drawFlowingRibbon(
          ctx,
          -rad * 0.15,
          py,
          rad * (1.28 + (i % 2) * 0.24),
          rad * 0.11,
          i % 2 === 0 ? '#EC4899' : '#8B5CF6',
          '#A5F3FC',
          d,
          i * 0.95
        );
      }
      drawGlowBloom(ctx, 0, 0, rad * 1.15, '#F472B6', 0.36);
      drawCelOval(ctx, rad * 0.12, 0, rad * 0.72, rad * 0.76, '#A855F7', d, 0, true, 0.58);
      drawCelOval(ctx, rad * 0.04, 0, rad * 0.52, rad * 0.54, '#F9A8D4', d, 0, true, 0.62);
      drawTopCrown(ctx, -rad * 0.18, 0, rad * 0.24, '#A5F3FC', '#FFFFFF', d);
      drawCartoonEyes(ctx, rad * 0.44, rad * 0.26, rad * 0.2, '#FFFFFF', d, {
        mood: 'cute',
        scleraColor: '#3B0764',
        glow: true,
        mouth: 'o',
      });
      break;
    }

    case 'plasma_wasp': {
      // Amber-Crystal Valkyrie Wasp with shimmering dragonfly wings & crystal lance stinger
      drawFantasyWings(ctx, d, rad * 1.4, '#67E8F9', '#FEF08A', 'fairy', 18);
      drawCrystalShard(ctx, -rad * 0.72, 0, -rad * 0.68, rad * 0.15, 0, '#FDE047', d);

      drawCelOval(ctx, -rad * 0.42, 0, rad * 0.54, rad * 0.42, '#F59E0B', d, 0, true, 0.55);
      // Striped obsidian-gold gem bands
      ctx.strokeStyle = '#312E81';
      ctx.lineWidth = rad * 0.14;
      [-rad * 0.58, -rad * 0.28].forEach((bx) => {
        ctx.beginPath();
        ctx.moveTo(bx, -rad * 0.34);
        ctx.lineTo(bx, rad * 0.34);
        ctx.stroke();
      });
      drawCelOval(ctx, rad * 0.26, 0, rad * 0.46, rad * 0.44, '#FDE047', d, 0, true, 0.6);
      drawCurvedHorns(ctx, rad * 0.42, rad * 0.22, rad * 0.48, -rad * 0.2, '#F59E0B', '#FFFFFF', d);

      drawCartoonEyes(ctx, rad * 0.46, rad * 0.24, rad * 0.18, '#38BDF8', d, {
        mood: 'focused',
        glow: true,
      });
      break;
    }

    case 'pustule_sporer': {
      // Starlight Toadstool Beast with plump spotted fantasy cap & orbiting golden fairy spores
      drawHaloRing(ctx, rad * 1.12, 'rgba(253, 224, 71, 0.55)', d, 5, '#FFFFFF');
      drawCelOval(ctx, 0, 0, rad * 0.94, rad * 0.9, '#E11D48', d, 0, true, 0.52);
      // Luminous ivory-gold mushroom spots
      [
        { x: -rad * 0.36, y: -rad * 0.36, r: rad * 0.2 },
        { x: -rad * 0.38, y: rad * 0.3, r: rad * 0.18 },
        { x: rad * 0.02, y: -rad * 0.54, r: rad * 0.14 },
        { x: rad * 0.05, y: rad * 0.5, r: rad * 0.16 },
      ].forEach((sp) => {
        drawCelOval(ctx, sp.x, sp.y, sp.r, sp.r * 0.9, '#FEF3C7', d, 0, true, 0.72);
      });
      drawCelOval(ctx, rad * 0.28, 0, rad * 0.5, rad * 0.46, '#FFFBEB', d, 0, true, 0.65);
      drawCartoonEyes(ctx, rad * 0.46, rad * 0.24, rad * 0.18, '#10B981', d, {
        mood: 'happy',
        blush: true,
        mouth: 'o',
      });
      break;
    }

    case 'hive_sovereign':
    default: {
      // Empress Monarch-Leviathan with monumental stained-glass wings, royal crown & ribbon tails
      drawFantasyWings(ctx, d, rad * 1.65, '#34D399', '#F472B6', 'fairy', 8.5);
      drawFlowingRibbon(ctx, -rad * 0.35, -rad * 0.26, rad * 1.56, rad * 0.2, '#10B981', '#FEF08A', d, 0);
      drawFlowingRibbon(ctx, -rad * 0.35, rad * 0.26, rad * 1.56, rad * 0.2, '#8B5CF6', '#F9A8D4', d, 1.8);
      drawHaloRing(ctx, rad * 1.24, `${energy}AA`, d, 6, '#FEF08A');

      drawCelOval(ctx, -rad * 0.24, 0, rad * 0.84, rad * 0.72, '#047857', d, 0, true, 0.48);
      drawEnergyCore(ctx, -rad * 0.32, 0, rad * 0.3, '#6EE7B7', '#FFD166', d);
      drawCelOval(ctx, rad * 0.3, 0, rad * 0.58, rad * 0.56, '#10B981', d, 0, true, 0.58);
      drawTopCrown(ctx, rad * 0.08, 0, rad * 0.44, '#FFD166', '#F472B6', d);
      drawCurvedHorns(ctx, rad * 0.4, rad * 0.34, rad * 0.68, -rad * 0.26, '#FFD166', '#FFFFFF', d);

      drawCartoonEyes(ctx, rad * 0.54, rad * 0.28, rad * 0.22, '#FEF08A', d, {
        mood: 'angry',
        scleraColor: '#064E3B',
        glow: true,
        browColor: '#FFD166',
      });
      drawStarPath(ctx, -rad * 0.8, 0, 4, rad * 0.16, rad * 0.08, t);
      break;
    }
  }
}

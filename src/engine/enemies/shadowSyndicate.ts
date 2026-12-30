import { EnemyShapeModel } from '../../types/enemy';
import {
  drawBoxingGlove,
  drawCapeTail,
  drawCartoonEyes,
  drawCartoonFoot,
  drawCartoonHand,
  drawCelBox,
  drawCelOval,
  drawCrescentCrest,
  drawCrystalShard,
  drawCurvedHorns,
  drawEarHub,
  drawEnergyCore,
  drawFantasyWeapon,
  drawFantasyWings,
  drawFlowingRibbon,
  drawGlowBloom,
  drawGrillVisor,
  drawHaloRing,
  drawMechanicalClaw,
  drawPauldron,
  drawRobotVisor,
  drawSparkle,
  drawStarPath,
  drawTopCrown,
  EnemyDrawCtx,
  makeSunsetGrad,
} from './shared';

export function drawShadowSyndicate(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, accent, eye, energy, isWalk, isAttack } = d;
  const stride = isWalk ? Math.sin(t * 5.2) : Math.sin(t * 2.2) * 0.2;

  switch (shape) {
    case 'shadow_shinobi': {
      // Crimson Moon-Kitsune Ninja with twin flowing silk ribbons, fox ears & crescent blade
      drawFlowingRibbon(ctx, -rad * 0.24, -rad * 0.2, rad * 1.48, rad * 0.16, '#F43F5E', '#FFD166', d, 0);
      drawFlowingRibbon(ctx, -rad * 0.24, rad * 0.22, rad * 1.38, rad * 0.16, '#BE123C', '#FF8FA3', d, 1.9);

      drawCartoonFoot(ctx, stride * 5.5, -rad * 0.4, rad * 0.24, rad * 0.18, '#3B4466', '#F43F5E', d);
      drawCartoonFoot(ctx, -stride * 5.5, rad * 0.4, rad * 0.24, rad * 0.18, '#3B4466', '#F43F5E', d);

      const slash = isAttack ? 0.52 : 0;
      drawFantasyWeapon(ctx, rad * 0.28, rad * 0.58, rad * 1.35, -0.25 + slash, 'runeblade', '#FF5C72', '#FFD166', d);

      // Stylized kitsune hood & pointed ears
      drawCelOval(ctx, 0, 0, rad * 0.72, rad * 0.72, '#3D4B70', d, 0, true, 0.48);
      drawCurvedHorns(ctx, -rad * 0.08, rad * 0.36, rad * 0.62, -rad * 0.14, '#F8FAFC', '#F43F5E', d);
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.54, rad * 0.52, '#F8FAFC', d, 0, true, 0.6);
      drawCrescentCrest(ctx, rad * 0.04, 0, rad * 0.38, '#F43F5E', d);

      drawCartoonEyes(ctx, rad * 0.38, rad * 0.22, rad * 0.17, '#FF5C72', d, {
        mood: 'focused',
        scleraColor: '#1E2438',
        glow: true,
        browColor: '#F43F5E',
      });
      break;
    }

    case 'plasma_trooper': {
      // Starlight Valkyrie Ranger with feathered winged helm, star cape & crystal rifle
      drawFantasyWings(ctx, d, rad * 1.04, '#38BDF8', '#E0F7FF', 'feathered', 4.4);
      drawCapeTail(ctx, d, '#1D4ED8', '#7CE7FF', rad * 1.24, rad * 0.74);
      drawCartoonFoot(ctx, stride * 5, -rad * 0.44, rad * 0.26, rad * 0.2, '#414C6E', '#38BDF8', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.44, rad * 0.26, rad * 0.2, '#414C6E', '#38BDF8', d);

      drawPauldron(ctx, -rad * 0.06, -rad * 0.68, rad * 0.28, '#2563EB', '#7CE7FF', '#FFFFFF', d);
      drawPauldron(ctx, -rad * 0.06, rad * 0.68, rad * 0.28, '#2563EB', '#7CE7FF', '#FFFFFF', d);

      const recoil = isAttack ? -rad * 0.12 : 0;
      drawFantasyWeapon(ctx, recoil + rad * 0.24, rad * 0.48, rad * 1.15, 0, 'runeblade', '#67E8F9', '#FFD166', d);
      drawCartoonHand(ctx, recoil + rad * 0.36, rad * 0.58, rad * 0.16, '#F5F7FE', d);

      drawCelOval(ctx, rad * 0.06, 0, rad * 0.58, rad * 0.56, '#EEF4FF', d, 0, true, 0.62);
      drawCrescentCrest(ctx, rad * 0.06, 0, rad * 0.46, '#38BDF8', d);
      drawRobotVisor(ctx, rad * 0.38, rad * 0.42, rad * 0.68, '#47E1FF', d, 'slit');
      break;
    }

    case 'trapmaster': {
      // Behance Sunset Pill-Bot Artificer with circular ear-hubs, pincer claw, grill visor & shock-mine orbs
      drawCapeTail(ctx, d, '#4F46E5', '#FBBF24', rad * 1.24, rad * 0.76);
      drawHaloRing(ctx, rad * 1.1, 'rgba(251, 191, 36, 0.58)', d, 3, '#FFFFFF');
      drawMechanicalClaw(ctx, rad * 0.36, -rad * 0.64, rad * 0.68, -0.25, '#E2E8F0', d, 'pincer', 0.34);
      [-rad * 0.8, rad * 0.8].forEach((my, idx) => {
        const bob = Math.sin(t * 4.5 + idx * 3) * rad * 0.14;
        drawEnergyCore(ctx, rad * 0.55, my + bob, rad * 0.21, '#FBBF24', '#FF5C72', d);
      });

      drawEarHub(ctx, 0, -rad * 0.68, rad * 0.23, '#FFD166', '#38BDF8', d);
      drawEarHub(ctx, 0, rad * 0.68, rad * 0.23, '#FFD166', '#38BDF8', d);

      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.74, '#FFE07D', '#FF9F1C', '#4C1D95', d.lx, d.ly);
      ctx.strokeStyle = d.outline;
      ctx.lineWidth = d.ow;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.68, rad * 0.64, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawGrillVisor(ctx, rad * 0.4, rad * 0.4, rad * 0.64, '#7CE7FF', d, 'grill');
      break;
    }

    case 'syndicate_captain': {
      // Behance Crimson Bazooka Commander with sunset-crimson dome, giant ivory shoulder bazooka & boxing fist!
      drawCapeTail(ctx, d, '#BE123C', '#FFD166', rad * 1.38, rad * 0.88);
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.48, rad * 0.28, rad * 0.22, '#3B2C5F', '#FB7185', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.48, rad * 0.28, rad * 0.22, '#3B2C5F', '#FB7185', d);

      // Left indigo boxing gauntlet
      drawBoxingGlove(ctx, 0, -rad * 0.8, rad * 0.56, -rad * 0.74, rad * 0.27, '#334155', '#6D28D9', '#FF9E64', d);

      // Iconic giant ivory shoulder-mounted bazooka cannon!
      const recoil = isAttack ? -rad * 0.14 : 0;
      drawCelBox(ctx, recoil - rad * 0.36, rad * 0.34, rad * 1.46, rad * 0.48, 6, '#F8FAFC', d);
      drawEnergyCore(ctx, recoil + rad * 1.06, rad * 0.58, rad * 0.22, '#FF5C72', '#FFE066', d);
      drawCelOval(ctx, rad * 0.06, rad * 0.68, rad * 0.28, rad * 0.28, '#FF9E64', d, 0, true, 0.58);

      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.8, '#FF8C61', '#E11D48', '#3B0764', d.lx, d.ly);
      ctx.strokeStyle = d.outline;
      ctx.lineWidth = d.ow;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawCrescentCrest(ctx, -rad * 0.04, 0, rad * 0.58, '#FFD166', d);
      drawGrillVisor(ctx, rad * 0.42, rad * 0.38, rad * 0.64, '#FFE066', d, 'jagged_jaw');
      drawCartoonEyes(ctx, rad * 0.28, rad * 0.24, rad * 0.15, '#FFE066', d, {
        mood: 'angry',
        scleraColor: '#1E1B3A',
        glow: true,
        brows: false,
      });
      break;
    }

    case 'void_assassin': {
      // Eclipse Phantom-Dancer with sweeping astral bat wings, silky ribbons & twin void daggers
      drawFantasyWings(ctx, d, rad * 1.18, '#3B5CC2', '#93E5FF', 'bat', 5.2);
      drawFlowingRibbon(ctx, -rad * 0.22, -rad * 0.24, rad * 1.38, rad * 0.15, '#2563EB', '#93E5FF', d, 0);
      drawFlowingRibbon(ctx, -rad * 0.22, rad * 0.24, rad * 1.38, rad * 0.15, '#4F46E5', '#C4B5FD', d, 2.2);

      [-1, 1].forEach((s) => {
        drawFantasyWeapon(ctx, rad * 0.36, s * rad * 0.62, rad * 0.94, s * (isAttack ? 0.1 : 0.35), 'runeblade', '#7CE7FF', '#FFFFFF', d);
        drawCartoonHand(ctx, rad * 0.34, s * rad * 0.62, rad * 0.16, '#3B82F6', d);
      });

      drawCelOval(ctx, 0, 0, rad * 0.7, rad * 0.68, '#3B5CC2', d, 0, true, 0.52);
      drawCelOval(ctx, -rad * 0.14, 0, rad * 0.52, rad * 0.52, '#60A5FA', d, 0, true, 0.56);
      drawCelOval(ctx, rad * 0.24, 0, rad * 0.34, rad * 0.42, '#172554', d, 0, false);

      drawCartoonEyes(ctx, rad * 0.34, rad * 0.22, rad * 0.18, '#93E5FF', d, {
        mood: 'focused',
        scleraColor: '#172554',
        glow: true,
        browColor: '#BFDBFE',
      });
      break;
    }

    case 'combat_engineer': {
      // Behance Wrench-Bot Engineer with oversized silver C-wrench, glowing orange ear-hubs & visor screen!
      drawHaloRing(ctx, rad * 1.08, 'rgba(251, 191, 36, 0.62)', d, 3, '#7CE7FF');
      drawCartoonFoot(ctx, stride * 5, -rad * 0.44, rad * 0.26, rad * 0.2, '#4E3B75', '#FB923C', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.44, rad * 0.26, rad * 0.2, '#4E3B75', '#FB923C', d);

      // Oversized Behance silver wrench arm!
      drawMechanicalClaw(
        ctx,
        rad * 0.34,
        rad * 0.64,
        rad * 0.94,
        isAttack ? 0.4 : -0.08,
        '#E2E8F0',
        d,
        'wrench'
      );

      drawEarHub(ctx, 0, -rad * 0.68, rad * 0.25, '#FF9E64', '#38BDF8', d);
      drawEarHub(ctx, 0, rad * 0.68, rad * 0.25, '#FF9E64', '#38BDF8', d);

      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.74, '#FFBE5C', '#F97316', '#4338CA', d.lx, d.ly);
      ctx.strokeStyle = d.outline;
      ctx.lineWidth = d.ow;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.68, rad * 0.66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawRobotVisor(ctx, rad * 0.38, rad * 0.42, rad * 0.68, '#FFE066', d, 'twin');
      break;
    }

    case 'astral_zealot': {
      // Solar Oracle-Seraph with radiant angel wings, double golden halo & moon-staff
      drawFantasyWings(ctx, d, rad * 1.38, '#C084FC', '#FEF08A', 'feathered', 3.6);
      drawCapeTail(ctx, d, '#6D28D9', '#FFE066', rad * 1.34, rad * 0.8);
      drawHaloRing(ctx, rad * 1.14, '#FCD34D', d, 4, '#FFFFFF');
      drawHaloRing(ctx, rad * 0.88, 'rgba(240, 171, 252, 0.65)', d, 3, '#FDE047');

      drawFantasyWeapon(ctx, rad * 0.12, rad * 0.72, rad * 1.24, -0.12, 'orb_staff', '#F5D0FE', '#FFD166', d);

      drawCelOval(ctx, 0, 0, rad * 0.74, rad * 0.72, '#7C3AED', d, 0, true, 0.5);
      drawCelOval(ctx, -rad * 0.1, 0, rad * 0.56, rad * 0.56, '#A78BFA', d, 0, true, 0.54);
      drawTopCrown(ctx, -rad * 0.08, 0, rad * 0.3, '#FFD166', '#F5D0FE', d);
      drawCelOval(ctx, rad * 0.26, 0, rad * 0.34, rad * 0.42, '#2E1065', d, 0, false);

      drawCartoonEyes(ctx, rad * 0.34, rad * 0.22, rad * 0.18, '#F5D0FE', d, {
        mood: 'cute',
        scleraColor: '#2E1065',
        glow: true,
        brows: false,
      });
      break;
    }

    case 'demolitionist': {
      // Behance Row 1 #5 Pompadour-Crest Bomber Bot: deep indigo capsule, blazing orange pompadour bomb crest & boxing/bomb gauntlets!
      drawFlowingRibbon(ctx, -rad * 0.22, 0, rad * 1.25, rad * 0.22, '#F43F5E', '#FFE066', d, 0.2);
      drawCartoonFoot(ctx, stride * 5, -rad * 0.46, rad * 0.26, rad * 0.2, '#3B2C5F', '#EF4444', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.46, rad * 0.26, rad * 0.2, '#3B2C5F', '#EF4444', d);

      drawBoxingGlove(ctx, 0, -rad * 0.74, rad * 0.52, -rad * 0.72, rad * 0.24, '#334155', '#EF4444', '#FFB703', d);
      drawBoxingGlove(ctx, 0, rad * 0.74, rad * 0.52, rad * 0.72, rad * 0.24, '#334155', '#EF4444', '#FFB703', d);

      // Orbiting firework bomb orbs
      [-rad * 0.88, rad * 0.88].forEach((ly, idx) => {
        const bob = Math.sin(t * 6 + idx * Math.PI) * rad * 0.12;
        drawEnergyCore(ctx, rad * 0.56, ly + bob, rad * 0.2, '#FF4757', '#FFE066', d);
      });

      // Purple-indigo capsule body
      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.76, '#A78BFA', '#6D28D9', '#2E1065', d.lx, d.ly);
      ctx.strokeStyle = d.outline;
      ctx.lineWidth = d.ow;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.7, rad * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Oversized glowing orange pompadour/fin dome crest!
      drawCelOval(ctx, -rad * 0.2, 0, rad * 0.48, rad * 0.34, '#FF8C42', d, 0, true, 0.62);
      drawEarHub(ctx, -rad * 0.02, -rad * 0.66, rad * 0.2, '#FFD166', '#FF4757', d);
      drawEarHub(ctx, -rad * 0.02, rad * 0.66, rad * 0.2, '#FFD166', '#FF4757', d);

      drawRobotVisor(ctx, rad * 0.38, rad * 0.42, rad * 0.66, '#FFE066', d, 'twin');
      break;
    }

    case 'rift_hunter': {
      // Comet-Hawk Archer with feathered celestial hood, sweeping wing pauldrons & crescent bow
      drawFantasyWings(ctx, d, rad * 1.18, '#4F46E5', '#7CE7FF', 'feathered', 4.6);
      drawCapeTail(ctx, d, '#312E81', '#7CE7FF', rad * 1.36, rad * 0.82);

      const drawPull = isAttack ? 0.16 : 0;
      drawFantasyWeapon(ctx, rad * 0.44 - drawPull * rad, rad * 0.42, rad * 1.12, -0.05, 'bow', '#7CE7FF', '#FFD166', d);

      drawCelOval(ctx, 0, 0, rad * 0.72, rad * 0.74, '#4338CA', d, 0, true, 0.48);
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.56, rad * 0.54, '#38BDF8', d, 0, true, 0.52);
      drawCrescentCrest(ctx, rad * 0.08, 0, rad * 0.5, '#FFD166', d);
      drawRobotVisor(ctx, rad * 0.38, rad * 0.4, rad * 0.68, '#7CE7FF', d, 'cyclops');
      break;
    }

    case 'omega_void':
    default: {
      // Cosmic Empress / Sovereign of the Void with swirling nebula wings, planets & royal crown
      drawFantasyWings(ctx, d, rad * 1.56, '#7C3AED', '#F472B6', 'fairy', 3.2);
      drawHaloRing(ctx, rad * 1.32, '#FFD166CC', d, 6, '#7CE7FF');
      drawHaloRing(ctx, rad * 1.0, '#F472B6BB', d, 4, '#FFFFFF');

      ctx.save();
      ctx.rotate(t * 1.2);
      const g = ctx.createRadialGradient(0, 0, rad * 0.25, 0, 0, rad * 1.48);
      g.addColorStop(0, '#1E1038');
      g.addColorStop(0.55, `${energy}BB`);
      g.addColorStop(0.85, `${accent}55`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.48, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        drawCrystalShard(
          ctx,
          Math.cos(a) * rad * 0.7,
          Math.sin(a) * rad * 0.7,
          rad * (i % 2 === 0 ? 0.64 : 0.44),
          rad * 0.16,
          a,
          i % 2 === 0 ? '#F43F5E' : '#FFD166',
          d
        );
      }
      ctx.restore();

      // Orbiting miniature glowing celestial orbs
      [-rad * 0.96, rad * 0.96].forEach((py, idx) => {
        const bob = Math.sin(t * 3.8 + idx * Math.PI) * rad * 0.1;
        drawEnergyCore(ctx, rad * 0.45, py + bob, rad * 0.22, '#38BDF8', '#FFD166', d);
      });

      drawCelOval(ctx, 0, 0, rad * 0.74, rad * 0.74, '#361E61', d, 0, true, 0.56);
      drawTopCrown(ctx, -rad * 0.12, 0, rad * 0.44, '#FFD166', '#F472B6', d);

      // Luminous cosmic jewel eye
      drawCelOval(ctx, rad * 0.18, 0, rad * 0.44, rad * 0.44, '#FFFFFF', d, 0, true, 0.72);
      drawCelOval(ctx, rad * 0.24, 0, rad * 0.29, rad * 0.29, '#38BDF8', d, 0, false);
      drawCelOval(ctx, rad * 0.28, 0, rad * 0.14, rad * 0.14, '#1D1338', d, 0, false);
      drawSparkle(ctx, rad * 0.3, -rad * 0.1, rad * 0.22, '#FFFFFF', 0.2, 0.98);
      drawGlowBloom(ctx, rad * 0.2, 0, rad * 1.0, eye, 0.62);
      drawStarPath(ctx, -rad * 0.4, 0, 4, rad * 0.18, rad * 0.08, t);
      break;
    }
  }
}

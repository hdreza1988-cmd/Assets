import { EnemyShapeModel } from '../../types/enemy';
import {
  drawCapeTail,
  drawCartoonEyes,
  drawCartoonFoot,
  drawCartoonHand,
  drawCelBox,
  drawCelOval,
  drawCrescentCrest,
  drawCrystalShard,
  drawCurvedHorns,
  drawEnergyCore,
  drawFantasyWeapon,
  drawFantasyWings,
  drawFlowingRibbon,
  drawGlowBloom,
  drawHaloRing,
  drawPauldron,
  drawSparkle,
  drawTopCrown,
  EnemyDrawCtx,
  makeCartoonGrad,
} from './shared';

export function drawPlagueMutant(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, ow, outline, energy, isWalk, isAttack } = d;
  const stride = isWalk ? Math.sin(t * 5.2) : Math.sin(t * 2.2) * 0.2;

  switch (shape) {
    case 'feral_walker': {
      // Briarwood Imp-Goblin with leafy mossy mane, mischievous fangs & glowing amber eyes
      drawCartoonFoot(ctx, stride * 5, -rad * 0.42, rad * 0.25, rad * 0.18, '#4D5C4A', '#9AE687', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.42, rad * 0.25, rad * 0.18, '#4D5C4A', '#9AE687', d);

      [-rad * 0.56, rad * 0.56].forEach((hy, idx) => {
        const reach = isAttack ? rad * 0.24 : Math.sin(t * 4.5 + idx * 1.5) * rad * 0.1;
        drawCelBox(ctx, rad * 0.18, hy - rad * 0.14, rad * 0.54 + reach, rad * 0.28, 4.5, '#598A5C', d);
        drawCartoonHand(ctx, rad * 0.78 + reach, hy, rad * 0.2, '#95DB7D', d, '#F59E0B');
      });

      drawCelOval(ctx, -rad * 0.08, 0, rad * 0.68, rad * 0.72, '#3D6B4B', d, 0, true, 0.46);
      // Leafy collar tufts & cute pointed goblin ears
      drawCurvedHorns(ctx, rad * 0.02, rad * 0.5, rad * 0.56, -rad * 0.12, '#95DB7D', '#FEF08A', d);
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.56, rad * 0.52, '#86D674', d, 0, true, 0.54);
      // Tiny glowing berry blossom sprout on head
      drawCelOval(ctx, -rad * 0.16, -rad * 0.12, rad * 0.16, rad * 0.12, '#F472B6', d, 0.4, false);

      drawCartoonEyes(ctx, rad * 0.38, rad * 0.25, rad * 0.21, '#FDE047', d, {
        mood: 'crazy',
        blush: true,
        mouth: 'fangs',
      });
      break;
    }

    case 'bloated_exploder': {
      // Will-o'-Wisp Puffer-Bloom: glowing amber-lime balloon fungus studded with star spores
      const wobble = 1 + Math.sin(t * 7.5) * 0.07;
      ctx.save();
      ctx.scale(wobble, 2 - wobble);
      drawHaloRing(ctx, rad * 1.16, 'rgba(190, 242, 100, 0.55)', d, 4, '#ECFFB3');

      drawCelOval(ctx, 0, 0, rad * 0.9, rad * 0.9, '#9C7B32', d, 0, true, 0.5);
      // Scalloped luminous petal frill
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6 + t * 0.5;
        drawCelOval(ctx, Math.cos(a) * rad * 0.62, Math.sin(a) * rad * 0.62, rad * 0.24, rad * 0.18, '#BEF264', d, a, true, 0.6);
      }
      drawEnergyCore(ctx, -rad * 0.26, 0, rad * 0.28, '#ECFFB3', '#FFFFFF', d);
      drawCartoonEyes(ctx, rad * 0.44, rad * 0.28, rad * 0.21, '#ECFFB3', d, {
        mood: 'crazy',
        blush: true,
        mouth: 'o',
      });
      ctx.restore();
      break;
    }

    case 'chain_butcher': {
      // Cursed Lantern-Warden with horned bronze pauldrons, emerald cloak & glowing crescent cleaver
      drawCapeTail(ctx, d, '#1F6E57', '#FFD166', rad * 1.28, rad * 0.84);
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.52, rad * 0.3, rad * 0.22, '#4A3A35', '#D9A066', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.52, rad * 0.3, rad * 0.22, '#4A3A35', '#D9A066', d);

      drawPauldron(ctx, -rad * 0.08, -rad * 0.74, rad * 0.36, '#6B523E', '#FFD166', '#6EE7B7', d);
      drawPauldron(ctx, -rad * 0.08, rad * 0.74, rad * 0.36, '#6B523E', '#FFD166', '#6EE7B7', d);

      drawFantasyWeapon(ctx, rad * 0.22, rad * 0.72, rad * 1.32, isAttack ? 0.52 : -0.15, 'scythe', '#6EE7B7', '#FFD166', d);
      drawFantasyWeapon(ctx, rad * 0.14, -rad * 0.72, rad * 1.05, 0.15, 'lantern_staff', '#FDE047', '#D9A066', d);

      drawCelOval(ctx, 0, 0, rad * 0.72, rad * 0.74, '#5C4338', d, 0, true, 0.46);
      drawCurvedHorns(ctx, 0, rad * 0.42, rad * 0.68, -rad * 0.24, '#B5835A', '#FEF08A', d);
      drawCartoonEyes(ctx, rad * 0.38, rad * 0.25, rad * 0.19, '#6EE7B7', d, {
        mood: 'angry',
        scleraColor: '#1F1B1D',
        glow: true,
        mouth: 'fangs',
      });
      break;
    }

    case 'slime_spitter': {
      // Alchemical Bubble-Slime Toad with glossy translucent jade-violet sheen & golden crown
      drawGlowBloom(ctx, 0, 0, rad * 1.15, '#A7F3D0', 0.32);
      drawCelOval(ctx, 0, 0, rad * 0.86, rad * 0.78, '#10B981', d, 0, true, 0.62);
      drawCelOval(ctx, -rad * 0.12, 0, rad * 0.62, rad * 0.54, '#6EE7B7', d, 0, true, 0.7);
      // Floating iridescent bubbles
      [
        { x: -rad * 0.55, y: -rad * 0.52, r: rad * 0.16 },
        { x: -rad * 0.42, y: rad * 0.58, r: rad * 0.14 },
      ].forEach((b, i) => {
        drawCelOval(ctx, b.x, b.y + Math.sin(t * 4 + i) * 3, b.r, b.r, '#E0F2FE', d, 0, true, 0.85);
      });
      drawTopCrown(ctx, -rad * 0.12, 0, rad * 0.28, '#FFD166', '#F472B6', d);
      drawCartoonEyes(ctx, rad * 0.42, rad * 0.3, rad * 0.21, '#FEF08A', d, {
        mood: 'happy',
        blush: true,
        mouth: 'drool',
      });
      break;
    }

    case 'ripper_claw': {
      // Thorn-Shadow Stalker with sweeping jade crystal claws & glowing spine fins
      drawFlowingRibbon(ctx, -rad * 0.32, 0, rad * 1.32, rad * 0.16, '#3B1E54', '#6EE7B7', d, 0.4);
      [-1, 1].forEach((s) => {
        drawCrystalShard(ctx, rad * 0.42, s * rad * 0.58, rad * 0.88, rad * 0.16, s * (isAttack ? 0.08 : 0.26), '#34D399', d);
        drawCartoonHand(ctx, rad * 0.4, s * rad * 0.56, rad * 0.18, '#581C87', d, '#34D399');
      });
      drawCelOval(ctx, 0, 0, rad * 0.74, rad * 0.68, '#4C1D95', d, 0, true, 0.48);
      drawCurvedHorns(ctx, rad * 0.06, rad * 0.34, rad * 0.62, -rad * 0.22, '#6EE7B7', '#FFFFFF', d);
      drawCartoonEyes(ctx, rad * 0.42, rad * 0.24, rad * 0.19, '#34D399', d, {
        mood: 'focused',
        scleraColor: '#1C0D2E',
        glow: true,
        mouth: 'fangs',
      });
      break;
    }

    case 'zombie_hound': {
      // Moss-Spirit Direwolf with glowing bark antlers, leafy mane & spectral tail
      drawFlowingRibbon(ctx, -rad * 0.42, 0, rad * 1.24, rad * 0.22, '#4ADE80', '#D9F99D', d, 0);
      drawCartoonFoot(ctx, stride * 5.5, -rad * 0.42, rad * 0.24, rad * 0.16, '#3F6212', '#BEF264', d);
      drawCartoonFoot(ctx, -stride * 5.5, rad * 0.42, rad * 0.24, rad * 0.16, '#3F6212', '#BEF264', d);

      // Stylized wolf torso + emerald spirit mane
      drawCelOval(ctx, -rad * 0.18, 0, rad * 0.7, rad * 0.54, '#365314', d, 0, true, 0.46);
      drawCelOval(ctx, rad * 0.24, 0, rad * 0.54, rad * 0.48, '#65A30D', d, 0, true, 0.56);
      // Glowing spirit antlers
      drawCurvedHorns(ctx, rad * 0.18, rad * 0.3, rad * 0.78, -rad * 0.36, '#A3E635', '#FEF08A', d);
      // Snout
      drawCelOval(ctx, rad * 0.68, 0, rad * 0.28, rad * 0.22, '#84CC16', d, 0, true, 0.54);
      drawCartoonEyes(ctx, rad * 0.44, rad * 0.22, rad * 0.17, '#FEF08A', d, {
        mood: 'angry',
        glow: true,
        mouth: 'fangs',
      });
      break;
    }

    case 'plague_doctor': {
      // Gilded Raven-Apothecary with feathered cloak, ivory-gold beak mask & emerald lantern-staff
      drawFantasyWings(ctx, d, rad * 1.18, '#2E2A4A', '#A7F3D0', 'feathered', 3.8);
      drawCapeTail(ctx, d, '#1E1B33', '#FFD166', rad * 1.38, rad * 0.84);
      drawFantasyWeapon(ctx, rad * 0.14, rad * 0.7, rad * 1.24, -0.1, 'lantern_staff', '#34D399', '#FFD166', d);

      // Wide gothic hat brim
      drawCelOval(ctx, -rad * 0.04, 0, rad * 0.86, rad * 0.84, '#292544', d, 0, true, 0.46);
      // Sculpted ivory-gold raven beak mask projecting forward
      ctx.fillStyle = makeCartoonGrad(ctx, rad * 0.55, 0, rad * 0.58, '#FFFBEB', d.lx, d.ly, 0.62, -0.18);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.22, -rad * 0.32);
      ctx.quadraticCurveTo(rad * 0.96, -rad * 0.14, rad * 1.18, 0);
      ctx.quadraticCurveTo(rad * 0.96, rad * 0.14, rad * 0.22, rad * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawCrescentCrest(ctx, rad * 0.06, 0, rad * 0.52, '#FFD166', d);
      drawCartoonEyes(ctx, rad * 0.36, rad * 0.22, rad * 0.16, '#34D399', d, {
        mood: 'focused',
        scleraColor: '#1B192E',
        glow: true,
        brows: false,
      });
      break;
    }

    case 'flesh_titan': {
      // Ancient Bog-Behemoth with massive mossy root-horns, amber heart core & stone-vine fists
      drawPauldron(ctx, -rad * 0.12, -rad * 0.86, rad * 0.42, '#4D7C0F', '#D97706', '#FEF08A', d);
      drawPauldron(ctx, -rad * 0.12, rad * 0.86, rad * 0.42, '#4D7C0F', '#D97706', '#FEF08A', d);
      [-rad * 0.96, rad * 0.96].forEach((hy, idx) => {
        const reach = isAttack ? rad * 0.3 : Math.sin(t * 3 + idx * Math.PI) * rad * 0.08;
        drawCartoonHand(ctx, rad * 0.68 + reach, hy, rad * 0.3, '#65A30D', d, '#78350F');
      });

      drawCelOval(ctx, 0, 0, rad * 0.92, rad * 0.86, '#3F6212', d, 0, true, 0.46);
      drawEnergyCore(ctx, -rad * 0.14, 0, rad * 0.3, '#F59E0B', '#FEF08A', d);
      drawCurvedHorns(ctx, rad * 0.14, rad * 0.46, rad * 0.86, -rad * 0.3, '#78350F', '#BEF264', d);
      drawCartoonEyes(ctx, rad * 0.46, rad * 0.28, rad * 0.2, '#FEF08A', d, {
        mood: 'angry',
        scleraColor: '#1A2E05',
        glow: true,
        mouth: 'fangs',
      });
      break;
    }

    case 'two_headed_ghoul': {
      // Twin-Mask Spirit Oni with dual jade & coral theater masks & billowing violet spirit flame
      drawFlowingRibbon(ctx, -rad * 0.22, -rad * 0.28, rad * 1.38, rad * 0.22, '#7C3AED', '#F472B6', d, 0);
      drawFlowingRibbon(ctx, -rad * 0.22, rad * 0.28, rad * 1.38, rad * 0.22, '#4F46E5', '#6EE7B7', d, 1.8);
      drawCelOval(ctx, -rad * 0.16, 0, rad * 0.78, rad * 0.82, '#581C87', d, 0, true, 0.46);

      // Left jade mask + Right coral mask
      [
        { y: -rad * 0.42, base: '#6EE7B7', horn: '#FFD166', eye: '#FEF08A' },
        { y: rad * 0.42, base: '#FDA4AF', horn: '#F43F5E', eye: '#FFFFFF' },
      ].forEach((m) => {
        drawCelOval(ctx, rad * 0.3, m.y, rad * 0.42, rad * 0.36, m.base, d, 0, true, 0.62);
        drawCurvedHorns(ctx, rad * 0.22, m.y * 0.9, rad * 0.38, -rad * 0.16, m.horn, '#FFFFFF', d);
        ctx.fillStyle = m.eye;
        ctx.beginPath();
        ctx.arc(rad * 0.46, m.y - rad * 0.1, rad * 0.08, 0, Math.PI * 2);
        ctx.arc(rad * 0.46, m.y + rad * 0.1, rad * 0.08, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'rot_sovereign':
    default: {
      // Sovereign Thorn-Monarch with blooming antler crown, moth-vine cape & emerald rune aura
      drawFantasyWings(ctx, d, rad * 1.48, '#059669', '#FDE047', 'fairy', 4.2);
      drawCapeTail(ctx, d, '#065F46', '#FEF08A', rad * 1.46, rad * 0.94);
      drawHaloRing(ctx, rad * 1.28, `${energy}BB`, d, 6, '#FDE047');

      drawPauldron(ctx, -rad * 0.08, -rad * 0.84, rad * 0.38, '#047857', '#FFD166', '#FEF08A', d);
      drawPauldron(ctx, -rad * 0.08, rad * 0.84, rad * 0.38, '#047857', '#FFD166', '#FEF08A', d);
      drawFantasyWeapon(ctx, rad * 0.12, rad * 0.78, rad * 1.38, -0.08, 'lantern_staff', '#BEF264', '#FFD166', d);

      drawCelOval(ctx, 0, 0, rad * 0.8, rad * 0.78, '#065F46', d, 0, true, 0.5);
      // Majestic antler crown blooming with glowing pink-gold spirit blossoms
      drawCurvedHorns(ctx, rad * 0.06, rad * 0.42, rad * 0.94, -rad * 0.38, '#A3E635', '#FEF08A', d);
      drawTopCrown(ctx, -rad * 0.08, 0, rad * 0.42, '#FFD166', '#34D399', d);
      drawSparkle(ctx, -rad * 0.45, -rad * 0.45, 4.2, '#FBCFE8', t, 0.92);
      drawSparkle(ctx, -rad * 0.45, rad * 0.45, 4.2, '#FEF08A', -t, 0.92);

      drawCartoonEyes(ctx, rad * 0.42, rad * 0.25, rad * 0.2, '#FEF08A', d, {
        mood: 'angry',
        scleraColor: '#052E16',
        glow: true,
        browColor: '#A3E635',
      });
      break;
    }
  }
}

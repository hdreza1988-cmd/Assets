import { EnemyShapeModel } from '../../types/enemy';
import {
  drawCapeTail,
  drawCartoonEyes,
  drawCartoonFoot,
  drawCartoonHand,
  drawCelBox,
  drawCelOval,
  drawCircuitTrace,
  drawCrystalShard,
  drawEnergyCore,
  drawGlowBloom,
  drawHaloRing,
  drawRobotVisor,
  drawSparkle,
  drawStarPath,
  EnemyDrawCtx,
  makeCartoonGrad,
  roundRectPath,
} from './shared';

export function drawShadowSyndicate(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, ow, outline, accent, eye, energy, isWalk, isAttack } = d;
  const stride = isWalk ? Math.sin(t * 5.2) : Math.sin(t * 2.2) * 0.2;

  switch (shape) {
    case 'shadow_shinobi': {
      // Flowing star-dusted crimson ninja ribbons!
      const wave = Math.sin(t * 7.5) * rad * 0.22;
      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.18 + ow * 2;
      ctx.lineCap = 'round';
      [-rad * 0.16, rad * 0.18].forEach((ry, i) => {
        ctx.beginPath();
        ctx.moveTo(-rad * 0.36, ry);
        ctx.quadraticCurveTo(-rad * 0.95, ry + wave * (i === 0 ? 1 : 0.7), -rad * 1.54, ry - wave * 0.6);
        ctx.stroke();
      });
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = rad * 0.14;
      [-rad * 0.16, rad * 0.18].forEach((ry, i) => {
        ctx.beginPath();
        ctx.moveTo(-rad * 0.36, ry);
        ctx.quadraticCurveTo(-rad * 0.95, ry + wave * (i === 0 ? 1 : 0.7), -rad * 1.54, ry - wave * 0.6);
        ctx.stroke();
      });

      drawCartoonFoot(ctx, stride * 5.5, -rad * 0.4, rad * 0.24, rad * 0.18, '#465173', '#F43F5E', d);
      drawCartoonFoot(ctx, -stride * 5.5, rad * 0.4, rad * 0.24, rad * 0.18, '#465173', '#F43F5E', d);

      // Luminous hologram afterimage + curved neon katana!
      const slash = isAttack ? 0.45 : 0;
      ctx.save();
      ctx.translate(rad * 0.32, rad * 0.58);
      ctx.rotate(-0.28 + slash);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.32)';
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.15, -0.5, 0.2);
      ctx.stroke();
      drawCrystalShard(ctx, 0, 0, rad * 1.44, rad * 0.11, -0.05, '#FF5C72', d);
      drawSparkle(ctx, rad * 1.25, -rad * 0.06, 3.8, '#FFFFFF', 0.2);
      ctx.restore();

      drawCelOval(ctx, 0, 0, rad * 0.72, rad * 0.74, '#475578', d, 0, true, 0.48);
      drawCelOval(ctx, rad * 0.06, 0, rad * 0.56, rad * 0.54, '#364161', d, 0, true, 0.5);
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = Math.max(2.2, rad * 0.14);
      ctx.beginPath();
      ctx.arc(rad * 0.06, 0, rad * 0.52, -Math.PI * 0.6, Math.PI * 0.6);
      ctx.stroke();

      drawCartoonEyes(ctx, rad * 0.38, rad * 0.22, rad * 0.18, '#FF5C72', d, {
        mood: 'focused',
        scleraColor: '#1E2438',
        glow: true,
        browColor: '#FFFFFF',
      });
      break;
    }

    case 'plasma_trooper': {
      drawCartoonFoot(ctx, stride * 5, -rad * 0.44, rad * 0.26, rad * 0.2, '#465173', '#22D3EE', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.44, rad * 0.26, rad * 0.2, '#465173', '#22D3EE', d);

      drawCelBox(ctx, -rad * 0.9, -rad * 0.42, rad * 0.5, rad * 0.84, 5.5, '#52658C', d);
      drawEnergyCore(ctx, -rad * 0.66, 0, rad * 0.19, '#38BDF8', '#FFFFFF', d);

      drawCelOval(ctx, -rad * 0.04, 0, rad * 0.74, rad * 0.82, '#5E739C', d, 0, true, 0.48);
      [-rad * 0.72, rad * 0.72].forEach((py) => {
        drawCelOval(ctx, -rad * 0.06, py, rad * 0.28, rad * 0.22, '#22B8CF', d, 0, true, 0.54);
        drawCircuitTrace(ctx, -rad * 0.22, py, rad * 0.02, py, rad * 0.14, py, '#E0F7FF');
      });

      const recoil = isAttack ? -rad * 0.12 : 0;
      drawCelBox(ctx, recoil + rad * 0.22, rad * 0.28, rad * 1.08, rad * 0.34, 4.5, '#3E4C6B', d);
      ctx.fillStyle = '#7CE7FF';
      roundRectPath(ctx, recoil + rad * 0.52, rad * 0.36, rad * 0.54, rad * 0.16, 2);
      ctx.fill();
      drawCartoonHand(ctx, recoil + rad * 0.38, rad * 0.6, rad * 0.17, '#F5F7FE', d);
      drawCartoonHand(ctx, recoil + rad * 0.78, rad * 0.24, rad * 0.17, '#F5F7FE', d);

      drawCelOval(ctx, rad * 0.06, 0, rad * 0.56, rad * 0.54, '#F0F5FF', d, 0, true, 0.6);
      drawCelBox(ctx, -rad * 0.32, -rad * 0.1, rad * 0.58, rad * 0.2, 3, '#22B8CF', d);
      drawRobotVisor(ctx, rad * 0.38, rad * 0.42, rad * 0.7, '#47E1FF', d, 'slit');
      break;
    }

    case 'trapmaster': {
      drawCartoonFoot(ctx, stride * 5, -rad * 0.44, rad * 0.26, rad * 0.2, '#465173', '#FBBF24', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.44, rad * 0.26, rad * 0.2, '#465173', '#FBBF24', d);

      drawCelBox(ctx, -rad * 0.92, -rad * 0.54, rad * 0.54, rad * 1.08, 6.5, '#53607A', d);
      [-rad * 0.26, rad * 0.26].forEach((my) => {
        drawEnergyCore(ctx, -rad * 0.64, my, rad * 0.18, '#FBBF24', '#FFFFFF', d);
      });

      drawCelOval(ctx, 0, 0, rad * 0.72, rad * 0.78, '#627394', d, 0, true, 0.46);
      drawEnergyCore(ctx, rad * 0.76, rad * 0.52, rad * 0.24, '#FBBF24', '#FF5C72', d);
      drawCartoonHand(ctx, rad * 0.52, rad * 0.62, rad * 0.17, '#F5F7FE', d);

      drawCelOval(ctx, rad * 0.08, 0, rad * 0.58, rad * 0.56, '#FFC42E', d, 0, true, 0.54);
      ctx.fillStyle = '#3B4866';
      ctx.fillRect(-rad * 0.12, -rad * 0.52, rad * 0.16, rad * 1.04);
      drawCartoonEyes(ctx, rad * 0.42, rad * 0.25, rad * 0.2, '#7CE7FF', d, {
        mood: 'happy',
        mouth: 'smirk',
      });
      break;
    }

    case 'syndicate_captain': {
      drawCapeTail(ctx, d, '#E11D48', '#FFD166', rad * 1.36, rad * 0.84);
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.48, rad * 0.28, rad * 0.22, '#353E59', '#FB7185', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.48, rad * 0.28, rad * 0.22, '#353E59', '#FB7185', d);

      drawCelOval(ctx, -rad * 0.04, 0, rad * 0.78, rad * 0.86, '#465475', d, 0, true, 0.46);
      [-rad * 0.8, rad * 0.8].forEach((py) => {
        drawCelBox(ctx, -rad * 0.36, py - rad * 0.24, rad * 0.74, rad * 0.48, 6.5, '#FFD166', d);
        drawSparkle(ctx, 0, py, 3.6, '#FFFFFF', 0.2);
      });

      const recoil = isAttack ? -rad * 0.16 : 0;
      drawCelBox(ctx, recoil - rad * 0.48, rad * 0.36, rad * 1.76, rad * 0.44, 6.5, '#526282', d);
      drawCrystalShard(ctx, recoil + rad * 1.18, rad * 0.58, rad * 0.44, rad * 0.18, 0, '#FF5C72', d);

      drawCelOval(ctx, rad * 0.08, 0, rad * 0.56, rad * 0.54, '#5A698F', d, 0, true, 0.5);
      drawCrystalShard(ctx, -rad * 0.28, 0, rad * 0.76, rad * 0.16, 0, '#F43F5E', d);
      drawRobotVisor(ctx, rad * 0.38, rad * 0.42, rad * 0.7, '#FF6B8A', d, 'twin');
      break;
    }

    case 'void_assassin': {
      drawCapeTail(ctx, d, '#2563EB', '#93E5FF', rad * 1.32, rad * 0.76);
      [-1, 1].forEach((s) => {
        ctx.save();
        ctx.translate(rad * 0.38, s * rad * 0.62);
        ctx.rotate(s * (isAttack ? 0.15 : 0.35));
        drawCrystalShard(ctx, 0, 0, rad * 0.96, rad * 0.15, 0, '#7CE7FF', d);
        ctx.restore();
        drawCartoonHand(ctx, rad * 0.38, s * rad * 0.62, rad * 0.17, '#3B82F6', d);
      });

      drawCelOval(ctx, 0, 0, rad * 0.72, rad * 0.7, '#3B5CC2', d, 0, true, 0.5);
      drawCelOval(ctx, -rad * 0.14, 0, rad * 0.54, rad * 0.54, '#4B78EB', d, 0, true, 0.54);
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
      drawCartoonFoot(ctx, stride * 5, -rad * 0.44, rad * 0.26, rad * 0.2, '#4E5D78', '#FB923C', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.44, rad * 0.26, rad * 0.2, '#4E5D78', '#FB923C', d);

      drawCelBox(ctx, -rad * 0.9, -rad * 0.48, rad * 0.5, rad * 0.96, 6, '#FF8C32', d);
      // Floating holo mini-turret drone!
      drawHaloRing(ctx, rad * 0.44, 'rgba(56, 189, 248, 0.45)', d, 2, '#FFFFFF');
      drawCelOval(ctx, -rad * 0.12, -rad * 0.8, rad * 0.28, rad * 0.28, '#536485', d, 0, true, 0.5);
      drawCelBox(ctx, rad * 0.04, -rad * 0.9, rad * 0.6, rad * 0.2, 3, '#A5B4CF', d);
      drawEnergyCore(ctx, rad * 0.64, -rad * 0.8, rad * 0.13, '#38BDF8', '#FFFFFF', d);

      ctx.save();
      ctx.translate(rad * 0.36, rad * 0.66);
      ctx.rotate(isAttack ? 0.5 : -0.1);
      drawCelBox(ctx, -rad * 0.1, -rad * 0.1, rad * 0.8, rad * 0.2, 3, '#E2E8F0', d);
      drawCelOval(ctx, rad * 0.7, 0, rad * 0.2, rad * 0.24, '#F8FAFC', d, 0, true, 0.6);
      ctx.restore();

      drawCelOval(ctx, 0, 0, rad * 0.72, rad * 0.74, '#7082A3', d, 0, true, 0.48);
      drawCelOval(ctx, rad * 0.06, 0, rad * 0.56, rad * 0.54, '#FFA347', d, 0, true, 0.54);
      drawRobotVisor(ctx, rad * 0.38, rad * 0.38, rad * 0.68, '#FFE066', d, 'twin');
      break;
    }

    case 'astral_zealot': {
      drawCapeTail(ctx, d, '#6D28D9', '#FFE066', rad * 1.32, rad * 0.82);
      // Double celestial golden astrolabe rings with twinkling stars!
      drawHaloRing(ctx, rad * 1.12, '#FCD34D', d, 4, '#FFFFFF');
      drawHaloRing(ctx, rad * 0.88, 'rgba(240, 171, 252, 0.65)', d, 3, '#FDE047');

      drawEnergyCore(ctx, rad * 0.88, rad * 0.56, rad * 0.24, '#F0ABFC', '#FFD166', d);

      drawCelOval(ctx, 0, 0, rad * 0.76, rad * 0.74, '#7C3AED', d, 0, true, 0.5);
      drawCelOval(ctx, -rad * 0.1, 0, rad * 0.56, rad * 0.56, '#A78BFA', d, 0, true, 0.54);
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
      drawCartoonFoot(ctx, stride * 5, -rad * 0.46, rad * 0.26, rad * 0.2, '#4E5469', '#EF4444', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.46, rad * 0.26, rad * 0.2, '#4E5469', '#EF4444', d);

      drawCelOval(ctx, -rad * 0.66, 0, rad * 0.44, rad * 0.58, '#47516B', d, 0, true, 0.48);
      ctx.fillStyle = '#FF5252';
      ctx.fillRect(-rad * 0.74, -rad * 0.48, rad * 0.16, rad * 0.96);

      ctx.save();
      ctx.translate(rad * 0.62, rad * 0.56);
      ctx.rotate(-0.2);
      [-rad * 0.12, 0, rad * 0.12].forEach((ty) => {
        drawCelBox(ctx, -rad * 0.12, ty - rad * 0.08, rad * 0.58, rad * 0.16, 2, '#FF4757', d);
      });
      const sp = 3.2 + Math.sin(t * 18) * 1.4;
      ctx.fillStyle = '#FFF07C';
      drawStarPath(ctx, rad * 0.58, 0, 5, sp * 1.7, sp * 0.7, t * 4);
      ctx.fill();
      drawGlowBloom(ctx, rad * 0.58, 0, rad * 0.6, '#FACC15', 0.9);
      ctx.restore();

      drawCelOval(ctx, 0, 0, rad * 0.76, rad * 0.78, '#7A8499', d, 0, true, 0.46);
      drawCelOval(ctx, rad * 0.06, 0, rad * 0.56, rad * 0.54, '#F43F5E', d, 0, true, 0.52);
      drawCartoonEyes(ctx, rad * 0.4, rad * 0.25, rad * 0.22, '#FFE066', d, {
        mood: 'crazy',
        blush: true,
        mouth: 'grin',
      });
      break;
    }

    case 'rift_hunter': {
      drawCapeTail(ctx, d, '#3730A3', '#7CE7FF', rad * 1.32, rad * 0.8);

      drawCelBox(ctx, rad * 0.15, rad * 0.28, rad * 0.98, rad * 0.36, 5.5, '#4F46E5', d);
      drawHaloRing(ctx, rad * 0.42, 'rgba(124, 231, 255, 0.55)', d, 2, '#F0ABFC');
      const vR = rad * (0.28 + Math.sin(t * 8) * 0.04);
      drawGlowBloom(ctx, rad * 1.32, rad * 0.46, vR * 2.8, '#818CF8', 0.88);
      drawEnergyCore(ctx, rad * 1.32, rad * 0.46, vR, '#38BDF8', '#F0ABFC', d);

      drawCelOval(ctx, 0, 0, rad * 0.74, rad * 0.76, '#4338CA', d, 0, true, 0.48);
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.56, rad * 0.54, '#38BDF8', d, 0, true, 0.52);
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.46, rad * 0.44, '#6366F1', d, 0, true, 0.54);

      drawRobotVisor(ctx, rad * 0.38, rad * 0.4, rad * 0.7, '#7CE7FF', d, 'cyclops');
      break;
    }

    case 'omega_void':
    default: {
      // EXTRAORDINARY CELESTIAL MANDALA SUPER-BOSS!
      ctx.save();
      ctx.rotate(t * 1.3);
      const g = ctx.createRadialGradient(0, 0, rad * 0.32, 0, 0, rad * 1.5);
      g.addColorStop(0, '#1E1038');
      g.addColorStop(0.5, `${energy}CC`);
      g.addColorStop(0.78, `${accent}77`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // 8 ornate golden & rose-crystal mandala wing petals!
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        drawCrystalShard(
          ctx,
          Math.cos(a) * rad * 0.72,
          Math.sin(a) * rad * 0.72,
          rad * (i % 2 === 0 ? 0.68 : 0.48),
          rad * 0.18,
          a,
          i % 2 === 0 ? '#F43F5E' : '#FFD166',
          d
        );
      }
      ctx.restore();

      // Dual counter-rotating golden celestial astrolabe rings!
      drawHaloRing(ctx, rad * 1.24, '#FFD166CC', d, 6, '#7CE7FF');
      drawHaloRing(ctx, rad * 0.96, '#F472B6BB', d, 4, '#FFFFFF');

      // Twin floating prism cannons with jewel cores
      [-rad * 0.96, rad * 0.96].forEach((py) => {
        drawCelBox(ctx, rad * 0.1, py - rad * 0.18, rad * 0.76, rad * 0.36, 5.5, '#462170', d);
        drawEnergyCore(ctx, rad * 0.88, py, rad * 0.19, '#38BDF8', '#FFD166', d);
      });

      // Sleek royal starlight singularity shell
      drawCelOval(ctx, 0, 0, rad * 0.74, rad * 0.74, '#361E61', d, 0, true, 0.54);
      // Giant luminous cosmic jewel eye core!
      drawCelOval(ctx, rad * 0.12, 0, rad * 0.48, rad * 0.48, '#FFFFFF', d, 0, true, 0.7);
      drawCelOval(ctx, rad * 0.2, 0, rad * 0.32, rad * 0.32, '#38BDF8', d, 0, false);
      drawCelOval(ctx, rad * 0.24, 0, rad * 0.15, rad * 0.15, '#1D1338', d, 0, false);
      drawSparkle(ctx, rad * 0.28, -rad * 0.12, rad * 0.22, '#FFFFFF', 0.2, 0.98);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(rad * 0.11, rad * 0.11, rad * 0.05, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, rad * 0.2, 0, rad * 1.0, eye, 0.65);
      void makeCartoonGrad;
      break;
    }
  }
}

import { EnemyShapeModel } from '../../types/enemy';
import {
  drawCapeTail,
  drawCartoonEyes,
  drawCartoonFoot,
  drawCartoonHand,
  drawCelBox,
  drawCelOval,
  drawCrystalShard,
  drawEnergyCore,
  drawGlowBloom,
  drawHaloRing,
  drawSparkle,
  drawTopCrown,
  EnemyDrawCtx,
  makeCartoonGrad,
  roundRectPath,
} from './shared';

export function drawPlagueMutant(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, ow, outline, energy, isWalk, isAttack } = d;
  const stride = isWalk ? Math.sin(t * 5.2) : Math.sin(t * 2.2) * 0.2;

  switch (shape) {
    case 'feral_walker': {
      drawCartoonFoot(ctx, stride * 5, -rad * 0.42, rad * 0.25, rad * 0.18, '#5E5654', '#A68E74', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.42, rad * 0.25, rad * 0.18, '#5E5654', '#A68E74', d);

      [-rad * 0.56, rad * 0.56].forEach((hy, idx) => {
        const reach = isAttack ? rad * 0.24 : Math.sin(t * 4.5 + idx * 1.5) * rad * 0.1;
        drawCelBox(ctx, rad * 0.18, hy - rad * 0.16, rad * 0.56 + reach, rad * 0.32, 4.5, '#6E82A1', d);
        drawCartoonHand(ctx, rad * 0.8 + reach, hy, rad * 0.22, '#8FD474', d, '#FF6B6B');
      });

      drawCelOval(ctx, -rad * 0.08, 0, rad * 0.66, rad * 0.72, '#6A7FA3', d, 0, true, 0.44);
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.58, rad * 0.54, '#95DB7D', d, 0, true, 0.52);
      // Cute hair tuft + tiny bandage patch on forehead!
      ctx.fillStyle = '#474059';
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.arc(-rad * 0.18, -rad * 0.1, rad * 0.22, 0, Math.PI * 2);
      ctx.arc(-rad * 0.24, rad * 0.18, rad * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCelBox(ctx, rad * 0.02, -rad * 0.42, rad * 0.28, rad * 0.14, 2, '#FFE8D6', d);

      drawCartoonEyes(ctx, rad * 0.38, rad * 0.26, rad * 0.21, '#FDE047', d, {
        mood: 'crazy',
        blush: true,
        mouth: 'grin',
      });
      break;
    }

    case 'bloated_exploder': {
      const wobble = 1 + Math.sin(t * 7.5) * 0.08;
      ctx.save();
      ctx.scale(wobble, 2 - wobble);
      drawHaloRing(ctx, rad * 1.15, 'rgba(190, 242, 100, 0.45)', d, 3, '#ECFFB3');

      [-rad * 0.88, rad * 0.88].forEach((hy) => {
        drawCartoonHand(ctx, rad * 0.15, hy, rad * 0.18, '#A5CC62', d);
      });
      drawCelOval(ctx, 0, 0, rad * 0.92, rad * 0.92, '#BA9146', d, 0, true, 0.5);
      [
        { x: -rad * 0.38, y: -rad * 0.38, r: rad * 0.26 },
        { x: -rad * 0.25, y: rad * 0.4, r: rad * 0.28 },
        { x: -rad * 0.56, y: rad * 0.02, r: rad * 0.22 },
      ].forEach((b, i) => {
        const br = b.r * (1 + Math.sin(t * 9 + i * 2) * 0.12);
        drawEnergyCore(ctx, b.x, b.y, br, '#BEF264', '#FFFFFF', d);
      });
      drawCartoonEyes(ctx, rad * 0.46, rad * 0.32, rad * 0.22, '#ECFFB3', d, {
        mood: 'crazy',
        blush: true,
        mouth: 'o',
      });
      ctx.restore();
      break;
    }

    case 'chain_butcher': {
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.52, rad * 0.3, rad * 0.22, '#594232', '#B5835A', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.52, rad * 0.3, rad * 0.22, '#594232', '#B5835A', d);

      // Gleaming chained meat-hook
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(rad * 0.2, -rad * 0.68);
      ctx.lineTo(rad * (isAttack ? 1.4 : 1.05), -rad * 0.8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(rad * (isAttack ? 1.4 : 1.05), -rad * 0.72, rad * 0.2, -Math.PI * 0.6, Math.PI * 0.9);
      ctx.stroke();

      // Gleaming ornate butcher cleaver with ruby glint!
      ctx.save();
      ctx.translate(rad * 0.38, rad * 0.72);
      ctx.rotate(isAttack ? 0.5 : -0.15);
      ctx.fillStyle = makeCartoonGrad(ctx, rad * 0.45, 0, rad * 0.58, '#E2EBF8', d.lx, d.ly, 0.62, -0.18);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      roundRectPath(ctx, 0, -rad * 0.22, rad * 0.84, rad * 0.46, 5.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(rad * 0.08, rad * 0.12, rad * 0.7, rad * 0.09);
      drawSparkle(ctx, rad * 0.68, -rad * 0.08, 3.6, '#FFFFFF', 0.2);
      drawCelBox(ctx, -rad * 0.22, -rad * 0.1, rad * 0.28, rad * 0.2, 3, '#B57B4C', d);
      ctx.restore();

      drawCelOval(ctx, 0, 0, rad * 0.82, rad * 0.84, '#9E5C3D', d, 0, true, 0.44);
      drawCelBox(ctx, -rad * 0.25, -rad * 0.56, rad * 0.86, rad * 1.12, 9, '#FBF3E4', d);
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.54, rad * 0.52, '#C95642', d, 0, true, 0.46);
      drawCelOval(ctx, rad * 0.02, 0, rad * 0.46, rad * 0.44, '#E63946', d, 0, false);

      drawCartoonEyes(ctx, rad * 0.36, rad * 0.24, rad * 0.18, '#FFD166', d, {
        mood: 'angry',
        glow: true,
        mouth: 'stitch',
      });
      break;
    }

    case 'slime_spitter': {
      const squish = Math.sin(t * 5.6) * 0.08;
      ctx.save();
      ctx.scale(1 + squish, 1 - squish);
      for (let i = 0; i < 5; i++) {
        const a = t * 1.5 + (i * Math.PI * 2) / 5;
        drawEnergyCore(ctx, Math.cos(a) * rad * 0.96, Math.sin(a) * rad * 0.96, rad * 0.14, '#ECFFB3', '#FFFFFF', d);
      }

      drawCelOval(ctx, 0, 0, rad * 0.86, rad * 0.82, '#6EB832', d, 0, true, 0.56);
      [-rad * 0.52, rad * 0.52].forEach((cy) => {
        drawCelOval(ctx, rad * 0.32, cy, rad * 0.32, rad * 0.28, '#FFE047', d, 0, true, 0.7);
      });
      drawCartoonEyes(ctx, rad * 0.38, rad * 0.26, rad * 0.23, '#FEF08A', d, {
        mood: 'happy',
        mouth: 'drool',
      });
      ctx.restore();
      break;
    }

    case 'ripper_claw': {
      drawCapeTail(ctx, d, '#BE123C', '#FFD166', rad * 1.15, rad * 0.68);
      [-1, 1].forEach((s) => {
        const slash = isAttack ? 0.25 : Math.sin(t * 5) * 0.06;
        ctx.save();
        ctx.translate(rad * 0.36, s * rad * 0.68);
        ctx.rotate(s * slash);
        [-0.22, 0, 0.22].forEach((ca) => {
          drawCrystalShard(ctx, 0, ca * rad * 0.68, rad * 1.14, rad * 0.11, ca * 0.15, '#F472B6', d);
        });
        drawCartoonHand(ctx, 0, 0, rad * 0.24, '#E11D48', d);
        ctx.restore();
      });

      drawCelOval(ctx, 0, 0, rad * 0.76, rad * 0.7, '#5B506B', d, 0, true, 0.45);
      drawCelOval(ctx, -rad * 0.24, 0, rad * 0.48, rad * 0.3, '#FB7185', d, 0, false);
      drawCartoonEyes(ctx, rad * 0.44, rad * 0.28, rad * 0.2, '#FF8FA3', d, {
        mood: 'angry',
        glow: true,
        mouth: 'fangs',
      });
      break;
    }

    case 'zombie_hound': {
      const wag = Math.sin(t * 14) * rad * 0.22;
      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.16 + ow * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rad * 0.68, 0);
      ctx.lineTo(-rad * 1.18, wag);
      ctx.stroke();
      ctx.strokeStyle = '#857168';
      ctx.lineWidth = rad * 0.14;
      ctx.stroke();

      [-rad * 0.5, rad * 0.5].forEach((py, i) => {
        const s = stride * 5 * (i === 0 ? 1 : -1);
        drawCelOval(ctx, rad * 0.42 + s, py, rad * 0.22, rad * 0.14, '#6E5C54', d, 0, false);
        drawCelOval(ctx, -rad * 0.42 - s, py, rad * 0.22, rad * 0.14, '#6E5C54', d, 0, false);
      });

      drawCelOval(ctx, -rad * 0.12, 0, rad * 0.76, rad * 0.54, '#7D6A61', d, 0, true, 0.48);
      // Studded crimson collar with shiny gold bell tag!
      ctx.fillStyle = '#F43F5E';
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      roundRectPath(ctx, rad * 0.2, -rad * 0.48, rad * 0.2, rad * 0.96, 4);
      ctx.fill();
      ctx.stroke();
      drawEnergyCore(ctx, rad * 0.36, -rad * 0.38, rad * 0.11, '#FFD166', '#FFFFFF', d);

      [-rad * 0.48, rad * 0.48].forEach((ey) => {
        ctx.fillStyle = '#63534C';
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        ctx.beginPath();
        ctx.moveTo(rad * 0.2, ey * 0.7);
        ctx.lineTo(-rad * 0.18, ey * 1.25);
        ctx.lineTo(rad * 0.52, ey * 0.98);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      drawCelOval(ctx, rad * 0.52, 0, rad * 0.52, rad * 0.44, '#947F75', d, 0, true, 0.5);
      drawCelOval(ctx, rad * 0.98, 0, rad * 0.16, rad * 0.18, '#2C2438', d, 0, true, 0.68);
      drawCartoonEyes(ctx, rad * 0.58, rad * 0.22, rad * 0.16, '#FF5C72', d, {
        mood: 'angry',
        glow: true,
        mouth: 'fangs',
      });
      break;
    }

    case 'plague_doctor': {
      drawCapeTail(ctx, d, '#4C3070', '#E9D5FF', rad * 1.32, rad * 0.8);
      drawHaloRing(ctx, rad * 1.12, 'rgba(192, 132, 252, 0.45)', d, 3, '#FFE066');

      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.1 + ow * 2;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.15, rad * 0.7);
      ctx.lineTo(rad * 0.88, rad * 0.6);
      ctx.stroke();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = rad * 0.08;
      ctx.stroke();
      drawEnergyCore(ctx, rad * 1.0, rad * 0.6, rad * 0.24, '#C084FC', '#FFD166', d);

      // Ornate ivory bird-beak mask with golden edge
      drawCrystalShard(ctx, rad * 0.34, 0, rad * 1.08, rad * 0.28, 0, '#FAF3E3', d);

      // Stylish wide-brimmed hat with golden feather plume!
      drawCelOval(ctx, 0, 0, rad * 0.88, rad * 0.88, '#463861', d, 0, true, 0.44);
      drawCrystalShard(ctx, -rad * 0.18, -rad * 0.48, rad * 0.72, rad * 0.16, -2.55, '#E879F9', d);
      drawCelOval(ctx, -rad * 0.06, 0, rad * 0.56, rad * 0.56, '#A855F7', d, 0, true, 0.46);
      drawCelOval(ctx, -rad * 0.06, 0, rad * 0.44, rad * 0.44, '#5B4680', d, 0, true, 0.48);
      drawCelBox(ctx, rad * 0.36, -rad * 0.14, rad * 0.16, rad * 0.28, 2, '#FFD166', d);

      [-rad * 0.24, rad * 0.24].forEach((ey) => {
        drawCelOval(ctx, rad * 0.52, ey, rad * 0.16, rad * 0.18, '#FFE066', d, 0, true, 0.72);
        drawGlowBloom(ctx, rad * 0.52, ey, rad * 0.5, '#FACC15', 0.65);
      });
      break;
    }

    case 'flesh_titan': {
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.55, rad * 0.32, rad * 0.24, '#6E3232', '#F1ECE1', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.55, rad * 0.32, rad * 0.24, '#6E3232', '#F1ECE1', d);

      drawCelOval(ctx, -rad * 0.04, 0, rad * 0.86, rad * 0.94, '#B54545', d, 0, true, 0.48);
      [-rad * 0.84, rad * 0.84].forEach((py) => {
        drawCelOval(ctx, -rad * 0.08, py, rad * 0.38, rad * 0.3, '#FAF4E8', d, 0, true, 0.58);
        drawCrystalShard(ctx, -rad * 0.08, py, rad * 0.42, rad * 0.14, py < 0 ? -Math.PI / 2 : Math.PI / 2, '#FFD166', d);
      });

      const lift = isAttack ? rad * 0.28 : 0;
      drawCartoonHand(ctx, rad * 0.62 + lift, -rad * 0.52, rad * 0.28, '#CC5A5A', d);
      drawCartoonHand(ctx, rad * 0.62 + lift, rad * 0.52, rad * 0.28, '#CC5A5A', d);
      drawCelOval(ctx, rad * 0.84 + lift, 0, rad * 0.38, rad * 0.44, '#F4EFE4', d, 0.2, true, 0.58);
      drawEnergyCore(ctx, rad * 0.84 + lift, 0, rad * 0.14, '#FF758F', '#FFFFFF', d);

      drawCelOval(ctx, rad * 0.14, 0, rad * 0.46, rad * 0.44, '#D95B5B', d, 0, true, 0.5);
      drawCartoonEyes(ctx, rad * 0.38, rad * 0.22, rad * 0.16, '#FFD6A5', d, {
        mood: 'angry',
        mouth: 'fangs',
      });
      break;
    }

    case 'two_headed_ghoul': {
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.52, rad * 0.28, rad * 0.2, '#593A2B', '#FB923C', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.52, rad * 0.28, rad * 0.2, '#593A2B', '#FB923C', d);

      drawCelOval(ctx, -rad * 0.12, 0, rad * 0.78, rad * 0.86, '#A35A34', d, 0, true, 0.46);
      ctx.strokeStyle = '#593422';
      ctx.lineWidth = rad * 0.16;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.6, -rad * 0.4);
      ctx.lineTo(rad * 0.35, rad * 0.55);
      ctx.moveTo(-rad * 0.6, rad * 0.4);
      ctx.lineTo(rad * 0.35, -rad * 0.55);
      ctx.stroke();

      [-rad * 0.88, rad * 0.88].forEach((hy) => {
        drawCartoonHand(ctx, rad * 0.38, hy, rad * 0.22, '#CC7441', d);
      });

      drawCelOval(ctx, rad * 0.2, -rad * 0.42, rad * 0.42, rad * 0.38, '#F08843', d, -0.15, true, 0.52);
      drawCartoonEyes(ctx, rad * 0.4, -rad * 0.42, rad * 0.16, '#FDE047', d, {
        mood: 'happy',
        mouth: 'none',
      });

      drawCelOval(ctx, rad * 0.2, rad * 0.42, rad * 0.42, rad * 0.38, '#D96836', d, 0.15, true, 0.52);
      drawCrystalShard(ctx, rad * 0.02, rad * 0.66, rad * 0.36, rad * 0.11, 1.15, '#FFD166', d);
      drawCartoonEyes(ctx, rad * 0.4, rad * 0.42, rad * 0.16, '#A3E635', d, {
        mood: 'angry',
        mouth: 'none',
      });
      break;
    }

    case 'rot_sovereign':
    default: {
      // GRAND FANTASY ALCHEMIST-PLAGUE EMPEROR BOSS!
      drawCapeTail(ctx, d, '#5B8E34', '#D9FF66', rad * 1.36, rad * 0.88);
      drawHaloRing(ctx, rad * 1.24, 'rgba(190, 242, 100, 0.62)', d, 5, '#FFE066');

      drawCelBox(ctx, -rad * 0.94, -rad * 0.58, rad * 0.6, rad * 1.16, 10, '#445463', d);
      [-rad * 0.28, 0, rad * 0.28].forEach((by, i) => {
        const br = rad * (0.16 + Math.sin(t * 6 + i * 2) * 0.04);
        drawEnergyCore(ctx, -rad * 0.64, by, br, '#BEF264', '#FFFFFF', d);
      });

      [-rad * 0.84, rad * 0.84].forEach((py) => {
        drawCelOval(ctx, -rad * 0.04, py, rad * 0.38, rad * 0.3, '#FAF4E8', d, 0, true, 0.56);
        drawCrystalShard(ctx, rad * 0.02, py * 1.05, rad * 0.46, rad * 0.15, py < 0 ? -Math.PI / 2 : Math.PI / 2, '#A3E635', d);
      });

      drawEnergyCore(ctx, rad * 0.98, rad * 0.68, rad * 0.3, '#A3E635', '#FFD166', d);
      drawCelOval(ctx, 0.04 * rad, 0, rad * 0.76, rad * 0.74, '#8A4B3D', d, 0, true, 0.48);
      drawTopCrown(ctx, -rad * 0.12, 0, rad * 0.4, '#FFD166', '#A3E635', d);

      drawCartoonEyes(ctx, rad * 0.42, rad * 0.28, rad * 0.2, '#FF5C72', d, {
        mood: 'angry',
        scleraColor: '#2B1616',
        glow: true,
        mouth: 'fangs',
      });
      void energy;
      break;
    }
  }
}

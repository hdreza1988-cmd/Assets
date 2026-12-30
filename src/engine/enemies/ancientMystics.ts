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
  drawStarPath,
  drawTopCrown,
  EnemyDrawCtx,
  makeCartoonGrad,
} from './shared';

export function drawAncientMystic(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, ow, outline, accent, eye, energy, isWalk, isAttack } = d;
  const stride = isWalk ? Math.sin(t * 4.8) : Math.sin(t * 2.2) * 0.2;

  switch (shape) {
    case 'stone_golem': {
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.48, rad * 0.28, rad * 0.22, '#697287', '#94A3B8', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.48, rad * 0.28, rad * 0.22, '#697287', '#94A3B8', d);

      // Orbiting floating runic crystal pebbles around golem!
      [-rad * 0.96, rad * 0.96].forEach((fy, idx) => {
        const bob = Math.sin(t * 3.5 + idx * 3) * rad * 0.1 + (isAttack ? rad * 0.35 : 0);
        drawCelBox(ctx, rad * 0.26 + bob, fy - rad * 0.26, rad * 0.56, rad * 0.52, 6, '#8793AB', d);
        drawEnergyCore(ctx, rad * 0.54 + bob, fy, rad * 0.15, '#7CE7FF', '#FFFFFF', d);
      });

      drawCelBox(ctx, -rad * 0.74, -rad * 0.74, rad * 1.48, rad * 1.48, 12, '#7D88A3', d);
      // Glowing floating back crystal cluster + cute moss tuft!
      drawCrystalShard(ctx, -rad * 0.45, -rad * 0.52, -rad * 0.52, rad * 0.18, 0.35, '#7CE7FF', d);
      drawCrystalShard(ctx, -rad * 0.48, -rad * 0.2, -rad * 0.4, rad * 0.14, 0.1, '#BAE6FD', d);
      drawCelOval(ctx, -rad * 0.38, rad * 0.56, rad * 0.26, rad * 0.2, '#6AD973', d, 0.3, false);
      drawCelOval(ctx, -rad * 0.16, rad * 0.62, rad * 0.16, rad * 0.13, '#95F29B', d, -0.2, false);

      // Glowing ancient golden-cyan rune emblem on back
      drawHaloRing(ctx, rad * 0.46, '#7CE7FF88', d, 4, '#FFD166');
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.12, -rad * 0.32);
      ctx.lineTo(rad * 0.18, 0);
      ctx.lineTo(-rad * 0.12, rad * 0.32);
      ctx.lineTo(-rad * 0.42, 0);
      ctx.closePath();
      ctx.stroke();

      drawCartoonEyes(ctx, rad * 0.42, rad * 0.32, rad * 0.19, '#7CE7FF', d, {
        mood: 'stern',
        scleraColor: '#252B3B',
        glow: true,
        browColor: '#485063',
      });
      break;
    }

    case 'flame_warlock': {
      drawCapeTail(ctx, d, '#B52B2B', '#FFD166', rad * 1.28, rad * 0.76);
      drawHaloRing(ctx, rad * 1.08, 'rgba(255, 190, 60, 0.55)', d, 3, '#FFF07C');

      // Twin orbiting phoenix fireballs with star cores!
      [-rad * 0.88, rad * 0.88].forEach((fy, idx) => {
        const bob = Math.sin(t * 5 + idx * Math.PI) * rad * 0.16;
        const fx = rad * 0.65 + (isAttack ? rad * 0.25 : 0);
        drawEnergyCore(ctx, fx, fy + bob, rad * 0.24, '#FF7B00', '#FFF07C', d);
      });

      drawCelOval(ctx, 0, 0, rad * 0.76, rad * 0.76, '#C92A2A', d, 0, true, 0.44);
      const flicker = Math.sin(t * 10) * rad * 0.1;
      ctx.fillStyle = makeCartoonGrad(ctx, -rad * 0.25, 0, rad * 0.9, '#E63946', d.lx, d.ly, 0.5, -0.22);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.56, -rad * 0.52);
      ctx.quadraticCurveTo(rad * 0.78, 0, rad * 0.56, rad * 0.52);
      ctx.quadraticCurveTo(-rad * 0.45, rad * 0.68, -rad * 1.24, flicker);
      ctx.quadraticCurveTo(-rad * 0.45, -rad * 0.68, rad * 0.56, -rad * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSparkle(ctx, -rad * 1.18, flicker, 4.0, '#FFF07C', t * 3);

      drawCelOval(ctx, rad * 0.28, 0, rad * 0.36, rad * 0.44, '#33161D', d, 0, false);
      drawCartoonEyes(ctx, rad * 0.36, rad * 0.24, rad * 0.18, '#FFD166', d, {
        mood: 'crazy',
        scleraColor: '#33161D',
        glow: true,
        browColor: '#FF9F1C',
      });
      break;
    }

    case 'skeleton_swordsman': {
      drawCartoonFoot(ctx, stride * 5, -rad * 0.42, rad * 0.24, rad * 0.18, '#5E6B87', '#A5B4CF', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.42, rad * 0.24, rad * 0.18, '#5E6B87', '#A5B4CF', d);

      // Ornate round shield with golden star emblem
      drawCelOval(ctx, rad * 0.34, -rad * 0.78, rad * 0.38, rad * 0.2, '#A37043', d, 0.35, true, 0.42);
      drawSparkle(ctx, rad * 0.34, -rad * 0.78, 3.0, '#FFD166', 0.2);

      // Enchanted sky-blue gleaming crystal broadsword!
      const swing = isAttack ? 0.5 : Math.sin(t * 3.5) * 0.15;
      ctx.save();
      ctx.translate(rad * 0.35, rad * 0.62);
      ctx.rotate(-0.18 + swing);
      drawCrystalShard(ctx, 0, 0, rad * 1.24, rad * 0.16, 0, '#93E5FF', d);
      drawCelBox(ctx, -rad * 0.08, -rad * 0.28, rad * 0.18, rad * 0.56, 3, '#FFD166', d);
      ctx.restore();

      drawCelOval(ctx, -rad * 0.08, 0, rad * 0.56, rad * 0.72, '#6A7B99', d, 0, true, 0.42);
      drawCelOval(ctx, rad * 0.06, 0, rad * 0.62, rad * 0.58, '#F8FAFC', d, 0, true, 0.6);
      ctx.fillStyle = '#8494B3';
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.arc(-rad * 0.02, 0, rad * 0.62, Math.PI * 0.58, Math.PI * 1.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawCartoonEyes(ctx, rad * 0.34, rad * 0.26, rad * 0.19, eye, d, {
        mood: 'angry',
        scleraColor: '#22283A',
        glow: true,
        browColor: '#3B4258',
        mouth: 'stitch',
      });
      break;
    }

    case 'necromancer': {
      drawCapeTail(ctx, d, '#5B349C', '#E9D5FF', rad * 1.32, rad * 0.78);
      drawHaloRing(ctx, rad * 1.16, 'rgba(216, 180, 254, 0.5)', d, 3, '#FFFFFF');

      // 2 adorable glowing mini ghost wisps!
      for (let i = 0; i < 2; i++) {
        const a = t * 2.8 + i * Math.PI;
        const gx = Math.cos(a) * rad * 1.2;
        const gy = Math.sin(a) * rad * 1.2;
        drawCelOval(ctx, gx, gy, rad * 0.23, rad * 0.21, '#F3E8FF', d, 0, true, 0.7);
        ctx.fillStyle = '#5B349C';
        ctx.beginPath();
        ctx.arc(gx + 1.8, gy - 1.5, 1.25, 0, Math.PI * 2);
        ctx.arc(gx + 1.8, gy + 1.5, 1.25, 0, Math.PI * 2);
        ctx.fill();
        drawGlowBloom(ctx, gx, gy, rad * 0.6, energy, 0.65);
      }

      // Jeweled golden-crowned necromancer staff
      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.13 + ow * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rad * 0.25, rad * 0.72);
      ctx.lineTo(rad * 0.96, rad * 0.62);
      ctx.stroke();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = rad * 0.1;
      ctx.stroke();
      drawEnergyCore(ctx, rad * 1.06, rad * 0.62, rad * 0.23, '#C084FC', '#FFFFFF', d);

      drawCelOval(ctx, 0, 0, rad * 0.78, rad * 0.76, '#6D3EBA', d, 0, true, 0.46);
      drawCelOval(ctx, -rad * 0.12, 0, rad * 0.56, rad * 0.56, '#935CE6', d, 0, true, 0.52);
      drawCelOval(ctx, rad * 0.26, 0, rad * 0.36, rad * 0.44, '#24183D', d, 0, false);

      drawCartoonEyes(ctx, rad * 0.34, rad * 0.23, rad * 0.18, '#F0ABFC', d, {
        mood: 'focused',
        scleraColor: '#24183D',
        glow: true,
        browColor: '#C084FC',
      });
      break;
    }

    case 'frost_elemental': {
      drawHaloRing(ctx, rad * 1.22, 'rgba(186, 230, 253, 0.65)', d, 6, '#FFFFFF');
      [-rad * 0.88, rad * 0.88].forEach((my) => {
        drawCrystalShard(ctx, rad * 0.25 + Math.sin(t * 4 + my) * 2.5, my, rad * 0.42, rad * 0.18, 0, '#BAE6FD', d);
      });

      // Double-layered sparkling diamond-star frost fairy body!
      ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, rad * 1.08, '#38BDF8', d.lx, d.ly, 0.62, -0.18);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      drawStarPath(ctx, 0, 0, 6, rad * 1.02, rad * 0.62, Math.sin(t * 1.2) * 0.12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(224, 247, 255, 0.85)';
      drawStarPath(ctx, 0, 0, 6, rad * 0.72, rad * 0.42, -t * 0.6);
      ctx.fill();

      drawCelOval(ctx, rad * 0.12, 0, rad * 0.56, rad * 0.52, '#F0F9FF', d, 0, true, 0.7);
      drawCartoonEyes(ctx, rad * 0.34, rad * 0.26, rad * 0.2, '#0284C7', d, {
        mood: 'cute',
        blush: true,
        mouth: 'o',
      });
      break;
    }

    case 'toxic_alchemist': {
      drawCapeTail(ctx, d, '#22946B', '#9FFFD6', rad * 1.2, rad * 0.72);
      // Glowing floating alchemy potion orb!
      drawEnergyCore(ctx, rad * 0.76, rad * 0.56, rad * 0.3, '#5CF29B', '#FFE066', d);
      drawCelBox(ctx, rad * 0.96, rad * 0.46, rad * 0.18, rad * 0.2, 2, '#D49A6A', d);
      // Cute floating ruby mini-potion!
      drawEnergyCore(ctx, rad * 0.62, -rad * 0.64, rad * 0.19, '#FF758F', '#FFD166', d);

      drawCelOval(ctx, 0, 0, rad * 0.78, rad * 0.76, '#2BA87C', d, 0, true, 0.46);
      drawCelOval(ctx, -rad * 0.1, 0, rad * 0.58, rad * 0.56, '#43C997', d, 0, true, 0.52);

      // Ornate gold-rimmed glowing emerald goggles
      [-rad * 0.28, rad * 0.28].forEach((gy) => {
        drawCelOval(ctx, rad * 0.38, gy, rad * 0.26, rad * 0.27, '#FFD166', d, 0, false);
        drawCelOval(ctx, rad * 0.44, gy, rad * 0.19, rad * 0.2, '#B8FFCF', d, 0, true, 0.72);
      });
      break;
    }

    case 'dark_knight': {
      drawCapeTail(ctx, d, '#BE123C', '#FFD166', rad * 1.34, rad * 0.84);
      drawCartoonFoot(ctx, stride * 5, -rad * 0.46, rad * 0.28, rad * 0.22, '#353E59', '#FB7185', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.46, rad * 0.28, rad * 0.22, '#353E59', '#FB7185', d);

      [-rad * 0.78, rad * 0.78].forEach((py) => {
        drawCelBox(ctx, -rad * 0.4, py - rad * 0.26, rad * 0.78, rad * 0.52, 6.5, '#465173', d);
        ctx.fillStyle = accent;
        ctx.fillRect(-rad * 0.1, py - rad * 0.22, rad * 0.2, rad * 0.44);
        drawCrystalShard(ctx, 0, py, rad * 0.35, rad * 0.12, py < 0 ? -Math.PI / 2 : Math.PI / 2, '#FFD166', d);
      });

      // Massive glowing rose-ruby fantasy greatsword!
      const swing = isAttack ? 0.42 : 0;
      ctx.save();
      ctx.translate(rad * 0.28, rad * 0.68);
      ctx.rotate(-0.2 + swing);
      drawCrystalShard(ctx, 0, 0, rad * 1.4, rad * 0.2, 0, '#FB7185', d);
      drawCelBox(ctx, -rad * 0.08, -rad * 0.32, rad * 0.18, rad * 0.64, 3, '#FFD166', d);
      ctx.restore();

      drawCelOval(ctx, 0.04 * rad, 0, rad * 0.62, rad * 0.58, '#536085', d, 0, true, 0.5);
      [-1, 1].forEach((s) => {
        drawCrystalShard(ctx, -rad * 0.05, s * rad * 0.38, rad * 0.62, rad * 0.15, s * 1.98, '#FFD166', d);
      });
      drawCelOval(ctx, rad * 0.36, 0, rad * 0.26, rad * 0.4, '#1B192E', d, 0, false);
      drawCartoonEyes(ctx, rad * 0.38, rad * 0.2, rad * 0.15, '#FF6B8A', d, {
        mood: 'angry',
        scleraColor: '#1B192E',
        glow: true,
        brows: false,
      });
      break;
    }

    case 'spectral_phantom': {
      const ringR = rad * (1.0 + ((t * 1.2) % 0.65));
      ctx.strokeStyle = `rgba(199, 210, 254, ${Math.max(0, 0.72 - (ringR / rad - 1))})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, -0.9, 0.9);
      ctx.stroke();

      const wave = Math.sin(t * 5.2) * rad * 0.15;
      const gg = ctx.createRadialGradient(rad * 0.2, -rad * 0.2, 2, 0, 0, rad * 1.25);
      gg.addColorStop(0, '#E0E7FF');
      gg.addColorStop(0.55, '#818CF8');
      gg.addColorStop(1, '#4F46E5AA');
      ctx.fillStyle = gg;
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.88, 0);
      ctx.quadraticCurveTo(rad * 0.78, -rad * 0.84, -rad * 0.42, -rad * 0.74);
      ctx.quadraticCurveTo(-rad * 1.26, -rad * 0.54 + wave, -rad * 1.06, -rad * 0.22);
      ctx.quadraticCurveTo(-rad * 1.36, wave, -rad * 1.06, rad * 0.22);
      ctx.quadraticCurveTo(-rad * 1.26, rad * 0.54 - wave, -rad * 0.42, rad * 0.74);
      ctx.quadraticCurveTo(rad * 0.78, rad * 0.84, rad * 0.88, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      [-rad * 0.62, rad * 0.62].forEach((gy) => {
        drawCartoonHand(ctx, rad * 0.56, gy, rad * 0.22, '#E0E7FF', d);
      });
      drawTopCrown(ctx, -rad * 0.18, 0, rad * 0.3, '#C7D2FE', '#FFFFFF', d);
      drawCartoonEyes(ctx, rad * 0.36, rad * 0.28, rad * 0.22, '#FFFFFF', d, {
        mood: 'cute',
        scleraColor: '#312E81',
        glow: true,
        brows: false,
        mouth: 'o',
      });
      break;
    }

    case 'stone_gargoyle': {
      const flap = Math.sin(t * 7.2) * 0.22;
      [-1, 1].forEach((s) => {
        ctx.save();
        ctx.rotate(s * flap);
        ctx.fillStyle = makeCartoonGrad(ctx, -rad * 0.35, s * rad * 0.9, rad * 0.85, '#686D87', d.lx, d.ly, 0.45, -0.25);
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        ctx.beginPath();
        ctx.moveTo(rad * 0.1, s * rad * 0.42);
        ctx.quadraticCurveTo(-rad * 0.32, s * rad * 1.54, -rad * 0.96, s * rad * 1.26);
        ctx.quadraticCurveTo(-rad * 0.65, s * rad * 0.92, -rad * 0.78, s * rad * 0.65);
        ctx.quadraticCurveTo(-rad * 0.45, s * rad * 0.62, -rad * 0.26, s * rad * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing amber-gold wing edge filigree
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(rad * 0.08, s * rad * 0.45);
        ctx.lineTo(-rad * 0.84, s * rad * 1.2);
        ctx.stroke();
        ctx.restore();
      });

      drawCrystalShard(ctx, -rad * 0.56, 0, -rad * 0.62, rad * 0.13, Math.sin(t * 4) * 0.2, '#F59E0B', d);
      drawCartoonHand(ctx, rad * 0.68, -rad * 0.54, rad * 0.24, '#7E84A1', d);
      drawCartoonHand(ctx, rad * 0.68, rad * 0.54, rad * 0.24, '#7E84A1', d);
      drawCelOval(ctx, 0, 0, rad * 0.72, rad * 0.68, '#7A809C', d, 0, true, 0.48);

      [-1, 1].forEach((s) => {
        drawCrystalShard(ctx, rad * 0.08, s * rad * 0.36, rad * 0.52, rad * 0.14, s * 2.15, '#FFD166', d);
      });

      drawCartoonEyes(ctx, rad * 0.36, rad * 0.26, rad * 0.2, '#FF5C72', d, {
        mood: 'angry',
        scleraColor: '#252636',
        glow: true,
        mouth: 'fangs',
      });
      break;
    }

    case 'lich_king':
    default: {
      // GRAND CELESTIAL FROST LICH EMPEROR!
      drawCapeTail(ctx, d, '#2563EB', '#BAE6FD', rad * 1.38, rad * 0.9);
      drawHaloRing(ctx, rad * 1.28, 'rgba(125, 211, 252, 0.68)', d, 6, '#FFFFFF');

      [-rad * 0.8, rad * 0.8].forEach((py) => {
        drawCelBox(ctx, -rad * 0.44, py - rad * 0.3, rad * 0.86, rad * 0.6, 8, '#3B82F6', d);
        drawCrystalShard(ctx, 0, py, rad * 0.55, rad * 0.16, py < 0 ? -Math.PI / 2 : Math.PI / 2, '#7CE7FF', d);
        drawEnergyCore(ctx, 0, py, rad * 0.16, '#FFD166', '#FFFFFF', d);
      });

      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.13 + ow * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rad * 0.2, rad * 0.78);
      ctx.lineTo(rad * 1.04, rad * 0.64);
      ctx.stroke();
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = rad * 0.1;
      ctx.stroke();
      drawEnergyCore(ctx, rad * 1.12, rad * 0.64, rad * 0.28, '#67E8F9', '#FFD166', d);

      drawCelOval(ctx, -rad * 0.05, 0, rad * 0.76, rad * 0.76, '#F1F5F9', d, 0, true, 0.48);
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.56, rad * 0.54, '#2E4366', d, 0, true, 0.4);
      drawTopCrown(ctx, -rad * 0.12, 0, rad * 0.4, '#FFD166', '#67E8F9', d);

      drawCartoonEyes(ctx, rad * 0.34, rad * 0.24, rad * 0.19, '#67E8F9', d, {
        mood: 'angry',
        scleraColor: '#0F172A',
        glow: true,
        browColor: '#BAE6FD',
      });
      break;
    }
  }
}

import { EnemyShapeModel } from '../../types/enemy';
import {
  drawBugWings,
  drawCartoonEyes,
  drawCelOval,
  drawCrystalShard,
  drawEnergyCore,
  drawGlossPill,
  drawGlowBloom,
  drawHaloRing,
  drawSparkle,
  drawTopCrown,
  EnemyDrawCtx,
  makeCartoonGrad,
} from './shared';

export function drawAlienSwarm(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, ow, outline, accent, eye, energy, isWalk } = d;
  const wiggle = Math.sin(t * (isWalk ? 6.2 : 3.2));

  switch (shape) {
    case 'acid_slug': {
      // Glowing squishy lime-emerald crystal-jelly slug!
      const tailW = wiggle * rad * 0.18;
      drawCelOval(ctx, -rad * 0.74, tailW, rad * 0.38, rad * 0.32, '#22B567', d, 0, true, 0.5);
      drawCelOval(ctx, -rad * 0.36, tailW * 0.5, rad * 0.56, rad * 0.48, '#34D399', d, 0, true, 0.5);
      drawCelOval(ctx, rad * 0.12, 0, rad * 0.72, rad * 0.64, '#5EE888', d, 0, true, 0.54);

      // Luminous translucent bio-pearls with sparkles!
      [
        { x: -rad * 0.42, y: -rad * 0.22, r: rad * 0.2 },
        { x: -rad * 0.12, y: rad * 0.28, r: rad * 0.22 },
        { x: -rad * 0.08, y: -rad * 0.3, r: rad * 0.16 },
      ].forEach((b, i) => {
        const pr = b.r * (1 + Math.sin(t * 5 + i) * 0.12);
        drawEnergyCore(ctx, b.x, b.y, pr, '#D9FF54', '#FFFFFF', d);
      });

      // Ornate crystal-tipped mandibles
      [-1, 1].forEach((s) => {
        ctx.strokeStyle = outline;
        ctx.lineWidth = rad * 0.18 + ow * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rad * 0.62, s * rad * 0.36);
        ctx.quadraticCurveTo(rad * 1.05, s * rad * 0.52, rad * 1.18, s * rad * 0.14);
        ctx.stroke();
        ctx.strokeStyle = '#ECFF7A';
        ctx.lineWidth = rad * 0.15;
        ctx.stroke();
      });

      drawCartoonEyes(ctx, rad * 0.48, rad * 0.3, rad * 0.22, eye, d, {
        mood: 'happy',
        blush: true,
        mouth: 'drool',
      });
      break;
    }

    case 'spine_crawler': {
      // 6 dainty fast legs
      for (let i = 0; i < 3; i++) {
        const bx = (-0.5 + i * 0.46) * rad;
        const step = Math.sin(t * 6.5 + i * 2) * rad * 0.14;
        [-1, 1].forEach((s) => {
          ctx.strokeStyle = outline;
          ctx.lineWidth = rad * 0.14 + ow * 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx, s * rad * 0.45);
          ctx.lineTo(bx + step, s * rad * 1.1);
          ctx.stroke();
          ctx.strokeStyle = '#84CC16';
          ctx.lineWidth = rad * 0.12;
          ctx.stroke();
        });
      }

      // Faceted poison-crystal durian spines radiating out!
      [-2.5, -1.8, -1.1, 1.1, 1.8, 2.5, Math.PI].forEach((ang) => {
        drawCrystalShard(ctx, Math.cos(ang) * rad * 0.56, Math.sin(ang) * rad * 0.56, rad * 0.62, rad * 0.17, ang, accent, d);
      });

      drawCelOval(ctx, 0, 0, rad * 0.84, rad * 0.76, '#5FA832', d, 0, true, 0.46);
      drawCelOval(ctx, -rad * 0.15, 0, rad * 0.56, rad * 0.44, '#9AE635', d, 0, true, 0.54);
      [-rad * 0.38, -rad * 0.04].forEach((gx) => {
        drawEnergyCore(ctx, gx, 0, rad * 0.13, '#F4FFB3', '#FFFFFF', d);
      });

      drawCartoonEyes(ctx, rad * 0.46, rad * 0.32, rad * 0.21, '#FF5768', d, {
        mood: 'angry',
        mouth: 'fangs',
      });
      break;
    }

    case 'void_stalker': {
      // Glowing stardust tail & crystal stinger!
      const tw = Math.sin(t * 5) * rad * 0.18;
      ctx.strokeStyle = outline;
      ctx.lineWidth = rad * 0.18 + ow * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rad * 0.55, 0);
      ctx.quadraticCurveTo(-rad * 1.15, tw, -rad * 1.48, -tw * 0.6);
      ctx.stroke();
      ctx.strokeStyle = '#8B5CF6';
      ctx.lineWidth = rad * 0.14;
      ctx.stroke();
      drawCrystalShard(ctx, -rad * 1.42, -tw * 0.6, -rad * 0.42, rad * 0.15, 0, '#F472B6', d);

      // Gleaming amethyst mantis crystal-scythes!
      [-1, 1].forEach((s) => {
        ctx.fillStyle = makeCartoonGrad(ctx, rad * 0.9, s * rad * 0.62, rad * 0.62, accent, d.lx, d.ly, 0.54, -0.18);
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        ctx.beginPath();
        ctx.moveTo(rad * 0.28, s * rad * 0.44);
        ctx.quadraticCurveTo(rad * 1.0, s * rad * 0.98, rad * 1.4, s * rad * 0.24);
        ctx.quadraticCurveTo(rad * 0.95, s * rad * 0.56, rad * 0.56, s * rad * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        drawSparkle(ctx, rad * 1.24, s * rad * 0.42, 3.4, '#FFFFFF', 0.3, 0.9);
      });

      // Sleek iridescent royal-violet xenomorph body
      ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, rad * 1.1, '#5F45A3', d.lx, d.ly, 0.5, -0.25);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 1.14, 0);
      ctx.quadraticCurveTo(rad * 0.22, -rad * 0.96, -rad * 0.9, -rad * 0.46);
      ctx.quadraticCurveTo(-rad * 1.06, 0, -rad * 0.9, rad * 0.46);
      ctx.quadraticCurveTo(rad * 0.22, rad * 0.96, rad * 1.14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Luminous galaxy tiger chevrons
      ctx.strokeStyle = '#E879F9';
      ctx.lineWidth = Math.max(1.5, rad * 0.1);
      ctx.lineCap = 'round';
      [-rad * 0.48, -rad * 0.12].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx, -rad * 0.44);
        ctx.lineTo(sx + rad * 0.2, 0);
        ctx.lineTo(sx, rad * 0.44);
        ctx.stroke();
      });

      drawGlossPill(ctx, -rad * 0.15, -rad * 0.42, rad * 0.26, rad * 0.1, -0.35, 0.58);
      drawCartoonEyes(ctx, rad * 0.52, rad * 0.28, rad * 0.2, eye, d, {
        mood: 'focused',
        glow: true,
        mouth: 'smirk',
      });
      break;
    }

    case 'hive_drone': {
      // Stained-glass fairy bee wings!
      drawBugWings(ctx, d, '#FFE8A3', rad * 1.56, 22);

      // Plump golden-honey striped abdomen with glowing nectar core
      drawCelOval(ctx, -rad * 0.46, 0, rad * 0.64, rad * 0.54, '#FFC42E', d, 0, true, 0.52);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(-rad * 0.46, 0, rad * 0.6, rad * 0.5, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#4A3966';
      [-rad * 0.68, -rad * 0.36].forEach((sx) => {
        ctx.fillRect(sx, -rad * 0.6, rad * 0.16, rad * 1.2);
      });
      ctx.restore();
      drawCrystalShard(ctx, -rad * 0.94, 0, -rad * 0.42, rad * 0.14, 0, '#FFE066', d);

      // Fuzzy plum thorax + cute royal flower collar
      drawCelOval(ctx, rad * 0.28, 0, rad * 0.58, rad * 0.56, '#5A487A', d, 0, true, 0.48);
      [-1, 1].forEach((s) => {
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rad * 0.55, s * rad * 0.26);
        ctx.quadraticCurveTo(rad * 0.95, s * rad * 0.6, rad * 0.78, s * rad * 0.82);
        ctx.stroke();
        drawEnergyCore(ctx, rad * 0.78, s * rad * 0.82, rad * 0.11, '#FFF3B0', '#FFD166', d);
      });

      drawCartoonEyes(ctx, rad * 0.48, rad * 0.28, rad * 0.24, '#FFE566', d, {
        mood: 'cute',
        blush: true,
      });
      break;
    }

    case 'armored_scarab': {
      [-0.45, 0, 0.45].forEach((off, i) => {
        const s = Math.sin(t * 5 + i * 2) * rad * 0.1;
        [-1, 1].forEach((side) => {
          drawCelOval(ctx, off * rad + s, side * rad * 0.88, rad * 0.2, rad * 0.14, '#34D399', d, side * 0.4, false);
        });
      });

      // Ornate jeweled golden rhinoceros horn!
      drawCrystalShard(ctx, rad * 0.48, 0, rad * 1.05, rad * 0.26, 0, '#FFD166', d);
      drawSparkle(ctx, rad * 1.38, 0, 3.8, '#FFFFFF', 0.2, 0.95);

      // Emerald-jade enameled elytra wing-shells with gold filigree inlay!
      drawCelOval(ctx, -rad * 0.08, 0, rad * 0.88, rad * 0.82, '#28B085', d, 0, true, 0.54);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.94, 0);
      ctx.lineTo(rad * 0.36, 0);
      ctx.stroke();
      [-rad * 0.56, -rad * 0.2, rad * 0.16].forEach((gx) => {
        drawEnergyCore(ctx, gx, 0, rad * 0.12, '#8EFFD0', '#FFD166', d);
      });
      drawCelOval(ctx, rad * 0.44, 0, rad * 0.44, rad * 0.52, '#23826A', d, 0, true, 0.46);
      drawCartoonEyes(ctx, rad * 0.62, rad * 0.32, rad * 0.19, '#9FFFD6', d, {
        mood: 'stern',
        glow: true,
      });
      break;
    }

    case 'web_weaver': {
      // Shimmering faint silk web thread halo!
      drawHaloRing(ctx, rad * 1.24, 'rgba(245, 184, 255, 0.45)', d, 4, '#FFFFFF');

      [-0.62, -1.08, -1.62, -2.18, 0.62, 1.08, 1.62, 2.18].forEach((a, i) => {
        const s = Math.sin(t * 7 + i * 1.5) * 0.14;
        const kx = Math.cos(a + s) * rad * 0.82;
        const ky = Math.sin(a + s) * rad * 0.82;
        const fx = Math.cos(a + s * 1.2) * rad * 1.32;
        const fy = Math.sin(a + s * 1.2) * rad * 1.32;
        ctx.strokeStyle = outline;
        ctx.lineWidth = rad * 0.16 + ow * 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(kx, ky);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? '#9333EA' : '#C084FC';
        ctx.lineWidth = rad * 0.13;
        ctx.stroke();
        drawCelOval(ctx, kx, ky, 1.9, 1.9, '#FCE7F3', d, 0, false);
      });

      drawCelOval(ctx, -rad * 0.45, 0, rad * 0.68, rad * 0.62, '#7D32AB', d, 0, true, 0.5);
      drawEnergyCore(ctx, -rad * 0.48, 0, rad * 0.22, '#F472D0', '#FFFFFF', d);
      drawCelOval(ctx, -rad * 1.06, 0, rad * 0.18, rad * 0.16, '#FFF0FF', d, 0, false);

      drawCelOval(ctx, rad * 0.36, 0, rad * 0.48, rad * 0.46, '#9B46CC', d, 0, true, 0.54);
      drawCartoonEyes(ctx, rad * 0.56, rad * 0.2, rad * 0.18, '#FFD6FF', d, {
        mood: 'happy',
        brows: false,
      });
      [-rad * 0.38, rad * 0.38].forEach((ey) => {
        drawCelOval(ctx, rad * 0.44, ey, rad * 0.1, rad * 0.1, '#FFBAF7', d, 0, false);
      });
      break;
    }

    case 'tentacle_beast': {
      for (let i = 0; i < 8; i++) {
        const baseA = (i * Math.PI * 2) / 8 + Math.sin(t * 2.5) * 0.08;
        const wave = Math.sin(t * 4.5 + i * 0.9) * rad * 0.26;
        const tipX = Math.cos(baseA) * rad * 1.4 - Math.sin(baseA) * wave;
        const tipY = Math.sin(baseA) * rad * 1.4 + Math.cos(baseA) * wave;
        const midX = Math.cos(baseA) * rad * 0.72 + Math.sin(baseA) * wave * 0.6;
        const midY = Math.sin(baseA) * rad * 0.72 - Math.cos(baseA) * wave * 0.6;
        ctx.strokeStyle = outline;
        ctx.lineWidth = rad * 0.22 + ow * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(Math.cos(baseA) * rad * 0.28, Math.sin(baseA) * rad * 0.28);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();
        ctx.strokeStyle = i % 2 === 0 ? '#B83DBA' : '#F462A8';
        ctx.lineWidth = rad * 0.18;
        ctx.stroke();
        drawCelOval(ctx, midX, midY, rad * 0.08, rad * 0.08, '#FFE4F1', d, 0, false);
        drawSparkle(ctx, tipX, tipY, 2.2, '#FFBAF7', baseA, 0.75);
      }

      drawCelOval(ctx, -rad * 0.06, 0, rad * 0.78, rad * 0.72, '#A23DAD', d, 0, true, 0.56);
      drawCelOval(ctx, -rad * 0.36, -rad * 0.28, rad * 0.16, rad * 0.12, '#FFA8D5', d, 0.3, false);
      drawCelOval(ctx, -rad * 0.44, rad * 0.2, rad * 0.13, rad * 0.1, '#FFA8D5', d, -0.3, false);
      drawCartoonEyes(ctx, rad * 0.34, rad * 0.3, rad * 0.24, '#FFE6F3', d, {
        mood: 'angry',
        blush: true,
        mouth: 'o',
      });
      break;
    }

    case 'plasma_wasp': {
      drawBugWings(ctx, d, '#9BF6FF', rad * 1.68, 26);
      drawCrystalShard(ctx, -rad * 0.92, 0, -rad * 0.58, rad * 0.13, 0, '#9BF6FF', d);

      drawCelOval(ctx, -rad * 0.48, 0, rad * 0.58, rad * 0.4, '#3B82F6', d, 0, true, 0.54);
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = Math.max(1.8, rad * 0.12);
      ctx.beginPath();
      ctx.moveTo(-rad * 0.6, -rad * 0.3);
      ctx.lineTo(-rad * 0.6, rad * 0.3);
      ctx.moveTo(-rad * 0.34, -rad * 0.34);
      ctx.lineTo(-rad * 0.34, rad * 0.34);
      ctx.stroke();
      drawGlowBloom(ctx, -rad * 0.65, 0, rad * 0.75, energy, 0.6);

      drawCelOval(ctx, rad * 0.28, 0, rad * 0.5, rad * 0.44, '#486CE0', d, 0, true, 0.5);
      drawCrystalShard(ctx, rad * 0.68, 0, rad * 0.74, rad * 0.11, 0, '#9BF6FF', d);
      drawCartoonEyes(ctx, rad * 0.42, rad * 0.24, rad * 0.22, '#7CE7FF', d, {
        mood: 'focused',
        glow: true,
      });
      break;
    }

    case 'pustule_sporer': {
      [-rad * 0.38, rad * 0.38].forEach((fy) => {
        drawCelOval(ctx, wiggle * 2 * Math.sign(fy), fy, rad * 0.24, rad * 0.16, '#A37A42', d, 0, false);
      });
      drawHaloRing(ctx, rad * 1.18, 'rgba(255, 224, 102, 0.45)', d, 5, '#FFF3B0');

      drawCelOval(ctx, 0, 0, rad * 0.88, rad * 0.86, '#C98A32', d, 0, true, 0.48);
      [
        { x: -rad * 0.38, y: -rad * 0.34, r: rad * 0.24 },
        { x: -rad * 0.28, y: rad * 0.36, r: rad * 0.2 },
        { x: -rad * 0.56, y: rad * 0.04, r: rad * 0.18 },
        { x: rad * 0.05, y: -rad * 0.44, r: rad * 0.16 },
      ].forEach((sp, i) => {
        const pr = sp.r * (1 + Math.sin(t * 4.5 + i * 1.3) * 0.1);
        drawEnergyCore(ctx, sp.x, sp.y, pr, '#FFE066', '#FFFFFF', d);
      });

      drawCartoonEyes(ctx, rad * 0.38, rad * 0.3, rad * 0.21, '#FF686B', d, {
        mood: 'crazy',
        blush: true,
        mouth: 'o',
      });
      break;
    }

    case 'hive_sovereign':
    default: {
      // MAJESTIC FAIRY-EMERALD ALIEN EMPRESS BOSS!
      drawBugWings(ctx, d, '#9FFFD6', rad * 1.62, 16);
      drawHaloRing(ctx, rad * 1.28, 'rgba(255, 209, 102, 0.58)', d, 6, '#8EFFD0');

      drawCelOval(ctx, -rad * 0.48, 0, rad * 0.7, rad * 0.6, '#1F9459', d, 0, true, 0.48);
      drawEnergyCore(ctx, -rad * 0.58, 0, rad * 0.32, '#8CFF9E', '#FFD166', d);

      // Ornate royal gold & jade carapace
      drawCelOval(ctx, rad * 0.14, 0, rad * 0.68, rad * 0.72, '#2ECC71', d, 0, true, 0.5);
      drawCelOval(ctx, rad * 0.1, 0, rad * 0.54, rad * 0.58, '#FFD166', d, 0, true, 0.48);
      drawCelOval(ctx, rad * 0.16, 0, rad * 0.44, rad * 0.48, '#34D399', d, 0, true, 0.52);

      // Jeweled sweeping golden mandibles
      [-1, 1].forEach((s) => {
        drawCrystalShard(ctx, rad * 0.52, s * rad * 0.34, rad * 0.76, rad * 0.16, s * 0.32, '#FFE066', d);
      });

      drawTopCrown(ctx, -rad * 0.08, 0, rad * 0.36, '#FFD166', '#4ADE80', d);
      drawGlossPill(ctx, -rad * 0.45, -rad * 0.32, rad * 0.2, rad * 0.08, -0.4, 0.62);
      drawCartoonEyes(ctx, rad * 0.46, rad * 0.28, rad * 0.2, '#FFF3B0', d, {
        mood: 'angry',
        glow: true,
        mouth: 'fangs',
      });
      break;
    }
  }
}

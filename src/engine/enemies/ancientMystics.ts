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
  drawStarPath,
  drawTopCrown,
  EnemyDrawCtx,
  makeCartoonGrad,
} from './shared';

export function drawAncientMystic(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, ow, outline, eye, energy, isWalk, isAttack } = d;
  const stride = isWalk ? Math.sin(t * 4.8) : Math.sin(t * 2.2) * 0.2;

  switch (shape) {
    case 'stone_golem': {
      // Moss-Rune Mountain Guardian with floating runic shoulder monoliths & blooming crystals
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.52, rad * 0.3, rad * 0.22, '#576175', '#8DA2BF', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.52, rad * 0.3, rad * 0.22, '#576175', '#8DA2BF', d);

      // Floating glowing runic fist boulders
      [-rad * 1.0, rad * 1.0].forEach((fy, idx) => {
        const bob = Math.sin(t * 3.4 + idx * 3) * rad * 0.1 + (isAttack ? rad * 0.38 : 0);
        drawCelBox(ctx, rad * 0.2 + bob, fy - rad * 0.28, rad * 0.62, rad * 0.56, 7, '#7A869E', d);
        drawEnergyCore(ctx, rad * 0.5 + bob, fy, rad * 0.16, '#7CE7FF', '#FFD166', d);
      });

      // Broad sculpted stone-and-gold pauldrons
      drawPauldron(ctx, -rad * 0.08, -rad * 0.72, rad * 0.36, '#6E7A94', '#FFD166', '#7CE7FF', d);
      drawPauldron(ctx, -rad * 0.08, rad * 0.72, rad * 0.36, '#6E7A94', '#FFD166', '#7CE7FF', d);

      // Rounded carved monolith torso
      drawCelBox(ctx, -rad * 0.72, -rad * 0.72, rad * 1.44, rad * 1.44, 15, '#7E8BA6', d);
      drawHaloRing(ctx, rad * 0.52, '#7CE7FFAA', d, 4, '#FFD166');

      // Blooming crystal crown & lush emerald moss with tiny pink spirit blossoms
      drawCrystalShard(ctx, -rad * 0.42, -rad * 0.42, -rad * 0.62, rad * 0.19, 0.38, '#7CE7FF', d);
      drawCrystalShard(ctx, -rad * 0.46, -rad * 0.1, -rad * 0.5, rad * 0.15, 0.08, '#C4F1FF', d);
      drawCelOval(ctx, -rad * 0.36, rad * 0.48, rad * 0.3, rad * 0.22, '#4CC97E', d, 0.35, false);
      drawCelOval(ctx, -rad * 0.12, rad * 0.58, rad * 0.2, rad * 0.15, '#86F2AC', d, -0.2, false);
      drawCelOval(ctx, -rad * 0.28, rad * 0.44, rad * 0.1, rad * 0.1, '#FFC2DC', d, 0, false);
      drawCelOval(ctx, -rad * 0.14, rad * 0.58, rad * 0.08, rad * 0.08, '#FFF3B0', d, 0, false);

      // Carved glowing cyan heart rune
      ctx.strokeStyle = '#E0F7FF';
      ctx.lineWidth = 1.4;
      drawStarPath(ctx, -rad * 0.06, 0, 4, rad * 0.36, rad * 0.16, 0);
      ctx.stroke();

      drawCartoonEyes(ctx, rad * 0.42, rad * 0.3, rad * 0.19, '#7CE7FF', d, {
        mood: 'stern',
        scleraColor: '#212738',
        glow: true,
        browColor: '#4A556E',
      });
      break;
    }

    case 'flame_warlock': {
      // Phoenix-Flame Archmage with ember-feather wings, radiant sun diadem & billowing cloak
      drawFantasyWings(ctx, d, rad * 1.18, '#E63946', '#FFD166', 'feathered', 5.2);
      drawCapeTail(ctx, d, '#9B1C2E', '#FFD166', rad * 1.38, rad * 0.82);
      drawHaloRing(ctx, rad * 1.12, 'rgba(255, 200, 75, 0.65)', d, 4, '#FFF3B0');

      // Orbiting lotus fireballs
      [-rad * 0.9, rad * 0.9].forEach((fy, idx) => {
        const bob = Math.sin(t * 5.2 + idx * Math.PI) * rad * 0.16;
        const fx = rad * 0.64 + (isAttack ? rad * 0.28 : 0);
        drawEnergyCore(ctx, fx, fy + bob, rad * 0.23, '#FF7B00', '#FFF07C', d);
      });

      drawPauldron(ctx, -rad * 0.06, -rad * 0.62, rad * 0.28, '#B82538', '#FFD166', '#FFF07C', d);
      drawPauldron(ctx, -rad * 0.06, rad * 0.62, rad * 0.28, '#B82538', '#FFD166', '#FFF07C', d);

      // Ornate flame-archmage mantle & swept pointed hood
      drawCelOval(ctx, 0, 0, rad * 0.74, rad * 0.74, '#C92A2A', d, 0, true, 0.44);
      const flicker = Math.sin(t * 10) * rad * 0.12;
      drawFlowingRibbon(ctx, -rad * 0.25, 0, rad * 1.18, rad * 0.34, '#E63946', '#FFD166', d, 0);
      ctx.fillStyle = makeCartoonGrad(ctx, -rad * 0.18, 0, rad * 0.88, '#D6303F', d.lx, d.ly, 0.52, -0.22);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.58, -rad * 0.5);
      ctx.quadraticCurveTo(rad * 0.82, 0, rad * 0.58, rad * 0.5);
      ctx.quadraticCurveTo(-rad * 0.42, rad * 0.68, -rad * 1.16, flicker);
      ctx.quadraticCurveTo(-rad * 0.42, -rad * 0.68, rad * 0.58, -rad * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden solar brow crescent
      drawCrescentCrest(ctx, rad * 0.22, 0, rad * 0.52, '#FFD166', d);
      drawCelOval(ctx, rad * 0.28, 0, rad * 0.34, rad * 0.42, '#2B111A', d, 0, false);
      drawCartoonEyes(ctx, rad * 0.36, rad * 0.22, rad * 0.18, '#FFD166', d, {
        mood: 'crazy',
        scleraColor: '#2B111A',
        glow: true,
        browColor: '#FF9F1C',
      });
      break;
    }

    case 'skeleton_swordsman': {
      // Spectral Royal Duelist with regal cape, winged helm, runeblade & jeweled kite shield
      drawCapeTail(ctx, d, '#304D96', '#93E5FF', rad * 1.24, rad * 0.7);
      drawCartoonFoot(ctx, stride * 5, -rad * 0.42, rad * 0.24, rad * 0.18, '#4F5D7A', '#93E5FF', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.42, rad * 0.24, rad * 0.18, '#4F5D7A', '#93E5FF', d);

      // Ornate sapphire-gold shield
      drawPauldron(ctx, rad * 0.32, -rad * 0.78, rad * 0.32, '#4164B5', '#FFD166', '#93E5FF', d);
      // Gleaming sky-blue runeblade
      const swing = isAttack ? 0.55 : Math.sin(t * 3.5) * 0.14;
      drawFantasyWeapon(ctx, rad * 0.32, rad * 0.62, rad * 1.28, -0.18 + swing, 'runeblade', '#8CEBFF', '#FFD166', d);

      drawPauldron(ctx, -rad * 0.06, -rad * 0.56, rad * 0.26, '#5D7094', '#FFD166', '#93E5FF', d);
      drawPauldron(ctx, -rad * 0.06, rad * 0.56, rad * 0.26, '#5D7094', '#FFD166', '#93E5FF', d);

      // Ivory skull helm with tiny golden winglet fins
      drawCelOval(ctx, rad * 0.06, 0, rad * 0.6, rad * 0.56, '#F5F7FC', d, 0, true, 0.62);
      drawCurvedHorns(ctx, -rad * 0.08, rad * 0.42, rad * 0.48, -rad * 0.22, '#FFD166', '#FFF3B0', d);
      drawCrescentCrest(ctx, rad * 0.06, 0, rad * 0.48, '#7CE7FF', d);

      drawCartoonEyes(ctx, rad * 0.34, rad * 0.25, rad * 0.19, eye, d, {
        mood: 'angry',
        scleraColor: '#1E2438',
        glow: true,
        browColor: '#3B4258',
        mouth: 'stitch',
      });
      break;
    }

    case 'necromancer': {
      // Moonlight Lantern-Sage with crescent hood, astral spirit ribbons & floating lantern staff
      drawFlowingRibbon(ctx, -rad * 0.2, -rad * 0.28, rad * 1.38, rad * 0.18, '#7C3AED', '#F0ABFC', d, 0);
      drawFlowingRibbon(ctx, -rad * 0.2, rad * 0.28, rad * 1.32, rad * 0.18, '#6366F1', '#A5F3FC', d, 1.8);
      drawCapeTail(ctx, d, '#4C2889', '#E9D5FF', rad * 1.36, rad * 0.82);
      drawHaloRing(ctx, rad * 1.18, 'rgba(216, 180, 254, 0.58)', d, 4, '#FFFFFF');

      // 2 cute luminous floating soul wisps
      for (let i = 0; i < 2; i++) {
        const a = t * 2.8 + i * Math.PI;
        const gx = Math.cos(a) * rad * 1.24;
        const gy = Math.sin(a) * rad * 1.24;
        drawCelOval(ctx, gx, gy, rad * 0.22, rad * 0.2, '#F3E8FF', d, 0, true, 0.72);
        ctx.fillStyle = '#4C2889';
        ctx.beginPath();
        ctx.arc(gx + 1.8, gy - 1.5, 1.15, 0, Math.PI * 2);
        ctx.arc(gx + 1.8, gy + 1.5, 1.15, 0, Math.PI * 2);
        ctx.fill();
        drawGlowBloom(ctx, gx, gy, rad * 0.6, energy, 0.6);
      }

      drawFantasyWeapon(ctx, -rad * 0.12, rad * 0.7, rad * 1.26, -0.06, 'lantern_staff', '#C084FC', '#FFD166', d);

      drawCelOval(ctx, 0, 0, rad * 0.78, rad * 0.74, '#6636B8', d, 0, true, 0.46);
      drawCrescentCrest(ctx, rad * 0.04, 0, rad * 0.54, '#FFD166', d);
      drawCelOval(ctx, -rad * 0.14, 0, rad * 0.54, rad * 0.54, '#8B5CF6', d, 0, true, 0.54);
      drawCelOval(ctx, rad * 0.26, 0, rad * 0.34, rad * 0.42, '#21133A', d, 0, false);

      drawCartoonEyes(ctx, rad * 0.34, rad * 0.22, rad * 0.18, '#F0ABFC', d, {
        mood: 'focused',
        scleraColor: '#21133A',
        glow: true,
        browColor: '#C084FC',
      });
      break;
    }

    case 'frost_elemental': {
      // Glacier-Crystal Seraph with sweeping crystalline ice wings & star halo
      drawFantasyWings(ctx, d, rad * 1.28, '#7DD3FC', '#F0F9FF', 'runic', 3.8);
      drawHaloRing(ctx, rad * 1.2, 'rgba(186, 230, 253, 0.75)', d, 6, '#FFFFFF');
      [-rad * 0.88, rad * 0.88].forEach((my) => {
        drawCrystalShard(ctx, rad * 0.22 + Math.sin(t * 4 + my) * 2.5, my, rad * 0.46, rad * 0.16, 0, '#BAE6FD', d);
      });

      // Double-layered snowflake crystal body
      ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, rad * 1.08, '#38BDF8', d.lx, d.ly, 0.65, -0.18);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      drawStarPath(ctx, 0, 0, 6, rad * 1.04, rad * 0.62, Math.sin(t * 1.2) * 0.12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(224, 247, 255, 0.88)';
      drawStarPath(ctx, 0, 0, 6, rad * 0.74, rad * 0.42, -t * 0.65);
      ctx.fill();

      drawCelOval(ctx, rad * 0.12, 0, rad * 0.54, rad * 0.5, '#F0F9FF', d, 0, true, 0.72);
      drawTopCrown(ctx, -rad * 0.08, 0, rad * 0.26, '#BAE6FD', '#FFFFFF', d);
      drawCartoonEyes(ctx, rad * 0.34, rad * 0.25, rad * 0.2, '#0284C7', d, {
        mood: 'cute',
        blush: true,
        mouth: 'o',
      });
      break;
    }

    case 'toxic_alchemist': {
      // Emerald Potion-Sage with wide crescent witch-hat brim, feathered plume & glowing orb vials
      drawCapeTail(ctx, d, '#1F8764', '#A7F3D0', rad * 1.28, rad * 0.78);
      drawFlowingRibbon(ctx, -rad * 0.22, -rad * 0.42, rad * 1.15, rad * 0.14, '#FF758F', '#FFD166', d, 0.4);
      drawEnergyCore(ctx, rad * 0.76, rad * 0.56, rad * 0.28, '#5CF29B', '#FFE066', d);
      drawEnergyCore(ctx, rad * 0.6, -rad * 0.64, rad * 0.2, '#FF758F', '#FFD166', d);

      // Wide sculpted wizard hat brim with golden ribbon
      drawCelOval(ctx, -rad * 0.04, 0, rad * 0.94, rad * 0.9, '#237A5D', d, 0, true, 0.42);
      drawCelOval(ctx, -rad * 0.08, 0, rad * 0.62, rad * 0.6, '#39BD8E', d, 0, true, 0.52);
      drawCrescentCrest(ctx, rad * 0.06, 0, rad * 0.58, '#FFD166', d);

      // Gold-rimmed glowing emerald goggles
      [-rad * 0.27, rad * 0.27].forEach((gy) => {
        drawCelOval(ctx, rad * 0.4, gy, rad * 0.25, rad * 0.26, '#FFD166', d, 0, false);
        drawCelOval(ctx, rad * 0.45, gy, rad * 0.18, rad * 0.19, '#B8FFCF', d, 0, true, 0.76);
      });
      break;
    }

    case 'dark_knight': {
      // Eclipse-Crown Paladin with curved obsidian-gold horns, winged pauldrons & crimson greatsword
      drawFantasyWings(ctx, d, rad * 1.08, '#4F1D4A', '#FB7185', 'bat', 3.4);
      drawCapeTail(ctx, d, '#9F1239', '#FFD166', rad * 1.4, rad * 0.88);
      drawCartoonFoot(ctx, stride * 5, -rad * 0.46, rad * 0.28, rad * 0.22, '#303854', '#FB7185', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.46, rad * 0.28, rad * 0.22, '#303854', '#FB7185', d);

      drawPauldron(ctx, -rad * 0.08, -rad * 0.76, rad * 0.36, '#3F4B6E', '#FFD166', '#FB7185', d);
      drawPauldron(ctx, -rad * 0.08, rad * 0.76, rad * 0.36, '#3F4B6E', '#FFD166', '#FB7185', d);

      const swing = isAttack ? 0.48 : 0;
      drawFantasyWeapon(ctx, rad * 0.26, rad * 0.68, rad * 1.45, -0.2 + swing, 'runeblade', '#FB7185', '#FFD166', d);

      drawCelOval(ctx, 0.04 * rad, 0, rad * 0.62, rad * 0.58, '#4D5B82', d, 0, true, 0.5);
      drawCurvedHorns(ctx, 0, rad * 0.4, rad * 0.8, -rad * 0.24, '#3B284D', '#FFD166', d);
      drawCelOval(ctx, rad * 0.34, 0, rad * 0.25, rad * 0.38, '#17152B', d, 0, false);
      drawCartoonEyes(ctx, rad * 0.38, rad * 0.2, rad * 0.15, '#FF6B8A', d, {
        mood: 'angry',
        scleraColor: '#17152B',
        glow: true,
        brows: false,
      });
      break;
    }

    case 'spectral_phantom': {
      // Aurora Wraith-Spirit with multi-ribbon ectoplasm tail, crescent soul-scythe & jeweled crown
      drawFlowingRibbon(ctx, -rad * 0.18, -rad * 0.32, rad * 1.45, rad * 0.24, '#818CF8', '#67E8F9', d, 0);
      drawFlowingRibbon(ctx, -rad * 0.18, 0, rad * 1.62, rad * 0.28, '#A78BFA', '#E0F7FF', d, 1.4);
      drawFlowingRibbon(ctx, -rad * 0.18, rad * 0.32, rad * 1.45, rad * 0.24, '#6366F1', '#C4B5FD', d, 2.8);

      const swing = isAttack ? 0.5 : Math.sin(t * 3.2) * 0.12;
      drawFantasyWeapon(ctx, rad * 0.24, rad * 0.62, rad * 1.24, -0.18 + swing, 'scythe', '#67E8F9', '#E0E7FF', d);

      const gg = ctx.createRadialGradient(rad * 0.2, -rad * 0.2, 2, 0, 0, rad * 1.15);
      gg.addColorStop(0, '#F0F9FF');
      gg.addColorStop(0.5, '#818CF8');
      gg.addColorStop(1, '#4F46E5AA');
      ctx.fillStyle = gg;
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.arc(rad * 0.14, 0, rad * 0.66, -Math.PI * 0.72, Math.PI * 0.72);
      ctx.quadraticCurveTo(-rad * 0.9, rad * 0.45, -rad * 0.85, 0);
      ctx.quadraticCurveTo(-rad * 0.9, -rad * 0.45, Math.cos(-Math.PI * 0.72) * rad * 0.66 + rad * 0.14, Math.sin(-Math.PI * 0.72) * rad * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawCartoonHand(ctx, rad * 0.56, -rad * 0.62, rad * 0.2, '#E0E7FF', d);
      drawTopCrown(ctx, -rad * 0.12, 0, rad * 0.3, '#E0E7FF', '#67E8F9', d);
      drawCartoonEyes(ctx, rad * 0.36, rad * 0.25, rad * 0.21, '#FFFFFF', d, {
        mood: 'cute',
        scleraColor: '#2E2A72',
        glow: true,
        brows: false,
        mouth: 'o',
      });
      break;
    }

    case 'stone_gargoyle': {
      // Cathedral Sun-Gargoyle with gilded dragon wings, curved ram horns & glowing ruby eyes
      drawFantasyWings(ctx, d, rad * 1.28, '#666B8A', '#FFD166', 'bat', 6.8);
      drawFlowingRibbon(ctx, -rad * 0.38, 0, rad * 1.1, rad * 0.12, '#666B8A', '#F59E0B', d, 0.2);

      drawCartoonHand(ctx, rad * 0.66, -rad * 0.56, rad * 0.24, '#7E84A1', d, '#FFD166');
      drawCartoonHand(ctx, rad * 0.66, rad * 0.56, rad * 0.24, '#7E84A1', d, '#FFD166');
      drawCelOval(ctx, 0, 0, rad * 0.72, rad * 0.68, '#7A809C', d, 0, true, 0.48);
      drawCurvedHorns(ctx, rad * 0.04, rad * 0.34, rad * 0.72, -rad * 0.26, '#585D78', '#FFD166', d);
      drawSparkle(ctx, -rad * 0.18, 0, rad * 0.22, '#FFD166', 0.2, 0.88);

      drawCartoonEyes(ctx, rad * 0.36, rad * 0.25, rad * 0.2, '#FF5C72', d, {
        mood: 'angry',
        scleraColor: '#252636',
        glow: true,
        mouth: 'fangs',
      });
      break;
    }

    case 'lich_king':
    default: {
      // Immortal Star-Lich Emperor with sweeping crystal wings, royal mantle, orb-staff & jeweled crown
      drawFantasyWings(ctx, d, rad * 1.38, '#3B82F6', '#BAE6FD', 'runic', 3.4);
      drawCapeTail(ctx, d, '#1D4ED8', '#FFD166', rad * 1.48, rad * 0.94);
      drawHaloRing(ctx, rad * 1.3, 'rgba(125, 211, 252, 0.72)', d, 6, '#FFD166');

      drawPauldron(ctx, -rad * 0.08, -rad * 0.82, rad * 0.38, '#2563EB', '#FFD166', '#67E8F9', d);
      drawPauldron(ctx, -rad * 0.08, rad * 0.82, rad * 0.38, '#2563EB', '#FFD166', '#67E8F9', d);

      drawFantasyWeapon(ctx, -rad * 0.1, rad * 0.78, rad * 1.38, -0.1, 'orb_staff', '#67E8F9', '#FFD166', d);

      drawCelOval(ctx, -rad * 0.05, 0, rad * 0.76, rad * 0.76, '#F1F5F9', d, 0, true, 0.5);
      drawCurvedHorns(ctx, -rad * 0.06, rad * 0.44, rad * 0.72, -rad * 0.24, '#3B82F6', '#BAE6FD', d);
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.54, rad * 0.52, '#243554', d, 0, true, 0.4);
      drawTopCrown(ctx, -rad * 0.1, 0, rad * 0.42, '#FFD166', '#67E8F9', d);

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

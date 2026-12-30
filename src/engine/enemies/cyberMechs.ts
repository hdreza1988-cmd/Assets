import { EnemyShapeModel } from '../../types/enemy';
import {
  drawBoxingGlove,
  drawCartoonEyes,
  drawCartoonFoot,
  drawCelBox,
  drawCelOval,
  drawCircuitTrace,
  drawCrystalShard,
  drawEarHub,
  drawEnergyCore,
  drawGearPath,
  drawGlowBloom,
  drawGrillVisor,
  drawHaloRing,
  drawMechanicalClaw,
  drawRivet,
  drawRobotVisor,
  drawSparkle,
  drawTopCrown,
  EnemyDrawCtx,
  makeSunsetGrad,
} from './shared';

export function drawCyberMech(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, ow, outline, eye, energy, isWalk, isAttack } = d;
  const stride = isWalk ? Math.sin(t * 5.0) : Math.sin(t * 2.2) * 0.25;

  switch (shape) {
    case 'drone_tri': {
      // Behance Propeller Cyclops Orb-Drone (sunset peach-to-coral orb + spinning top rotor + trailing pincer)
      // Trailing miniature pincer-tail
      drawMechanicalClaw(ctx, -rad * 0.62, 0, rad * 0.56, Math.PI, '#94A3B8', d, 'pincer', 0.32);

      // Side glowing circular ear-hubs
      [-rad * 0.62, rad * 0.62].forEach((ey) => {
        drawEarHub(ctx, -rad * 0.05, ey, rad * 0.25, '#FF8C42', '#38BDF8', d);
      });

      // Sunset gradient orb chassis
      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.78, '#FFBE5C', '#FF7B54', '#5B2E91', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.74, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Big glossy cyclops optic eye on front
      drawRobotVisor(ctx, rad * 0.36, rad * 0.44, rad * 0.62, '#47E1FF', d, 'cyclops');

      // Spinning helicopter rotor blades on top!
      ctx.save();
      ctx.translate(-rad * 0.12, 0);
      ctx.rotate(t * 14);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 1.15, rad * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.14, rad * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawRivet(ctx, 0, 0, rad * 0.16, '#FFD166', outline);
      ctx.restore();
      break;
    }

    case 'spider_quad': {
      // Behance Lime-Teal Pincer Capsule Bot with spider legs, dual antenna, ear-hubs & grill visor!
      [
        { a: -0.82 + stride * 0.25 },
        { a: 0.82 - stride * 0.25 },
        { a: -2.25 - stride * 0.25 },
        { a: 2.25 + stride * 0.25 },
      ].forEach((leg) => {
        const kx = Math.cos(leg.a) * rad * 0.82;
        const ky = Math.sin(leg.a) * rad * 0.82;
        const fx = Math.cos(leg.a) * rad * 1.3;
        const fy = Math.sin(leg.a) * rad * 1.3;
        ctx.strokeStyle = outline;
        ctx.lineWidth = rad * 0.22 + ow * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(kx, ky);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.strokeStyle = '#6D597A';
        ctx.lineWidth = rad * 0.18;
        ctx.stroke();
        drawCelOval(ctx, fx, fy, rad * 0.14, rad * 0.14, '#FFD166', d, 0, true, 0.55);
      });

      // Giant stylized silver mechanical pincer-claw arm reaching forward!
      drawMechanicalClaw(
        ctx,
        rad * 0.52,
        rad * 0.58,
        rad * 0.78,
        isAttack ? -0.15 : 0.12,
        '#CBD5E1',
        d,
        'pincer',
        isAttack ? 0.18 : 0.44
      );

      // Circular ear-hubs
      drawEarHub(ctx, 0, -rad * 0.72, rad * 0.24, '#A3E635', '#7CE7FF', d);
      drawEarHub(ctx, 0, rad * 0.72, rad * 0.24, '#A3E635', '#7CE7FF', d);

      // Chunky lime-to-violet capsule body
      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.76, '#E9F874', '#84CC16', '#3B2C5F', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.72, rad * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute twin glowing antennae on top-back
      [-rad * 0.24, rad * 0.24].forEach((ay) => {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-rad * 0.26, ay);
        ctx.lineTo(-rad * 0.52, ay * 1.45);
        ctx.stroke();
        drawEnergyCore(ctx, -rad * 0.55, ay * 1.5, rad * 0.11, '#FFE066', '#FFFFFF', d);
      });

      // Iconic vertical-bar glowing lime grill visor!
      drawGrillVisor(ctx, rad * 0.42, rad * 0.42, rad * 0.64, '#D9FF54', d, 'grill');
      break;
    }

    case 'roller_orb': {
      // Behance Spiked Mace-Pack Bomber Bot: orange-to-plum capsule + cyclops eye + spiked mace bomb sphere!
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.44, rad * 0.25, rad * 0.18, '#4A306D', '#FFD166', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.44, rad * 0.25, rad * 0.18, '#4A306D', '#FFD166', d);

      // Spiked crimson-orange bomb/mace backpack behind capsule (Row 4 #2!)
      ctx.save();
      ctx.translate(-rad * 0.48, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6 + t * 0.8;
        drawCrystalShard(ctx, 0, 0, rad * 0.68, rad * 0.13, a, '#F43F5E', d);
      }
      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.5, '#FF9E64', '#EF4444', '#581C87', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Main sunset capsule bot
      ctx.fillStyle = makeSunsetGrad(ctx, rad * 0.14, 0, rad * 0.72, '#FFC278', '#FB7185', '#4C1D95', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.ellipse(rad * 0.12, 0, rad * 0.64, rad * 0.66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawEarHub(ctx, rad * 0.1, -rad * 0.68, rad * 0.22, '#FF8C42', '#38BDF8', d);
      drawEarHub(ctx, rad * 0.1, rad * 0.68, rad * 0.22, '#FF8C42', '#38BDF8', d);
      drawRobotVisor(ctx, rad * 0.48, rad * 0.42, rad * 0.62, '#38BDF8', d, 'cyclops');
      break;
    }

    case 'sniper_mech': {
      // Behance Tangerine/Peach Articulated Claw-Screen Sniper Bot (Row 1 #4) + crystal rail-gun!
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.45, rad * 0.25, rad * 0.18, '#4E3B75', '#FFD166', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.45, rad * 0.25, rad * 0.18, '#4E3B75', '#FFD166', d);

      // Articulated mechanical claw holding laser railgun
      drawMechanicalClaw(ctx, rad * 0.3, -rad * 0.62, rad * 0.64, -0.25, '#E2E8F0', d, 'pincer', 0.3);
      // Sleek ivory-cyan railgun rifle on right arm
      const recoil = isAttack ? -rad * 0.14 : 0;
      drawCelBox(ctx, recoil + rad * 0.14, rad * 0.38, rad * 1.15, rad * 0.24, 4, '#F1F5F9', d);
      drawEnergyCore(ctx, recoil + rad * 1.25, rad * 0.5, rad * 0.14, '#A855F7', '#7CE7FF', d);

      drawEarHub(ctx, rad * 0.04, -rad * 0.68, rad * 0.24, '#FFB703', '#E2E8F0', d);
      drawEarHub(ctx, rad * 0.04, rad * 0.68, rad * 0.24, '#FFB703', '#E2E8F0', d);

      // Smooth warm tangerine-to-plum rounded screen capsule
      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.72, '#FFD27D', '#FF7B54', '#5B2E91', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.68, rad * 0.64, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawRobotVisor(ctx, rad * 0.36, rad * 0.46, rad * 0.7, '#38BDF8', d, 'twin');
      break;
    }

    case 'shield_enforcer': {
      // Behance Lavender/Violet Tower-Shield & Side-Buckler Bot (Row 1 #1 + Row 3 #5)!
      drawCartoonFoot(ctx, stride * 4, -rad * 0.5, rad * 0.28, rad * 0.22, '#3B2C5F', '#FF7B54', d);
      drawCartoonFoot(ctx, -stride * 4, rad * 0.5, rad * 0.28, rad * 0.22, '#3B2C5F', '#FF7B54', d);

      // Round orange-gold buckler shield on left shoulder
      drawCelOval(ctx, rad * 0.04, -rad * 0.84, rad * 0.34, rad * 0.26, '#FF9E64', d, 0.25, true, 0.58);
      drawEnergyCore(ctx, rad * 0.06, -rad * 0.84, rad * 0.14, '#FFD166', '#FFFFFF', d);

      // Massive front curved lavender-steel Aegis Tower Shield!
      ctx.fillStyle = makeSunsetGrad(ctx, rad * 0.72, 0, rad * 0.75, '#F8FAFC', '#C4B5FD', '#4C1D95', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(rad * 0.52, -rad * 0.74);
      ctx.quadraticCurveTo(rad * 1.06, 0, rad * 0.52, rad * 0.74);
      ctx.lineTo(rad * 0.32, rad * 0.62);
      ctx.quadraticCurveTo(rad * 0.76, 0, rad * 0.32, -rad * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Chunky purple-lavender capsule chassis + shoulder ball joints
      drawCelOval(ctx, -rad * 0.08, -rad * 0.64, rad * 0.24, rad * 0.24, '#A78BFA', d, 0, true, 0.56);
      drawCelOval(ctx, -rad * 0.08, rad * 0.64, rad * 0.24, rad * 0.24, '#A78BFA', d, 0, true, 0.56);
      ctx.fillStyle = makeSunsetGrad(ctx, -rad * 0.04, 0, rad * 0.74, '#C4B5FD', '#7C3AED', '#2E1065', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.ellipse(-rad * 0.04, 0, rad * 0.66, rad * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawGrillVisor(ctx, rad * 0.34, rad * 0.36, rad * 0.56, '#7CE7FF', d, 'grill');
      break;
    }

    case 'nanobot_swarm': {
      // Cluster of 3 cute Behance flying micro-orb bots with mini pincers & glowing eyes (Row 2 #5 & Row 4 #4)!
      drawHaloRing(ctx, rad * 1.15, `${energy}88`, d, 3, '#FFFFFF');
      for (let i = 0; i < 3; i++) {
        const a = t * 3.0 + (i * Math.PI * 2) / 3;
        const r = i === 0 ? 0 : rad * 0.68;
        const bx = Math.cos(a) * r;
        const by = Math.sin(a) * r;
        const br = i === 0 ? rad * 0.44 : rad * 0.3;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(i === 0 ? 0 : a + Math.PI / 2);
        drawMechanicalClaw(ctx, br * 0.6, 0, br * 0.78, 0, '#CBD5E1', d, 'pincer', 0.38);
        ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, br, '#FDA4AF', '#8B5CF6', '#312E81', d.lx, d.ly);
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        ctx.beginPath();
        ctx.arc(0, 0, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawEnergyCore(ctx, br * 0.42, 0, br * 0.34, '#4ADE80', '#FFFFFF', d);
        ctx.restore();
      }
      break;
    }

    case 'pyro_walker': {
      // Behance Burly Boxing-Brawler Furnace Mech (Row 2 #3 & Row 3 #2): ivory-peach dome, spherical gold shoulders, huge crimson boxing gauntlets!
      drawCartoonFoot(ctx, stride * 4.5, -rad * 0.5, rad * 0.28, rad * 0.2, '#4A306D', '#FF6B35', d);
      drawCartoonFoot(ctx, -stride * 4.5, rad * 0.5, rad * 0.28, rad * 0.2, '#4A306D', '#FF6B35', d);

      // Big punching red boxing gauntlets!
      const punchL = isAttack ? rad * 0.36 : Math.sin(t * 5) * rad * 0.08;
      const punchR = isAttack ? -rad * 0.1 : -Math.sin(t * 5) * rad * 0.08;
      drawBoxingGlove(ctx, 0, -rad * 0.82, rad * 0.66 + punchL, -rad * 0.78, rad * 0.32, '#334155', '#EF4444', '#FFB703', d);
      drawBoxingGlove(ctx, 0, rad * 0.82, rad * 0.66 + punchR, rad * 0.78, rad * 0.32, '#334155', '#EF4444', '#FFB703', d);

      // Spherical ivory-to-plum armored torso
      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.82, '#FFFBEB', '#FDBA74', '#4C1D95', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.76, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawEnergyCore(ctx, -rad * 0.22, 0, rad * 0.22, '#FF7B00', '#FEF08A', d);
      drawRobotVisor(ctx, rad * 0.42, rad * 0.4, rad * 0.66, '#FFE066', d, 'twin');
      break;
    }

    case 'tesla_core': {
      // Behance Mushroom-Hat / Antenna Capsule Bot (Row 1 #2 & Row 3 #1) with electric halo & glow visor!
      drawHaloRing(ctx, rad * 1.22, '#38BDF8CC', d, 6, '#FFD166');
      drawCartoonFoot(ctx, stride * 4, -rad * 0.42, rad * 0.24, rad * 0.18, '#3B2C5F', '#FFD166', d);
      drawCartoonFoot(ctx, -stride * 4, rad * 0.42, rad * 0.24, rad * 0.18, '#3B2C5F', '#FFD166', d);

      // Round capsule torso
      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.78, '#D9F99D', '#38BDF8', '#312E81', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.74, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iconic round mushroom/saucer antenna dome on top!
      drawCelOval(ctx, -rad * 0.14, 0, rad * 0.54, rad * 0.64, '#38BDF8', d, 0, true, 0.62);
      drawEnergyCore(ctx, -rad * 0.18, 0, rad * 0.22, '#7CE7FF', '#FFFFFF', d);
      drawCircuitTrace(ctx, -rad * 0.42, -rad * 0.28, -rad * 0.18, -rad * 0.44, rad * 0.12, -rad * 0.3, '#FFD166');
      drawCircuitTrace(ctx, -rad * 0.42, rad * 0.28, -rad * 0.18, rad * 0.44, rad * 0.12, rad * 0.3, '#FFD166');

      drawRobotVisor(ctx, rad * 0.42, rad * 0.42, rad * 0.66, '#7CE7FF', d, 'twin');
      break;
    }

    case 'siege_mortar': {
      // Behance Row 4 #1 Burly Crimson Bot with jagged toothy jaw plate, orange spherical shoulder & giant ivory shoulder bazooka!
      drawCartoonFoot(ctx, stride * 4, -rad * 0.52, rad * 0.28, rad * 0.22, '#3B2C5F', '#F43F5E', d);
      drawCartoonFoot(ctx, -stride * 4, rad * 0.52, rad * 0.28, rad * 0.22, '#3B2C5F', '#F43F5E', d);

      // Left purple boxing fist
      drawBoxingGlove(ctx, 0, -rad * 0.82, rad * 0.56, -rad * 0.76, rad * 0.28, '#334155', '#8B5CF6', '#FF9E64', d);

      // Giant ivory-cream shoulder-mounted heavy bazooka / mortar cannon!
      const recoil = isAttack ? -rad * 0.14 : 0;
      drawCelBox(ctx, recoil - rad * 0.38, rad * 0.34, rad * 1.48, rad * 0.5, 6, '#F8FAFC', d);
      drawCelBox(ctx, recoil - rad * 0.44, rad * 0.3, rad * 0.24, rad * 0.58, 4, '#CBD5E1', d);
      drawEnergyCore(ctx, recoil + rad * 1.06, rad * 0.59, rad * 0.22, '#FF5C72', '#FFE066', d);
      // Orange spherical shoulder ball joint holding cannon
      drawCelOval(ctx, rad * 0.06, rad * 0.68, rad * 0.28, rad * 0.28, '#FF9E64', d, 0, true, 0.58);

      // Chunky crimson-to-plum armored dome torso
      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.82, '#FF8C61', '#EF4444', '#4C1D95', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.76, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iconic jagged metallic toothy jaw visor + glowing eyes!
      drawGrillVisor(ctx, rad * 0.44, rad * 0.4, rad * 0.66, '#FFE066', d, 'jagged_jaw');
      drawCartoonEyes(ctx, rad * 0.26, rad * 0.24, rad * 0.14, '#FFE066', d, {
        mood: 'angry',
        scleraColor: '#1E1B3A',
        glow: true,
        brows: false,
      });
      break;
    }

    case 'cyber_behemoth':
    default: {
      // Behance Giant Armored Sunset-Titan (Row 3 #4 & Row 4 #5): colossal sunset-orange-to-magenta orb, huge spherical shoulders, twin articulated mech pincers, top crown turret & blazing cyclops core!
      drawHaloRing(ctx, rad * 1.32, '#FFD166CC', d, 6, '#7CE7FF');
      drawCartoonFoot(ctx, stride * 4, -rad * 0.58, rad * 0.34, rad * 0.24, '#3B2C5F', '#FF9E64', d);
      drawCartoonFoot(ctx, -stride * 4, rad * 0.58, rad * 0.34, rad * 0.24, '#3B2C5F', '#FF9E64', d);

      // Twin massive articulated pincer/gauntlet arms with spherical silver shoulder joints
      [-1, 1].forEach((s) => {
        drawCelOval(ctx, 0, s * rad * 0.9, rad * 0.36, rad * 0.36, '#E2E8F0', d, 0, true, 0.58);
        drawMechanicalClaw(
          ctx,
          rad * 0.32,
          s * rad * 0.94,
          rad * 0.82,
          s * (isAttack ? 0.05 : 0.24),
          '#CBD5E1',
          d,
          'pincer',
          isAttack ? 0.18 : 0.42
        );
      });

      // Spinning gear ring behind shoulders
      ctx.save();
      ctx.rotate(t * 1.1);
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      drawGearPath(ctx, 0, 0, 10, rad * 1.04, rad * 0.86, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Monumental sunset orange-magenta-indigo armored orb chassis!
      ctx.fillStyle = makeSunsetGrad(ctx, 0, 0, rad * 0.96, '#FFE07D', '#FF6B6B', '#4C1D95', d.lx, d.ly);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing yellow/cyan central chest reactor core + head crown dome
      drawEnergyCore(ctx, -rad * 0.22, 0, rad * 0.26, energy, '#FFD166', d);
      drawCelOval(ctx, rad * 0.16, 0, rad * 0.46, rad * 0.44, '#FFD166', d, 0, true, 0.64);
      drawTopCrown(ctx, -rad * 0.04, 0, rad * 0.38, '#FFD166', '#38BDF8', d);
      drawGlowBloom(ctx, rad * 0.48, 0, rad * 0.8, eye, 0.52);
      drawRobotVisor(ctx, rad * 0.48, rad * 0.46, rad * 0.72, eye, d, 'cyclops');
      drawSparkle(ctx, -rad * 0.42, -rad * 0.42, 4.2, '#FFFFFF', t * 2);
      break;
    }
  }
}

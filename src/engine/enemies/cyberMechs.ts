import { EnemyShapeModel } from '../../types/enemy';
import {
  drawCartoonFoot,
  drawCartoonHand,
  drawCelBox,
  drawCelOval,
  drawCircuitTrace,
  drawCrystalShard,
  drawEnergyCore,
  drawGearPath,
  drawGlossPill,
  drawGlowBloom,
  drawHaloRing,
  drawRivet,
  drawRobotVisor,
  drawSparkle,
  EnemyDrawCtx,
  makeCartoonGrad,
  roundRectPath,
} from './shared';

export function drawCyberMech(ctx: CanvasRenderingContext2D, shape: EnemyShapeModel, d: EnemyDrawCtx) {
  const { rad, t, ow, outline, accent, eye, energy, isWalk, isAttack } = d;
  const stride = isWalk ? Math.sin(t * 4.8) : Math.sin(t * 2.2) * 0.25;

  switch (shape) {
    case 'drone_tri': {
      // Translucent holographic swept energy wing-extensions!
      [-1, 1].forEach((s) => {
        ctx.fillStyle = `${energy}44`;
        ctx.strokeStyle = `${energy}CC`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-rad * 0.3, s * rad * 0.65);
        ctx.lineTo(-rad * 0.96, s * rad * 1.24);
        ctx.lineTo(-rad * 0.76, s * rad * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // Twin turbo thruster nozzles with plasma shock-diamond exhaust!
      [-rad * 0.56, rad * 0.56].forEach((ty, idx) => {
        drawCelBox(ctx, -rad * 0.94, ty - 4.4, rad * 0.6, 8.8, 3.2, '#4E5D7E', d);
        const fl = rad * (0.56 + (isWalk ? 0.24 : 0.08) + Math.sin(t * 16 + idx) * 0.14);
        const fg = ctx.createLinearGradient(-rad * 0.92, ty, -rad * 0.92 - fl, ty);
        fg.addColorStop(0, '#FFFFFF');
        fg.addColorStop(0.35, energy);
        fg.addColorStop(1, `${energy}22`);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(-rad * 0.92, ty - 3.4);
        ctx.quadraticCurveTo(-rad * 0.92 - fl * 0.75, ty - 1.2, -rad * 0.92 - fl, ty);
        ctx.quadraticCurveTo(-rad * 0.92 - fl * 0.75, ty + 1.2, -rad * 0.92, ty + 3.4);
        ctx.closePath();
        ctx.fill();
        drawSparkle(ctx, -rad * 0.96 - fl * 0.3, ty, 3.0, '#FFFFFF', 0.2, 0.9);
        drawGlowBloom(ctx, -rad * 0.92 - fl * 0.38, ty, rad * 0.58, energy, 0.6);
      });

      // Sleek pearlescent-cobalt stealth wing hull
      ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, rad * 1.18, '#4F6BA8', d.lx, d.ly, 0.5, -0.25);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(rad * 1.28, 0);
      ctx.quadraticCurveTo(rad * 0.45, -rad * 1.0, -rad * 0.74, -rad * 1.05);
      ctx.quadraticCurveTo(-rad * 0.96, -rad * 0.72, -rad * 0.5, -rad * 0.18);
      ctx.quadraticCurveTo(-rad * 0.64, 0, -rad * 0.5, rad * 0.18);
      ctx.quadraticCurveTo(-rad * 0.96, rad * 0.72, -rad * 0.74, rad * 1.05);
      ctx.quadraticCurveTo(rad * 0.45, rad * 1.0, rad * 1.28, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Delicate glowing wing circuit traces & golden trim chevrons
      [-1, 1].forEach((s) => {
        drawCircuitTrace(ctx, -rad * 0.56, s * rad * 0.84, -rad * 0.08, s * rad * 0.66, rad * 0.62, s * rad * 0.28, accent);
        drawCircuitTrace(ctx, -rad * 0.42, s * rad * 0.5, -rad * 0.05, s * rad * 0.46, rad * 0.36, s * rad * 0.32, '#FFD166');
      });

      // Pearlescent cockpit dome + glowing energy core behind visor
      drawCelOval(ctx, -rad * 0.28, 0, rad * 0.18, rad * 0.18, '#FFFFFF', d, 0, false);
      drawEnergyCore(ctx, -rad * 0.28, 0, rad * 0.16, energy, '#FFD166', d);
      drawCelOval(ctx, rad * 0.14, 0, rad * 0.54, rad * 0.48, '#E6F1FF', d, 0, true, 0.56);
      drawRobotVisor(ctx, rad * 0.38, rad * 0.52, rad * 0.68, eye, d, 'cyclops');

      // Cute twin wing-fin radar antennae with glowing star tips
      [-1, 1].forEach((s) => {
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(-rad * 0.14, s * rad * 0.42);
        ctx.lineTo(-rad * 0.34, s * rad * 0.72);
        ctx.stroke();
        drawCelOval(ctx, -rad * 0.34, s * rad * 0.72, 2.2, 2.2, '#FFE066', d, 0, false);
      });
      break;
    }

    case 'spider_quad': {
      // 4 sleek articulated crab-mech legs with glowing cyan knee joints!
      [
        { a: -0.78 + stride * 0.26 },
        { a: 0.78 - stride * 0.26 },
        { a: -2.28 - stride * 0.26 },
        { a: 2.28 + stride * 0.26 },
      ].forEach((leg) => {
        const kx = Math.cos(leg.a) * rad * 0.88;
        const ky = Math.sin(leg.a) * rad * 0.88;
        const fx = Math.cos(leg.a) * rad * 1.4;
        const fy = Math.sin(leg.a) * rad * 1.4;
        ctx.strokeStyle = outline;
        ctx.lineWidth = rad * 0.3 + ow * 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(kx, ky);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.strokeStyle = '#6879A3';
        ctx.lineWidth = rad * 0.24;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(kx, ky);
        ctx.stroke();
        ctx.strokeStyle = accent;
        ctx.lineWidth = rad * 0.2;
        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        // Glowing joint orb
        drawCelOval(ctx, kx, ky, rad * 0.16, rad * 0.16, '#E2ECFF', d, 0, false);
        drawCelOval(ctx, kx, ky, rad * 0.08, rad * 0.08, '#47E1FF', d, 0, false);
        drawCelOval(ctx, fx, fy, rad * 0.18, rad * 0.18, '#3B4563', d, 0, true, 0.4);
      });

      // Armored multi-layered hull with golden trim & glowing rear reactor
      drawCelOval(ctx, -rad * 0.05, 0, rad * 0.9, rad * 0.84, '#566A99', d, 0, true, 0.46);
      drawCelOval(ctx, -rad * 0.16, 0, rad * 0.58, rad * 0.52, '#FFD166', d, 0, true, 0.5);
      drawEnergyCore(ctx, -rad * 0.24, 0, rad * 0.22, '#FF5C72', '#FFFFFF', d);
      drawCircuitTrace(ctx, -rad * 0.62, -rad * 0.36, -rad * 0.34, -rad * 0.42, rad * 0.05, -rad * 0.32, '#7CE7FF');
      drawCircuitTrace(ctx, -rad * 0.62, rad * 0.36, -rad * 0.34, rad * 0.42, rad * 0.05, rad * 0.32, '#7CE7FF');
      drawRivet(ctx, -rad * 0.48, -rad * 0.24, 1.8, '#FFE599', outline);
      drawRivet(ctx, -rad * 0.48, rad * 0.24, 1.8, '#FFE599', outline);

      // Twin ornate missile pods with glowing crystal-tipped micro-rockets!
      [-rad * 0.62, rad * 0.62].forEach((py) => {
        drawCelBox(ctx, -rad * 0.2, py - 5.4, rad * 0.82, 10.8, 3.6, '#3F4C6E', d);
        [-2.8, 0, 2.8].forEach((my) => {
          ctx.fillStyle = '#FF5C72';
          ctx.strokeStyle = outline;
          ctx.lineWidth = ow;
          ctx.beginPath();
          ctx.arc(rad * 0.6, py + my, 2.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      });

      drawRobotVisor(ctx, rad * 0.46, rad * 0.52, rad * 0.66, eye, d, 'cyclops');
      break;
    }

    case 'roller_orb': {
      // Orbiting plasma energy ring around bomb ball!
      drawHaloRing(ctx, rad * 1.24, `${energy}AA`, d, 2, '#FFE066');

      // Spinning chunky cartoon gear tread ring with glowing teeth tips
      ctx.save();
      ctx.rotate(t * (isWalk ? 6.2 : 2.8));
      ctx.fillStyle = makeCartoonGrad(ctx, 0, 0, rad * 1.15, accent, d.lx, d.ly, 0.48, -0.22);
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      drawGearPath(ctx, 0, 0, 10, rad * 1.08, rad * 0.82);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Glossy iridescent bomb sphere
      drawCelOval(ctx, 0, 0, rad * 0.84, rad * 0.84, '#4C5C82', d, 0, true, 0.54);
      // Warning chevron band
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.78, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#FFE066';
      ctx.fillRect(-rad * 0.82, -rad * 0.16, rad * 1.64, rad * 0.32);
      ctx.fillStyle = '#332C4A';
      for (let sx = -rad; sx < rad; sx += 7) {
        ctx.beginPath();
        ctx.moveTo(sx, -rad * 0.16);
        ctx.lineTo(sx + 3.5, -rad * 0.16);
        ctx.lineTo(sx + 0.5, rad * 0.16);
        ctx.lineTo(sx - 3, rad * 0.16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      drawRobotVisor(ctx, rad * 0.24, rad * 0.58, rad * 0.86, eye, d, 'twin');
      const sirenOn = Math.sin(t * 10) > 0;
      drawEnergyCore(ctx, -rad * 0.2, 0, rad * 0.24, sirenOn ? '#FF6B7F' : '#C93855', '#FFE066', d);
      break;
    }

    case 'sniper_mech': {
      // Glowing holographic targeting beam preview during attack!
      if (isAttack) {
        ctx.strokeStyle = `${energy}AA`;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(rad * 1.5, 0);
        ctx.lineTo(rad * 2.4, 0);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Sleek tripod stabilizers with crystal anchor feet
      [-0.95, 0.95, Math.PI].forEach((ang, idx) => {
        const len = idx === 2 ? rad * 1.05 : rad * 1.18;
        const px = Math.cos(ang) * len;
        const py = Math.sin(ang) * len;
        ctx.strokeStyle = outline;
        ctx.lineWidth = rad * 0.22 + ow * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-rad * 0.15, 0);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.strokeStyle = '#7988B0';
        ctx.lineWidth = rad * 0.16;
        ctx.stroke();
        drawCrystalShard(ctx, px - rad * 0.08, py, rad * 0.3, rad * 0.14, ang, accent, d);
      });

      // Comically long fantasy-railgun barrel with floating coil rings!
      const recoil = isAttack ? -rad * 0.18 : 0;
      drawCelBox(ctx, recoil - rad * 0.1, -rad * 0.22, rad * 1.68, rad * 0.44, 4, '#445075', d);
      [-rad * 0.25, rad * 0.15].forEach((ry) => {
        drawCelBox(ctx, recoil + rad * 0.35, ry, rad * 1.12, rad * 0.1, 2, '#C7D2FE', d);
      });
      [rad * 0.45, rad * 0.8, rad * 1.15].forEach((cx) => {
        ctx.fillStyle = energy;
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        roundRectPath(ctx, recoil + cx, -rad * 0.28, rad * 0.16, rad * 0.56, 2);
        ctx.fill();
        ctx.stroke();
        drawGlowBloom(ctx, recoil + cx + rad * 0.08, 0, rad * 0.5, energy, 0.55);
      });

      // Ornate turret dome + lavender commander beret + glowing crystal power pack
      drawCelOval(ctx, -rad * 0.18, 0, rad * 0.74, rad * 0.68, '#62719C', d, 0, true, 0.48);
      drawCelOval(ctx, -rad * 0.28, -rad * 0.06, rad * 0.5, rad * 0.45, '#A855F7', d, -0.25, true, 0.52);
      drawSparkle(ctx, -rad * 0.32, -rad * 0.1, 3.8, '#FFFFFF', 0.3, 0.85);
      drawCelBox(ctx, rad * 0.08, -rad * 0.64, rad * 0.62, rad * 0.3, 3.5, '#363F5E', d);
      drawEnergyCore(ctx, rad * 0.68, -rad * 0.49, rad * 0.14, '#FF80FF', '#FFFFFF', d);
      drawRobotVisor(ctx, rad * 0.24, rad * 0.42, rad * 0.64, eye, d, 'cyclops');
      break;
    }

    case 'shield_enforcer': {
      drawCartoonFoot(ctx, stride * 5, -rad * 0.46, rad * 0.28, rad * 0.22, '#3D4866', '#7CE7FF', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.46, rad * 0.28, rad * 0.22, '#3D4866', '#7CE7FF', d);

      // Winged reactor pack
      [-rad * 0.34, rad * 0.34].forEach((ry) => {
        drawCrystalShard(ctx, -rad * 0.52, ry, -rad * 0.42, rad * 0.14, ry < 0 ? 0.3 : -0.3, '#7CE7FF', d);
      });

      drawCelOval(ctx, -rad * 0.05, 0, rad * 0.84, rad * 0.88, '#5B7099', d, 0, true, 0.44);
      [-rad * 0.8, rad * 0.8].forEach((py) => {
        drawCelBox(ctx, -rad * 0.44, py - rad * 0.26, rad * 0.78, rad * 0.52, 6, '#38BDF8', d);
        drawCircuitTrace(ctx, -rad * 0.28, py, rad * 0.06, py, rad * 0.22, py * 0.88, '#E0F7FF');
        drawRivet(ctx, -rad * 0.2, py, 1.8, '#E0F7FF', outline);
      });

      // Glowing energy shock-baton sidearm
      drawCelBox(ctx, rad * 0.22, rad * 0.46, rad * 0.68, rad * 0.24, 3, '#3B486B', d);
      drawEnergyCore(ctx, rad * 0.92, rad * 0.58, rad * 0.15, '#7CE7FF', '#FFFFFF', d);
      drawCartoonHand(ctx, rad * 0.34, rad * 0.62, rad * 0.2, '#E0F7FF', d);

      // Huge fantasy holographic hexagonal hard-light riot shield!
      const shieldX = rad * (isAttack ? 1.0 : 0.8);
      ctx.save();
      const sg = ctx.createLinearGradient(shieldX - rad * 0.3, -rad * 0.9, shieldX + rad * 0.35, rad * 0.9);
      sg.addColorStop(0, '#BAE6FD');
      sg.addColorStop(0.5, '#38BDF8CC');
      sg.addColorStop(1, '#6366F1BB');
      ctx.fillStyle = sg;
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.beginPath();
      ctx.moveTo(shieldX - rad * 0.28, -rad * 0.88);
      ctx.quadraticCurveTo(shieldX + rad * 0.4, 0, shieldX - rad * 0.28, rad * 0.88);
      ctx.quadraticCurveTo(shieldX - rad * 0.02, 0, shieldX - rad * 0.28, -rad * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing inner chevron & sparkle
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(shieldX - rad * 0.08, -rad * 0.58);
      ctx.quadraticCurveTo(shieldX + rad * 0.18, 0, shieldX - rad * 0.08, rad * 0.58);
      ctx.stroke();
      drawSparkle(ctx, shieldX + rad * 0.08, -rad * 0.32, 4.2, '#FFFFFF', 0.2, 0.95);
      drawGlowBloom(ctx, shieldX + rad * 0.12, 0, rad * 0.95, energy, 0.42);
      ctx.restore();

      drawCelOval(ctx, 0, 0, rad * 0.56, rad * 0.54, '#7E91B8', d, 0, true, 0.5);
      drawRobotVisor(ctx, rad * 0.26, rad * 0.4, rad * 0.7, '#7BE8FF', d, 'twin');
      break;
    }

    case 'nanobot_swarm': {
      // Glowing connecting plasma web between orbiting mini-bots!
      const pts: [number, number][] = [];
      for (let i = 0; i < 4; i++) {
        const a = t * (isWalk ? 4.8 : 2.8) + (i * Math.PI) / 2;
        pts.push([Math.cos(a) * rad * 0.92, Math.sin(a) * rad * 0.92]);
      }
      ctx.strokeStyle = `${energy}77`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.stroke();

      pts.forEach(([bx, by], i) => {
        drawCelOval(ctx, bx, by, rad * 0.34, rad * 0.34, '#435E75', d, 0, true, 0.5);
        ctx.fillStyle = i % 2 === 0 ? '#A7F3D0' : '#BEF264';
        ctx.beginPath();
        ctx.arc(bx + rad * 0.1, by - rad * 0.05, rad * 0.12, 0, Math.PI * 2);
        ctx.arc(bx + rad * 0.1, by + rad * 0.1, rad * 0.1, 0, Math.PI * 2);
        ctx.fill();
      });

      // Glowing emerald fairy-mech core queen!
      drawHaloRing(ctx, rad * 0.78, '#86EFAC', d, 2, '#FFFFFF');
      drawCelOval(ctx, 0, 0, rad * 0.62, rad * 0.58, '#46DB7D', d, 0, true, 0.55);
      drawRobotVisor(ctx, rad * 0.18, rad * 0.46, rad * 0.72, '#ECFFB3', d, 'twin');
      break;
    }

    case 'pyro_walker': {
      drawCartoonFoot(ctx, stride * 5, -rad * 0.46, rad * 0.26, rad * 0.2, '#3D4356', '#FF9F43', d);
      drawCartoonFoot(ctx, -stride * 5, rad * 0.46, rad * 0.26, rad * 0.2, '#3D4356', '#FF9F43', d);

      // Twin ornate glass-windowed lava fuel tanks!
      [-rad * 0.36, rad * 0.36].forEach((ty) => {
        drawCelBox(ctx, -rad * 0.98, ty - rad * 0.22, rad * 0.64, rad * 0.44, 6.5, '#F05D23', d);
        ctx.fillStyle = '#FFE066';
        roundRectPath(ctx, -rad * 0.78, ty - rad * 0.14, rad * 0.32, rad * 0.28, 3);
        ctx.fill();
        drawGlossPill(ctx, -rad * 0.64, ty - rad * 0.08, rad * 0.12, rad * 0.05, 0, 0.7);
      });

      drawCelOval(ctx, -rad * 0.02, 0, rad * 0.78, rad * 0.84, '#6A7B9C', d, 0, true, 0.46);
      [-rad * 0.76, rad * 0.76].forEach((py) => {
        drawCelBox(ctx, -rad * 0.38, py - rad * 0.22, rad * 0.68, rad * 0.44, 6, '#FF9F1C', d);
        drawCircuitTrace(ctx, -rad * 0.22, py, rad * 0.06, py, rad * 0.2, py, '#FFF07C');
      });

      // Ornate dragon-mouth flamethrower nozzle with floating star embers!
      drawCelBox(ctx, rad * 0.35, rad * 0.26, rad * 0.72, rad * 0.3, 3.5, '#3F4863', d);
      drawCelBox(ctx, rad * 0.92, rad * 0.2, rad * 0.26, rad * 0.42, 4, '#FF9F1C', d);
      const flameR = rad * (isAttack ? 0.66 : 0.28) + Math.sin(t * 14) * rad * 0.08;
      drawGlowBloom(ctx, rad * 1.28, rad * 0.42, flameR * 2.0, '#FF7A18', 0.72);
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(rad * 1.15 + flameR * 0.5, rad * 0.42, flameR * 0.54, 0, Math.PI * 2);
      ctx.fill();
      drawSparkle(ctx, rad * 1.25 + flameR * 0.6, rad * 0.34, 4.0, '#FFFFFF', t * 3);

      drawCelOval(ctx, rad * 0.08, 0, rad * 0.54, rad * 0.52, '#FFBE3B', d, 0, true, 0.52);
      drawRobotVisor(ctx, rad * 0.34, rad * 0.4, rad * 0.68, '#FFF07C', d, 'twin');
      break;
    }

    case 'tesla_core': {
      // Twin intersecting spinning retro-sci-fi gyroscope rings!
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.rotate(t * (i === 0 ? 2.1 : -1.7) + i * 1.1);
        ctx.strokeStyle = i === 0 ? '#FFD166' : '#7CE7FF';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad * 1.26, rad * 0.52, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3 crackling crystal satellite orbs with electric arcs!
      for (let i = 0; i < 3; i++) {
        const a = t * 3.1 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * rad * 1.16;
        const oy = Math.sin(a) * rad * 1.16;
        ctx.strokeStyle = '#BAE6FD';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rad * 0.5, Math.sin(a) * rad * 0.5);
        ctx.lineTo(Math.cos(a + 0.18) * rad * 0.84, Math.sin(a + 0.18) * rad * 0.84);
        ctx.lineTo(ox, oy);
        ctx.stroke();
        drawEnergyCore(ctx, ox, oy, rad * 0.2, '#818CF8', '#FFFFFF', d);
      }

      drawCelOval(ctx, 0, 0, rad * 0.82, rad * 0.82, '#5360C7', d, 0, true, 0.5);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      drawCelOval(ctx, rad * 0.08, 0, rad * 0.52, rad * 0.52, '#C7D2FE', d, 0, true, 0.65);
      drawRobotVisor(ctx, rad * 0.22, rad * 0.46, rad * 0.72, '#FFFFFF', d, 'twin');
      break;
    }

    case 'siege_mortar': {
      [-rad * 0.8, rad * 0.8].forEach((ty) => {
        drawCelBox(ctx, -rad * 0.92, ty - rad * 0.24, rad * 1.84, rad * 0.48, 6.5, '#38435C', d);
        const off = (t * (isWalk ? 18 : 0)) % 8;
        ctx.strokeStyle = '#8A9CC0';
        ctx.lineWidth = 1.5;
        for (let tx = -rad * 0.75 + off; tx < rad * 0.78; tx += 8) {
          ctx.beginPath();
          ctx.moveTo(tx, ty - rad * 0.19);
          ctx.lineTo(tx, ty + rad * 0.19);
          ctx.stroke();
        }
      });

      drawCelBox(ctx, -rad * 0.78, -rad * 0.64, rad * 1.56, rad * 1.28, 10, '#5E7499', d);
      drawCircuitTrace(ctx, -rad * 0.62, -rad * 0.46, -rad * 0.25, -rad * 0.46, rad * 0.12, -rad * 0.3, '#FFD166');
      drawCircuitTrace(ctx, -rad * 0.62, rad * 0.46, -rad * 0.25, rad * 0.46, rad * 0.12, rad * 0.3, '#FFD166');
      drawCelBox(ctx, rad * 0.54, -rad * 0.52, rad * 0.22, rad * 1.04, 4, accent, d);
      drawRivet(ctx, -rad * 0.54, -rad * 0.42, 1.9, '#DCE7F7', outline);
      drawRivet(ctx, -rad * 0.54, rad * 0.42, 1.9, '#DCE7F7', outline);

      // Ornate gold-collared mortar drum with glowing plasma core ring!
      const recoil = isAttack ? -rad * 0.1 : 0;
      drawCelBox(ctx, recoil - rad * 0.24, -rad * 0.36, rad * 1.04, rad * 0.72, 9, '#414C69', d);
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      roundRectPath(ctx, recoil + rad * 0.42, -rad * 0.4, rad * 0.26, rad * 0.8, 4);
      ctx.fill();
      ctx.stroke();
      drawEnergyCore(ctx, recoil + rad * 0.72, 0, rad * 0.2, accent, '#FFD166', d);

      drawCelOval(ctx, rad * 0.1, -rad * 0.48, rad * 0.24, rad * 0.24, '#9DB2D6', d, 0, true);
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.arc(rad * 0.2, -rad * 0.48, rad * 0.12, 0, Math.PI * 2);
      ctx.fill();
      drawGlowBloom(ctx, rad * 0.2, -rad * 0.48, rad * 0.48, eye, 0.7);
      break;
    }

    case 'cyber_behemoth':
    default: {
      // EXTRAORDINARY CELESTIAL CYBER-MECH BOSS!
      drawCartoonFoot(ctx, stride * 6, -rad * 0.58, rad * 0.36, rad * 0.24, '#2F3F6B', '#22D3EE', d);
      drawCartoonFoot(ctx, -stride * 6, rad * 0.58, rad * 0.36, rad * 0.24, '#2F3F6B', '#22D3EE', d);

      // Sweeping holographic crystal angel-wings!
      [-1, 1].forEach((s) => {
        drawCrystalShard(ctx, -rad * 0.32, s * rad * 0.42, rad * 1.18, rad * 0.22, s * 2.18, '#38BDF8', d);
        drawCrystalShard(ctx, -rad * 0.42, s * rad * 0.32, rad * 0.92, rad * 0.16, s * 2.48, '#FFD166', d);
      });

      // Twin ornate gatling cannons with glowing energy coils
      [-rad * 0.88, rad * 0.88].forEach((cy) => {
        const spin = isAttack ? Math.sin(t * 24) * 1.6 : 0;
        drawCelBox(ctx, -rad * 0.48, cy - rad * 0.28, rad * 0.94, rad * 0.56, 8, '#3C5996', d);
        drawCircuitTrace(ctx, -rad * 0.36, cy, rad * 0.08, cy, rad * 0.24, cy, '#7CE7FF');
        [-rad * 0.14, 0, rad * 0.14].forEach((by) => {
          drawCelBox(ctx, rad * 0.28, cy + by - 2.8 + spin * 0.4, rad * 0.86, 5.6, 2, '#94A6C9', d);
        });
        ctx.fillStyle = '#FFD166';
        ctx.strokeStyle = outline;
        ctx.lineWidth = ow;
        roundRectPath(ctx, rad * 0.86, cy - rad * 0.22, rad * 0.18, rad * 0.44, 3);
        ctx.fill();
        ctx.stroke();
        drawRivet(ctx, -rad * 0.18, cy, 2.2, '#FFE066', outline);
      });

      // Royal armored hull + golden halo arc-reactor!
      drawCelOval(ctx, 0, 0, rad * 0.86, rad * 0.84, '#44629E', d, 0, true, 0.48);
      drawHaloRing(ctx, rad * 0.62, 'rgba(124, 231, 255, 0.55)', d, 4, '#FFD166');
      drawEnergyCore(ctx, -rad * 0.24, 0, rad * 0.26, '#38BDF8', '#FFD166', d);

      // Commanding golden-crested helm
      drawCelOval(ctx, rad * 0.16, 0, rad * 0.54, rad * 0.52, '#6285CC', d, 0, true, 0.5);
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = outline;
      ctx.lineWidth = ow;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(rad * 0.28, 0);
      ctx.lineTo(-rad * 0.1, -rad * 0.62);
      ctx.lineTo(rad * 0.08, 0);
      ctx.lineTo(-rad * 0.1, rad * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawRobotVisor(ctx, rad * 0.42, rad * 0.38, rad * 0.7, eye, d, 'twin');
      drawGlossPill(ctx, -rad * 0.08, -rad * 0.45, rad * 0.24, rad * 0.1, -0.45, 0.62);
      break;
    }
  }
}

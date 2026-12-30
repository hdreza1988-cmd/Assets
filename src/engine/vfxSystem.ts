import { ShotStyle } from '../types/character';
import { EnemyAttackType, EnemyCategory, EnemyDefinition } from '../types/enemy';
import { TelegraphedZone } from './bossSpecials';

export type VfxParticleKind =
  | 'orb'
  | 'spark'
  | 'star'
  | 'ring'
  | 'rune'
  | 'smoke'
  | 'bubble';

export interface VfxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  endR?: number;
  color: string;
  coreColor?: string;
  life: number;
  maxLife: number;
  kind: VfxParticleKind;
  drag: number;
  rot: number;
  spin: number;
  additive?: boolean;
  strokeWidth?: number;
}

export type EnemySpellStyle = 'bullet' | 'laser' | 'missile' | 'acid' | 'fire' | 'magic';

const MAX_VFX_PARTICLES = 520;

export function pushVfxParticle(pool: VfxParticle[], p: VfxParticle) {
  if (pool.length >= MAX_VFX_PARTICLES) {
    pool.shift();
  }
  pool.push(p);
}

export function updateVfxParticles(pool: VfxParticle[], dt: number): VfxParticle[] {
  const dragStep = Math.pow(0.92, dt * 60);
  return pool.filter((pt) => {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    const f = pt.drag === 0.92 ? dragStep : Math.pow(pt.drag, dt * 60);
    pt.vx *= f;
    pt.vy *= f;
    pt.rot += pt.spin * dt;
    pt.life -= dt;
    return pt.life > 0;
  });
}

function drawFourStar(ctx: CanvasRenderingContext2D, r: number, innerFrac = 0.28) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * innerFrac;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
}

export function drawVfxParticles(ctx: CanvasRenderingContext2D, pool: VfxParticle[]) {
  for (const pt of pool) {
    const t = Math.max(0, Math.min(1, 1 - pt.life / pt.maxLife));
    const alpha = Math.max(0, 1 - t * t);
    const curR = pt.endR !== undefined ? pt.r + (pt.endR - pt.r) * t : pt.r * (1 - t * 0.45);
    if (curR <= 0.15) continue;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.additive) {
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.translate(pt.x, pt.y);

    if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(0.7, (pt.strokeWidth ?? 2.6) * (1 - t * 0.72));
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.stroke();

      if (pt.coreColor) {
        ctx.strokeStyle = pt.coreColor;
        ctx.lineWidth = Math.max(0.5, (pt.strokeWidth ?? 2.6) * 0.45 * (1 - t));
        ctx.beginPath();
        ctx.arc(0, 0, curR * 0.88, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (pt.kind === 'spark') {
      const velAng = pt.vx !== 0 || pt.vy !== 0 ? Math.atan2(pt.vy, pt.vx) : pt.rot;
      ctx.rotate(velAng);
      const len = curR * 3.1;
      const wid = curR * 0.65;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.quadraticCurveTo(0, -wid, -len * 0.8, 0);
      ctx.quadraticCurveTo(0, wid, len, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pt.coreColor ?? '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(len * 0.18, 0, len * 0.42, wid * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'star') {
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      drawFourStar(ctx, curR * 1.45, 0.28);
      ctx.fill();
      ctx.fillStyle = pt.coreColor ?? '#FFFFFF';
      drawFourStar(ctx, curR * 0.78, 0.26);
      ctx.fill();
    } else if (pt.kind === 'rune') {
      ctx.rotate(pt.rot);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -curR);
      ctx.lineTo(curR * 0.78, 0);
      ctx.lineTo(0, curR);
      ctx.lineTo(-curR * 0.78, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = pt.coreColor ?? '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.9, curR * 0.25), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'bubble') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.1;
      ctx.fillStyle = `${pt.color}33`;
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(-curR * 0.34, -curR * 0.34, Math.max(0.7, curR * 0.28), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'smoke') {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = alpha * 0.42;
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Soft glowing magic orb with bright inner core
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, curR * 1.65);
      g.addColorStop(0, pt.coreColor ?? '#FFFFFF');
      g.addColorStop(0.42, pt.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, curR * 1.65, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// =========================================================================
// PLAYER SHOT & SPELL VFX
// =========================================================================

export function spawnPlayerMuzzleVfx(
  pool: VfxParticle[],
  x: number,
  y: number,
  angle: number,
  style: ShotStyle,
  color: string
) {
  // Crisp expanding muzzle flash ring
  pushVfxParticle(pool, {
    x,
    y,
    vx: Math.cos(angle) * 28,
    vy: Math.sin(angle) * 28,
    r: 5,
    endR: style === 'piercing_beam' || style === 'crescent_slash' ? 26 : 19,
    color,
    coreColor: '#FFFFFF',
    life: 0.22,
    maxLife: 0.22,
    kind: 'ring',
    drag: 0.9,
    rot: 0,
    spin: 0,
    additive: true,
    strokeWidth: 2.5,
  });

  // Bright center flare star
  pushVfxParticle(pool, {
    x,
    y,
    vx: 0,
    vy: 0,
    r: style === 'star_nova' || style === 'piercing_beam' ? 11 : 8,
    endR: 1,
    color,
    coreColor: '#FFFFFF',
    life: 0.16,
    maxLife: 0.16,
    kind: 'star',
    drag: 0.9,
    rot: angle,
    spin: 7,
    additive: true,
  });

  const sparkCount = style === 'triple_fan' || style === 'flame_wave' ? 8 : 5;
  for (let i = 0; i < sparkCount; i++) {
    const spread = style === 'triple_fan' ? 0.85 : 0.65;
    const a = angle + (Math.random() - 0.5) * spread;
    const spd = 85 + Math.random() * 145;
    const kind: VfxParticleKind =
      style === 'bubble_orb'
        ? 'bubble'
        : style === 'star_nova' || style === 'homing_spark'
          ? i % 2 === 0
            ? 'star'
            : 'spark'
          : style === 'crescent_slash'
            ? i % 2 === 0
              ? 'rune'
              : 'spark'
            : 'spark';
    pushVfxParticle(pool, {
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: style === 'bubble_orb' ? 3.4 + Math.random() * 2.5 : 2.8 + Math.random() * 2.2,
      color: style === 'flame_wave' && i % 2 === 0 ? '#FFE066' : color,
      coreColor: '#FFFFFF',
      life: 0.22 + Math.random() * 0.12,
      maxLife: 0.34,
      kind,
      drag: 0.88,
      rot: a,
      spin: (Math.random() - 0.5) * 9,
      additive: kind !== 'bubble',
    });
  }
}

export function spawnPlayerTrailVfx(
  pool: VfxParticle[],
  x: number,
  y: number,
  vx: number,
  vy: number,
  style: ShotStyle,
  color: string
) {
  const jitter = () => (Math.random() - 0.5) * 28;
  if (style === 'flame_wave') {
    pushVfxParticle(pool, {
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      vx: -vx * 0.14 + jitter(),
      vy: -vy * 0.14 + jitter(),
      r: 4.2 + Math.random() * 2.2,
      color: Math.random() > 0.45 ? color : '#FFD166',
      coreColor: '#FFF7CC',
      life: 0.28,
      maxLife: 0.28,
      kind: 'orb',
      drag: 0.9,
      rot: 0,
      spin: 0,
      additive: true,
    });
    if (Math.random() < 0.45) {
      pushVfxParticle(pool, {
        x,
        y,
        vx: -vx * 0.08 + jitter(),
        vy: -vy * 0.08 - 18,
        r: 4.5,
        endR: 9.5,
        color: '#4B5563',
        life: 0.32,
        maxLife: 0.32,
        kind: 'smoke',
        drag: 0.93,
        rot: 0,
        spin: 0,
      });
    }
  } else if (style === 'bubble_orb') {
    pushVfxParticle(pool, {
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: -vx * 0.1 + jitter(),
      vy: -vy * 0.1 - 12 + jitter(),
      r: 2.2 + Math.random() * 2.4,
      endR: 4.8,
      color,
      life: 0.34,
      maxLife: 0.34,
      kind: 'bubble',
      drag: 0.94,
      rot: 0,
      spin: 0,
    });
  } else if (style === 'star_nova' || style === 'shuriken_spin' || style === 'homing_spark') {
    pushVfxParticle(pool, {
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      vx: -vx * 0.12 + jitter() * 0.6,
      vy: -vy * 0.12 + jitter() * 0.6,
      r: 3.6 + Math.random() * 1.8,
      color,
      coreColor: '#FFFFFF',
      life: 0.24,
      maxLife: 0.24,
      kind: style === 'homing_spark' && Math.random() > 0.5 ? 'rune' : 'star',
      drag: 0.91,
      rot: Math.random() * Math.PI,
      spin: 7,
      additive: true,
    });
  } else if (style === 'piercing_beam') {
    pushVfxParticle(pool, {
      x,
      y,
      vx: -vx * 0.08 + jitter() * 0.5,
      vy: -vy * 0.08 + jitter() * 0.5,
      r: 2.8,
      color,
      coreColor: '#FFFFFF',
      life: 0.18,
      maxLife: 0.18,
      kind: 'spark',
      drag: 0.9,
      rot: Math.atan2(vy, vx),
      spin: 0,
      additive: true,
    });
  } else if (style === 'crescent_slash') {
    pushVfxParticle(pool, {
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 14,
      vx: -vx * 0.1 + jitter(),
      vy: -vy * 0.1 + jitter(),
      r: 4.0,
      color,
      coreColor: '#FFFFFF',
      life: 0.22,
      maxLife: 0.22,
      kind: Math.random() > 0.5 ? 'star' : 'orb',
      drag: 0.91,
      rot: Math.random() * Math.PI,
      spin: 5,
      additive: true,
    });
  } else {
    pushVfxParticle(pool, {
      x,
      y,
      vx: -vx * 0.12 + jitter() * 0.4,
      vy: -vy * 0.12 + jitter() * 0.4,
      r: 3.1,
      color,
      coreColor: '#FFFFFF',
      life: 0.19,
      maxLife: 0.19,
      kind: 'orb',
      drag: 0.9,
      rot: 0,
      spin: 0,
      additive: true,
    });
  }
}

export function spawnImpactVfx(
  pool: VfxParticle[],
  x: number,
  y: number,
  color: string,
  accentColor: string,
  isKill = false,
  isMagic = false
) {
  // Primary shockwave ring
  pushVfxParticle(pool, {
    x,
    y,
    vx: 0,
    vy: 0,
    r: 6,
    endR: isKill ? 48 : 28,
    color,
    coreColor: '#FFFFFF',
    life: isKill ? 0.34 : 0.22,
    maxLife: isKill ? 0.34 : 0.22,
    kind: 'ring',
    drag: 1,
    rot: 0,
    spin: 0,
    additive: true,
    strokeWidth: isKill ? 3.6 : 2.6,
  });

  if (isKill) {
    // Secondary golden/rune shockwave on kill
    pushVfxParticle(pool, {
      x,
      y,
      vx: 0,
      vy: 0,
      r: 10,
      endR: 64,
      color: accentColor,
      life: 0.42,
      maxLife: 0.42,
      kind: 'ring',
      drag: 1,
      rot: 0,
      spin: 0,
      additive: true,
      strokeWidth: 2.2,
    });
  }

  // Center impact flash star
  pushVfxParticle(pool, {
    x,
    y,
    vx: 0,
    vy: 0,
    r: isKill ? 18 : 11,
    endR: 2,
    color,
    coreColor: '#FFFFFF',
    life: 0.2,
    maxLife: 0.2,
    kind: 'star',
    drag: 1,
    rot: Math.random() * Math.PI,
    spin: 8,
    additive: true,
  });

  const count = isKill ? 18 : 8;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const spd = (isKill ? 90 : 65) + Math.random() * (isKill ? 190 : 120);
    const kind: VfxParticleKind =
      isMagic && i % 3 === 0
        ? 'rune'
        : i % 2 === 0
          ? 'spark'
          : 'star';
    pushVfxParticle(pool, {
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: (isKill ? 3.6 : 2.6) + Math.random() * 2.2,
      color: i % 2 === 0 ? color : accentColor,
      coreColor: '#FFFFFF',
      life: (isKill ? 0.46 : 0.28) + Math.random() * 0.14,
      maxLife: isKill ? 0.6 : 0.42,
      kind,
      drag: 0.89,
      rot: a,
      spin: (Math.random() - 0.5) * 10,
      additive: true,
    });
  }
}

// =========================================================================
// ENEMY & BOSS SPELL VFX
// =========================================================================

export function resolveEnemyProjectileStyle(
  category: EnemyCategory,
  attackType: EnemyAttackType
): EnemySpellStyle {
  if (
    attackType.includes('flame') ||
    attackType.includes('fire') ||
    attackType.includes('meteor') ||
    attackType.includes('blast') ||
    attackType.includes('dynamite')
  ) {
    return 'fire';
  }
  if (
    attackType.includes('acid') ||
    attackType.includes('poison') ||
    attackType.includes('toxic') ||
    attackType.includes('spore') ||
    attackType.includes('ooze') ||
    attackType.includes('miasma') ||
    attackType.includes('vomit')
  ) {
    return 'acid';
  }
  if (
    attackType.includes('laser') ||
    attackType.includes('railgun') ||
    attackType.includes('plasma') ||
    attackType.includes('lightning') ||
    attackType.includes('deathray')
  ) {
    return 'laser';
  }
  if (
    attackType.includes('missile') ||
    attackType.includes('mortar') ||
    attackType.includes('rocket')
  ) {
    return 'missile';
  }
  if (category === 'ancient_mystic' || category === 'shadow_syndicate') {
    return 'magic';
  }
  return 'bullet';
}

export function spawnEnemyCastVfx(
  pool: VfxParticle[],
  x: number,
  y: number,
  angle: number,
  enemy: EnemyDefinition,
  spellStyle: EnemySpellStyle,
  isMelee: boolean
) {
  const col = enemy.energyColor;
  const accent = enemy.accentColor;

  if (isMelee) {
    // Sweeping melee cleave shockwave & sparks
    pushVfxParticle(pool, {
      x: x + Math.cos(angle) * (enemy.size * 0.8),
      y: y + Math.sin(angle) * (enemy.size * 0.8),
      vx: Math.cos(angle) * 40,
      vy: Math.sin(angle) * 40,
      r: 8,
      endR: enemy.size * 1.45,
      color: col,
      coreColor: '#FFFFFF',
      life: 0.24,
      maxLife: 0.24,
      kind: 'ring',
      drag: 0.92,
      rot: 0,
      spin: 0,
      additive: true,
      strokeWidth: 2.8,
    });
    for (let i = 0; i < 6; i++) {
      const a = angle + (Math.random() - 0.5) * 1.2;
      const spd = 70 + Math.random() * 110;
      pushVfxParticle(pool, {
        x: x + Math.cos(angle) * enemy.size,
        y: y + Math.sin(angle) * enemy.size,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.8,
        color: i % 2 === 0 ? col : accent,
        coreColor: '#FFFFFF',
        life: 0.24,
        maxLife: 0.24,
        kind: 'spark',
        drag: 0.88,
        rot: a,
        spin: 0,
        additive: true,
      });
    }
    return;
  }

  // Ranged spell launch sigil ring + burst
  const launchKind: VfxParticleKind =
    spellStyle === 'magic' ? 'rune' : spellStyle === 'acid' ? 'bubble' : 'star';
  pushVfxParticle(pool, {
    x,
    y,
    vx: 0,
    vy: 0,
    r: 6,
    endR: 22,
    color: col,
    coreColor: '#FFFFFF',
    life: 0.24,
    maxLife: 0.24,
    kind: 'ring',
    drag: 1,
    rot: 0,
    spin: 0,
    additive: true,
    strokeWidth: 2.2,
  });

  for (let i = 0; i < 5; i++) {
    const a = angle + (Math.random() - 0.5) * 0.9;
    const spd = 55 + Math.random() * 95;
    pushVfxParticle(pool, {
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: 3.2 + Math.random() * 1.6,
      color: i % 2 === 0 ? col : accent,
      coreColor: '#FFFFFF',
      life: 0.28,
      maxLife: 0.28,
      kind: i === 0 ? launchKind : 'spark',
      drag: 0.9,
      rot: a,
      spin: 6,
      additive: spellStyle !== 'acid',
    });
  }
}

export function spawnEnemyProjTrailVfx(
  pool: VfxParticle[],
  x: number,
  y: number,
  vx: number,
  vy: number,
  color: string,
  style: EnemySpellStyle
) {
  const jitter = () => (Math.random() - 0.5) * 24;
  if (style === 'fire') {
    pushVfxParticle(pool, {
      x,
      y,
      vx: -vx * 0.14 + jitter(),
      vy: -vy * 0.14 + jitter(),
      r: 4.0,
      color,
      coreColor: '#FFF3B0',
      life: 0.26,
      maxLife: 0.26,
      kind: 'orb',
      drag: 0.9,
      rot: 0,
      spin: 0,
      additive: true,
    });
  } else if (style === 'acid') {
    pushVfxParticle(pool, {
      x,
      y,
      vx: -vx * 0.1 + jitter(),
      vy: -vy * 0.1 + jitter(),
      r: 2.5 + Math.random() * 1.8,
      endR: 4.6,
      color,
      life: 0.3,
      maxLife: 0.3,
      kind: 'bubble',
      drag: 0.93,
      rot: 0,
      spin: 0,
    });
  } else if (style === 'magic') {
    pushVfxParticle(pool, {
      x,
      y,
      vx: -vx * 0.12 + jitter(),
      vy: -vy * 0.12 + jitter(),
      r: 3.4,
      color,
      coreColor: '#FFFFFF',
      life: 0.25,
      maxLife: 0.25,
      kind: Math.random() > 0.45 ? 'star' : 'rune',
      drag: 0.91,
      rot: Math.random() * Math.PI,
      spin: 7,
      additive: true,
    });
  } else if (style === 'missile') {
    pushVfxParticle(pool, {
      x,
      y,
      vx: -vx * 0.18 + jitter(),
      vy: -vy * 0.18 + jitter(),
      r: 3.5,
      endR: 8.5,
      color: '#94A3B8',
      life: 0.32,
      maxLife: 0.32,
      kind: 'smoke',
      drag: 0.92,
      rot: 0,
      spin: 0,
    });
    pushVfxParticle(pool, {
      x,
      y,
      vx: -vx * 0.25,
      vy: -vy * 0.25,
      r: 2.8,
      color: '#FF9F1C',
      coreColor: '#FFFFFF',
      life: 0.16,
      maxLife: 0.16,
      kind: 'orb',
      drag: 0.9,
      rot: 0,
      spin: 0,
      additive: true,
    });
  } else {
    pushVfxParticle(pool, {
      x,
      y,
      vx: -vx * 0.1 + jitter() * 0.4,
      vy: -vy * 0.1 + jitter() * 0.4,
      r: 2.6,
      color,
      coreColor: '#FFFFFF',
      life: 0.18,
      maxLife: 0.18,
      kind: style === 'laser' ? 'spark' : 'orb',
      drag: 0.9,
      rot: Math.atan2(vy, vx),
      spin: 0,
      additive: true,
    });
  }
}

export function spawnBossChannelingVfx(
  pool: VfxParticle[],
  bossX: number,
  bossY: number,
  zone: TelegraphedZone
) {
  // Subtle inward-pulling mana motes around boss while charging heavy special
  if (Math.random() < 0.38) {
    const a = Math.random() * Math.PI * 2;
    const dist = 48 + Math.random() * 44;
    const sx = bossX + Math.cos(a) * dist;
    const sy = bossY + Math.sin(a) * dist;
    pushVfxParticle(pool, {
      x: sx,
      y: sy,
      vx: -Math.cos(a) * 95,
      vy: -Math.sin(a) * 95,
      r: 3.2,
      color: Math.random() > 0.5 ? zone.blastColor : zone.warningColor,
      coreColor: '#FFFFFF',
      life: 0.36,
      maxLife: 0.36,
      kind: Math.random() > 0.5 ? 'star' : 'orb',
      drag: 0.96,
      rot: a,
      spin: 5,
      additive: true,
    });
  }

  // Rising warning embers/runes inside telegraphed circles right before detonation
  if ((zone.shape === 'circle' || zone.shape === 'ring') && Math.random() < 0.35) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.random() * zone.radius * 0.88;
    pushVfxParticle(pool, {
      x: zone.x + Math.cos(a) * rr,
      y: zone.y + Math.sin(a) * rr,
      vx: (Math.random() - 0.5) * 18,
      vy: -28 - Math.random() * 34,
      r: 3.4,
      color: zone.warningColor,
      coreColor: '#FFFFFF',
      life: 0.34,
      maxLife: 0.34,
      kind: 'rune',
      drag: 0.95,
      rot: Math.random() * Math.PI,
      spin: 4,
      additive: true,
    });
  }
}

export function spawnBossImpactVfx(pool: VfxParticle[], zone: TelegraphedZone) {
  // Dramatic center shockwaves for circular/ring impacts
  if (zone.shape === 'circle' || zone.shape === 'ring') {
    pushVfxParticle(pool, {
      x: zone.x,
      y: zone.y,
      vx: 0,
      vy: 0,
      r: zone.radius * 0.25,
      endR: zone.radius * 1.32,
      color: zone.blastColor,
      coreColor: '#FFFFFF',
      life: 0.42,
      maxLife: 0.42,
      kind: 'ring',
      drag: 1,
      rot: 0,
      spin: 0,
      additive: true,
      strokeWidth: 4.5,
    });
  }

  const count = zone.shape === 'beam' ? 18 : 22;
  for (let i = 0; i < count; i++) {
    let px = zone.x;
    let py = zone.y;
    let outAngle = Math.random() * Math.PI * 2;

    if (zone.shape === 'beam') {
      const along = Math.random() * zone.length;
      const lat = (Math.random() - 0.5) * zone.halfWidth * 1.5;
      px = zone.x + Math.cos(zone.angle) * along - Math.sin(zone.angle) * lat;
      py = zone.y + Math.sin(zone.angle) * along + Math.cos(zone.angle) * lat;
      outAngle = zone.angle + (Math.random() - 0.5) * 1.1;
    } else if (zone.shape === 'cone') {
      const rr = Math.random() * zone.radius;
      const aa = zone.angle + (Math.random() - 0.5) * 2 * zone.halfAngle;
      px = zone.x + Math.cos(aa) * rr;
      py = zone.y + Math.sin(aa) * rr;
      outAngle = aa;
    } else {
      const rr = Math.random() * zone.radius;
      outAngle = Math.random() * Math.PI * 2;
      px = zone.x + Math.cos(outAngle) * rr;
      py = zone.y + Math.sin(outAngle) * rr;
    }

    const spd = 85 + Math.random() * 195;
    const kind: VfxParticleKind =
      i % 4 === 0 ? 'star' : i % 4 === 1 ? 'rune' : i % 4 === 2 ? 'spark' : 'orb';
    pushVfxParticle(pool, {
      x: px,
      y: py,
      vx: Math.cos(outAngle) * spd,
      vy: Math.sin(outAngle) * spd,
      r: 3.6 + Math.random() * 3.8,
      color: i % 2 === 0 ? zone.blastColor : zone.warningColor,
      coreColor: '#FFFFFF',
      life: 0.42 + Math.random() * 0.24,
      maxLife: 0.66,
      kind,
      drag: 0.9,
      rot: outAngle,
      spin: (Math.random() - 0.5) * 9,
      additive: true,
    });
  }
}

// =========================================================================
// STYLED ENEMY PROJECTILE & SPELL RENDERER
// =========================================================================

export function drawStyledEnemyProjectile(
  ctx: CanvasRenderingContext2D,
  ep: { x: number; y: number; vx: number; vy: number; color: string; radius: number; style: EnemySpellStyle },
  nowSec: number
) {
  const ang = Math.atan2(ep.vy, ep.vx);
  const r = ep.radius;
  ctx.save();
  ctx.translate(ep.x, ep.y);

  // Soft outer radial aura
  const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.7);
  halo.addColorStop(0, '#FFFFFFCC');
  halo.addColorStop(0.38, `${ep.color}BB`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.7, 0, Math.PI * 2);
  ctx.fill();

  if (ep.style === 'magic') {
    // Rotating arcane spell orb with twinkling 4-point star core
    ctx.rotate(nowSec * 6.5);
    ctx.strokeStyle = ep.color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = ep.color;
    drawFourStar(ctx, r * 1.65, 0.34);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else if (ep.style === 'fire') {
    // Blazing directional comet fireball
    ctx.rotate(ang);
    ctx.fillStyle = ep.color;
    ctx.strokeStyle = '#1E2233';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(r * 1.5, 0);
    ctx.quadraticCurveTo(0, -r * 1.2, -r * 2.1, 0);
    ctx.quadraticCurveTo(0, r * 1.2, r * 1.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF5B8';
    ctx.beginPath();
    ctx.ellipse(r * 0.25, 0, r * 0.72, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (ep.style === 'acid') {
    // Bubbling alchemical poison orb
    ctx.fillStyle = ep.color;
    ctx.strokeStyle = '#1E2233';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.35, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else if (ep.style === 'laser') {
    // Sleek plasma lance bolt
    ctx.rotate(ang);
    ctx.fillStyle = ep.color;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(-r * 2.2, -r * 0.62, r * 4.4, r * 1.24, r * 0.6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-r * 1.5, -r * 0.28, r * 3.0, r * 0.56, r * 0.28);
    ctx.fill();
  } else if (ep.style === 'missile') {
    // Rocket dart with glowing thruster head
    ctx.rotate(ang);
    ctx.fillStyle = ep.color;
    ctx.strokeStyle = '#1E2233';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(r * 1.9, 0);
    ctx.lineTo(-r * 1.2, -r * 0.95);
    ctx.lineTo(-r * 0.7, 0);
    ctx.lineTo(-r * 1.2, r * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Crisp glowing energy bolt
    ctx.rotate(ang);
    ctx.fillStyle = ep.color;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.35, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(r * 0.25, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

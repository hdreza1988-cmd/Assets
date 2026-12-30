import { DragonBossDefinition, DragonClan } from '../types/dragon';
import { EnemyDefinition } from '../types/enemy';

export type BossSpecialKind =
  | 'meteor_rain'
  | 'breath_beam'
  | 'element_cone'
  | 'shock_ring'
  | 'cross_nova';

export interface BossSpecialMeta {
  kind: BossSpecialKind;
  nameFa: string;
  labelFa: string;
  descFa: string;
  warningTime: number; // seconds of clear telegraph warning before impact
  impactTime: number; // seconds of active blast visual
  cooldown: number; // seconds between heavy specials
  damageMultiplier: number; // multiplier on base damage
  warningColor: string;
  blastColor: string;
}

export interface TelegraphedZone {
  id: number;
  bossId: number;
  bossNameFa: string;
  kind: BossSpecialKind;
  shape: 'circle' | 'beam' | 'cone' | 'ring';
  x: number;
  y: number;
  angle: number;
  length: number;
  halfWidth: number;
  radius: number;
  innerRadius?: number;
  halfAngle: number;
  warningTime: number;
  impactTime: number;
  elapsed: number; // counts from 0 up to warningTime + impactTime
  phase: 'warning' | 'impact';
  hasHitPlayer: boolean;
  damage: number;
  warningColor: string;
  blastColor: string;
  labelFa: string;
}

const CLAN_SPECIAL_POOLS: Record<DragonClan, { kind: BossSpecialKind; nameFa: string; descFa: string; warningColor: string }[]> = {
  fire_solar: [
    {
      kind: 'breath_beam',
      nameFa: 'شعاع خورشیدی سنگین',
      descFa: 'مسیر خطی آتشین با اخطار قرمز قفل می‌شود و سپس پرتو مذاب تمام مسیر را می‌سوزاند.',
      warningColor: '#FF3B30',
    },
    {
      kind: 'meteor_rain',
      nameFa: 'باران شهاب‌های اخگری',
      descFa: 'چند دایره هشدار روی زمین ظاهر می‌شود و پس از پر شدن نوار اخطار، شهاب‌سنگ‌ها فرود می‌آیند.',
      warningColor: '#FF5E1A',
    },
    {
      kind: 'element_cone',
      nameFa: 'دمش مخروطی آتشفشان',
      descFa: 'محدوده مخروطی گسترده‌ای روبه‌روی اژدها با خطوط اخطار مشخص شده و شعله‌ور می‌گردد.',
      warningColor: '#FF4500',
    },
  ],
  frost_crystal: [
    {
      kind: 'element_cone',
      nameFa: 'طوفان یخبندان گسترده',
      descFa: 'یک محدوده مخروطی منجمد پیش روی باس علامت‌گذاری می‌شود و سپس موج یخ می‌کوبد.',
      warningColor: '#00C2FF',
    },
    {
      kind: 'shock_ring',
      nameFa: 'حلقه انفجار کریستالی',
      descFa: 'هاله دایره‌ای بزرگ دور باس هشدار می‌دهد و سپس موج برفی سنگینی آزاد می‌شود.',
      warningColor: '#38BDF8',
    },
    {
      kind: 'meteor_rain',
      nameFa: 'سقوط بلورهای نیزه‌ای',
      descFa: 'مناطق هدف‌گیری یخی روی زمین ظاهر شده و پس از اتمام اخطار، کریستال‌های عظیم فرود می‌آیند.',
      warningColor: '#0EA5E9',
    },
  ],
  nature_storm: [
    {
      kind: 'shock_ring',
      nameFa: 'شوک موج طوفانی',
      descFa: 'محدوده دایره‌ای پیرامون باس با هشدار پرشدنی نشان داده می‌شود و با صاعقه منفجر می‌شود.',
      warningColor: '#FACC15',
    },
    {
      kind: 'meteor_rain',
      nameFa: 'آذرخش‌های آسمانی',
      descFa: 'چند نقطه هدف‌گیری صاعقه با اخطار پالس‌دار روشن شده و سپس ضربه سنگین وارد می‌کند.',
      warningColor: '#A3E635',
    },
    {
      kind: 'cross_nova',
      nameFa: 'تقاطع رعد و باد',
      descFa: 'چهار خط اخطار صلیبی از قلب اژدها کشیده می‌شود و هم‌زمان موج رعد شلیک می‌گردد.',
      warningColor: '#22C55E',
    },
  ],
  cyber_mecha: [
    {
      kind: 'breath_beam',
      nameFa: 'لیزر مداری هایپرپلاسما',
      descFa: 'یک کریدور هدف‌گیری لیزری قرمز روی زمین قفل می‌شود و پرتو فوق‌سنگین شلیک می‌کند.',
      warningColor: '#FF2E63',
    },
    {
      kind: 'cross_nova',
      nameFa: 'شبکه پرتوهای چرخان',
      descFa: 'چهار خط لیزر هشداردهنده از باس خارج می‌شود و همزمان شلیک پلاسمایی رخ می‌دهد.',
      warningColor: '#F43F5E',
    },
    {
      kind: 'meteor_rain',
      nameFa: 'بمباران راکتی هدفمند',
      descFa: 'نقاط فرود موشک‌های سنگین با دایره اخطار و ضربدر هدف مشخص شده و منفجر می‌شوند.',
      warningColor: '#FB7185',
    },
  ],
  cosmic_mythic: [
    {
      kind: 'cross_nova',
      nameFa: 'ستاره مرگ کیهانی',
      descFa: 'شش پرتو کهکشانی با خطوط هشدار شفاف اطراف باس شکل می‌گیرد و هم‌زمان منفجر می‌شود.',
      warningColor: '#E879F9',
    },
    {
      kind: 'meteor_rain',
      nameFa: 'سقوط اجرام کهکشانی',
      descFa: 'دایره‌های پورتال هشدار روی زمین باز می‌شوند و پس از شمارش معکوس شهاب‌ها برخورد می‌کنند.',
      warningColor: '#C084FC',
    },
    {
      kind: 'breath_beam',
      nameFa: 'پرتو شکاف بُعد صفر',
      descFa: 'شکافی مستقیم با اخطار درخشان به سمت کاراکتر باز شده و موج سنگین کیهانی می‌گذرد.',
      warningColor: '#F0ABFC',
    },
  ],
};

const SPECIAL_KIND_LABELS: Record<BossSpecialKind, string> = {
  meteor_rain: 'منطقه‌ای (دایره‌ای)',
  breath_beam: 'پرتو خطی مستقیم',
  element_cone: 'مخروطی گسترده',
  shock_ring: 'حلقه انفجار محیطی',
  cross_nova: 'صلیبی / ستاره‌ای',
};

export function isBossEnemy(enemy: EnemyDefinition): boolean {
  return enemy.archetype === 'boss' || ('dragonSpec' in enemy && Boolean((enemy as DragonBossDefinition).dragonSpec));
}

export function getBossSpecialMeta(enemy: EnemyDefinition): BossSpecialMeta {
  if ('dragonSpec' in enemy && (enemy as DragonBossDefinition).clan) {
    const dragon = enemy as DragonBossDefinition;
    const pool = CLAN_SPECIAL_POOLS[dragon.clan];
    const picked = pool[(dragon.index - 1) % pool.length];
    return {
      kind: picked.kind,
      nameFa: picked.nameFa,
      labelFa: SPECIAL_KIND_LABELS[picked.kind],
      descFa: picked.descFa,
      warningTime: picked.kind === 'meteor_rain' ? 1.4 : picked.kind === 'cross_nova' ? 1.35 : 1.25,
      impactTime: 0.44,
      cooldown: 5.4,
      damageMultiplier: 1.75,
      warningColor: picked.warningColor,
      blastColor: dragon.energyColor,
    };
  }

  // Fallback for regular category bosses
  const byCat: Record<EnemyDefinition['category'], { kind: BossSpecialKind; nameFa: string; descFa: string; warningColor: string }> = {
    cyber_mech: {
      kind: 'breath_beam',
      nameFa: 'پرتو سنگین محاصره',
      descFa: 'مسیر لیزر با اخطار قرمز قفل می‌شود و سپس شلیک مرگبار انجام می‌گیرد.',
      warningColor: '#FF2E63',
    },
    alien_swarm: {
      kind: 'shock_ring',
      nameFa: 'موج انفجار اسیدی',
      descFa: 'محدوده دایره‌ای خطر دور باس هشدار می‌دهد و سپس موج اسید پخش می‌شود.',
      warningColor: '#A3E635',
    },
    ancient_mystic: {
      kind: 'meteor_rain',
      nameFa: 'باران طلسم‌های کهن',
      descFa: 'چند دایره جادویی هشدار روی زمین باز می‌شود و پس از پر شدن منفجر می‌گردد.',
      warningColor: '#F59E0B',
    },
    plague_mutant: {
      kind: 'shock_ring',
      nameFa: 'فوران موج سمی',
      descFa: 'حلقه هشدار بزرگ اطراف باس پر شده و انفجار سمی سنگینی ایجاد می‌کند.',
      warningColor: '#84CC16',
    },
    shadow_syndicate: {
      kind: 'cross_nova',
      nameFa: 'شکاف صلیبی خلأ',
      descFa: 'چهار پرتو هشدار از مرکز باس شکل می‌گیرد و همزمان تخلیه انرژی رخ می‌دهد.',
      warningColor: '#C084FC',
    },
  };

  const picked = byCat[enemy.category];
  return {
    kind: picked.kind,
    nameFa: picked.nameFa,
    labelFa: SPECIAL_KIND_LABELS[picked.kind],
    descFa: picked.descFa,
    warningTime: 1.3,
    impactTime: 0.42,
    cooldown: 5.8,
    damageMultiplier: 1.65,
    warningColor: picked.warningColor,
    blastColor: enemy.energyColor,
  };
}

let nextZoneId = 1;

/** Builds exact telegraphed warning zones for a boss heavy special attack */
export function buildTelegraphedZones(
  bossId: number,
  bossDef: EnemyDefinition,
  bossX: number,
  bossY: number,
  targetX: number,
  targetY: number,
  arenaW: number,
  arenaH: number
): { meta: BossSpecialMeta; zones: TelegraphedZone[] } {
  const meta = getBossSpecialMeta(bossDef);
  const angle = Math.atan2(targetY - bossY, targetX - bossX);
  const heavyDmg = Math.max(24, Math.round(bossDef.damage * meta.damageMultiplier));
  const zones: TelegraphedZone[] = [];

  const base = {
    bossId,
    bossNameFa: bossDef.nameFa,
    kind: meta.kind,
    warningTime: meta.warningTime,
    impactTime: meta.impactTime,
    elapsed: 0,
    phase: 'warning' as const,
    hasHitPlayer: false,
    damage: heavyDmg,
    warningColor: meta.warningColor,
    blastColor: meta.blastColor,
    labelFa: meta.nameFa,
  };

  if (meta.kind === 'meteor_rain') {
    const count = bossDef.size >= 36 ? 4 : 3;
    // Zone 1 directly on player's position at cast time
    zones.push({
      ...base,
      id: nextZoneId++,
      shape: 'circle',
      x: Math.max(68, Math.min(arenaW - 68, targetX)),
      y: Math.max(68, Math.min(arenaH - 68, targetY)),
      angle: 0,
      length: 0,
      halfWidth: 0,
      radius: 56,
      halfAngle: 0,
    });
    // Additional scattered circles around player
    for (let i = 1; i < count; i++) {
      const a = angle + (i * Math.PI * 2) / count + 0.35;
      const dist = 95 + ((i * 37) % 60);
      zones.push({
        ...base,
        id: nextZoneId++,
        shape: 'circle',
        x: Math.max(68, Math.min(arenaW - 68, targetX + Math.cos(a) * dist)),
        y: Math.max(68, Math.min(arenaH - 68, targetY + Math.sin(a) * dist)),
        angle: 0,
        length: 0,
        halfWidth: 0,
        radius: 48,
        halfAngle: 0,
      });
    }
  } else if (meta.kind === 'breath_beam') {
    zones.push({
      ...base,
      id: nextZoneId++,
      shape: 'beam',
      x: bossX,
      y: bossY,
      angle,
      length: 440,
      halfWidth: 28,
      radius: 0,
      halfAngle: 0,
    });
  } else if (meta.kind === 'element_cone') {
    zones.push({
      ...base,
      id: nextZoneId++,
      shape: 'cone',
      x: bossX,
      y: bossY,
      angle,
      length: 0,
      halfWidth: 0,
      radius: 230,
      halfAngle: 0.48, // ~55 degree total cone
    });
  } else if (meta.kind === 'shock_ring') {
    zones.push({
      ...base,
      id: nextZoneId++,
      shape: 'ring',
      x: bossX,
      y: bossY,
      angle: 0,
      length: 0,
      halfWidth: 0,
      radius: Math.max(138, bossDef.size * 3.8),
      innerRadius: 0,
      halfAngle: 0,
    });
  } else {
    // cross_nova: 6 beams for cosmic_mythic, 4 beams otherwise
    const arms =
      'dragonSpec' in bossDef && (bossDef as DragonBossDefinition).clan === 'cosmic_mythic'
        ? 6
        : 4;
    for (let i = 0; i < arms; i++) {
      const armAngle = angle + (i * Math.PI * 2) / arms;
      zones.push({
        ...base,
        id: nextZoneId++,
        shape: 'beam',
        x: bossX,
        y: bossY,
        angle: armAngle,
        length: 360,
        halfWidth: 19,
        radius: 0,
        halfAngle: 0,
      });
    }
  }

  return { meta, zones };
}

/** Pixel-exact hit test matching the drawn telegraph shape */
export function isPointInTelegraphedZone(
  px: number,
  py: number,
  zone: TelegraphedZone,
  playerRadius = 12
): boolean {
  if (zone.shape === 'circle' || zone.shape === 'ring') {
    return Math.hypot(px - zone.x, py - zone.y) <= zone.radius + playerRadius;
  }

  if (zone.shape === 'cone') {
    const dx = px - zone.x;
    const dy = py - zone.y;
    const dist = Math.hypot(dx, dy);
    if (dist > zone.radius + playerRadius) return false;
    const ang = Math.atan2(dy, dx);
    const diff = Math.abs(Math.atan2(Math.sin(ang - zone.angle), Math.cos(ang - zone.angle)));
    return diff <= zone.halfAngle + 0.04;
  }

  // beam segment distance
  const ex = zone.x + Math.cos(zone.angle) * zone.length;
  const ey = zone.y + Math.sin(zone.angle) * zone.length;
  const segDx = ex - zone.x;
  const segDy = ey - zone.y;
  const segLenSq = segDx * segDx + segDy * segDy || 1;
  const t = Math.max(0, Math.min(1, ((px - zone.x) * segDx + (py - zone.y) * segDy) / segLenSq));
  const closestX = zone.x + t * segDx;
  const closestY = zone.y + t * segDy;
  return Math.hypot(px - closestX, py - closestY) <= zone.halfWidth + playerRadius;
}

/** Renders a telegraphed warning zone or its active heavy elemental impact */
export function drawTelegraphedZone(
  ctx: CanvasRenderingContext2D,
  zone: TelegraphedZone,
  nowSec: number
) {
  const isWarning = zone.phase === 'warning';
  const prog = isWarning
    ? Math.max(0, Math.min(1, zone.elapsed / zone.warningTime))
    : Math.max(0, Math.min(1, (zone.elapsed - zone.warningTime) / zone.impactTime));
  const pulse = 0.5 + 0.5 * Math.sin(nowSec * (isWarning ? 14 + prog * 18 : 24));
  const warnCol = zone.warningColor;
  const blastCol = zone.blastColor;

  ctx.save();

  if (zone.shape === 'circle' || zone.shape === 'ring') {
    const r = zone.radius;
    if (isWarning) {
      // Base danger tint
      ctx.fillStyle = `${warnCol}${Math.round((0.14 + pulse * 0.1) * 255).toString(16).padStart(2, '0')}`;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Expanding inner charge circle (reaches outer edge exactly at impact!)
      ctx.fillStyle = `${warnCol}${Math.round((0.26 + prog * 0.22) * 255).toString(16).padStart(2, '0')}`;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, r * prog, 0, Math.PI * 2);
      ctx.fill();

      // Dashed exact-boundary warning border
      ctx.strokeStyle = prog > 0.72 ? '#FFFFFF' : warnCol;
      ctx.lineWidth = prog > 0.72 ? 2.8 : 2.2;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -nowSec * 36;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Solid radial countdown arc on outer rim
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, r + 4, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
      ctx.stroke();

      // Crosshair / exclamation mark center cue
      ctx.strokeStyle = `${warnCol}CC`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(zone.x - 10, zone.y);
      ctx.lineTo(zone.x + 10, zone.y);
      ctx.moveTo(zone.x, zone.y - 10);
      ctx.lineTo(zone.x, zone.y + 10);
      ctx.stroke();

      ctx.font = 'bold 16px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFDF0';
      ctx.shadowColor = warnCol;
      ctx.shadowBlur = 8;
      ctx.fillText('!', zone.x, zone.y - r * 0.42);
    } else {
      // Heavy blast impact!
      const fade = 1 - prog;
      const g = ctx.createRadialGradient(zone.x, zone.y, r * 0.08, zone.x, zone.y, r * 1.15);
      g.addColorStop(0, `rgba(255, 255, 245, ${0.92 * fade})`);
      g.addColorStop(0.42, `${blastCol}${Math.round(0.85 * fade * 255).toString(16).padStart(2, '0')}`);
      g.addColorStop(0.82, `${warnCol}${Math.round(0.65 * fade * 255).toString(16).padStart(2, '0')}`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, r * (1.02 + prog * 0.16), 0, Math.PI * 2);
      ctx.fill();

      // Shockwave ring
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * fade})`;
      ctx.lineWidth = 5 * fade + 1;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, r * (0.65 + prog * 0.45), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (zone.shape === 'cone') {
    const r = zone.radius;
    const startA = zone.angle - zone.halfAngle;
    const endA = zone.angle + zone.halfAngle;
    if (isWarning) {
      // Outer cone danger zone
      ctx.fillStyle = `${warnCol}${Math.round((0.15 + pulse * 0.09) * 255).toString(16).padStart(2, '0')}`;
      ctx.beginPath();
      ctx.moveTo(zone.x, zone.y);
      ctx.arc(zone.x, zone.y, r, startA, endA);
      ctx.closePath();
      ctx.fill();

      // Filling inner wave showing exact countdown
      ctx.fillStyle = `${warnCol}${Math.round((0.28 + prog * 0.24) * 255).toString(16).padStart(2, '0')}`;
      ctx.beginPath();
      ctx.moveTo(zone.x, zone.y);
      ctx.arc(zone.x, zone.y, r * prog, startA, endA);
      ctx.closePath();
      ctx.fill();

      // Crisp dashed edge
      ctx.strokeStyle = prog > 0.72 ? '#FFFFFF' : warnCol;
      ctx.lineWidth = prog > 0.72 ? 2.8 : 2.1;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -nowSec * 40;
      ctx.beginPath();
      ctx.moveTo(zone.x, zone.y);
      ctx.arc(zone.x, zone.y, r, startA, endA);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      // Exclamation marker at mid cone
      const mx = zone.x + Math.cos(zone.angle) * (r * 0.58);
      const my = zone.y + Math.sin(zone.angle) * (r * 0.58);
      ctx.font = 'bold 18px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFDF0';
      ctx.shadowColor = warnCol;
      ctx.shadowBlur = 8;
      ctx.fillText('!', mx, my);
    } else {
      const fade = 1 - prog;
      const g = ctx.createRadialGradient(zone.x, zone.y, 12, zone.x, zone.y, r * 1.05);
      g.addColorStop(0, `rgba(255,255,245,${0.95 * fade})`);
      g.addColorStop(0.55, `${blastCol}${Math.round(0.85 * fade * 255).toString(16).padStart(2, '0')}`);
      g.addColorStop(1, `${warnCol}${Math.round(0.15 * fade * 255).toString(16).padStart(2, '0')}`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(zone.x, zone.y);
      ctx.arc(zone.x, zone.y, r * (1.0 + prog * 0.06), startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = `rgba(255,255,255,${0.85 * fade})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, r * (0.4 + prog * 0.65), startA, endA);
      ctx.stroke();
    }
  } else {
    // beam corridor
    ctx.translate(zone.x, zone.y);
    ctx.rotate(zone.angle);
    const L = zone.length;
    const hw = zone.halfWidth;

    if (isWarning) {
      // Translucent corridor background
      ctx.fillStyle = `${warnCol}${Math.round((0.16 + pulse * 0.1) * 255).toString(16).padStart(2, '0')}`;
      ctx.fillRect(0, -hw, L, hw * 2);

      // Filling width bar from center outward (reaches full corridor at impact!)
      const fillH = hw * prog;
      ctx.fillStyle = `${warnCol}${Math.round((0.32 + prog * 0.28) * 255).toString(16).padStart(2, '0')}`;
      ctx.fillRect(0, -fillH, L, fillH * 2);

      // Animated directional warning chevrons along beam
      ctx.strokeStyle = `rgba(255,255,255,${0.35 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      const spacing = 46;
      const offset = (nowSec * 90) % spacing;
      for (let cx = offset + 18; cx < L - 16; cx += spacing) {
        ctx.beginPath();
        ctx.moveTo(cx - 10, -hw * 0.52);
        ctx.lineTo(cx, 0);
        ctx.lineTo(cx - 10, hw * 0.52);
        ctx.stroke();
      }

      // Crisp dashed outer boundaries
      ctx.strokeStyle = prog > 0.72 ? '#FFFFFF' : warnCol;
      ctx.lineWidth = prog > 0.72 ? 2.6 : 2.0;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -nowSec * 45;
      ctx.strokeRect(0, -hw, L, hw * 2);
      ctx.setLineDash([]);
    } else {
      const fade = 1 - prog;
      // Outer glowing beam
      ctx.fillStyle = `${warnCol}${Math.round(0.75 * fade * 255).toString(16).padStart(2, '0')}`;
      ctx.fillRect(0, -hw * (1.12 - prog * 0.2), L, hw * 2 * (1.12 - prog * 0.2));

      // Mid elemental core
      ctx.fillStyle = `${blastCol}${Math.round(0.9 * fade * 255).toString(16).padStart(2, '0')}`;
      ctx.fillRect(0, -hw * 0.72 * fade, L, hw * 1.44 * fade);

      // White-hot center streak
      ctx.fillStyle = `rgba(255, 255, 245, ${0.95 * fade})`;
      ctx.fillRect(0, -hw * 0.32 * fade, L, hw * 0.64 * fade);
    }
  }

  ctx.restore();
}

import JSZip from 'jszip';
import { ARENA_MAPS_DATA, MAP_STAGES } from '../data/arenaMaps';
import {
  STAGE_ART_LIST,
  getStageArtKey,
  renderCroppedStageArtCanvas,
} from '../data/stageArtAssets';
import {
  DEFAULT_IMAGE_FORMAT,
  DEFAULT_IMAGE_QUALITY,
  ExportImageFormat,
  canvasToEncodedBlob,
  getFormatExt,
} from './exportFormat';

export const FIXED_STAGE_OUTLINE_SCALE = 0.5;

export type StageNodeStyleId =
  | 'cyber_glass_orb'
  | 'floating_island'
  | 'crystal_shield'
  | 'portal_rune'
  | 'hex_citadel'
  | 'arcade_medal'
  | 'dragon_egg'
  | 'slate_card';

export type StageNodeState = 'unlocked' | 'current' | 'completed' | 'locked';

export type StageLayoutMode = 'slider_3d' | 'winding_path' | 'grid_cards' | 'horizontal_carousel';

export type StagePathStyle = 'neon_dots' | 'energy_beam' | 'stone_bridge';

export type StageAssetKind =
  | 'stage_unlocked'
  | 'stage_current'
  | 'stage_current_ring_anim'
  | 'stage_completed'
  | 'stage_locked'
  | 'stage_boss'
  | 'star_filled'
  | 'star_empty'
  | 'lock_icon'
  | 'path_dot_active'
  | 'path_dot_locked';

export interface StageNodeStyleMeta {
  id: StageNodeStyleId;
  nameFa: string;
  tagFa: string;
  descFa: string;
}

export interface StageThemeConfig {
  currentAccent: string;
  unlockedAccent: string;
  completedAccent: string;
  bossAccent: string;
  lockedAccent: string;
  baseColor: string;
  starColor: string;
  textColor: string;
  showStars: boolean;
  showNumber: boolean;
  showBossBadge: boolean;
  showPath: boolean;
  outlineScale: number;
}

export interface StageDisplaySelection {
  nodeStyle: StageNodeStyleId;
  layoutMode: StageLayoutMode;
  pathStyle: StagePathStyle;
  stageCount: number;
  theme: StageThemeConfig;
}

export const STAGE_NODE_STYLES: StageNodeStyleMeta[] = [
  {
    id: 'cyber_glass_orb',
    nameFa: 'سیاره کریستالی نئون',
    tagFa: 'Cosmic Orb',
    descFa: 'سیاره شیشه‌ای با حلقه‌های مداری کج، قمر در حال گردش و ابر سحابی داخل گوی',
  },
  {
    id: 'floating_island',
    nameFa: 'جزیره معلق آسمانی',
    tagFa: 'Sky Island',
    descFa: 'جزیره فانتزی شناور با ریشه کریستالی، برجک مینیاتوری و کریستال‌های معلق اطراف',
  },
  {
    id: 'crystal_shield',
    nameFa: 'سپر بال‌دار سلطنتی',
    tagFa: 'Winged Crest',
    descFa: 'سپر کریستالی تراش‌خورده با بال‌های شفاف نورانی و انعکاس الماسی فانتزی',
  },
  {
    id: 'portal_rune',
    nameFa: 'پورتال کهکشانی رونی',
    tagFa: 'Star Gate',
    descFa: 'دروازه کهکشانی چرخان با مارپیچ جادویی، کتیبه‌های رونی و تکه‌سنگ‌های شناور',
  },
  {
    id: 'hex_citadel',
    nameFa: 'دژ ستاره‌ای سایبری',
    tagFa: 'Star Citadel',
    descFa: 'شش‌ضلعی دوپوسته با ستون‌های کریستالی گوشه، شبکه هولوگرافیک و چرخش معکوس',
  },
  {
    id: 'arcade_medal',
    nameFa: 'مدال خورشیدی افسانه‌ای',
    tagFa: 'Sunburst',
    descFa: 'مدال سه‌بعدی جواهرنشان با تیغه‌های کریستالی خورشیدی و هاله شفق درخشان',
  },
  {
    id: 'dragon_egg',
    nameFa: 'تخم اژدهای کریستالی',
    tagFa: 'Dragon Relic',
    descFa: 'تخم جادویی اژدها با پولک‌های بلوری، رگه‌های نور تپنده و حلقه شعله معلق',
  },
  {
    id: 'slate_card',
    nameFa: 'لوح منشوری شفق',
    tagFa: 'Aurora Tablet',
    descFa: 'لوح شیشه‌ای جادویی با گوشه‌های الماسی، موج شفق قطبی و صورت‌فلکی درخشان',
  },
];

export const STAGE_COLOR_PALETTES: {
  id: string;
  labelFa: string;
  currentAccent: string;
  unlockedAccent: string;
  completedAccent: string;
  bossAccent: string;
  lockedAccent: string;
  baseColor: string;
  starColor: string;
}[] = [
  {
    id: 'cyber_neon',
    labelFa: 'نئون سایبری',
    currentAccent: '#00F0FF',
    unlockedAccent: '#38BDF8',
    completedAccent: '#10B981',
    bossAccent: '#FF2A85',
    lockedAccent: '#64748B',
    baseColor: '#131A2E',
    starColor: '#FFE600',
  },
  {
    id: 'royal_gold',
    labelFa: 'طلایی فانتزی',
    currentAccent: '#FF9E2C',
    unlockedAccent: '#38BDF8',
    completedAccent: '#22C55E',
    bossAccent: '#EF4444',
    lockedAccent: '#6B7280',
    baseColor: '#1E1B2E',
    starColor: '#FACC15',
  },
  {
    id: 'sakura_dream',
    labelFa: 'ساکورا و یاسی',
    currentAccent: '#F472B6',
    unlockedAccent: '#A78BFA',
    completedAccent: '#34D399',
    bossAccent: '#FB7185',
    lockedAccent: '#71717A',
    baseColor: '#231630',
    starColor: '#FDE047',
  },
  {
    id: 'emerald_forest',
    labelFa: 'جنگل زمردی',
    currentAccent: '#2EE6A6',
    unlockedAccent: '#4ADE80',
    completedAccent: '#FBBF24',
    bossAccent: '#F97316',
    lockedAccent: '#52635D',
    baseColor: '#0E2420',
    starColor: '#FDE047',
  },
  {
    id: 'volcanic_fire',
    labelFa: 'آتشفشان و گدازه',
    currentAccent: '#FF6B35',
    unlockedAccent: '#F59E0B',
    completedAccent: '#FACC15',
    bossAccent: '#FF1F5A',
    lockedAccent: '#57534E',
    baseColor: '#231215',
    starColor: '#FFE066',
  },
  {
    id: 'frost_crystal',
    labelFa: 'یخبندان کریستالی',
    currentAccent: '#7DD3FC',
    unlockedAccent: '#60A5FA',
    completedAccent: '#5EEAD4',
    bossAccent: '#C084FC',
    lockedAccent: '#64748B',
    baseColor: '#0F1E33',
    starColor: '#FEF08A',
  },
];

export const DEFAULT_STAGE_THEME: StageThemeConfig = {
  currentAccent: '#00F0FF',
  unlockedAccent: '#38BDF8',
  completedAccent: '#10B981',
  bossAccent: '#FF2A85',
  lockedAccent: '#64748B',
  baseColor: '#131A2E',
  starColor: '#FFE600',
  textColor: '#F8FAFC',
  showStars: true,
  showNumber: true,
  showBossBadge: true,
  showPath: true,
  outlineScale: FIXED_STAGE_OUTLINE_SCALE,
};

export const DEFAULT_STAGE_SELECTION: StageDisplaySelection = {
  nodeStyle: 'cyber_glass_orb',
  layoutMode: 'slider_3d',
  pathStyle: 'neon_dots',
  stageCount: 15,
  theme: { ...DEFAULT_STAGE_THEME },
};

// ---------------- Color utilities ----------------

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parseHex(a);
  const [r2, g2, b2] = parseHex(b);
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const bl = Math.round(b1 + (b2 - b1) * k);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function lighten(hex: string, t: number): string {
  return mixHex(hex, '#FFFFFF', t);
}

function darken(hex: string, t: number): string {
  return mixHex(hex, '#060A14', t);
}

function toPersianDigits(val: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(val).replace(/\d/g, (d) => digits[Number(d)]);
}

// ---------------- Shape path helpers ----------------

function tracePolygonPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rotationOffset = -Math.PI / 2,
  cornerRadius = 0
) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rotationOffset + (i * Math.PI * 2) / sides;
    pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  ctx.beginPath();
  if (cornerRadius <= 0) {
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    return;
  }
  for (let i = 0; i < sides; i++) {
    const prev = pts[(i - 1 + sides) % sides];
    const curr = pts[i];
    const next = pts[(i + 1) % sides];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const d = Math.min(cornerRadius, l1 * 0.32, l2 * 0.32);
    const p1x = curr.x + (v1x / l1) * d;
    const p1y = curr.y + (v1y / l1) * d;
    const p2x = curr.x + (v2x / l2) * d;
    const p2y = curr.y + (v2y / l2) * d;
    if (i === 0) ctx.moveTo(p1x, p1y);
    else ctx.lineTo(p1x, p1y);
    ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y);
  }
  ctx.closePath();
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const cr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + cr, y);
  ctx.lineTo(x + w - cr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + cr);
  ctx.lineTo(x + w, y + h - cr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
  ctx.lineTo(x + cr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - cr);
  ctx.lineTo(x, y + cr);
  ctx.quadraticCurveTo(x, y, x + cr, y);
  ctx.closePath();
}

function traceShieldPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const topY = cy - r * 0.92;
  const sideY = cy - r * 0.62;
  const waistY = cy + r * 0.12;
  const botY = cy + r * 1.02;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.quadraticCurveTo(cx + r * 0.45, topY + r * 0.08, cx + r * 0.88, sideY);
  ctx.quadraticCurveTo(cx + r * 0.94, waistY, cx + r * 0.56, cy + r * 0.56);
  ctx.quadraticCurveTo(cx + r * 0.28, cy + r * 0.84, cx, botY);
  ctx.quadraticCurveTo(cx - r * 0.28, cy + r * 0.84, cx - r * 0.56, cy + r * 0.56);
  ctx.quadraticCurveTo(cx - r * 0.94, waistY, cx - r * 0.88, sideY);
  ctx.quadraticCurveTo(cx - r * 0.45, topY + r * 0.08, cx, topY);
  ctx.closePath();
}

function traceEggPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.06);
  ctx.bezierCurveTo(
    cx + r * 0.64,
    cy - r * 1.02,
    cx + r * 0.96,
    cy - r * 0.08,
    cx + r * 0.84,
    cy + r * 0.48
  );
  ctx.bezierCurveTo(
    cx + r * 0.72,
    cy + r * 0.96,
    cx + r * 0.34,
    cy + r * 1.02,
    cx,
    cy + r * 1.02
  );
  ctx.bezierCurveTo(
    cx - r * 0.34,
    cy + r * 1.02,
    cx - r * 0.72,
    cy + r * 0.96,
    cx - r * 0.84,
    cy + r * 0.48
  );
  ctx.bezierCurveTo(
    cx - r * 0.96,
    cy - r * 0.08,
    cx - r * 0.64,
    cy - r * 1.02,
    cx,
    cy - r * 1.06
  );
  ctx.closePath();
}

function traceStageShape(
  ctx: CanvasRenderingContext2D,
  style: StageNodeStyleId,
  cx: number,
  cy: number,
  r: number
) {
  if (style === 'hex_citadel') {
    tracePolygonPath(ctx, cx, cy, r, 6, -Math.PI / 6, r * 0.16);
  } else if (style === 'crystal_shield') {
    traceShieldPath(ctx, cx, cy, r);
  } else if (style === 'dragon_egg') {
    traceEggPath(ctx, cx, cy, r);
  } else if (style === 'slate_card') {
    traceRoundedRect(ctx, cx - r * 0.96, cy - r * 0.96, r * 1.92, r * 1.92, r * 0.44);
  } else if (style === 'floating_island') {
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.08, r * 0.96, r * 0.68, 0, 0, Math.PI * 2);
    ctx.closePath();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
  }
}

// ---------------- Fantasy sparkle & ornament helpers ----------------

function drawSparkle4(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  alpha = 0.9
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = r * 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFantasyBackOrnaments(
  ctx: CanvasRenderingContext2D,
  style: StageNodeStyleId,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  secondary: string,
  phase: number,
  isLocked: boolean
) {
  ctx.save();
  if (style === 'crystal_shield') {
    // Sculpted translucent crystal valkyrie side-wings
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(side, 1);
      const flap = isLocked ? 0 : Math.sin(phase * 1.9 + side * 0.2) * 0.04;
      ctx.rotate(flap);

      const wingLayers = [
        { ox: r * 0.72, oy: -r * 0.18, w: r * 0.78, h: r * 0.3, rot: -0.44, a: isLocked ? 0.24 : 0.85 },
        { ox: r * 0.68, oy: r * 0.06, w: r * 0.66, h: r * 0.24, rot: -0.18, a: isLocked ? 0.18 : 0.72 },
        { ox: r * 0.62, oy: r * 0.28, w: r * 0.52, h: r * 0.2, rot: 0.08, a: isLocked ? 0.14 : 0.6 },
      ];
      for (const f of wingLayers) {
        ctx.save();
        ctx.translate(f.ox, f.oy);
        ctx.rotate(f.rot);
        ctx.beginPath();
        ctx.moveTo(0, -f.h * 0.35);
        ctx.quadraticCurveTo(f.w * 0.55, -f.h * 0.9, f.w, -f.h * 0.15);
        ctx.quadraticCurveTo(f.w * 0.6, f.h * 0.65, 0, f.h * 0.48);
        ctx.closePath();
        const wg = ctx.createLinearGradient(0, 0, f.w, 0);
        wg.addColorStop(0, rgba(lighten(accent, 0.4), f.a));
        wg.addColorStop(0.55, rgba(secondary, f.a * 0.82));
        wg.addColorStop(1, rgba('#FFFFFF', f.a * 0.92));
        ctx.fillStyle = wg;
        if (!isLocked) {
          ctx.shadowColor = rgba(accent, 0.55);
          ctx.shadowBlur = r * 0.22;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = Math.max(0.6, r * 0.03);
        ctx.strokeStyle = rgba('#FFFFFF', isLocked ? 0.16 : 0.6);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  } else if (style === 'arcade_medal') {
    // Radiating sunburst crystal spikes behind the medallion
    const rays = 12;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(isLocked ? 0 : phase * 0.22);
    for (let i = 0; i < rays; i++) {
      const a = (i * Math.PI * 2) / rays;
      const longRay = i % 2 === 0;
      const outer = r * (longRay ? 1.38 : 1.18);
      const halfW = r * (longRay ? 0.17 : 0.12);
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62);
      ctx.lineTo(halfW, -r * 0.86);
      ctx.lineTo(0, -outer);
      ctx.lineTo(-halfW, -r * 0.86);
      ctx.closePath();
      const rg = ctx.createLinearGradient(0, -r * 0.62, 0, -outer);
      rg.addColorStop(0, rgba(accent, isLocked ? 0.2 : 0.72));
      rg.addColorStop(0.6, rgba(longRay ? secondary : accent, isLocked ? 0.16 : 0.82));
      rg.addColorStop(1, rgba('#FFFFFF', isLocked ? 0.18 : 0.92));
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (style === 'hex_citadel') {
    // Twin counter-rotating hex frame + corner energy pylons
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(isLocked ? 0 : -phase * 0.35);
    tracePolygonPath(ctx, 0, 0, r * 1.18, 6, 0, r * 0.1);
    ctx.strokeStyle = rgba(isLocked ? '#94A3B8' : secondary, isLocked ? 0.2 : 0.55);
    ctx.lineWidth = Math.max(1, r * 0.055);
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const px = Math.cos(a) * r * 1.24;
      const py = Math.sin(a) * r * 1.24;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.15);
      ctx.lineTo(r * 0.09, 0);
      ctx.lineTo(0, r * 0.15);
      ctx.lineTo(-r * 0.09, 0);
      ctx.closePath();
      ctx.fillStyle = isLocked ? 'rgba(148,163,184,0.35)' : '#FFFFFF';
      if (!isLocked) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = r * 0.24;
      }
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (style === 'cyber_glass_orb') {
    // Back half of tilted dual cosmic orbital rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.34);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.42, r * 0.4, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = rgba(isLocked ? '#94A3B8' : secondary, isLocked ? 0.28 : 0.78);
    ctx.lineWidth = Math.max(1.4, r * 0.085);
    if (!isLocked) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = r * 0.25;
    }
    ctx.stroke();
    ctx.restore();
  } else if (style === 'portal_rune') {
    // Floating stone/crystal shards orbiting the star gate
    const shards = 6;
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < shards; i++) {
      const a = (i * Math.PI * 2) / shards + (isLocked ? 0 : phase * 0.42);
      const dist = r * (1.2 + Math.sin(phase * 1.8 + i) * 0.06);
      const px = Math.cos(a) * dist;
      const py = Math.sin(a) * dist;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.16);
      ctx.lineTo(r * 0.09, -r * 0.02);
      ctx.lineTo(0, r * 0.16);
      ctx.lineTo(-r * 0.08, r * 0.02);
      ctx.closePath();
      const sg = ctx.createLinearGradient(0, -r * 0.16, 0, r * 0.16);
      sg.addColorStop(0, isLocked ? '#64748B' : '#FFFFFF');
      sg.addColorStop(1, isLocked ? '#1E293B' : accent);
      ctx.fillStyle = sg;
      if (!isLocked) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = r * 0.2;
      }
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (style === 'floating_island') {
    // Tapered floating sky-island underside with glowing crystal root & mini floating rocks
    const bob = isLocked ? 0 : Math.sin(phase * 1.8) * r * 0.04;
    ctx.save();
    ctx.translate(0, bob);

    // Side levitating crystal shards
    for (const side of [-1, 1]) {
      const drift = isLocked ? 0 : Math.sin(phase * 2.2 + side) * r * 0.08;
      const sx = cx + side * r * 1.12;
      const sy = cy + r * 0.1 + drift;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(side * 0.28);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.22);
      ctx.lineTo(r * 0.11, 0);
      ctx.lineTo(0, r * 0.26);
      ctx.lineTo(-r * 0.11, 0);
      ctx.closePath();
      ctx.fillStyle = isLocked ? 'rgba(100,116,139,0.5)' : lighten(accent, 0.25);
      if (!isLocked) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = r * 0.22;
      }
      ctx.fill();
      ctx.restore();
    }

    // Main rocky underside cone
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.88, cy + r * 0.06);
    ctx.lineTo(cx - r * 0.62, cy + r * 0.52);
    ctx.lineTo(cx - r * 0.28, cy + r * 0.72);
    ctx.lineTo(cx, cy + r * 1.06);
    ctx.lineTo(cx + r * 0.3, cy + r * 0.68);
    ctx.lineTo(cx + r * 0.64, cy + r * 0.48);
    ctx.lineTo(cx + r * 0.88, cy + r * 0.06);
    ctx.closePath();
    const rockGrad = ctx.createLinearGradient(cx, cy, cx, cy + r * 1.06);
    rockGrad.addColorStop(0, isLocked ? '#475569' : mixHex('#2B364E', accent, 0.25));
    rockGrad.addColorStop(0.55, isLocked ? '#1E293B' : '#1E263B');
    rockGrad.addColorStop(1, isLocked ? '#0F172A' : lighten(accent, 0.28));
    ctx.fillStyle = rockGrad;
    ctx.fill();

    // Glowing crystal core vein under the island
    if (!isLocked) {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.18, cy + r * 0.58);
      ctx.lineTo(cx, cy + r * 1.02);
      ctx.lineTo(cx + r * 0.18, cy + r * 0.58);
      ctx.closePath();
      ctx.fillStyle = lighten(accent, 0.45);
      ctx.shadowColor = accent;
      ctx.shadowBlur = r * 0.35;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Mini glowing castle spire silhouettes rising behind top ridge
    if (!isLocked) {
      ctx.fillStyle = rgba(darken(accent, 0.25), 0.75);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.56, cy - r * 0.54);
      ctx.lineTo(cx - r * 0.46, cy - r * 0.92);
      ctx.lineTo(cx - r * 0.36, cy - r * 0.54);
      ctx.moveTo(cx + r * 0.36, cy - r * 0.54);
      ctx.lineTo(cx + r * 0.46, cy - r * 0.88);
      ctx.lineTo(cx + r * 0.56, cy - r * 0.54);
      ctx.fill();
    }
    ctx.restore();
  } else if (style === 'dragon_egg') {
    // Coiled glowing energy flame ring behind the egg
    ctx.save();
    ctx.translate(cx, cy + r * 0.12);
    ctx.rotate(isLocked ? 0 : Math.sin(phase * 1.4) * 0.08);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(r * 0.65, r * 0.72);
      ctx.quadraticCurveTo(r * 1.24, r * 0.25, r * 1.02, -r * 0.42);
      ctx.quadraticCurveTo(r * 1.32, r * 0.05, r * 0.88, r * 0.78);
      ctx.closePath();
      ctx.fillStyle = rgba(isLocked ? '#64748B' : secondary, isLocked ? 0.22 : 0.76);
      if (!isLocked) {
        ctx.shadowColor = secondary;
        ctx.shadowBlur = r * 0.3;
      }
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (style === 'slate_card') {
    // Faceted diamond corner gems around the aurora tablet
    const offsets = [
      [0, -1.04],
      [1.04, 0],
      [0, 1.04],
      [-1.04, 0],
    ];
    for (const [ox, oy] of offsets) {
      const gx = cx + ox * r;
      const gy = cy + oy * r;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.14);
      ctx.lineTo(r * 0.14, 0);
      ctx.lineTo(0, r * 0.14);
      ctx.lineTo(-r * 0.14, 0);
      ctx.closePath();
      ctx.fillStyle = isLocked ? 'rgba(148,163,184,0.4)' : lighten(secondary, 0.35);
      if (!isLocked) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = r * 0.2;
      }
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawFantasyInnerCore(
  ctx: CanvasRenderingContext2D,
  style: StageNodeStyleId,
  cx: number,
  cy: number,
  innerR: number,
  accent: string,
  secondary: string,
  phase: number,
  isLocked: boolean
) {
  if (isLocked) return;
  ctx.save();
  traceStageShape(ctx, style, cx, cy, innerR * 0.96);
  ctx.clip();

  if (style === 'cyber_glass_orb') {
    // Swirling cosmic nebula bands inside the orb
    const neb = ctx.createRadialGradient(
      cx + Math.cos(phase * 0.8) * innerR * 0.28,
      cy + Math.sin(phase * 0.7) * innerR * 0.2,
      innerR * 0.05,
      cx,
      cy,
      innerR * 0.9
    );
    neb.addColorStop(0, rgba(secondary, 0.55));
    neb.addColorStop(0.5, rgba(accent, 0.22));
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb;
    ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

    // Subtle tiny star specks
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 6; i++) {
      const sx = cx + Math.cos(i * 1.3 + 0.5) * innerR * 0.62;
      const sy = cy + Math.sin(i * 2.1 + 0.2) * innerR * 0.56;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.8, innerR * 0.032), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'portal_rune') {
    // Swirling spiral galaxy vortex inside the gate
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-phase * 1.15);
    for (let arm = 0; arm < 3; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(innerR * 0.45, -innerR * 0.15, innerR * 0.72, innerR * 0.58);
      ctx.strokeStyle = rgba(arm % 2 === 0 ? lighten(accent, 0.5) : secondary, 0.48);
      ctx.lineWidth = Math.max(1.8, innerR * 0.18);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Dashed inner rune ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(phase * 0.6);
    ctx.setLineDash([innerR * 0.16, innerR * 0.14]);
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.78, 0, Math.PI * 2);
    ctx.strokeStyle = rgba('#FFFFFF', 0.55);
    ctx.lineWidth = Math.max(1, innerR * 0.05);
    ctx.stroke();
    ctx.restore();
  } else if (style === 'crystal_shield') {
    // Faceted diamond prism cuts inside the shield
    ctx.beginPath();
    ctx.moveTo(cx, cy - innerR);
    ctx.lineTo(cx + innerR * 0.78, cy - innerR * 0.18);
    ctx.lineTo(cx, cy + innerR * 0.96);
    ctx.lineTo(cx - innerR * 0.78, cy - innerR * 0.18);
    ctx.closePath();
    ctx.fillStyle = rgba('#FFFFFF', 0.12);
    ctx.fill();
    ctx.strokeStyle = rgba('#FFFFFF', 0.35);
    ctx.lineWidth = Math.max(0.8, innerR * 0.035);
    ctx.stroke();
  } else if (style === 'hex_citadel') {
    // Holographic inner hex grid + bright ring
    tracePolygonPath(ctx, cx, cy, innerR * 0.8, 6, -Math.PI / 6, innerR * 0.1);
    ctx.strokeStyle = rgba('#FFFFFF', 0.36);
    ctx.lineWidth = Math.max(0.9, innerR * 0.04);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - innerR, cy);
    ctx.lineTo(cx + innerR, cy);
    ctx.moveTo(cx, cy - innerR);
    ctx.lineTo(cx, cy + innerR);
    ctx.strokeStyle = rgba(accent, 0.25);
    ctx.lineWidth = Math.max(0.7, innerR * 0.025);
    ctx.stroke();
  } else if (style === 'dragon_egg') {
    // Iridescent dragon scale diamond lattice & glowing magma/arcane crack veins
    ctx.strokeStyle = rgba(secondary, 0.32);
    ctx.lineWidth = Math.max(0.9, innerR * 0.04);
    for (let row = -1; row <= 1; row++) {
      const yy = cy + row * innerR * 0.38;
      ctx.beginPath();
      ctx.moveTo(cx - innerR * 0.9, yy);
      ctx.lineTo(cx - innerR * 0.35, yy + innerR * 0.2);
      ctx.lineTo(cx + innerR * 0.1, yy - innerR * 0.14);
      ctx.lineTo(cx + innerR * 0.55, yy + innerR * 0.22);
      ctx.lineTo(cx + innerR * 0.9, yy - innerR * 0.08);
      ctx.stroke();
    }
    const coreGlow = ctx.createRadialGradient(cx, cy + innerR * 0.1, 1, cx, cy, innerR * 0.85);
    coreGlow.addColorStop(0, rgba('#FFFFFF', 0.28 + Math.sin(phase * 3.1) * 0.1));
    coreGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGlow;
    ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);
  } else if (style === 'slate_card') {
    // Flowing aurora borealis ribbon across the glass tablet
    const aur = ctx.createLinearGradient(cx - innerR, cy - innerR * 0.4, cx + innerR, cy + innerR * 0.6);
    aur.addColorStop(0, rgba(accent, 0.45));
    aur.addColorStop(0.5, rgba(secondary, 0.48));
    aur.addColorStop(1, rgba('#FFFFFF', 0.25));
    ctx.fillStyle = aur;
    ctx.beginPath();
    ctx.moveTo(cx - innerR * 1.1, cy + innerR * 0.15 + Math.sin(phase * 1.5) * innerR * 0.12);
    ctx.bezierCurveTo(
      cx - innerR * 0.3,
      cy - innerR * 0.5,
      cx + innerR * 0.35,
      cy + innerR * 0.55,
      cx + innerR * 1.1,
      cy - innerR * 0.2
    );
    ctx.lineTo(cx + innerR * 1.1, cy + innerR * 1.1);
    ctx.lineTo(cx - innerR * 1.1, cy + innerR * 1.1);
    ctx.closePath();
    ctx.fill();

    // Glowing prism top header bar
    traceRoundedRect(
      ctx,
      cx - innerR * 0.54,
      cy - innerR * 0.72,
      innerR * 1.08,
      innerR * 0.12,
      innerR * 0.06
    );
    ctx.fillStyle = rgba('#FFFFFF', 0.62);
    ctx.fill();
  } else if (style === 'floating_island') {
    // Lush glowing biome grass dome sheen
    const lush = ctx.createRadialGradient(cx, cy - innerR * 0.3, innerR * 0.1, cx, cy, innerR);
    lush.addColorStop(0, rgba('#FFFFFF', 0.36));
    lush.addColorStop(0.5, rgba(accent, 0.32));
    lush.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lush;
    ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);
  } else if (style === 'arcade_medal') {
    // Inner jeweled star-ring bevel
    ctx.beginPath();
    ctx.arc(cx, cy, innerR * 0.78, 0, Math.PI * 2);
    ctx.strokeStyle = rgba('#FFFFFF', 0.42);
    ctx.lineWidth = Math.max(1.2, innerR * 0.06);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFantasyFrontOrnaments(
  ctx: CanvasRenderingContext2D,
  style: StageNodeStyleId,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  secondary: string,
  phase: number,
  isLocked: boolean
) {
  if (isLocked) return;

  if (style === 'cyber_glass_orb') {
    // Front arc of tilted cosmic orbital ring + orbiting glowing moonlet
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.34);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.42, r * 0.4, 0, 0, Math.PI);
    ctx.strokeStyle = rgba('#FFFFFF', 0.82);
    ctx.lineWidth = Math.max(1.2, r * 0.068);
    ctx.shadowColor = accent;
    ctx.shadowBlur = r * 0.28;
    ctx.stroke();

    const moonA = (phase * 1.15) % (Math.PI * 2);
    const mx = Math.cos(moonA) * r * 1.42;
    const my = Math.sin(moonA) * r * 0.4;
    if (Math.sin(moonA) >= -0.15) {
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = secondary;
      ctx.shadowBlur = r * 0.34;
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(2, r * 0.13), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Subtle twinkling 4-point fantasy sparkles around every unlocked stage
  const twinkleA = 0.48 + 0.52 * Math.sin(phase * 3.2);
  const twinkleB = 0.42 + 0.58 * Math.cos(phase * 2.5 + 1.1);
  drawSparkle4(ctx, cx - r * 1.02, cy - r * 0.72, r * 0.2, '#FFFFFF', twinkleA);
  drawSparkle4(ctx, cx + r * 0.96, cy + r * 0.52, r * 0.16, lighten(secondary, 0.45), twinkleB);
}

// ---------------- Icon drawing helpers ----------------

export function drawStarGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  filled: boolean,
  starColor: string,
  outlineScale = FIXED_STAGE_OUTLINE_SCALE
) {
  const innerR = outerR * 0.46;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * rad;
    const y = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  if (filled) {
    ctx.shadowColor = rgba(starColor, 0.72);
    ctx.shadowBlur = outerR * 0.55;
    const grad = ctx.createLinearGradient(cx, cy - outerR, cx, cy + outerR);
    grad.addColorStop(0, lighten(starColor, 0.55));
    grad.addColorStop(0.5, starColor);
    grad.addColorStop(1, darken(starColor, 0.28));
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Specular highlight
    ctx.save();
    ctx.clip();
    const sheen = ctx.createRadialGradient(
      cx - outerR * 0.24,
      cy - outerR * 0.3,
      outerR * 0.05,
      cx - outerR * 0.12,
      cy - outerR * 0.2,
      outerR * 0.85
    );
    sheen.addColorStop(0, 'rgba(255,255,255,0.75)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(cx - outerR, cy - outerR, outerR * 2, outerR * 2);
    ctx.restore();

    ctx.lineWidth = Math.max(0.7, outerR * 0.13 * outlineScale);
    ctx.strokeStyle = rgba(darken(starColor, 0.55), 0.9);
    ctx.stroke();
  } else {
    const grad = ctx.createLinearGradient(cx, cy - outerR, cx, cy + outerR);
    grad.addColorStop(0, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(15,23,42,0.55)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = Math.max(0.65, outerR * 0.14 * outlineScale);
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLockGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  accent: string
) {
  const w = size * 0.72;
  const h = size * 0.56;
  const shackleR = w * 0.32;

  ctx.save();
  // Shackle arc
  ctx.beginPath();
  ctx.arc(cx, cy - h * 0.18, shackleR, Math.PI, 0, false);
  ctx.lineWidth = Math.max(1.8, size * 0.12);
  ctx.lineCap = 'round';
  ctx.strokeStyle = lighten(accent, 0.35);
  ctx.stroke();

  // Body
  traceRoundedRect(ctx, cx - w / 2, cy - h * 0.16, w, h, w * 0.18);
  const grad = ctx.createLinearGradient(cx, cy - h * 0.2, cx, cy + h * 0.9);
  grad.addColorStop(0, lighten(accent, 0.38));
  grad.addColorStop(0.5, accent);
  grad.addColorStop(1, darken(accent, 0.42));
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(0.8, size * 0.045);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.stroke();

  // Keyhole
  ctx.fillStyle = darken(accent, 0.68);
  ctx.beginPath();
  ctx.arc(cx, cy + h * 0.18, size * 0.068, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.04, cy + h * 0.2);
  ctx.lineTo(cx + size * 0.04, cy + h * 0.2);
  ctx.lineTo(cx + size * 0.062, cy + h * 0.44);
  ctx.lineTo(cx - size * 0.062, cy + h * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCrownBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  accent: string
) {
  ctx.save();
  ctx.shadowColor = rgba(accent, 0.85);
  ctx.shadowBlur = r * 0.6;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.95, cy + r * 0.45);
  ctx.lineTo(cx - r * 0.72, cy - r * 0.42);
  ctx.lineTo(cx - r * 0.28, cy + r * 0.06);
  ctx.lineTo(cx, cy - r * 0.72);
  ctx.lineTo(cx + r * 0.28, cy + r * 0.06);
  ctx.lineTo(cx + r * 0.72, cy - r * 0.42);
  ctx.lineTo(cx + r * 0.95, cy + r * 0.45);
  ctx.closePath();
  const g = ctx.createLinearGradient(cx, cy - r * 0.7, cx, cy + r * 0.5);
  g.addColorStop(0, '#FFF5B8');
  g.addColorStop(0.45, '#FACC15');
  g.addColorStop(1, accent);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(0.7, r * 0.12);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.stroke();
  ctx.restore();
}

function drawCheckBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const grad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  grad.addColorStop(0, lighten(color, 0.35));
  grad.addColorStop(1, darken(color, 0.2));
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(0.9, r * 0.14);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.12, cy + r * 0.34);
  ctx.lineTo(cx + r * 0.46, cy - r * 0.3);
  ctx.lineWidth = Math.max(1.5, r * 0.26);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  ctx.restore();
}

// ---------------- Advanced Glassmorphism overlay ----------------

function drawStageGlassSheen(
  ctx: CanvasRenderingContext2D,
  style: StageNodeStyleId,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  phase: number,
  isLocked: boolean
) {
  ctx.save();
  traceStageShape(ctx, style, cx, cy, r * 0.94);
  ctx.clip();

  // Soft frosted top dome highlight
  const dome = ctx.createLinearGradient(cx, cy - r, cx, cy + r * 0.08);
  dome.addColorStop(0, isLocked ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.48)');
  dome.addColorStop(0.5, isLocked ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.14)');
  dome.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.44, r * 0.92, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  // Luminous bottom caustic bounce
  if (!isLocked) {
    const bounce = ctx.createRadialGradient(
      cx,
      cy + r * 0.72,
      r * 0.05,
      cx,
      cy + r * 0.65,
      r * 0.78
    );
    bounce.addColorStop(0, rgba(lighten(accent, 0.45), 0.48));
    bounce.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = bounce;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Animated diagonal prism light sweep
  if (!isLocked && phase !== 0) {
    const sweepT = ((phase * 0.24) % 1 + 1) % 1;
    const xOff = (sweepT * 2.6 - 1.3) * r;
    ctx.save();
    ctx.translate(cx + xOff, cy);
    ctx.rotate(-Math.PI / 5.5);
    const beam = ctx.createLinearGradient(-r * 0.34, 0, r * 0.34, 0);
    beam.addColorStop(0, 'rgba(255,255,255,0)');
    beam.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    beam.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(-r * 0.34, -r * 1.6, r * 0.68, r * 3.2);
    ctx.restore();
  }

  // Crisp curved specular glint
  ctx.fillStyle = isLocked ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.68)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.36, cy - r * 0.44, r * 0.22, r * 0.09, -0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - r * 0.14, cy - r * 0.62, r * 0.055, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------- Separate animated ring (for Godot 60fps rotation) ----------------

export function drawStageCurrentRingAnim(
  ctx: CanvasRenderingContext2D,
  style: StageNodeStyleId,
  theme: StageThemeConfig,
  size: number,
  phase = 0,
  isBoss = false
) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.41;
  const accent = isBoss ? theme.bossAccent : theme.currentAccent;
  const accent2 = isBoss ? '#FFE600' : lighten(accent, 0.52);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(phase);

  // Outer rotating neon arc segments
  const arcs = style === 'portal_rune' ? 4 : style === 'hex_citadel' ? 6 : 3;
  const span = (Math.PI * 2) / arcs;
  for (let i = 0; i < arcs; i++) {
    const start = i * span + 0.16;
    const end = start + span * 0.56;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.07, start, end);
    ctx.strokeStyle = i % 2 === 0 ? accent : accent2;
    ctx.lineWidth = Math.max(2, size * 0.028);
    ctx.lineCap = 'round';
    ctx.shadowColor = accent;
    ctx.shadowBlur = size * 0.08;
    ctx.stroke();
  }

  // Orbiting light motes
  ctx.shadowBlur = size * 0.06;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    const px = Math.cos(a) * r * 1.07;
    const py = Math.sin(a) * r * 1.07;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.5, size * 0.02), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ---------------- Main stage node renderer ----------------

export function drawStageNode(
  ctx: CanvasRenderingContext2D,
  style: StageNodeStyleId,
  theme: StageThemeConfig,
  size: number,
  options: {
    stageNumber: number;
    state: StageNodeState;
    stars?: number; // 0..3
    isBoss?: boolean;
    phase?: number;
    includeAnimRing?: boolean;
  }
) {
  const {
    stageNumber,
    state,
    stars = state === 'completed' ? 3 : 0,
    isBoss = false,
    phase = 0,
    includeAnimRing = true,
  } = options;

  const cx = size / 2;
  const cy = size * (theme.showStars && state !== 'locked' ? 0.46 : 0.5);
  const r = size * 0.31;
  const outlineScale = FIXED_STAGE_OUTLINE_SCALE;

  const isLocked = state === 'locked';
  const isCurrent = state === 'current';
  const isCompleted = state === 'completed';

  const accent = isLocked
    ? theme.lockedAccent
    : isBoss
      ? theme.bossAccent
      : isCurrent
        ? theme.currentAccent
        : isCompleted
          ? theme.completedAccent
          : theme.unlockedAccent;

  const secondaryAccent = isLocked
    ? '#94A3B8'
    : isBoss
      ? '#FFE600'
      : isCurrent
        ? theme.bossAccent
        : isCompleted
          ? '#FDE047'
          : theme.currentAccent;

  const pulse = isCurrent ? 1 + Math.sin(phase * 2.4) * 0.04 : 1;

  // 1) Rotating neon halo for current/boss state
  if ((isCurrent || (isBoss && !isLocked)) && includeAnimRing) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.translate(-cx, -cy);
    drawStageCurrentRingAnim(
      ctx,
      style,
      theme,
      size,
      phase * (isCurrent ? 0.9 : 0.45),
      isBoss
    );
    ctx.restore();
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.translate(-cx, -cy);

  // 1.5) Fantasy back ornaments (wings, sunburst, island crystal root, cosmic rings, dragon aura)
  drawFantasyBackOrnaments(ctx, style, cx, cy, r, accent, secondaryAccent, phase, isLocked);

  // 2) Ambient neon drop glow
  ctx.save();
  traceStageShape(ctx, style, cx, cy, r);
  ctx.shadowColor = isLocked ? 'rgba(0,0,0,0.45)' : rgba(accent, isCurrent ? 0.78 : 0.48);
  ctx.shadowBlur = size * (isCurrent ? 0.16 : 0.1);
  ctx.fillStyle = rgba(darken(theme.baseColor, 0.25), 0.92);
  ctx.fill();
  ctx.restore();

  // 3) 3D bottom extrusion for medal, tablet & shield
  if (style === 'arcade_medal' || style === 'slate_card' || style === 'crystal_shield') {
    const depth = r * (style === 'arcade_medal' ? 0.22 : 0.14);
    ctx.save();
    traceStageShape(ctx, style, cx, cy + depth, r);
    const baseGrad = ctx.createLinearGradient(cx - r, cy, cx + r, cy + r);
    baseGrad.addColorStop(0, darken(accent, 0.62));
    baseGrad.addColorStop(0.5, darken(theme.baseColor, 0.48));
    baseGrad.addColorStop(1, darken(secondaryAccent, 0.68));
    ctx.fillStyle = baseGrad;
    ctx.fill();
    ctx.restore();
  }

  // 4) Outer iridescent crystal bezel rim
  ctx.save();
  traceStageShape(ctx, style, cx, cy, r);
  const rimGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  if (isLocked) {
    rimGrad.addColorStop(0, 'rgba(180,196,220,0.38)');
    rimGrad.addColorStop(0.5, 'rgba(71,85,105,0.45)');
    rimGrad.addColorStop(1, 'rgba(30,41,59,0.74)');
  } else {
    rimGrad.addColorStop(0, '#FFFFFF');
    rimGrad.addColorStop(0.28, lighten(accent, 0.45));
    rimGrad.addColorStop(0.65, accent);
    rimGrad.addColorStop(1, mixHex(accent, secondaryAccent, 0.65));
  }
  ctx.fillStyle = rimGrad;
  ctx.fill();
  ctx.lineWidth = Math.max(0.8, size * 0.022 * outlineScale);
  ctx.strokeStyle = isLocked ? 'rgba(148,163,184,0.32)' : 'rgba(255,255,255,0.68)';
  ctx.stroke();
  ctx.restore();

  // 5) Translucent inner fantasy glass core body
  const innerR = r * 0.86;
  ctx.save();
  traceStageShape(ctx, style, cx, cy, innerR);
  const coreGrad = ctx.createRadialGradient(
    cx - innerR * 0.25,
    cy - innerR * 0.35,
    innerR * 0.05,
    cx,
    cy,
    innerR * 1.15
  );
  if (isLocked) {
    coreGrad.addColorStop(0, 'rgba(71,85,105,0.72)');
    coreGrad.addColorStop(0.6, 'rgba(30,41,59,0.88)');
    coreGrad.addColorStop(1, 'rgba(15,23,42,0.96)');
  } else {
    coreGrad.addColorStop(0, rgba(lighten(accent, 0.42), 0.9));
    coreGrad.addColorStop(0.45, rgba(mixHex(theme.baseColor, accent, 0.52), 0.92));
    coreGrad.addColorStop(1, rgba(mixHex(darken(theme.baseColor, 0.35), secondaryAccent, 0.22), 0.96));
  }
  ctx.fillStyle = coreGrad;
  ctx.fill();

  ctx.lineWidth = Math.max(0.75, size * 0.015 * outlineScale);
  ctx.strokeStyle = isLocked ? 'rgba(255,255,255,0.12)' : rgba('#FFFFFF', 0.52);
  ctx.stroke();
  ctx.restore();

  // 6) Rich style-specific fantasy inner artwork (nebula, galaxy vortex, scales, aurora, facets)
  drawFantasyInnerCore(ctx, style, cx, cy, innerR, accent, secondaryAccent, phase, isLocked);

  // 7) Glassmorphism reflections + animated prism sweep
  drawStageGlassSheen(ctx, style, cx, cy, innerR, accent, phase, isLocked);

  // 8) Center label / lock glyph
  if (isLocked) {
    drawLockGlyph(ctx, cx, cy + r * 0.03, r * 0.86, accent);
  } else if (theme.showNumber) {
    const label = toPersianDigits(stageNumber);
    const fontSize = Math.round(r * (stageNumber >= 10 ? 0.82 : 0.96));
    ctx.save();
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = rgba(accent, 0.92);
    ctx.shadowBlur = size * 0.075;
    ctx.lineWidth = Math.max(1.2, fontSize * 0.12 * outlineScale);
    ctx.strokeStyle = rgba(darken(theme.baseColor, 0.72), 0.9);
    ctx.strokeText(label, cx, cy + r * 0.04);
    ctx.fillStyle = theme.textColor;
    ctx.fillText(label, cx, cy + r * 0.04);
    ctx.restore();
  }

  // 8.5) Front orbital ring / moonlet / twinkling sparkles
  drawFantasyFrontOrnaments(ctx, style, cx, cy, r, accent, secondaryAccent, phase, isLocked);

  // 9) Optional Boss crown badge (top-center)
  if (isBoss && theme.showBossBadge) {
    drawCrownBadge(ctx, cx, cy - r * 0.96, r * 0.36, theme.bossAccent);
  }

  // 10) Completed checkmark badge (top-right)
  if (isCompleted) {
    drawCheckBadge(ctx, cx + r * 0.72, cy - r * 0.64, r * 0.25, theme.completedAccent);
  }

  ctx.restore();

  // 11) Bottom stars row
  if (theme.showStars && !isLocked) {
    const starY = cy + r * 1.18 * pulse;
    const starGap = r * 0.58;
    const starR = r * 0.27;
    for (let i = -1; i <= 1; i++) {
      const idx = i + 1;
      const sx = cx + i * starGap;
      const sy = starY + (i === 0 ? -r * 0.08 : r * 0.02);
      const isFilled = idx < stars;
      drawStarGlyph(ctx, sx, sy, i === 0 ? starR * 1.16 : starR, isFilled, theme.starColor);
    }
  }
}

// ---------------- Export helpers ----------------

export function renderStageAssetCanvas(
  kind: StageAssetKind,
  selection: StageDisplaySelection,
  size: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const { nodeStyle, theme } = selection;

  if (kind === 'stage_unlocked') {
    drawStageNode(ctx, nodeStyle, theme, size, {
      stageNumber: 1,
      state: 'unlocked',
      stars: 0,
      phase: 0,
      includeAnimRing: false,
    });
  } else if (kind === 'stage_current') {
    drawStageNode(ctx, nodeStyle, theme, size, {
      stageNumber: 1,
      state: 'current',
      stars: 0,
      phase: 0,
      includeAnimRing: false,
    });
  } else if (kind === 'stage_current_ring_anim') {
    drawStageCurrentRingAnim(ctx, nodeStyle, theme, size, 0, false);
  } else if (kind === 'stage_completed') {
    drawStageNode(ctx, nodeStyle, theme, size, {
      stageNumber: 1,
      state: 'completed',
      stars: 3,
      phase: 0,
      includeAnimRing: false,
    });
  } else if (kind === 'stage_locked') {
    drawStageNode(ctx, nodeStyle, theme, size, {
      stageNumber: 1,
      state: 'locked',
      stars: 0,
      phase: 0,
      includeAnimRing: false,
    });
  } else if (kind === 'stage_boss') {
    drawStageNode(ctx, nodeStyle, theme, size, {
      stageNumber: 5,
      state: 'current',
      stars: 0,
      isBoss: true,
      phase: 0,
      includeAnimRing: true,
    });
  } else if (kind === 'star_filled') {
    drawStarGlyph(ctx, size / 2, size / 2, size * 0.4, true, theme.starColor);
  } else if (kind === 'star_empty') {
    drawStarGlyph(ctx, size / 2, size / 2, size * 0.4, false, theme.starColor);
  } else if (kind === 'lock_icon') {
    drawLockGlyph(ctx, size / 2, size / 2, size * 0.62, theme.lockedAccent);
  } else if (kind === 'path_dot_active') {
    const c = size / 2;
    const rad = size * 0.24;
    ctx.save();
    ctx.shadowColor = rgba(theme.currentAccent, 0.8);
    ctx.shadowBlur = size * 0.2;
    ctx.beginPath();
    ctx.arc(c, c, rad, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(c - rad * 0.3, c - rad * 0.3, 1, c, c, rad);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.45, theme.currentAccent);
    g.addColorStop(1, darken(theme.currentAccent, 0.35));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  } else if (kind === 'path_dot_locked') {
    const c = size / 2;
    const rad = size * 0.2;
    ctx.beginPath();
    ctx.arc(c, c, rad, 0, Math.PI * 2);
    ctx.fillStyle = rgba(theme.lockedAccent, 0.55);
    ctx.fill();
    ctx.lineWidth = Math.max(1, size * 0.03);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.stroke();
  }

  return canvas;
}

export function renderStageAnimatedStripCanvas(
  selection: StageDisplaySelection,
  frameSize: number,
  frames = 8
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = frameSize * frames;
  canvas.height = frameSize;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < frames; i++) {
    const phase = (i / frames) * Math.PI * 2;
    ctx.save();
    ctx.translate(i * frameSize, 0);
    drawStageNode(ctx, selection.nodeStyle, selection.theme, frameSize, {
      stageNumber: 1,
      state: 'current',
      stars: 0,
      phase,
      includeAnimRing: true,
    });
    ctx.restore();
  }
  return canvas;
}

export function buildGodotStageNeonShader(selection: StageDisplaySelection): string {
  const c1 = parseHex(selection.theme.currentAccent)
    .map((v) => (v / 255).toFixed(3))
    .join(', ');
  const c2 = parseHex(selection.theme.bossAccent)
    .map((v) => (v / 255).toFixed(3))
    .join(', ');
  return `shader_type canvas_item;
// شیدر Glassmorphism نئونی متحرک برای نودهای استیج در Godot 4 (سازگار با Compatibility Renderer)

uniform vec4 neon_primary : source_color = vec4(${c1}, 1.0);
uniform vec4 neon_secondary : source_color = vec4(${c2}, 1.0);
uniform float sheen_speed : hint_range(0.1, 3.0) = 0.7;
uniform float sheen_strength : hint_range(0.0, 0.6) = 0.25;
uniform float rim_glow : hint_range(0.0, 1.0) = 0.35;

void fragment() {
\tvec4 tex = texture(TEXTURE, UV);
\tif (tex.a < 0.02) {
\t\tCOLOR = tex;
\t} else {
\t\tvec2 p = UV - vec2(0.5);
\t\tfloat dist = length(p) * 2.0;
\t\tfloat angle = atan(p.y, p.x);

\t\tfloat wave = 0.5 + 0.5 * sin(angle * 2.0 - TIME * sheen_speed * 2.4);
\t\tvec3 neon = mix(neon_primary.rgb, neon_secondary.rgb, wave);
\t\tfloat edge = smoothstep(0.56, 0.94, dist);

\t\tfloat sweep_pos = fract(TIME * sheen_speed * 0.42) * 2.6 - 1.3;
\t\tfloat diag = (p.x * 0.85 + p.y * 0.52) - sweep_pos;
\t\tfloat beam = exp(-diag * diag * 26.0) * sheen_strength;

\t\tCOLOR = vec4(tex.rgb + neon * edge * rim_glow * 0.5 + vec3(beam), tex.a);
\t}
}
`;
}

export function buildGodotStageMapScript(
  selection: StageDisplaySelection,
  ext: 'webp' | 'png',
  size: number
): string {
  return `extends Control
class_name StageMapUI
## اسکریپت آماده نمایش و انتخاب استیج‌ها در Godot 4
## مدل انتخابی: ${selection.nodeStyle} | چیدمان: ${selection.layoutMode} | اندازه تکسچر: ${size}px

signal stage_selected(stage_number: int)

@export var textures_dir: String = "res://assets/ui/stages/textures"
@export var total_stages: int = ${selection.stageCount}
@export var unlocked_stage: int = 4
@export var current_stage: int = 4
@export var stage_stars: Dictionary = { 1: 3, 2: 2, 3: 3 }
@export var boss_stages: Array[int] = [5, 10, 15]
@export var layout_mode: String = "${selection.layoutMode}" # slider_3d | winding_path | grid_cards | horizontal_carousel

var _tex_unlocked: Texture2D
var _tex_current: Texture2D
var _tex_current_ring: Texture2D
var _tex_completed: Texture2D
var _tex_locked: Texture2D
var _tex_boss: Texture2D
var _tex_star_on: Texture2D
var _tex_star_off: Texture2D
var _tex_dot_on: Texture2D
var _tex_dot_off: Texture2D

var _current_ring_node: TextureRect
var _current_btn_node: Control
var _time: float = 0.0

func _ready() -> void:
\t_load_textures()
\t_build_stage_map()

func _load_textures() -> void:
\t_tex_unlocked = load("%s/stage_unlocked.${ext}" % textures_dir)
\t_tex_current = load("%s/stage_current.${ext}" % textures_dir)
\t_tex_current_ring = load("%s/stage_current_ring_anim.${ext}" % textures_dir)
\t_tex_completed = load("%s/stage_completed.${ext}" % textures_dir)
\t_tex_locked = load("%s/stage_locked.${ext}" % textures_dir)
\t_tex_boss = load("%s/stage_boss.${ext}" % textures_dir)
\t_tex_star_on = load("%s/star_filled.${ext}" % textures_dir)
\t_tex_star_off = load("%s/star_empty.${ext}" % textures_dir)
\t_tex_dot_on = load("%s/path_dot_active.${ext}" % textures_dir)
\t_tex_dot_off = load("%s/path_dot_locked.${ext}" % textures_dir)

func _build_stage_map() -> void:
\tfor child in get_children():
\t\tchild.queue_free()

\tvar positions: Array[Vector2] = _compute_positions()
\t# ترسیم مسیر ارتباطی بین استیج‌ها
\tif layout_mode == "winding_path":
\t\tfor i in range(positions.size() - 1):
\t\t\tvar active := (i + 1) < unlocked_stage
\t\t\tvar dot_tex := _tex_dot_on if active else _tex_dot_off
\t\t\tfor step in range(1, 5):
\t\t\t\tvar t := float(step) / 5.0
\t\t\t\tvar pos := positions[i].lerp(positions[i + 1], t)
\t\t\t\tvar dot := TextureRect.new()
\t\t\t\tdot.texture = dot_tex
\t\t\t\tdot.custom_minimum_size = Vector2(20, 20)
\t\t\t\tdot.size = Vector2(20, 20)
\t\t\t\tdot.position = pos - Vector2(10, 10)
\t\t\t\tdot.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\t\t\t\tdot.mouse_filter = Control.MOUSE_FILTER_IGNORE
\t\t\t\tadd_child(dot)

\t# ساخت دکمه‌های استیج
\tfor i in range(total_stages):
\t\tvar stage_num := i + 1
\t\tvar is_boss := stage_num in boss_stages
\t\tvar is_locked := stage_num > unlocked_stage
\t\tvar is_current := stage_num == current_stage
\t\tvar is_done := stage_stars.has(stage_num) and int(stage_stars[stage_num]) > 0

\t\tvar container := Control.new()
\t\tcontainer.size = Vector2(108, 108)
\t\tcontainer.position = positions[i] - Vector2(54, 54)
\t\tcontainer.pivot_offset = Vector2(54, 54)
\t\tadd_child(container)

\t\tif is_current and _tex_current_ring != null:
\t\t\t_current_ring_node = TextureRect.new()
\t\t\t_current_ring_node.texture = _tex_current_ring
\t\t\t_current_ring_node.size = Vector2(124, 124)
\t\t\t_current_ring_node.position = Vector2(-8, -8)
\t\t\t_current_ring_node.pivot_offset = Vector2(62, 62)
\t\t\t_current_ring_node.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\t\t\t_current_ring_node.mouse_filter = Control.MOUSE_FILTER_IGNORE
\t\t\tcontainer.add_child(_current_ring_node)
\t\t\t_current_btn_node = container

\t\tvar btn := TextureButton.new()
\t\tbtn.size = Vector2(108, 108)
\t\tbtn.ignore_texture_size = true
\t\tbtn.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
\t\tif is_locked:
\t\t\tbtn.texture_normal = _tex_locked
\t\telif is_boss and _tex_boss != null:
\t\t\tbtn.texture_normal = _tex_boss
\t\telif is_current:
\t\t\tbtn.texture_normal = _tex_current
\t\telif is_done:
\t\t\tbtn.texture_normal = _tex_completed
\t\telse:
\t\t\tbtn.texture_normal = _tex_unlocked

\t\tbtn.pressed.connect(func(): _on_stage_pressed(stage_num, is_locked, container))
\t\tcontainer.add_child(btn)

\t\tif not is_locked:
\t\t\tvar lbl := Label.new()
\t\t\tlbl.text = str(stage_num)
\t\t\tlbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\t\t\tlbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
\t\t\tlbl.size = Vector2(108, 92)
\t\t\tlbl.add_theme_font_size_override("font_size", 28)
\t\t\tlbl.add_theme_color_override("font_color", Color.WHITE)
\t\t\tlbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
\t\t\tcontainer.add_child(lbl)

\t\t\tvar star_count := int(stage_stars.get(stage_num, 0))
\t\t\tfor s in range(3):
\t\t\t\tvar star_rect := TextureRect.new()
\t\t\t\tstar_rect.texture = _tex_star_on if s < star_count else _tex_star_off
\t\t\t\tstar_rect.size = Vector2(22, 22)
\t\t\t\tstar_rect.position = Vector2(20 + s * 23, 80 if s != 1 else 76)
\t\t\t\tstar_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\t\t\t\tstar_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
\t\t\t\tcontainer.add_child(star_rect)

func _compute_positions() -> Array[Vector2]:
\tvar pts: Array[Vector2] = []
\tif layout_mode == "grid_cards":
\t\tvar cols := 5
\t\tfor i in range(total_stages):
\t\t\tvar col := i % cols
\t\t\tvar row := i / cols
\t\t\tpts.append(Vector2(110 + col * 140, 110 + row * 150))
\telif layout_mode == "horizontal_carousel":
\t\tfor i in range(total_stages):
\t\t\tpts.append(Vector2(100 + i * 135, 160))
\telse:
\t\tfor i in range(total_stages):
\t\t\tvar x := 180.0 + sin(float(i) * 0.95) * 140.0
\t\t\tvar y := 100.0 + float(i) * 118.0
\t\t\tpts.append(Vector2(x, y))
\treturn pts

func _process(delta: float) -> void:
\t_time += delta
\tif _current_ring_node != null:
\t\t_current_ring_node.rotation = _time * 1.15
\tif _current_btn_node != null:
\t\tvar s := 1.0 + sin(_time * 2.6) * 0.04
\t\t_current_btn_node.scale = Vector2(s, s)

func _on_stage_pressed(stage_num: int, is_locked: bool, node: Control) -> void:
\tvar tw := create_tween()
\tif is_locked:
\t\tvar ox := node.position.x
\t\ttw.tween_property(node, "position:x", ox - 6, 0.05)
\t\ttw.tween_property(node, "position:x", ox + 6, 0.05)
\t\ttw.tween_property(node, "position:x", ox, 0.05)
\t\treturn
\ttw.tween_property(node, "scale", Vector2(0.92, 0.92), 0.06)
\ttw.tween_property(node, "scale", Vector2.ONE, 0.1)
\tstage_selected.emit(stage_num)

func set_progress(new_unlocked: int, new_current: int, new_stars: Dictionary) -> void:
\tunlocked_stage = new_unlocked
\tcurrent_stage = new_current
\tstage_stars = new_stars
\t_build_stage_map()
`;
}

export function buildStageMapReadme(
  selection: StageDisplaySelection,
  ext: 'webp' | 'png',
  size: number
): string {
  return `راهنمای استفاده از پکیج نمایش استیج‌ها در Godot 4
================================================

۱. پوشه‌های stage_art/، textures/ و anim_sheets/ را داخل پروژه Godot کپی کنید:
   res://assets/ui/stages/stage_art/
   res://assets/ui/stages/textures/
   res://assets/ui/stages/anim_sheets/

۲. فایل stage_map_ui.gd و stages_data.json را کنار آن‌ها قرار دهید:
   res://assets/ui/stages/stage_map_ui.gd
   res://assets/ui/stages/stages_data.json

۳. در صحنه منوی مراحل (StageSelect)، یک نود Control (یا درون ScrollContainer) بسازید و
   اسکریپت stage_map_ui.gd را به آن Attach کنید. سپس به سیگنال stage_selected متصل شوید.

۴. فایل‌های همراه پکیج:
   - ۶ تصویر هنری جزایر شناور فانتزی (پوشه stage_art/) برش‌خورده و آماده برای قاب‌ها
   - تصاویر شفاف تمام وضعیت‌های استیج (باز، فعال، تکمیل‌شده، قفل‌شده، باس)
   - حلقه نئونی چرخان جداگانه stage_current_ring_anim.${ext} برای انیمیشن روان ۶۰ فریم
   - شیت ۸ فریمی anim_sheets/stage_current_anim_8f.${ext} برای AnimatedSprite2D
   - آیکون‌های ستاره پر/خالی، قفل و نقطه‌های مسیر
   - شیدر stage_glass_neon.gdshader (سازگار با Compatibility Renderer)

مشخصات خروجی فعلی:
- اندازه تصویر: ${size}x${size} (${ext.toUpperCase()} شفاف)
- مدل نود: ${selection.nodeStyle}
- چیدمان پیش‌فرض: ${selection.layoutMode}
- مدل مسیر: ${selection.pathStyle}
- تعداد استیج‌ها: ${selection.stageCount}
- ضخامت حاشیه: 0.5 (ثابت)
`;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadSingleStageTexture(
  kind: StageAssetKind,
  selection: StageDisplaySelection,
  size: number,
  format: ExportImageFormat = DEFAULT_IMAGE_FORMAT,
  quality: number = DEFAULT_IMAGE_QUALITY
): Promise<void> {
  const canvas = renderStageAssetCanvas(kind, selection, size);
  const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
  triggerBlobDownload(blob, `${kind}_${size}px.${ext}`);
}

export interface StageExportFilter {
  selectedStages: number[];
  textureKinds: StageAssetKind[];
  includeAnimSheet: boolean;
  includeStageArt: boolean;
  includeDataJson: boolean;
  includeGdScript: boolean;
  includeShader: boolean;
  includeReadme: boolean;
  frameStyle?: string;
}

export async function downloadStageUiZipBundle(
  selection: StageDisplaySelection,
  size: number,
  format: ExportImageFormat = DEFAULT_IMAGE_FORMAT,
  quality: number = DEFAULT_IMAGE_QUALITY,
  filter?: StageExportFilter
): Promise<{ totalFiles: number; totalBytes: number; ext: 'webp' | 'png' }> {
  const zip = new JSZip();
  const extTarget = getFormatExt(format);
  let actualExt: 'webp' | 'png' = extTarget;

  const allKinds: StageAssetKind[] = [
    'stage_unlocked',
    'stage_current',
    'stage_current_ring_anim',
    'stage_completed',
    'stage_locked',
    'stage_boss',
    'star_filled',
    'star_empty',
    'lock_icon',
    'path_dot_active',
    'path_dot_locked',
  ];

  const kindsToExport = filter ? filter.textureKinds : allKinds;
  const exportStageNums = filter
    ? Array.from(new Set(filter.selectedStages))
        .filter((n) => n >= 1 && n <= 15)
        .sort((a, b) => a - b)
    : Array.from({ length: selection.stageCount }, (_, i) => i + 1);

  const fileEntries: { id: string; file: string; bytes: number }[] = [];
  let totalBytes = 0;
  let extraFileCount = 0;

  // 1) Selected UI textures
  if (kindsToExport.length > 0) {
    const texturesFolder = zip.folder('textures')!;
    for (const kind of kindsToExport) {
      const canvas = renderStageAssetCanvas(kind, selection, size);
      const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
      actualExt = ext;
      const filename = `${kind}.${ext}`;
      texturesFolder.file(filename, blob, {
        compression: ext === 'webp' ? 'STORE' : 'DEFLATE',
      });
      fileEntries.push({ id: kind, file: `textures/${filename}`, bytes: blob.size });
      totalBytes += blob.size;
    }
  }

  // 2) Animated 8-frame spritesheet (optional)
  if (filter ? filter.includeAnimSheet : true) {
    const sheetsFolder = zip.folder('anim_sheets')!;
    const sheetFrameSize = Math.min(256, size);
    const sheetCanvas = renderStageAnimatedStripCanvas(selection, sheetFrameSize, 8);
    const sheetEncoded = await canvasToEncodedBlob(sheetCanvas, format, quality);
    actualExt = sheetEncoded.ext;
    const sheetName = `stage_current_anim_8f.${sheetEncoded.ext}`;
    sheetsFolder.file(sheetName, sheetEncoded.blob, {
      compression: sheetEncoded.ext === 'webp' ? 'STORE' : 'DEFLATE',
    });
    fileEntries.push({
      id: 'stage_current_sheet',
      file: `anim_sheets/${sheetName}`,
      bytes: sheetEncoded.blob.size,
    });
    totalBytes += sheetEncoded.blob.size;
  }

  // 3) Stage island artwork (strictly filtered to art used by selectedStages)
  if ((filter ? filter.includeStageArt : true) && exportStageNums.length > 0) {
    const artFolder = zip.folder('stage_art')!;
    const artExportSize = Math.max(512, size);
    const neededArtKeys = new Set(exportStageNums.map((num) => getStageArtKey(num)));
    const artsToExport = STAGE_ART_LIST.filter((art) => neededArtKeys.has(art.key));

    for (const art of artsToExport) {
      try {
        const artCanvas = await renderCroppedStageArtCanvas(art.url, artExportSize, false);
        const artEncoded = await canvasToEncodedBlob(artCanvas, format, quality);
        actualExt = artEncoded.ext;
        const artFilename = `${art.key}.${artEncoded.ext}`;
        artFolder.file(artFilename, artEncoded.blob, {
          compression: artEncoded.ext === 'webp' ? 'STORE' : 'DEFLATE',
        });
        fileEntries.push({
          id: `art_${art.key}`,
          file: `stage_art/${artFilename}`,
          bytes: artEncoded.blob.size,
        });
        totalBytes += artEncoded.blob.size;
      } catch {
        // skip if an image fails to load
      }
    }
  }

  // 4) stages_data.json (strictly for selectedStages)
  if (filter ? filter.includeDataJson : true) {
    const stagesSlice = MAP_STAGES.filter((m) => exportStageNums.includes(m.stage)).map(
      (m, idx) => {
        const artKey = getStageArtKey(m.stage);
        const levels = ARENA_MAPS_DATA.filter((mp) => mp.stage === m.stage).map((mp) => ({
          id: mp.id,
          level: mp.stageMapIndex,
          globalIndex: mp.index,
          nameFa: mp.nameFa,
          biome: mp.biome,
          layout: mp.layout,
          divider: mp.dividerKind,
          isBoss: mp.stageMapIndex % 5 === 0,
        }));
        return {
          stage: m.stage,
          id: m.id,
          titleFa: m.labelFa,
          shortTitleFa: m.shortLabelFa,
          biome: m.biome,
          color: m.color,
          isBoss: m.stage % 5 === 0,
          artTexture: `res://assets/ui/stages/stage_art/${artKey}.${actualExt}`,
          pathPoint: {
            x: Math.round(180 + Math.sin(idx * 0.95) * 140),
            y: Math.round(100 + idx * 118),
          },
          levels,
        };
      }
    );

    const stagesJson = {
      engine: 'Godot 4',
      type: 'stage_select_ui_selective',
      frameStyle: filter?.frameStyle ?? selection.nodeStyle,
      nodeStyle: selection.nodeStyle,
      layoutMode: selection.layoutMode,
      pathStyle: selection.pathStyle,
      resolution: size,
      format: actualExt,
      outlineScale: FIXED_STAGE_OUTLINE_SCALE,
      selectedStages: exportStageNums,
      theme: {
        ...selection.theme,
        outlineScale: FIXED_STAGE_OUTLINE_SCALE,
      },
      stages: stagesSlice,
      assets: fileEntries,
    };

    zip.file('stages_data.json', JSON.stringify(stagesJson, null, 2));
    extraFileCount++;
  }

  // 5) Godot script & shader
  if (filter ? filter.includeGdScript : true) {
    const scriptSelection: StageDisplaySelection = {
      ...selection,
      stageCount: exportStageNums.length > 0 ? exportStageNums.length : selection.stageCount,
    };
    zip.file('stage_map_ui.gd', buildGodotStageMapScript(scriptSelection, actualExt, size));
    extraFileCount++;
  }

  if (filter ? filter.includeShader : true) {
    zip.file('stage_glass_neon.gdshader', buildGodotStageNeonShader(selection));
    extraFileCount++;
  }

  if (filter ? filter.includeReadme : true) {
    const readmeSelection: StageDisplaySelection = {
      ...selection,
      stageCount: exportStageNums.length > 0 ? exportStageNums.length : selection.stageCount,
    };
    zip.file('README_GODOT.txt', buildStageMapReadme(readmeSelection, actualExt, size));
    extraFileCount++;
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipName =
    exportStageNums.length === 1
      ? `godot_stage_${exportStageNums[0]}_${size}px.zip`
      : exportStageNums.length > 0 && exportStageNums.length < selection.stageCount
        ? `godot_stages_selected_${exportStageNums.length}x_${size}px.zip`
        : `godot_stages_${selection.nodeStyle}_${size}px.zip`;
  triggerBlobDownload(zipBlob, zipName);

  return {
    totalFiles: fileEntries.length + extraFileCount,
    totalBytes: zipBlob.size,
    ext: actualExt,
  };
}

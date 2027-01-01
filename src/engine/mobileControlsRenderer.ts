import JSZip from 'jszip';
import {
  DEFAULT_IMAGE_FORMAT,
  DEFAULT_IMAGE_QUALITY,
  ExportImageFormat,
  canvasToEncodedBlob,
  getFormatExt,
} from './exportFormat';

export type JoystickStyleId =
  | 'cyber_pulse'
  | 'cyber_cross'
  | 'cartoon_bold'
  | 'tactical_hex'
  | 'scifi_neon'
  | 'arcane_rune'
  | 'glass_minimal'
  | 'heavy_metal';

export type FireButtonStyleId =
  | 'cyber_trigger'
  | 'cyber_core'
  | 'crosshair_core'
  | 'burst_flame'
  | 'tactical_trigger'
  | 'plasma_ring'
  | 'arcane_sigil'
  | 'rivet_dome';

export type ReloadButtonStyleId =
  | 'cyber_sync'
  | 'cyber_cell'
  | 'twin_arrows'
  | 'chamber_cyl'
  | 'arc_reactor'
  | 'rune_cycle'
  | 'minimal_sync'
  | 'gear_reload';

export interface ControlStyleMeta<T extends string = string> {
  id: T;
  nameFa: string;
  tagFa: string;
  descFa: string;
  animated?: boolean;
}

export const FIXED_OUTLINE_SCALE = 0.5;

export const JOYSTICK_STYLES: ControlStyleMeta<JoystickStyleId>[] = [
  {
    id: 'cyber_pulse',
    nameFa: 'سایبر پالس نئون',
    tagFa: 'انیمیشنی',
    descFa: 'حلقه‌های چرخان نئونی، اسکنر رادار و هسته پالس‌دار روی شیشه مات',
    animated: true,
  },
  {
    id: 'cyber_cross',
    nameFa: 'دی‌پد سایبر تاکتیکال',
    tagFa: 'انیمیشنی',
    descFa: 'قاب هشت‌ضلعی سایبری با پیکان‌های نئون چشمک‌زن و چرخش نرم',
    animated: true,
  },
  {
    id: 'cartoon_bold',
    nameFa: 'کریستال قطره‌ای',
    tagFa: 'شیشه‌ای',
    descFa: 'صفحه شیشه‌ای شفاف با بازتاب نور داخلی و دستگیره بلوری',
    animated: true,
  },
  {
    id: 'tactical_hex',
    nameFa: 'منشور الماسی',
    tagFa: 'کریستال',
    descFa: 'هشت‌ضلعی بلورین تراش‌خورده با قاب نقره‌ای و نگین‌های درخشان',
    animated: true,
  },
  {
    id: 'scifi_neon',
    nameFa: 'هاله اختری',
    tagFa: 'فانتزی',
    descFa: 'حلقه‌های نوری چرخان و ستارگان چشمک‌زن با هسته کریستالی',
    animated: true,
  },
  {
    id: 'arcane_rune',
    nameFa: 'طلسم شیشه‌ای',
    tagFa: 'جادویی',
    descFa: 'شیشه رنگی افسون‌شده با قاب طلایی ظریف و ۴ نگین الماس',
    animated: true,
  },
  {
    id: 'glass_minimal',
    nameFa: 'مروارید شفاف',
    tagFa: 'لوکس',
    descFa: 'حباب شیشه مات فوق‌العاده تمیز با درخشش رنگین‌کمانی لبه',
    animated: true,
  },
  {
    id: 'heavy_metal',
    nameFa: 'فانوس سلطنتی',
    tagFa: 'سلطنتی',
    descFa: 'لنز شیشه‌ای تراش‌دار درون قاب نازک زرین و مرصع‌کاری ظریف',
    animated: true,
  },
];

export const FIRE_BUTTON_STYLES: ControlStyleMeta<FireButtonStyleId>[] = [
  {
    id: 'cyber_trigger',
    nameFa: 'ماشه نئون سایبر',
    tagFa: 'انیمیشنی',
    descFa: 'کمان‌های چرخان دوتایی، هدف‌گیر پالس‌دار و درخشش سایبرپانک',
    animated: true,
  },
  {
    id: 'cyber_core',
    nameFa: 'هسته انرژی سایبر',
    tagFa: 'انیمیشنی',
    descFa: 'قاب هشت‌ضلعی برش‌دار با گوشه‌های زرد نئون و چرخش رادار',
    animated: true,
  },
  {
    id: 'crosshair_core',
    nameFa: 'گوی هدف کریستالی',
    tagFa: 'شیشه‌ای',
    descFa: 'گنبد شیشه‌ای ضخیم با نور درونی گرم و هدف‌گیر درخشان',
    animated: true,
  },
  {
    id: 'burst_flame',
    nameFa: 'شعله یاقوتی',
    tagFa: 'فانتزی',
    descFa: 'یاقوت شفاف با هاله متحرک آتشین و آیکون پرتابه درخشان',
    animated: true,
  },
  {
    id: 'tactical_trigger',
    nameFa: 'منشور ضربه',
    tagFa: 'کریستال',
    descFa: 'قاب هشت‌ضلعی بلوری با حاشیه طلایی نازک و نگین‌های درخشان',
    animated: true,
  },
  {
    id: 'plasma_ring',
    nameFa: 'هاله شهاب',
    tagFa: 'اختری',
    descFa: 'گوی شفاف احاطه‌شده با هلال‌های چرخان و درخشش ستاره‌ای',
    animated: true,
  },
  {
    id: 'arcane_sigil',
    nameFa: 'مُهر ستاره‌ای',
    tagFa: 'جادویی',
    descFa: 'طلسم شیشه‌ای با ستاره ۸پر درخشان و فریم ظریف طلایی',
    animated: true,
  },
  {
    id: 'rivet_dome',
    nameFa: 'لنز یاقوت سلطنتی',
    tagFa: 'سلطنتی',
    descFa: 'شیشه گنبدی یاقوتی با رینگ نقره‌ای‌طلایی و ۶ نگین دور',
    animated: true,
  },
];

export const RELOAD_BUTTON_STYLES: ControlStyleMeta<ReloadButtonStyleId>[] = [
  {
    id: 'cyber_sync',
    nameFa: 'چرخه نئون سایبر',
    tagFa: 'انیمیشنی',
    descFa: 'حلقه اسکنر چرخان با فلش‌های نئون پرانرژی و نور تنفسی',
    animated: true,
  },
  {
    id: 'cyber_cell',
    nameFa: 'باتری پلاسما سایبر',
    tagFa: 'انیمیشنی',
    descFa: 'قاب سایبری برش‌دار با نوار شارژ دورانی و آیکون خشاب نوری',
    animated: true,
  },
  {
    id: 'twin_arrows',
    nameFa: 'گوی چرخشی بلورین',
    tagFa: 'شیشه‌ای',
    descFa: 'حباب شیشه‌ای شفاف با بازتاب زیرین و فلش‌های چرخان',
    animated: true,
  },
  {
    id: 'chamber_cyl',
    nameFa: 'خشاب کریستالی',
    tagFa: 'کریستال',
    descFa: 'لنز بلورین با خشاب ۶خانه‌ای درخشان و حلقه نقره‌ای',
    animated: true,
  },
  {
    id: 'arc_reactor',
    nameFa: 'چشمه مانا',
    tagFa: 'فانتزی',
    descFa: 'گوی انرژی شفاف با ۴ هلال نوری چرخان و ذرات ستاره‌ای',
    animated: true,
  },
  {
    id: 'rune_cycle',
    nameFa: 'چرخه طلسم شفاف',
    tagFa: 'جادویی',
    descFa: 'مدالیون شیشه‌ای با حاشیه زرین و ۴ نگین الماس درخشنده',
    animated: true,
  },
  {
    id: 'minimal_sync',
    nameFa: 'حباب مرواریدی',
    tagFa: 'لوکس',
    descFa: 'طراحی شیشه مایع فوق‌شفاف با انعکاس ظریف و خوانایی عالی',
    animated: true,
  },
  {
    id: 'gear_reload',
    nameFa: 'گل‌تاج زرین',
    tagFa: 'سلطنتی',
    descFa: 'قاب گلبرگی طلایی‌ترکیبی با هسته شیشه‌ای جواهرنشان',
    animated: true,
  },
];

export interface MobileControlsTheme {
  surfaceColor: string;
  surfaceSecondary: string;
  outlineColor: string;
  joystickAccent: string;
  fireAccent: string;
  reloadAccent: string;
  iconColor: string;
  outlineScale: number; // Locked at 0.5
  glowEnabled: boolean;
  showLabels: boolean;
}

export interface ControlColorPalette {
  id: string;
  nameFa: string;
  theme: Pick<
    MobileControlsTheme,
    'surfaceColor' | 'surfaceSecondary' | 'outlineColor' | 'joystickAccent' | 'fireAccent' | 'reloadAccent' | 'iconColor'
  >;
}

export const CONTROL_COLOR_PALETTES: ControlColorPalette[] = [
  {
    id: 'cyber_neon_suite',
    nameFa: 'سایبرپانک نئون',
    theme: {
      surfaceColor: '#101827',
      surfaceSecondary: '#1E2A42',
      outlineColor: '#070B14',
      joystickAccent: '#00F0FF',
      fireAccent: '#FF2A85',
      reloadAccent: '#FFE600',
      iconColor: '#FFFFFF',
    },
  },
  {
    id: 'crystal_fantasy',
    nameFa: 'کریستال فانتزی',
    theme: {
      surfaceColor: '#241B46',
      surfaceSecondary: '#4E3B82',
      outlineColor: '#120C28',
      joystickAccent: '#5CE1FF',
      fireAccent: '#FF6B9D',
      reloadAccent: '#4ADEB8',
      iconColor: '#FFFFFF',
    },
  },
  {
    id: 'arcane_gold',
    nameFa: 'آرکین و طلا',
    theme: {
      surfaceColor: '#261C42',
      surfaceSecondary: '#4B377A',
      outlineColor: '#140E26',
      joystickAccent: '#67E8F9',
      fireAccent: '#FBBF24',
      reloadAccent: '#C084FC',
      iconColor: '#FFFBEB',
    },
  },
  {
    id: 'frost_crystal',
    nameFa: 'یخی و الماس',
    theme: {
      surfaceColor: '#162C47',
      surfaceSecondary: '#2C5A85',
      outlineColor: '#0A1626',
      joystickAccent: '#7DD3FC',
      fireAccent: '#FB7185',
      reloadAccent: '#5EEAD4',
      iconColor: '#F0F9FF',
    },
  },
  {
    id: 'emerald_fey',
    nameFa: 'زمرد جادویی',
    theme: {
      surfaceColor: '#102C2E',
      surfaceSecondary: '#1E5458',
      outlineColor: '#071719',
      joystickAccent: '#6EE7B7',
      fireAccent: '#F59E0B',
      reloadAccent: '#38BDF8',
      iconColor: '#F0FDFA',
    },
  },
  {
    id: 'sunset_opal',
    nameFa: 'اوپال غروب',
    theme: {
      surfaceColor: '#361A3B',
      surfaceSecondary: '#662E63',
      outlineColor: '#1A0B1E',
      joystickAccent: '#F9A8D4',
      fireAccent: '#FB923C',
      reloadAccent: '#67E8F9',
      iconColor: '#FFF7ED',
    },
  },
];

export const DEFAULT_CONTROLS_THEME: MobileControlsTheme = {
  ...CONTROL_COLOR_PALETTES[0].theme,
  outlineScale: FIXED_OUTLINE_SCALE,
  glowEnabled: true,
  showLabels: false,
};

export interface MobileControlSelection {
  joystickStyle: JoystickStyleId;
  fireStyle: FireButtonStyleId;
  reloadStyle: ReloadButtonStyleId;
  theme: MobileControlsTheme;
}

export type ControlAssetKind =
  | 'joystick_base'
  | 'joystick_ring_anim'
  | 'joystick_knob'
  | 'joystick_knob_active'
  | 'btn_fire_normal'
  | 'btn_fire_pressed'
  | 'btn_fire_ring_anim'
  | 'btn_reload_normal'
  | 'btn_reload_pressed'
  | 'btn_reload_ring';

// ---------- Color helpers ----------

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [isNaN(r) ? 128 : r, isNaN(g) ? 128 : g, isNaN(b) ? 128 : b];
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [isNaN(r) ? 128 : r, isNaN(g) ? 128 : g, isNaN(b) ? 128 : b];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

function shade(hex: string, delta: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgb(${clampByte(r + delta)}, ${clampByte(g + delta)}, ${clampByte(b + delta)})`;
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parseHex(a);
  const [r2, g2, b2] = parseHex(b);
  return `rgb(${clampByte(r1 + (r2 - r1) * t)}, ${clampByte(g1 + (g2 - g1) * t)}, ${clampByte(b1 + (b2 - b1) * t)})`;
}

// ---------- Geometry & Crystal-Cyber Fantasy helpers ----------

function traceRegularPoly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  rotationRad = -Math.PI / 2
) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotationRad + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function traceRoundedPoly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  cornerRatio = 0.22,
  rotationRad = -Math.PI / 2
) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rotationRad + (i * Math.PI * 2) / sides;
    pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const prev = pts[(i - 1 + sides) % sides];
    const curr = pts[i];
    const next = pts[(i + 1) % sides];
    const p1x = curr.x + (prev.x - curr.x) * cornerRatio;
    const p1y = curr.y + (prev.y - curr.y) * cornerRatio;
    const p2x = curr.x + (next.x - curr.x) * cornerRatio;
    const p2y = curr.y + (next.y - curr.y) * cornerRatio;
    if (i === 0) ctx.moveTo(p1x, p1y);
    else ctx.lineTo(p1x, p1y);
    ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y);
  }
  ctx.closePath();
}

function traceScallopedRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  petals: number
) {
  ctx.beginPath();
  const step = (Math.PI * 2) / petals;
  for (let i = 0; i < petals; i++) {
    const a0 = i * step - Math.PI / 2;
    const aMid = a0 + step * 0.5;
    const a1 = (i + 1) * step - Math.PI / 2;
    const x0 = cx + Math.cos(a0) * innerR;
    const y0 = cy + Math.sin(a0) * innerR;
    const cpx = cx + Math.cos(aMid) * outerR * 1.12;
    const cpy = cy + Math.sin(aMid) * outerR * 1.12;
    const x1 = cx + Math.cos(a1) * innerR;
    const y1 = cy + Math.sin(a1) * innerR;
    if (i === 0) ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cpx, cpy, x1, y1);
  }
  ctx.closePath();
}

function drawSparkleStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color = '#FFFFFF',
  alpha = 0.92
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.24;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFacetedGem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  accent: string,
  outlineColor: string,
  angle = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = rgba(accent, 0.72);
  ctx.shadowBlur = r * 0.9;
  traceRegularPoly(ctx, 0, 0, r, 4, 0);
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.45, accent);
  g.addColorStop(1, mixHex(accent, '#FDE68A', 0.3));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.lineWidth = Math.max(0.6, r * 0.14);
  ctx.strokeStyle = rgba(outlineColor, 0.55);
  ctx.stroke();

  traceRegularPoly(ctx, -r * 0.08, -r * 0.08, r * 0.42, 4, 0);
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fill();
  ctx.restore();
}

/**
 * Draws an orbiting chromatic-dispersion glass rim (cyan -> pearl -> magenta/gold)
 * plus a silky diagonal specular light sweep and frosted inner bevel shadow.
 */
function drawGlassPrismSweep(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  secondaryAccent: string,
  phase: number,
  intensity = 1
) {
  const pulse = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);

  // Subtle orbiting chromatic dispersion edge
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(phase * Math.PI * 2);
  const disp = ctx.createLinearGradient(-r, -r, r, r);
  disp.addColorStop(0, rgba('#FFFFFF', 0.9 * intensity));
  disp.addColorStop(0.28, rgba(accent, 0.85 * intensity));
  disp.addColorStop(0.55, rgba('#FFFFFF', 0.25 * intensity));
  disp.addColorStop(0.8, rgba(secondaryAccent, 0.78 * intensity));
  disp.addColorStop(1, rgba('#FFFFFF', 0.88 * intensity));
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.strokeStyle = disp;
  ctx.stroke();
  ctx.restore();

  // Animated diagonal glass sheen sweep clipped inside the lens
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.97, 0, Math.PI * 2);
  ctx.clip();

  // Sweep glides across gently during [0.0..0.55] and rests softly
  const t = phase < 0.65 ? phase / 0.65 : 1;
  const sweepX = cx - r * 1.9 + t * r * 3.8;
  ctx.translate(sweepX, cy);
  ctx.rotate(-0.48);
  const beamW = r * 0.52;
  const beam = ctx.createLinearGradient(-beamW, 0, beamW, 0);
  beam.addColorStop(0, 'rgba(255,255,255,0)');
  beam.addColorStop(0.45, rgba('#FFFFFF', 0.22 * intensity));
  beam.addColorStop(0.52, rgba('#FFFFFF', 0.36 * intensity));
  beam.addColorStop(0.6, rgba(accent, 0.16 * intensity));
  beam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(-beamW, -r * 1.6, beamW * 2, r * 3.2);
  ctx.restore();

  // Tiny drifting neon fairy/cyber motes inside the glass rim
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const a = phase * Math.PI * 2 + (i * Math.PI * 2) / 3 + 0.4;
    const dist = r * (0.72 + 0.07 * Math.sin(phase * Math.PI * 4 + i * 2));
    const mx = cx + Math.cos(a) * dist;
    const my = cy + Math.sin(a) * dist;
    const mr = Math.max(1.2, r * (0.026 + 0.015 * pulse));
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? rgba('#FFFFFF', 0.82 * intensity) : rgba(accent, 0.88 * intensity);
    ctx.shadowColor = rgba(accent, 0.9);
    ctx.shadowBlur = mr * 3.5;
    ctx.fill();
  }
  ctx.restore();
}

function drawCrystalGlassFinish(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  intensity = 1,
  phase = 0,
  secondaryAccent?: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Frosted inner glass rim vignette (gives real 3D thick-glass bevel depth)
  const bevel = ctx.createRadialGradient(cx, cy, r * 0.52, cx, cy, r);
  bevel.addColorStop(0, 'rgba(255,255,255,0)');
  bevel.addColorStop(0.76, rgba('#FFFFFF', 0.06 * intensity));
  bevel.addColorStop(0.92, rgba(accent, 0.24 * intensity));
  bevel.addColorStop(1, rgba('#FFFFFF', 0.42 * intensity));
  ctx.fillStyle = bevel;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Subtle curved top glass dome reflection
  const topG = ctx.createLinearGradient(cx, cy - r, cx, cy + r * 0.08);
  topG.addColorStop(0, `rgba(255,255,255,${Math.min(0.72, 0.56 * intensity)})`);
  topG.addColorStop(0.45, `rgba(255,255,255,${0.2 * intensity})`);
  topG.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.46, r * 0.9, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fillStyle = topG;
  ctx.fill();

  // Luminous bottom caustic light pool (thick optical glass bounce)
  const caustic = ctx.createRadialGradient(
    cx,
    cy + r * 0.72,
    r * 0.04,
    cx,
    cy + r * 0.62,
    r * 0.74
  );
  caustic.addColorStop(0, rgba('#FFFFFF', 0.52 * intensity));
  caustic.addColorStop(0.38, rgba(accent, 0.48 * intensity));
  caustic.addColorStop(1, rgba(accent, 0));
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = caustic;
  ctx.fill();

  // Crisp angled specular pill
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.22, cy - r * 0.6, r * 0.3, r * 0.1, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,255,255,${Math.min(0.95, 0.78 * intensity)})`;
  ctx.fill();

  // Secondary micro glint dot
  ctx.beginPath();
  ctx.arc(cx - r * 0.48, cy - r * 0.4, r * 0.056, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, 0.68 * intensity)})`;
  ctx.fill();

  // Ultra-faint diagonal micro-frost sheen lines for rich Glassmorphism feel
  ctx.strokeStyle = `rgba(255,255,255,${0.055 * intensity})`;
  ctx.lineWidth = Math.max(0.8, r * 0.015);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.1 + i * r * 0.28, cy + r);
    ctx.lineTo(cx + r * 0.4 + i * r * 0.28, cy - r);
    ctx.stroke();
  }

  ctx.restore();

  // Animated chromatic dispersion edge + light sweep + orbiting neon motes
  if (phase > 0 || secondaryAccent) {
    drawGlassPrismSweep(
      ctx,
      cx,
      cy,
      r * 0.99,
      accent,
      secondaryAccent ?? '#F472B6',
      phase,
      Math.min(1, intensity * 0.95)
    );
  }
}

function drawIridescentRim(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  lineWidth: number,
  goldMix = 0.22
) {
  ctx.save();
  const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, 'rgba(255,255,255,0.95)');
  rim.addColorStop(0.32, mixHex(accent, '#FDE68A', goldMix));
  rim.addColorStop(0.68, rgba(accent, 0.78));
  rim.addColorStop(1, 'rgba(255,255,255,0.88)');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = rim;
  ctx.stroke();
  ctx.restore();
}

function drawFiligreeRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  lw: number
) {
  const gold = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  gold.addColorStop(0, '#FFF8DC');
  gold.addColorStop(0.35, '#F6D365');
  gold.addColorStop(0.7, mixHex('#D4A753', accent, 0.2));
  gold.addColorStop(1, '#FFF3C4');
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = lw;
  ctx.strokeStyle = gold;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws sleek glowing animated cyberpunk segmented arcs (used for live animations
 * and exported separately as rotating ring textures for Godot 4).
 */
function drawCyberRotatingArcs(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  accent: string,
  secondaryAccent: string,
  phase: number,
  lw: number,
  segments = 3
) {
  const angleOffset = phase * Math.PI * 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleOffset);
  ctx.shadowColor = rgba(accent, 0.85);
  ctx.shadowBlur = lw * 3.4;

  const span = (Math.PI * 2) / segments;
  for (let i = 0; i < segments; i++) {
    const a0 = i * span + 0.22;
    const a1 = a0 + span - 0.56;
    ctx.beginPath();
    ctx.arc(0, 0, r, a0, a1);
    ctx.lineWidth = lw;
    ctx.strokeStyle = i % 2 === 0 ? accent : secondaryAccent;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Bright hot inner filament
    ctx.beginPath();
    ctx.arc(0, 0, r, a0 + 0.08, a1 - 0.08);
    ctx.lineWidth = Math.max(0.8, lw * 0.36);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws subtle cyberpunk corner ticks around a radius.
 */
function drawCyberCornerBrackets(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  lw: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a - 0.2, a + 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDirectionalChevrons(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dist: number,
  chevronSize: number,
  color: string,
  lineWidth: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(-chevronSize, -dist + chevronSize * 0.68);
    ctx.lineTo(0, -dist - chevronSize * 0.14);
    ctx.lineTo(chevronSize, -dist + chevronSize * 0.68);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawSoftAura(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  size: number,
  pressed: boolean,
  accent: string,
  glowEnabled: boolean,
  pulse = 0
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + size * (pressed ? 0.008 : 0.02), r * (pressed ? 0.96 : 1.0), 0, Math.PI * 2);
  ctx.fillStyle = pressed ? 'rgba(10,10,24,0.16)' : 'rgba(10,10,24,0.24)';
  ctx.shadowColor = glowEnabled
    ? rgba(accent, pressed ? 0.78 : 0.42 + pulse * 0.22)
    : 'rgba(10,8,20,0.26)';
  ctx.shadowBlur = size * (glowEnabled ? (pressed ? 0.11 : 0.065 + pulse * 0.035) : 0.04);
  ctx.fill();
  ctx.restore();
}

function drawButtonLabel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  label: string,
  size: number,
  color: string,
  outlineColor: string
) {
  ctx.save();
  const fontSize = Math.round(size * 0.105);
  ctx.font = `900 ${fontSize}px system-ui, -apple-system, "Vazirmatn", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(1.1, fontSize * 0.14);
  ctx.strokeStyle = rgba(outlineColor, 0.55);
  ctx.strokeText(label, cx, y);
  ctx.fillStyle = color;
  ctx.fillText(label, cx, y);
  ctx.restore();
}

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  return { canvas, ctx };
}

// =========================================================================
// JOYSTICK BASE (animPhase in [0, 1))
// =========================================================================

export function drawJoystickBase(
  ctx: CanvasRenderingContext2D,
  styleId: JoystickStyleId,
  theme: MobileControlsTheme,
  size: number,
  animPhase = 0
) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.415;
  const lw = Math.max(0.9, size * 0.02 * FIXED_OUTLINE_SCALE);
  const accent = theme.joystickAccent;
  const pulse = 0.5 + 0.5 * Math.sin(animPhase * Math.PI * 2);

  ctx.save();
  if (theme.glowEnabled) {
    ctx.shadowColor = rgba(accent, 0.4 + pulse * 0.24);
    ctx.shadowBlur = size * (0.048 + pulse * 0.022);
  }

  if (styleId === 'cyber_pulse') {
    // Dark matte translucent slate glass base (CraftPixel-inspired)
    const bg = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    bg.addColorStop(0, rgba(accent, 0.18 + pulse * 0.1));
    bg.addColorStop(0.55, rgba(theme.surfaceColor, 0.62));
    bg.addColorStop(1, rgba(theme.outlineColor, 0.8));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Fine inner matte hairline
    ctx.lineWidth = lw;
    ctx.strokeStyle = rgba(accent, 0.35);
    ctx.stroke();

    // Animated outer rotating neon arcs
    drawCyberRotatingArcs(ctx, cx, cy, r * 0.99, accent, theme.reloadAccent, animPhase, Math.max(1.8, size * 0.018), 3);
    // Counter-rotating dashed radar ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-animPhase * Math.PI * 2);
    ctx.setLineDash([size * 0.032, size * 0.026]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(0.9, size * 0.008);
    ctx.strokeStyle = rgba(accent, 0.62);
    ctx.stroke();
    ctx.restore();

    drawDirectionalChevrons(ctx, cx, cy, r * 0.62, r * 0.09, rgba('#FFFFFF', 0.68 + pulse * 0.28), Math.max(1.2, size * 0.012));
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.9, accent, 0.68, animPhase, theme.reloadAccent);
  } else if (styleId === 'cyber_cross') {
    // Chamfered cyber octagon glass D-Pad ring
    traceRoundedPoly(ctx, cx, cy, r * 1.01, 8, 0.14, Math.PI / 8);
    const bg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    bg.addColorStop(0, rgba(theme.surfaceSecondary, 0.66));
    bg.addColorStop(1, rgba(theme.outlineColor, 0.84));
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.2, size * 0.014);
    ctx.strokeStyle = rgba(accent, 0.75);
    ctx.stroke();

    // Animated sweeping neon scanner arc
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(animPhase * Math.PI * 2);
    const scanGrad = ctx.createLinearGradient(-r, 0, r, 0);
    scanGrad.addColorStop(0, 'rgba(255,255,255,0)');
    scanGrad.addColorStop(0.7, rgba(accent, 0.95));
    scanGrad.addColorStop(1, '#FFFFFF');
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, -0.55, 0.55);
    ctx.lineWidth = Math.max(1.8, size * 0.018);
    ctx.strokeStyle = scanGrad;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // Pulsing cardinal glow chevrons
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const activeWave = 0.55 + 0.45 * Math.sin(animPhase * Math.PI * 2 - i * (Math.PI / 2));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-r * 0.11, -r * 0.58);
      ctx.lineTo(0, -r * 0.74);
      ctx.lineTo(r * 0.11, -r * 0.58);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? rgba(accent, activeWave) : rgba(theme.reloadAccent, activeWave * 0.95);
      ctx.fill();
      ctx.restore();
    }
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.88, accent, 0.62, animPhase, theme.fireAccent);
  } else if (styleId === 'cartoon_bold') {
    const bg = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.08, cx, cy, r);
    bg.addColorStop(0, rgba('#FFFFFF', 0.26));
    bg.addColorStop(0.5, rgba(accent, 0.22 + pulse * 0.08));
    bg.addColorStop(0.86, rgba(theme.surfaceColor, 0.46));
    bg.addColorStop(1, rgba(theme.surfaceSecondary, 0.56));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowBlur = 0;

    drawIridescentRim(ctx, cx, cy, r, accent, Math.max(1.4, size * 0.015), 0.12);
    drawIridescentRim(ctx, cx, cy, r * 0.91, '#FFFFFF', Math.max(0.7, size * 0.006), 0);

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.54, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(0.8, size * 0.006);
    ctx.strokeStyle = rgba('#FFFFFF', 0.24 + pulse * 0.2);
    ctx.stroke();

    drawDirectionalChevrons(ctx, cx, cy, r * 0.68, r * 0.1, rgba('#FFFFFF', 0.88), Math.max(1.3, size * 0.013));
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.96, accent, 0.78, animPhase, theme.fireAccent);
    drawSparkleStar(ctx, cx + r * 0.6, cy - r * 0.6, r * (0.08 + pulse * 0.05), '#FFFFFF', 0.72 + pulse * 0.26);
  } else if (styleId === 'tactical_hex') {
    traceRoundedPoly(ctx, cx, cy, r * 1.03, 8, 0.2, Math.PI / 8);
    const bg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    bg.addColorStop(0, rgba('#FFFFFF', 0.28));
    bg.addColorStop(0.42, rgba(accent, 0.18));
    bg.addColorStop(1, rgba(theme.surfaceColor, 0.56));
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowBlur = 0;

    const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rim.addColorStop(0, 'rgba(255,255,255,0.9)');
    rim.addColorStop(0.5, accent);
    rim.addColorStop(1, 'rgba(255,255,255,0.75)');
    ctx.lineWidth = Math.max(1.2, size * 0.014);
    ctx.strokeStyle = rim;
    ctx.stroke();

    drawCyberRotatingArcs(ctx, cx, cy, r * 0.86, accent, '#FFFFFF', animPhase * 0.5, Math.max(1, size * 0.008), 4);

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      drawFacetedGem(ctx, cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92, r * (0.064 + pulse * 0.014), accent, theme.outlineColor, a);
    }

    drawDirectionalChevrons(ctx, cx, cy, r * 0.62, r * 0.08, rgba('#FFFFFF', 0.86), Math.max(1.2, size * 0.011));
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.88, accent, 0.72, animPhase, theme.reloadAccent);
  } else if (styleId === 'scifi_neon') {
    const bg = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
    bg.addColorStop(0, rgba(accent, 0.25 + pulse * 0.12));
    bg.addColorStop(0.55, rgba(theme.surfaceSecondary, 0.28));
    bg.addColorStop(1, rgba(theme.surfaceColor, 0.48));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();

    drawCyberRotatingArcs(ctx, cx, cy, r * 0.96, accent, '#FFFFFF', animPhase, Math.max(1.8, size * 0.018), 4);
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.66, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(0.7, size * 0.005);
    ctx.strokeStyle = rgba('#FFFFFF', 0.42);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const a = animPhase * Math.PI * 2 + Math.PI / 4 + (i * Math.PI) / 2;
      drawSparkleStar(ctx, cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78, r * 0.078, '#FFFFFF', 0.85);
    }
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.92, accent, 0.72, animPhase, theme.fireAccent);
  } else if (styleId === 'arcane_rune') {
    const bg = ctx.createRadialGradient(cx, cy - r * 0.12, r * 0.06, cx, cy, r);
    bg.addColorStop(0, rgba(accent, 0.24 + pulse * 0.1));
    bg.addColorStop(0.55, rgba(theme.surfaceSecondary, 0.44));
    bg.addColorStop(1, rgba(theme.surfaceColor, 0.62));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.98, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowBlur = 0;

    drawFiligreeRing(ctx, cx, cy, r * 0.95, accent, Math.max(1.5, size * 0.017));
    drawFiligreeRing(ctx, cx, cy, r * 0.74, accent, Math.max(0.7, size * 0.006));

    // Slowly rotating mystic glass seal
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(animPhase * Math.PI * 2 * 0.5);
    traceRegularPoly(ctx, 0, 0, r * 0.72, 4, 0);
    ctx.lineWidth = Math.max(0.7, size * 0.0055);
    ctx.strokeStyle = rgba('#FFF8DC', 0.48);
    ctx.stroke();
    traceRegularPoly(ctx, 0, 0, r * 0.72, 4, Math.PI / 4);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      drawFacetedGem(ctx, cx + Math.cos(a) * r * 0.84, cy + Math.sin(a) * r * 0.84, r * (0.08 + pulse * 0.014), accent, theme.outlineColor, a);
    }
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.92, accent, 0.74, animPhase, '#FDE68A');
    drawSparkleStar(ctx, cx - r * 0.54, cy - r * 0.54, r * (0.07 + pulse * 0.04), '#FFF8DC', 0.88);
  } else if (styleId === 'glass_minimal') {
    ctx.shadowBlur = 0;
    const bg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    bg.addColorStop(0, 'rgba(255,255,255,0.34)');
    bg.addColorStop(0.45, rgba(accent, 0.14 + pulse * 0.08));
    bg.addColorStop(1, 'rgba(255,255,255,0.2)');
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();

    drawIridescentRim(ctx, cx, cy, r * 0.96, accent, Math.max(1.2, size * 0.012), 0.1);
    drawDirectionalChevrons(ctx, cx, cy, r * 0.72, r * 0.075, rgba('#FFFFFF', 0.86), Math.max(1.1, size * 0.01));
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.94, '#FFFFFF', 0.78, animPhase, accent);
  } else {
    const bg = ctx.createRadialGradient(cx, cy - r * 0.15, r * 0.06, cx, cy, r);
    bg.addColorStop(0, rgba('#FFFFFF', 0.24));
    bg.addColorStop(0.55, rgba(theme.surfaceSecondary, 0.42));
    bg.addColorStop(1, rgba(theme.surfaceColor, 0.64));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowBlur = 0;

    drawFiligreeRing(ctx, cx, cy, r * 0.97, accent, Math.max(2, size * 0.022));
    ctx.lineWidth = lw * 0.7;
    ctx.strokeStyle = rgba(theme.outlineColor, 0.5);
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      const gx = cx + Math.cos(a) * r * 0.97;
      const gy = cy + Math.sin(a) * r * 0.97;
      ctx.beginPath();
      ctx.arc(gx, gy, r * (i % 2 === 0 ? 0.042 + pulse * 0.01 : 0.042), 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : accent;
      ctx.fill();
    }

    drawDirectionalChevrons(ctx, cx, cy, r * 0.64, r * 0.09, rgba('#FFF8DC', 0.88), Math.max(1.2, size * 0.012));
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.88, accent, 0.74, animPhase, '#FDE68A');
  }
  ctx.restore();
}

// =========================================================================
// JOYSTICK KNOB
// =========================================================================

export function drawJoystickKnob(
  ctx: CanvasRenderingContext2D,
  styleId: JoystickStyleId,
  theme: MobileControlsTheme,
  size: number,
  pressed: boolean,
  animPhase = 0
) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * (pressed ? 0.355 : 0.388);
  const lw = Math.max(0.9, size * 0.022 * FIXED_OUTLINE_SCALE);
  const accent = theme.joystickAccent;
  const pulse = 0.5 + 0.5 * Math.sin(animPhase * Math.PI * 2);

  ctx.save();
  drawSoftAura(ctx, cx, cy, r, size, pressed, accent, theme.glowEnabled, pulse);

  if (styleId === 'cyber_pulse' || styleId === 'cyber_cross') {
    const g = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    g.addColorStop(0, pressed ? '#FFFFFF' : rgba(accent, 0.95));
    g.addColorStop(0.42, rgba(shade(accent, -16), 0.86));
    g.addColorStop(0.78, rgba(theme.surfaceSecondary, 0.94));
    g.addColorStop(1, rgba(theme.outlineColor, 0.96));
    if (styleId === 'cyber_cross') {
      traceRoundedPoly(ctx, cx, cy, r * 1.02, 8, 0.16, Math.PI / 8);
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = g;
    ctx.fill();

    ctx.lineWidth = Math.max(1.5, size * 0.02);
    ctx.strokeStyle = pressed ? '#FFFFFF' : accent;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r * (0.48 + pulse * 0.06), 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.1, size * 0.012);
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.92, accent, 0.82, animPhase, theme.reloadAccent);
  } else if (styleId === 'cartoon_bold') {
    const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.28, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', 0.92));
    g.addColorStop(0.38, rgba(accent, pressed ? 0.92 : 0.8));
    g.addColorStop(0.84, rgba(shade(accent, -34), 0.78));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.84));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    drawIridescentRim(ctx, cx, cy, r, accent, Math.max(1.4, size * 0.018), 0.14);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.97, accent, 1.0, animPhase, theme.fireAccent);
    drawSparkleStar(ctx, cx + r * 0.36, cy - r * 0.22, r * (0.16 + pulse * 0.05), '#FFFFFF', 0.85);
  } else if (styleId === 'tactical_hex') {
    traceRoundedPoly(ctx, cx, cy, r * 1.04, 6, 0.22, Math.PI / 6);
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, rgba('#FFFFFF', 0.85));
    g.addColorStop(0.42, rgba(accent, pressed ? 0.92 : 0.74));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.86));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, size * 0.016);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();

    traceRoundedPoly(ctx, cx, cy, r * 0.56, 6, 0.18, Math.PI / 6);
    ctx.fillStyle = rgba('#FFFFFF', 0.36);
    ctx.fill();
    ctx.lineWidth = Math.max(0.7, size * 0.008);
    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.stroke();
    drawFacetedGem(ctx, cx, cy, r * 0.3, accent, theme.outlineColor, 0);
  } else if (styleId === 'scifi_neon') {
    const g = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.32, rgba(accent, 0.92));
    g.addColorStop(0.72, rgba(shade(accent, -24), 0.7));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.6));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    drawIridescentRim(ctx, cx, cy, r, accent, Math.max(1.4, size * 0.018), 0);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.95, accent, 0.96, animPhase, theme.fireAccent);
    drawSparkleStar(ctx, cx, cy, r * (0.38 + pulse * 0.08), '#FFFFFF', 0.95);
  } else if (styleId === 'arcane_rune') {
    const g = ctx.createRadialGradient(cx - r * 0.15, cy - r * 0.2, r * 0.05, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', 0.92));
    g.addColorStop(0.45, rgba(accent, 0.85));
    g.addColorStop(1, rgba(theme.surfaceSecondary, 0.86));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    drawFiligreeRing(ctx, cx, cy, r, accent, Math.max(1.8, size * 0.022));
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.92, accent, 0.92, animPhase, '#FDE68A');
    drawFacetedGem(ctx, cx, cy, r * 0.48, accent, theme.outlineColor, 0);
  } else if (styleId === 'glass_minimal') {
    const g = ctx.createRadialGradient(cx - r * 0.24, cy - r * 0.28, r * 0.06, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.48, rgba(accent, pressed ? 0.68 : 0.46));
    g.addColorStop(1, 'rgba(255,255,255,0.38)');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    drawIridescentRim(ctx, cx, cy, r, accent, Math.max(1.3, size * 0.015), 0.08);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.96, '#FFFFFF', 0.98, animPhase, accent);
  } else {
    const g = ctx.createRadialGradient(cx - r * 0.18, cy - r * 0.24, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', 0.9));
    g.addColorStop(0.42, rgba(accent, 0.84));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.88));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    drawFiligreeRing(ctx, cx, cy, r, accent, Math.max(2.2, size * 0.028));
    ctx.lineWidth = lw * 0.7;
    ctx.strokeStyle = rgba(theme.outlineColor, 0.45);
    ctx.stroke();
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.86, accent, 0.96, animPhase, '#FDE68A');
    drawSparkleStar(ctx, cx, cy, r * 0.34, '#FFF8DC', 0.9);
  }
  ctx.restore();
}

// =========================================================================
// ICONS
// =========================================================================

function withIconGlow(ctx: CanvasRenderingContext2D, r: number, accent: string, drawFn: () => void) {
  ctx.save();
  ctx.shadowColor = rgba(accent, 0.82);
  ctx.shadowBlur = Math.max(3, r * 0.28);
  drawFn();
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowOffsetY = Math.max(1, r * 0.04);
  drawFn();
  ctx.restore();
}

function drawCrosshairIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  accent: string,
  lw: number
) {
  withIconGlow(ctx, r, accent, () => {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.54, 0, Math.PI * 2);
    ctx.stroke();

    const inner = r * 0.34;
    const outer = r * 0.86;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawBulletBurstIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  accent: string
) {
  withIconGlow(ctx, r, accent, () => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = color;

    ctx.beginPath();
    ctx.moveTo(0, -r * 0.82);
    ctx.quadraticCurveTo(r * 0.3, -r * 0.34, r * 0.28, r * 0.16);
    ctx.lineTo(r * 0.28, r * 0.44);
    ctx.lineTo(-r * 0.28, r * 0.44);
    ctx.lineTo(-r * 0.28, r * 0.16);
    ctx.quadraticCurveTo(-r * 0.3, -r * 0.34, 0, -r * 0.82);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(-r * 0.32, r * 0.53, r * 0.64, r * 0.16, r * 0.06);
    ctx.fill();

    ctx.strokeStyle = rgba(color, 0.9);
    ctx.lineWidth = r * 0.11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r * 0.06);
    ctx.lineTo(-r * 0.72, r * 0.28);
    ctx.moveTo(r * 0.56, -r * 0.06);
    ctx.lineTo(r * 0.72, r * 0.28);
    ctx.stroke();

    ctx.restore();
  });
}

function drawArcaneStarIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  accent: string
) {
  withIconGlow(ctx, r, accent, () => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 8;
      const rad = i % 2 === 0 ? r * 0.86 : r * 0.28;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  });
}

function drawBatteryCellIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  accent: string,
  pulse: number
) {
  withIconGlow(ctx, r, accent, () => {
    const w = r * 0.76;
    const h = r * 1.18;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, r * 0.14);
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2 + r * 0.08, w, h, r * 0.16);
    ctx.stroke();

    // Top cap
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.28, cy - h / 2 - r * 0.12, w * 0.56, r * 0.2, r * 0.06);
    ctx.fill();

    // Animated charge bars
    const activeBars = 1 + Math.floor(pulse * 3);
    for (let i = 0; i < 3; i++) {
      const by = cy + h * 0.34 - i * (h * 0.27);
      ctx.fillStyle = i < activeBars ? accent : rgba(color, 0.25);
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.32, by - r * 0.1, w * 0.64, r * 0.2, r * 0.05);
      ctx.fill();
    }
  });
}

// =========================================================================
// FIRE BUTTON (animPhase in [0, 1))
// =========================================================================

export function drawFireButton(
  ctx: CanvasRenderingContext2D,
  styleId: FireButtonStyleId,
  theme: MobileControlsTheme,
  size: number,
  pressed: boolean,
  animPhase = 0
) {
  const cx = size / 2;
  const cy = size / 2 + (pressed ? size * 0.012 : 0);
  const r = size * (pressed ? 0.388 : 0.415);
  const lw = Math.max(0.9, size * 0.02 * FIXED_OUTLINE_SCALE);
  const accent = theme.fireAccent;
  const pulse = 0.5 + 0.5 * Math.sin(animPhase * Math.PI * 2);

  ctx.save();
  drawSoftAura(ctx, cx, cy, r, size, pressed, accent, theme.glowEnabled, pulse);

  const iconOffsetY = theme.showLabels ? -r * 0.11 : 0;
  const iconR = r * (theme.showLabels ? 0.48 : 0.55);

  if (styleId === 'cyber_trigger') {
    const bg = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    bg.addColorStop(0, rgba(accent, pressed ? 0.72 : 0.34 + pulse * 0.16));
    bg.addColorStop(0.58, rgba(theme.surfaceSecondary, 0.72));
    bg.addColorStop(1, rgba(theme.outlineColor, 0.88));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();

    // Dual counter-rotating neon arcs
    drawCyberRotatingArcs(ctx, cx, cy, r * 0.99, accent, theme.joystickAccent, animPhase, Math.max(2, size * 0.02), 3);
    drawCyberRotatingArcs(ctx, cx, cy, r * 0.78, '#FFFFFF', accent, -animPhase * 1.2, Math.max(0.9, size * 0.008), 4);

    drawCrystalGlassFinish(ctx, cx, cy, r * 0.9, accent, 0.78, animPhase, theme.joystickAccent);
    drawCrosshairIcon(
      ctx,
      cx,
      cy + iconOffsetY,
      iconR * (0.94 + pulse * 0.06),
      theme.iconColor,
      accent,
      Math.max(1.8, size * 0.022)
    );
  } else if (styleId === 'cyber_core') {
    traceRoundedPoly(ctx, cx, cy, r * 1.03, 8, 0.15, Math.PI / 8);
    const bg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    bg.addColorStop(0, rgba(theme.surfaceSecondary, 0.84));
    bg.addColorStop(0.5, rgba(accent, pressed ? 0.62 : 0.28 + pulse * 0.12));
    bg.addColorStop(1, rgba(theme.outlineColor, 0.92));
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = Math.max(1.4, size * 0.015);
    ctx.strokeStyle = pressed ? '#FFFFFF' : accent;
    ctx.stroke();

    // Yellow corner accent brackets (CraftPixel neo-cyber signature)
    drawCyberCornerBrackets(ctx, cx, cy, r * 0.86, theme.reloadAccent, Math.max(1.8, size * 0.02));
    drawCyberRotatingArcs(ctx, cx, cy, r * 0.7, theme.reloadAccent, accent, animPhase, Math.max(1, size * 0.009), 2);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.86, accent, 0.74, animPhase, theme.reloadAccent);
    drawBulletBurstIcon(ctx, cx, cy + iconOffsetY, iconR * 0.95, theme.iconColor, accent);
  } else if (styleId === 'crosshair_core') {
    const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.28, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', pressed ? 0.72 : 0.6));
    g.addColorStop(0.36, rgba(accent, pressed ? 0.88 : 0.74));
    g.addColorStop(0.84, rgba(shade(accent, -36), 0.78));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.76));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawIridescentRim(ctx, cx, cy, r, accent, Math.max(1.5, size * 0.017), 0.2);
    drawIridescentRim(ctx, cx, cy, r * 0.89, '#FFFFFF', Math.max(0.7, size * 0.006), 0);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.96, accent, pressed ? 0.78 : 1.0, animPhase, theme.joystickAccent);
    drawCrosshairIcon(ctx, cx, cy + iconOffsetY, iconR, theme.iconColor, accent, Math.max(1.8, size * 0.022));
    drawSparkleStar(ctx, cx + r * 0.56, cy - r * 0.56, r * (0.1 + pulse * 0.05), '#FFFFFF', 0.9);
  } else if (styleId === 'burst_flame') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(animPhase * Math.PI * 2 * 0.25);
    traceScallopedRosette(ctx, 0, 0, r * 1.04, r * 0.92, 12);
    const outer = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.05);
    outer.addColorStop(0, rgba(accent, 0.45));
    outer.addColorStop(1, rgba('#FFF8DC', 0.62));
    ctx.fillStyle = outer;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = rgba('#FFFFFF', 0.75);
    ctx.stroke();
    ctx.restore();

    const g = ctx.createRadialGradient(cx - r * 0.18, cy - r * 0.26, r * 0.06, cx, cy, r * 0.9);
    g.addColorStop(0, rgba('#FFFBEB', 0.66));
    g.addColorStop(0.4, rgba(accent, pressed ? 0.92 : 0.78));
    g.addColorStop(1, rgba(shade(accent, -52), 0.84));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawFiligreeRing(ctx, cx, cy, r * 0.88, accent, Math.max(1.3, size * 0.015));
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.86, accent, 0.96, animPhase, '#FDE68A');
    drawBulletBurstIcon(ctx, cx, cy + iconOffsetY, iconR * 0.96, theme.iconColor, accent);
  } else if (styleId === 'tactical_trigger') {
    traceRoundedPoly(ctx, cx, cy, r * 1.04, 8, 0.2, Math.PI / 8);
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, rgba('#FFFFFF', 0.56));
    g.addColorStop(0.38, rgba(accent, pressed ? 0.88 : 0.7));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.78));
    ctx.fillStyle = g;
    ctx.fill();

    const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rim.addColorStop(0, 'rgba(255,255,255,0.94)');
    rim.addColorStop(0.5, mixHex(accent, '#FDE68A', 0.35));
    rim.addColorStop(1, 'rgba(255,255,255,0.82)');
    ctx.lineWidth = Math.max(1.4, size * 0.016);
    ctx.strokeStyle = rim;
    ctx.stroke();

    drawCyberRotatingArcs(ctx, cx, cy, r * 0.82, '#FFFFFF', accent, animPhase * 0.5, Math.max(0.8, size * 0.007), 4);
    drawFacetedGem(ctx, cx, cy - r * 0.92, r * 0.08, accent, theme.outlineColor, 0);
    drawFacetedGem(ctx, cx, cy + r * 0.92, r * 0.08, accent, theme.outlineColor, 0);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.84, accent, 0.9, animPhase, theme.joystickAccent);
    drawCrosshairIcon(ctx, cx, cy + iconOffsetY, iconR * 0.9, theme.iconColor, accent, Math.max(1.7, size * 0.02));
  } else if (styleId === 'plasma_ring') {
    const g = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', pressed ? 0.82 : 0.56));
    g.addColorStop(0.45, rgba(accent, pressed ? 0.78 : 0.52));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.58));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawCyberRotatingArcs(ctx, cx, cy, r * 0.96, accent, '#FFFFFF', animPhase, Math.max(2, size * 0.021), 3);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.9, accent, 0.9, animPhase, theme.joystickAccent);
    drawBulletBurstIcon(ctx, cx, cy + iconOffsetY, iconR * 0.9, theme.iconColor, accent);
    drawSparkleStar(ctx, cx - r * 0.62, cy - r * 0.42, r * (0.09 + pulse * 0.04), '#FFFFFF', 0.9);
  } else if (styleId === 'arcane_sigil') {
    const g = ctx.createRadialGradient(cx, cy - r * 0.18, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', 0.54));
    g.addColorStop(0.45, rgba(accent, pressed ? 0.76 : 0.52));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.72));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawFiligreeRing(ctx, cx, cy, r * 0.95, accent, Math.max(1.8, size * 0.02));
    drawFiligreeRing(ctx, cx, cy, r * 0.79, accent, Math.max(0.7, size * 0.006));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(animPhase * Math.PI * 2 * 0.5);
    traceRegularPoly(ctx, 0, 0, r * 0.78, 4, Math.PI / 4);
    ctx.lineWidth = Math.max(0.7, size * 0.0055);
    ctx.strokeStyle = rgba('#FFF8DC', 0.55);
    ctx.stroke();
    ctx.restore();

    drawCrystalGlassFinish(ctx, cx, cy, r * 0.92, accent, 0.92, animPhase, '#FDE68A');
    drawArcaneStarIcon(ctx, cx, cy + iconOffsetY, iconR * (0.94 + pulse * 0.06), theme.iconColor, accent);
  } else {
    const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.26, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', 0.66));
    g.addColorStop(0.38, rgba(accent, pressed ? 0.9 : 0.74));
    g.addColorStop(1, rgba(shade(accent, -52), 0.85));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawFiligreeRing(ctx, cx, cy, r * 0.96, accent, Math.max(2.2, size * 0.026));
    ctx.lineWidth = lw * 0.65;
    ctx.strokeStyle = rgba(theme.outlineColor, 0.45);
    ctx.stroke();

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      drawFacetedGem(ctx, cx + Math.cos(a) * r * 0.96, cy + Math.sin(a) * r * 0.96, r * 0.072, accent, theme.outlineColor, a);
    }

    drawCrystalGlassFinish(ctx, cx, cy, r * 0.88, accent, 0.98, animPhase, '#FDE68A');
    drawCrosshairIcon(ctx, cx, cy + iconOffsetY, iconR * 0.84, theme.iconColor, accent, Math.max(1.6, size * 0.02));
  }

  if (theme.showLabels) {
    drawButtonLabel(ctx, cx, cy + r * 0.56, 'شلیک', size, theme.iconColor, theme.outlineColor);
  }

  ctx.restore();
}

// =========================================================================
// RELOAD BUTTON & PROGRESS RING (animPhase in [0, 1))
// =========================================================================

function drawTwinArrowsIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  accent: string,
  lw: number,
  rotationRad = 0
) {
  withIconGlow(ctx, r, accent, () => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotationRad);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    const rad = r * 0.62;
    const head = r * 0.28;

    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI);
      ctx.beginPath();
      ctx.arc(0, 0, rad, -Math.PI * 0.76, -Math.PI * 0.12);
      ctx.stroke();

      const tipAngle = -Math.PI * 0.12;
      const tipX = Math.cos(tipAngle) * rad;
      const tipY = Math.sin(tipAngle) * rad;
      ctx.beginPath();
      ctx.moveTo(tipX + head * 0.18, tipY + head * 0.46);
      ctx.lineTo(tipX - head * 0.64, tipY - head * 0.12);
      ctx.lineTo(tipX + head * 0.58, tipY - head * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  });
}

function drawCylinderIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  accent: string,
  holeColor: string,
  rotationRad = 0
) {
  withIconGlow(ctx, r, accent, () => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotationRad);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fillStyle = rgba(color, 0.92);
    ctx.fill();

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const hx = Math.cos(a) * r * 0.37;
      const hy = Math.sin(a) * r * 0.37;
      ctx.beginPath();
      ctx.arc(hx, hy, r * 0.145, 0, Math.PI * 2);
      ctx.fillStyle = rgba(holeColor, 0.72);
      ctx.fill();
      ctx.lineWidth = Math.max(0.6, r * 0.03);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
    ctx.fillStyle = rgba(holeColor, 0.75);
    ctx.fill();
    ctx.restore();
  });
}

export function drawReloadButton(
  ctx: CanvasRenderingContext2D,
  styleId: ReloadButtonStyleId,
  theme: MobileControlsTheme,
  size: number,
  pressed: boolean,
  progress?: number,
  animPhase = 0
) {
  const cx = size / 2;
  const cy = size / 2 + (pressed ? size * 0.012 : 0);
  const r = size * (pressed ? 0.382 : 0.408);
  const lw = Math.max(0.9, size * 0.02 * FIXED_OUTLINE_SCALE);
  const accent = theme.reloadAccent;
  const pulse = 0.5 + 0.5 * Math.sin(animPhase * Math.PI * 2);
  const isReloading = typeof progress === 'number' && progress > 0 && progress < 1;
  const spinSpeed = isReloading ? 3 : 1;

  ctx.save();
  drawSoftAura(ctx, cx, cy, r, size, pressed, accent, theme.glowEnabled, pulse);

  const iconOffsetY = theme.showLabels ? -r * 0.12 : 0;
  const iconR = r * (theme.showLabels ? 0.46 : 0.54);

  if (styleId === 'cyber_sync') {
    const bg = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    bg.addColorStop(0, rgba(accent, pressed ? 0.65 : 0.28 + pulse * 0.14));
    bg.addColorStop(0.6, rgba(theme.surfaceSecondary, 0.76));
    bg.addColorStop(1, rgba(theme.outlineColor, 0.9));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();

    drawCyberRotatingArcs(ctx, cx, cy, r * 0.98, accent, theme.joystickAccent, animPhase * spinSpeed, Math.max(1.8, size * 0.02), 2);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.88, accent, 0.76, animPhase, theme.joystickAccent);
    drawTwinArrowsIcon(
      ctx,
      cx,
      cy + iconOffsetY,
      iconR,
      theme.iconColor,
      accent,
      Math.max(1.8, size * 0.024),
      animPhase * Math.PI * 2 * (isReloading ? 2 : 0.5)
    );
  } else if (styleId === 'cyber_cell') {
    traceRoundedPoly(ctx, cx, cy, r * 1.03, 8, 0.16, Math.PI / 8);
    const bg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    bg.addColorStop(0, rgba(theme.surfaceSecondary, 0.84));
    bg.addColorStop(1, rgba(theme.outlineColor, 0.92));
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = Math.max(1.3, size * 0.015);
    ctx.strokeStyle = rgba(accent, 0.84);
    ctx.stroke();

    drawCyberCornerBrackets(ctx, cx, cy, r * 0.86, theme.joystickAccent, Math.max(1.5, size * 0.016));
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.84, accent, 0.72, animPhase, theme.joystickAccent);
    drawBatteryCellIcon(ctx, cx, cy + iconOffsetY, iconR * 0.85, theme.iconColor, accent, isReloading ? progress! : pulse);
  } else if (styleId === 'twin_arrows') {
    const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.26, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', pressed ? 0.68 : 0.56));
    g.addColorStop(0.4, rgba(accent, pressed ? 0.88 : 0.72));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.74));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawIridescentRim(ctx, cx, cy, r, accent, Math.max(1.4, size * 0.016), 0.18);
    drawIridescentRim(ctx, cx, cy, r * 0.89, '#FFFFFF', Math.max(0.7, size * 0.006), 0);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.95, accent, 0.98, animPhase, theme.joystickAccent);
    drawTwinArrowsIcon(
      ctx,
      cx,
      cy + iconOffsetY,
      iconR,
      theme.iconColor,
      accent,
      Math.max(1.8, size * 0.024),
      isReloading ? animPhase * Math.PI * 4 : 0
    );
    drawSparkleStar(ctx, cx + r * 0.54, cy - r * 0.54, r * (0.09 + pulse * 0.04), '#FFFFFF', 0.9);
  } else if (styleId === 'chamber_cyl') {
    const g = ctx.createRadialGradient(cx - r * 0.18, cy - r * 0.22, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', 0.48));
    g.addColorStop(0.5, rgba(accent, 0.34));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.68));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawIridescentRim(ctx, cx, cy, r, accent, Math.max(1.5, size * 0.017), 0.15);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.92, accent, 0.88, animPhase, theme.joystickAccent);
    drawCylinderIcon(
      ctx,
      cx,
      cy + iconOffsetY,
      iconR,
      theme.iconColor,
      accent,
      theme.surfaceColor,
      animPhase * Math.PI * 2 * (isReloading ? 2 : 0.35)
    );
  } else if (styleId === 'arc_reactor') {
    const g = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', 0.58));
    g.addColorStop(0.45, rgba(accent, pressed ? 0.72 : 0.42));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.58));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawCyberRotatingArcs(ctx, cx, cy, r * 0.95, accent, '#FFFFFF', animPhase * spinSpeed, Math.max(1.8, size * 0.02), 4);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.88, accent, 0.88, animPhase, theme.joystickAccent);
    drawTwinArrowsIcon(ctx, cx, cy + iconOffsetY, iconR * 0.92, theme.iconColor, accent, Math.max(1.6, size * 0.022));
    drawSparkleStar(ctx, cx - r * 0.54, cy - r * 0.54, r * 0.11, '#FFFFFF', 0.88);
  } else if (styleId === 'rune_cycle') {
    const g = ctx.createRadialGradient(cx, cy - r * 0.16, r * 0.06, cx, cy, r);
    g.addColorStop(0, rgba('#FFFFFF', 0.52));
    g.addColorStop(0.45, rgba(accent, 0.44));
    g.addColorStop(1, rgba(theme.surfaceColor, 0.72));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawFiligreeRing(ctx, cx, cy, r * 0.95, accent, Math.max(1.7, size * 0.019));
    for (let i = 0; i < 4; i++) {
      const a = animPhase * Math.PI * 2 * 0.25 + (i * Math.PI) / 2;
      drawFacetedGem(ctx, cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95, r * 0.095, accent, theme.outlineColor, a);
    }

    drawCrystalGlassFinish(ctx, cx, cy, r * 0.88, accent, 0.92, animPhase, '#FDE68A');
    drawTwinArrowsIcon(ctx, cx, cy + iconOffsetY, iconR * 0.86, theme.iconColor, accent, Math.max(1.6, size * 0.022));
  } else if (styleId === 'minimal_sync') {
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, 'rgba(255,255,255,0.44)');
    g.addColorStop(0.48, rgba(accent, 0.22));
    g.addColorStop(1, 'rgba(255,255,255,0.3)');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    drawIridescentRim(ctx, cx, cy, r, accent, Math.max(1.3, size * 0.015), 0.12);
    drawCrystalGlassFinish(ctx, cx, cy, r * 0.94, '#FFFFFF', 0.96, animPhase, accent);
    drawTwinArrowsIcon(
      ctx,
      cx,
      cy + iconOffsetY,
      iconR * 0.9,
      theme.iconColor,
      accent,
      Math.max(1.5, size * 0.02),
      isReloading ? animPhase * Math.PI * 4 : 0
    );
  } else {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(animPhase * Math.PI * 2 * 0.2);
    traceScallopedRosette(ctx, 0, 0, r * 1.04, r * 0.89, 10);
    const gold = ctx.createLinearGradient(-r, -r, r, r);
    gold.addColorStop(0, '#FFF8DC');
    gold.addColorStop(0.45, '#F6D365');
    gold.addColorStop(1, '#D4A753');
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.lineWidth = lw * 0.7;
    ctx.strokeStyle = rgba(theme.outlineColor, 0.45);
    ctx.stroke();
    ctx.restore();

    const g = ctx.createRadialGradient(cx - r * 0.18, cy - r * 0.24, r * 0.06, cx, cy, r * 0.78);
    g.addColorStop(0, rgba('#FFFFFF', 0.7));
    g.addColorStop(0.42, rgba(accent, pressed ? 0.9 : 0.76));
    g.addColorStop(1, rgba(shade(accent, -46), 0.86));
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.77, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(0.8, size * 0.008);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.stroke();

    drawCrystalGlassFinish(ctx, cx, cy, r * 0.76, accent, 0.96, animPhase, '#FDE68A');
    drawTwinArrowsIcon(ctx, cx, cy + iconOffsetY, iconR * 0.84, theme.iconColor, accent, Math.max(1.6, size * 0.022));
  }

  if (theme.showLabels) {
    drawButtonLabel(ctx, cx, cy + r * 0.56, 'ریلود', size, theme.iconColor, theme.outlineColor);
  }

  if (isReloading) {
    ctx.save();
    ctx.shadowColor = rgba(accent, 0.88);
    ctx.shadowBlur = size * 0.06;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.99, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress!);
    ctx.lineWidth = Math.max(2.6, size * 0.032);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawReloadProgressRing(
  ctx: CanvasRenderingContext2D,
  styleId: ReloadButtonStyleId,
  theme: MobileControlsTheme,
  size: number
) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.452;
  const lw = Math.max(3.5, size * 0.05 * (styleId === 'minimal_sync' ? 0.72 : 1));
  ctx.save();
  ctx.shadowColor = rgba(theme.reloadAccent, 0.82);
  ctx.shadowBlur = size * 0.045;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = lw;
  ctx.strokeStyle = mixHex(theme.reloadAccent, '#FFFFFF', 0.35);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(1.8, lw * 0.38);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.stroke();
  ctx.restore();
}

// =========================================================================
// CANVAS FACTORIES (static layers + rotating rings + 8-frame anim sheets)
// =========================================================================

export function renderControlAssetCanvas(
  kind: ControlAssetKind,
  selection: MobileControlSelection,
  size: number
): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size);
  const { joystickStyle, fireStyle, reloadStyle, theme } = selection;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.415;

  switch (kind) {
    case 'joystick_base':
      drawJoystickBase(ctx, joystickStyle, theme, size, 0);
      break;
    case 'joystick_ring_anim':
      drawCyberRotatingArcs(
        ctx,
        cx,
        cy,
        r * 1.03,
        theme.joystickAccent,
        theme.reloadAccent,
        0,
        Math.max(2, size * 0.018),
        3
      );
      break;
    case 'joystick_knob':
      drawJoystickKnob(ctx, joystickStyle, theme, size, false, 0);
      break;
    case 'joystick_knob_active':
      drawJoystickKnob(ctx, joystickStyle, theme, size, true, 0);
      break;
    case 'btn_fire_normal':
      drawFireButton(ctx, fireStyle, theme, size, false, 0);
      break;
    case 'btn_fire_pressed':
      drawFireButton(ctx, fireStyle, theme, size, true, 0);
      break;
    case 'btn_fire_ring_anim':
      drawCyberRotatingArcs(
        ctx,
        cx,
        cy,
        r * 1.06,
        theme.fireAccent,
        theme.joystickAccent,
        0,
        Math.max(2, size * 0.02),
        3
      );
      break;
    case 'btn_reload_normal':
      drawReloadButton(ctx, reloadStyle, theme, size, false, undefined, 0);
      break;
    case 'btn_reload_pressed':
      drawReloadButton(ctx, reloadStyle, theme, size, true, undefined, 0);
      break;
    case 'btn_reload_ring':
      drawReloadProgressRing(ctx, reloadStyle, theme, size);
      break;
  }
  return canvas;
}

export function renderAnimatedStripCanvas(
  target: 'joystick_base' | 'btn_fire' | 'btn_reload',
  selection: MobileControlSelection,
  frameSize: number,
  frameCount = 8
): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = frameSize * frameCount;
  sheet.height = frameSize;
  const ctx = sheet.getContext('2d')!;
  ctx.clearRect(0, 0, sheet.width, sheet.height);

  for (let i = 0; i < frameCount; i++) {
    const phase = i / frameCount;
    ctx.save();
    ctx.translate(i * frameSize, 0);
    if (target === 'joystick_base') {
      drawJoystickBase(ctx, selection.joystickStyle, selection.theme, frameSize, phase);
    } else if (target === 'btn_fire') {
      drawFireButton(ctx, selection.fireStyle, selection.theme, frameSize, false, phase);
    } else {
      drawReloadButton(ctx, selection.reloadStyle, selection.theme, frameSize, false, undefined, phase);
    }
    ctx.restore();
  }
  return sheet;
}

// =========================================================================
// GODOT 4 SCRIPT & EXPORT BUNDLE (with real 60 FPS procedural animations!)
// =========================================================================

export function buildGodotMobileHudScript(
  selection: MobileControlSelection,
  ext: 'webp' | 'png',
  size: number
): string {
  return `extends CanvasLayer
# کنترلر لمسی انیمیشنی آماده Godot 4 (سبک سایبرپانک شیشه‌ای فانتزی)
# مدل جوی‌استیک: ${selection.joystickStyle} | شلیک: ${selection.fireStyle} | ریلود: ${selection.reloadStyle}
# خروجی (${size}x${size}):
#   textures/joystick_base.${ext}, joystick_ring_anim.${ext}, joystick_knob.${ext}, joystick_knob_active.${ext}
#   textures/btn_fire_normal.${ext}, btn_fire_pressed.${ext}, btn_fire_ring_anim.${ext}
#   textures/btn_reload_normal.${ext}, btn_reload_pressed.${ext}, btn_reload_ring.${ext}
#   anim_sheets/*_8f.${ext} (شیت ۸ فریمی انیمیشنی برای AnimatedSprite2D)

signal joystick_changed(vec: Vector2)
signal fire_pressed
signal fire_released
signal reload_pressed

@export var textures_dir: String = "res://assets/ui/mobile_controls/textures"
@export var player_node: NodePath
@export var joystick_size: float = 172.0
@export var fire_button_size: float = 116.0
@export var reload_button_size: float = 86.0
@export var side_margin: float = 40.0
@export var bottom_margin: float = 36.0
@export var deadzone: float = 0.14
@export var dynamic_joystick: bool = false
@export var enable_idle_animations: bool = true
@export var ring_spin_speed: float = 1.25

var _joy_base: TextureRect
var _joy_ring: TextureRect
var _joy_knob: TextureRect
var _joy_tex_normal: Texture2D
var _joy_tex_active: Texture2D
var _fire_btn: TextureButton
var _fire_ring: TextureRect
var _reload_btn: TextureButton
var _reload_ring: TextureProgressBar
var _ammo_label: Label

var _joy_touch_index: int = -1
var _joy_center: Vector2 = Vector2.ZERO
var _joy_radius: float = 64.0
var _joy_vector: Vector2 = Vector2.ZERO
var _player: Node = null

var _anim_time: float = 0.0
var _reload_duration: float = 0.0
var _reload_elapsed: float = 0.0

func _ready() -> void:
\tlayer = 20
\t_joy_radius = joystick_size * 0.42
\tif not player_node.is_empty():
\t\t_player = get_node_or_null(player_node)
\t_build_controls()
\tget_viewport().size_changed.connect(_layout_controls)
\t_layout_controls()

func _load_tex(file_name: String) -> Texture2D:
\tvar path := textures_dir.path_join(file_name)
\tif ResourceLoader.exists(path):
\t\treturn load(path) as Texture2D
\treturn null

func _build_controls() -> void:
\t# جوی‌استیک لمسی + حلقه چرخان انیمیشنی
\t_joy_base = TextureRect.new()
\t_joy_base.name = "JoystickBase"
\t_joy_base.texture = _load_tex("joystick_base.${ext}")
\t_joy_base.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\t_joy_base.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
\t_joy_base.size = Vector2(joystick_size, joystick_size)
\t_joy_base.mouse_filter = Control.MOUSE_FILTER_IGNORE
\tadd_child(_joy_base)

\t_joy_ring = TextureRect.new()
\t_joy_ring.name = "JoystickAnimRing"
\t_joy_ring.texture = _load_tex("joystick_ring_anim.${ext}")
\t_joy_ring.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\t_joy_ring.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
\t_joy_ring.size = Vector2(joystick_size, joystick_size)
\t_joy_ring.pivot_offset = _joy_ring.size * 0.5
\t_joy_ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
\t_joy_base.add_child(_joy_ring)

\t_joy_tex_normal = _load_tex("joystick_knob.${ext}")
\t_joy_tex_active = _load_tex("joystick_knob_active.${ext}")
\t_joy_knob = TextureRect.new()
\t_joy_knob.name = "JoystickKnob"
\t_joy_knob.texture = _joy_tex_normal
\t_joy_knob.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\t_joy_knob.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
\tvar knob_size := joystick_size * 0.56
\t_joy_knob.size = Vector2(knob_size, knob_size)
\t_joy_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
\t_joy_base.add_child(_joy_knob)

\t# دکمه شلیک + حلقه انرژی چرخان
\t_fire_btn = TextureButton.new()
\t_fire_btn.name = "FireButton"
\t_fire_btn.texture_normal = _load_tex("btn_fire_normal.${ext}")
\t_fire_btn.texture_pressed = _load_tex("btn_fire_pressed.${ext}")
\t_fire_btn.ignore_texture_size = true
\t_fire_btn.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
\t_fire_btn.size = Vector2(fire_button_size, fire_button_size)
\t_fire_btn.pivot_offset = _fire_btn.size * 0.5
\t_fire_btn.button_down.connect(_on_fire_down)
\t_fire_btn.button_up.connect(_on_fire_up)
\tadd_child(_fire_btn)

\t_fire_ring = TextureRect.new()
\t_fire_ring.name = "FireAnimRing"
\t_fire_ring.texture = _load_tex("btn_fire_ring_anim.${ext}")
\t_fire_ring.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
\t_fire_ring.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
\t_fire_ring.size = Vector2(fire_button_size * 1.12, fire_button_size * 1.12)
\t_fire_ring.position = Vector2(-fire_button_size * 0.06, -fire_button_size * 0.06)
\t_fire_ring.pivot_offset = _fire_ring.size * 0.5
\t_fire_ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
\t_fire_btn.add_child(_fire_ring)

\t# دکمه ریلود + حلقه پیشرفت چرخان
\t_reload_btn = TextureButton.new()
\t_reload_btn.name = "ReloadButton"
\t_reload_btn.texture_normal = _load_tex("btn_reload_normal.${ext}")
\t_reload_btn.texture_pressed = _load_tex("btn_reload_pressed.${ext}")
\t_reload_btn.ignore_texture_size = true
\t_reload_btn.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
\t_reload_btn.size = Vector2(reload_button_size, reload_button_size)
\t_reload_btn.pivot_offset = _reload_btn.size * 0.5
\t_reload_btn.pressed.connect(_on_reload_pressed)
\tadd_child(_reload_btn)

\t_reload_ring = TextureProgressBar.new()
\t_reload_ring.name = "ReloadRing"
\t_reload_ring.fill_mode = TextureProgressBar.FILL_CLOCKWISE
\t_reload_ring.texture_progress = _load_tex("btn_reload_ring.${ext}")
\t_reload_ring.nine_patch_stretch = true
\t_reload_ring.min_value = 0.0
\t_reload_ring.max_value = 100.0
\t_reload_ring.value = 0.0
\t_reload_ring.visible = false
\t_reload_ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
\t_reload_ring.size = Vector2(reload_button_size + 12.0, reload_button_size + 12.0)
\t_reload_ring.position = Vector2(-6.0, -6.0)
\t_reload_btn.add_child(_reload_ring)

\t_ammo_label = Label.new()
\t_ammo_label.name = "AmmoLabel"
\t_ammo_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
\t_ammo_label.add_theme_font_size_override("font_size", 14)
\t_ammo_label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
\t_ammo_label.add_theme_constant_override("outline_size", 3)
\t_ammo_label.text = ""
\t_reload_btn.add_child(_ammo_label)

func _layout_controls() -> void:
\tvar vp := get_viewport().get_visible_rect().size
\t_joy_base.position = Vector2(side_margin, vp.y - joystick_size - bottom_margin)
\t_joy_center = _joy_base.position + _joy_base.size * 0.5
\t_reset_knob()

\t_fire_btn.position = Vector2(vp.x - fire_button_size - side_margin, vp.y - fire_button_size - bottom_margin)
\t_reload_btn.position = Vector2(
\t\t_fire_btn.position.x - reload_button_size - 22.0,
\t\t_fire_btn.position.y + fire_button_size - reload_button_size - 6.0
\t)
\t_ammo_label.size = Vector2(reload_button_size, 20.0)
\t_ammo_label.position = Vector2(0.0, -24.0)

func _process(delta: float) -> void:
\t_anim_time += delta
\tif enable_idle_animations:
\t\t_joy_ring.rotation += delta * ring_spin_speed * (1.8 if _joy_touch_index != -1 else 0.9)
\t\t_fire_ring.rotation -= delta * ring_spin_speed * 1.15
\t\tvar pulse := 1.0 + sin(_anim_time * 3.8) * 0.032
\t\t_fire_ring.scale = Vector2(pulse, pulse)
\t\t_joy_ring.modulate.a = 0.78 + sin(_anim_time * 3.2) * 0.2

\tif _reload_duration > 0.0:
\t\t_reload_elapsed += delta
\t\tvar pct := clampf(_reload_elapsed / _reload_duration, 0.0, 1.0)
\t\t_reload_ring.value = pct * 100.0
\t\t_reload_btn.rotation += delta * 4.5
\t\tif pct >= 1.0:
\t\t\t_reload_duration = 0.0
\t\t\t_reload_ring.visible = false
\t\t\t_reload_ring.value = 0.0
\t\t\t_reload_btn.rotation = 0.0

func _input(event: InputEvent) -> void:
\tvar vp := get_viewport().get_visible_rect().size
\tif event is InputEventScreenTouch:
\t\tvar te := event as InputEventScreenTouch
\t\tif te.pressed and _joy_touch_index == -1 and te.position.x < vp.x * 0.5:
\t\t\tif dynamic_joystick:
\t\t\t\t_joy_center = te.position
\t\t\t\t_joy_base.position = _joy_center - _joy_base.size * 0.5
\t\t\t_joy_touch_index = te.index
\t\t\tif _joy_tex_active:
\t\t\t\t_joy_knob.texture = _joy_tex_active
\t\t\t_update_joystick(te.position)
\t\telif not te.pressed and te.index == _joy_touch_index:
\t\t\t_joy_touch_index = -1
\t\t\t_reset_knob()
\telif event is InputEventScreenDrag:
\t\tvar de := event as InputEventScreenDrag
\t\tif de.index == _joy_touch_index:
\t\t\t_update_joystick(de.position)

func _update_joystick(screen_pos: Vector2) -> void:
\tvar delta := screen_pos - _joy_center
\tvar dist := delta.length()
\tvar clamped := delta if dist <= _joy_radius else delta.normalized() * _joy_radius
\t_joy_knob.position = (_joy_base.size - _joy_knob.size) * 0.5 + clamped
\tvar raw_vec := clamped / _joy_radius
\t_joy_vector = Vector2.ZERO if raw_vec.length() < deadzone else raw_vec
\tjoystick_changed.emit(_joy_vector)
\tif _player and _player.has_method("set_joystick_vector"):
\t\t_player.call("set_joystick_vector", _joy_vector)

func _reset_knob() -> void:
\t_joy_knob.position = (_joy_base.size - _joy_knob.size) * 0.5
\tif _joy_tex_normal:
\t\t_joy_knob.texture = _joy_tex_normal
\t_joy_vector = Vector2.ZERO
\tjoystick_changed.emit(Vector2.ZERO)
\tif _player and _player.has_method("set_joystick_vector"):
\t\t_player.call("set_joystick_vector", Vector2.ZERO)

func _on_fire_down() -> void:
\tcreate_tween().tween_property(_fire_btn, "scale", Vector2(0.92, 0.92), 0.06)
\tfire_pressed.emit()
\tif _player and _player.has_method("press_fire"):
\t\t_player.call("press_fire")

func _on_fire_up() -> void:
\tcreate_tween().tween_property(_fire_btn, "scale", Vector2.ONE, 0.09)
\tfire_released.emit()
\tif _player and _player.has_method("release_fire"):
\t\t_player.call("release_fire")

func _on_reload_pressed() -> void:
\tvar tw := create_tween()
\ttw.tween_property(_reload_btn, "scale", Vector2(0.9, 0.9), 0.06)
\ttw.tween_property(_reload_btn, "scale", Vector2.ONE, 0.1)
\treload_pressed.emit()
\tif _player and _player.has_method("trigger_reload"):
\t\t_player.call("trigger_reload")

func start_reload_progress(duration_sec: float) -> void:
\t_reload_duration = maxf(0.1, duration_sec)
\t_reload_elapsed = 0.0
\t_reload_ring.value = 0.0
\t_reload_ring.visible = true

func set_ammo(current_ammo: int, max_ammo: int) -> void:
\t_ammo_label.text = "%d / %d" % [current_ammo, max_ammo]

func get_joystick_vector() -> Vector2:
\treturn _joy_vector
`;
}

export function buildMobileControlsReadme(
  selection: MobileControlSelection,
  ext: 'webp' | 'png',
  size: number
): string {
  return `راهنمای استفاده از دکمه‌های لمسی انیمیشنی در Godot 4
=====================================================

۱. پوشه‌های textures/ و anim_sheets/ را داخل پروژه Godot کپی کنید:
   res://assets/ui/mobile_controls/textures/
   res://assets/ui/mobile_controls/anim_sheets/

۲. فایل mobile_hud_controls.gd را کنار آن‌ها قرار دهید:
   res://assets/ui/mobile_controls/mobile_hud_controls.gd

۳. در Scene اصلی بازی یک نود CanvasLayer بسازید و اسکریپت بالا را
   به آن Attach کنید و فیلد Player Node را به کاراکتر وصل نمایید.

۴. انیمیشن‌های آماده در همین اسکریپت:
   - چرخش خودکار و روان حلقه‌های نئونی جوی‌استیک و دکمه شلیک (۶۰ فریم بر ثانیه)
   - افکت ضربه (Scale Bounce) روی فشردن دکمه‌های شلیک و ریلود
   - چرخش خودکار دکمه ریلود همراه با حلقه پیشرفت در هنگام پر کردن خشاب
   - فایل‌های ۸ فریمی آماده در پوشه anim_sheets/ در صورت استفاده با AnimatedSprite2D
   - شیدر اختصاصی glass_neon_button.gdshader برای افکت شیشه‌ای نئونی متحرک روی کنترلرها (سازگار با Compatibility Renderer)

مشخصات خروجی فعلی:
- اندازه تصویر: ${size}x${size} (${ext.toUpperCase()} با پس‌زمینه شفاف)
- ضخامت حاشیه: 0.5 (ثابت)
- مدل جوی‌استیک: ${selection.joystickStyle}
- مدل دکمه شلیک: ${selection.fireStyle}
- مدل دکمه ریلود: ${selection.reloadStyle}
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

export async function downloadControlTexture(
  kind: ControlAssetKind,
  selection: MobileControlSelection,
  size: number,
  format: ExportImageFormat = DEFAULT_IMAGE_FORMAT,
  quality: number = DEFAULT_IMAGE_QUALITY
): Promise<void> {
  const canvas = renderControlAssetCanvas(kind, selection, size);
  const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
  triggerBlobDownload(blob, `${kind}_${size}px.${ext}`);
}

export function buildGodotGlassNeonShader(selection: MobileControlSelection): string {
  return `shader_type canvas_item;
// شیدر Glassmorphism نئونی متحرک برای کنترلرهای موبایل در Godot 4 (سازگار با Compatibility Renderer)

uniform vec4 neon_color_a : source_color = vec4(${parseHex(selection.theme.joystickAccent).map((v) => (v / 255).toFixed(3)).join(', ')}, 1.0);
uniform vec4 neon_color_b : source_color = vec4(${parseHex(selection.theme.fireAccent).map((v) => (v / 255).toFixed(3)).join(', ')}, 1.0);
uniform float sheen_speed : hint_range(0.1, 3.0) = 0.75;
uniform float sheen_strength : hint_range(0.0, 0.6) = 0.26;
uniform float rim_glow : hint_range(0.0, 1.0) = 0.38;

void fragment() {
\tvec4 tex = texture(TEXTURE, UV);
\tif (tex.a < 0.02) {
\t\tCOLOR = tex;
\t} else {
\t\tvec2 p = UV - vec2(0.5);
\t\tfloat dist = length(p) * 2.0;
\t\tfloat angle = atan(p.y, p.x);

\t\t// درخشش چرخان نئونی روی لبه شیشه
\t\tfloat wave = 0.5 + 0.5 * sin(angle * 2.0 - TIME * sheen_speed * 2.6);
\t\tvec3 neon = mix(neon_color_a.rgb, neon_color_b.rgb, wave);
\t\tfloat edge = smoothstep(0.68, 0.98, dist);

\t\t// عبور نور مورب روی شیشه
\t\tfloat sweep_pos = fract(TIME * sheen_speed * 0.45) * 2.6 - 1.3;
\t\tfloat diag = (p.x * 0.85 + p.y * 0.52) - sweep_pos;
\t\tfloat beam = exp(-diag * diag * 28.0) * sheen_strength;

\t\tvec3 col = tex.rgb + neon * edge * rim_glow * 0.55 + vec3(beam);
\t\tCOLOR = vec4(col, tex.a);
\t}
}
`;
}

export async function downloadMobileControlsZipBundle(
  selection: MobileControlSelection,
  size: number,
  format: ExportImageFormat = DEFAULT_IMAGE_FORMAT,
  quality: number = DEFAULT_IMAGE_QUALITY
): Promise<{ totalFiles: number; totalBytes: number; ext: 'webp' | 'png' }> {
  const zip = new JSZip();
  const texturesFolder = zip.folder('textures')!;
  const sheetsFolder = zip.folder('anim_sheets')!;
  const extTarget = getFormatExt(format);
  let actualExt: 'webp' | 'png' = extTarget;

  const kinds: ControlAssetKind[] = [
    'joystick_base',
    'joystick_ring_anim',
    'joystick_knob',
    'joystick_knob_active',
    'btn_fire_normal',
    'btn_fire_pressed',
    'btn_fire_ring_anim',
    'btn_reload_normal',
    'btn_reload_pressed',
    'btn_reload_ring',
  ];

  const fileEntries: { id: string; file: string; bytes: number }[] = [];
  let totalBytes = 0;

  for (const kind of kinds) {
    const canvas = renderControlAssetCanvas(kind, selection, size);
    const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
    actualExt = ext;
    const filename = `${kind}.${ext}`;
    texturesFolder.file(filename, blob, {
      compression: ext === 'webp' ? 'STORE' : 'DEFLATE',
    });
    fileEntries.push({ id: kind, file: `textures/${filename}`, bytes: blob.size });
    totalBytes += blob.size;
  }

  // Export 8-frame horizontal animated sprite sheets for Godot AnimatedSprite2D users
  const sheetFrameSize = Math.min(256, size);
  const sheetTargets: ('joystick_base' | 'btn_fire' | 'btn_reload')[] = [
    'joystick_base',
    'btn_fire',
    'btn_reload',
  ];
  for (const t of sheetTargets) {
    const sheetCanvas = renderAnimatedStripCanvas(t, selection, sheetFrameSize, 8);
    const { blob, ext } = await canvasToEncodedBlob(sheetCanvas, format, quality);
    const filename = `${t}_anim_8f.${ext}`;
    sheetsFolder.file(filename, blob, {
      compression: ext === 'webp' ? 'STORE' : 'DEFLATE',
    });
    fileEntries.push({ id: `${t}_sheet`, file: `anim_sheets/${filename}`, bytes: blob.size });
    totalBytes += blob.size;
  }

  const manifest = {
    engine: 'Godot 4',
    type: 'mobile_hud_controls_animated',
    styleFamily: 'cyber_glass_fantasy',
    resolution: size,
    format: actualExt,
    outlineScale: FIXED_OUTLINE_SCALE,
    animatedSheetFrames: 8,
    animatedSheetFrameSize: sheetFrameSize,
    styles: {
      joystick: selection.joystickStyle,
      fireButton: selection.fireStyle,
      reloadButton: selection.reloadStyle,
    },
    theme: {
      ...selection.theme,
      outlineScale: FIXED_OUTLINE_SCALE,
    },
    assets: fileEntries,
    godotIntegration: {
      script: 'mobile_hud_controls.gd',
      defaultTexturesPath: 'res://assets/ui/mobile_controls/textures',
      signals: ['joystick_changed', 'fire_pressed', 'fire_released', 'reload_pressed'],
      playerMethods: ['set_joystick_vector', 'press_fire', 'release_fire', 'trigger_reload'],
    },
  };

  zip.file('controls_manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('mobile_hud_controls.gd', buildGodotMobileHudScript(selection, actualExt, size));
  zip.file('glass_neon_button.gdshader', buildGodotGlassNeonShader(selection));
  zip.file('README_GODOT.txt', buildMobileControlsReadme(selection, actualExt, size));

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipName = `godot_cyber_controls_${selection.joystickStyle}_${size}px.zip`;
  triggerBlobDownload(zipBlob, zipName);

  return {
    totalFiles: kinds.length + sheetTargets.length + 4,
    totalBytes: zipBlob.size,
    ext: actualExt,
  };
}

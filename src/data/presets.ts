import { AnimationMeta, AnimationState, CharacterPreset, DirectionInfo } from '../types/character';

/**
 * 8 compass directions arranged cleanly starting from South (facing player camera bottom)
 * moving counter-clockwise on screen: S -> SE -> E -> NE -> N -> NW -> W -> SW.
 * angleRad is standard canvas angle where 0 = East (+X), PI/2 = South (+Y).
 */
export const DIRECTIONS: DirectionInfo[] = [
  { index: 0, code: 'S',  labelFa: 'جنوب',        shortFa: 'ج',    angleRad: Math.PI / 2 },
  { index: 1, code: 'SE', labelFa: 'جنوب‌شرقی',   shortFa: 'ج‌ش',  angleRad: Math.PI / 4 },
  { index: 2, code: 'E',  labelFa: 'شرق',         shortFa: 'ش',    angleRad: 0 },
  { index: 3, code: 'NE', labelFa: 'شمال‌شرقی',   shortFa: 'ش‌ش',  angleRad: -Math.PI / 4 },
  { index: 4, code: 'N',  labelFa: 'شمال',        shortFa: 'شم',   angleRad: -Math.PI / 2 },
  { index: 5, code: 'NW', labelFa: 'شمال‌غربی',   shortFa: 'ش‌غ',  angleRad: (-3 * Math.PI) / 4 },
  { index: 6, code: 'W',  labelFa: 'غرب',         shortFa: 'غ',    angleRad: Math.PI },
  { index: 7, code: 'SW', labelFa: 'جنوب‌غربی',   shortFa: 'ج‌غ',  angleRad: (3 * Math.PI) / 4 },
];

export const ANIMATIONS: AnimationMeta[] = [
  {
    id: 'idle',
    labelFa: 'ایستادن',
    descriptionFa: 'نفس کشیدن، پلک زدن نرم و نوسان لطیف اسلحه',
    frameCount: 36,
    defaultFps: 36,
    loop: true,
  },
  {
    id: 'walk',
    labelFa: 'حرکت',
    descriptionFa: 'گام‌برداری روان پاها، چرخش نرم شانه و حرکت دنباله‌دار لباس',
    frameCount: 40,
    defaultFps: 44,
    loop: true,
  },
  {
    id: 'shoot',
    labelFa: 'شلیک',
    descriptionFa: 'آتش دهانه، بازتاب نور روی زره، لگد تفنگ و بازگشت فنری',
    frameCount: 32,
    defaultFps: 48,
    loop: true,
  },
  {
    id: 'reload',
    labelFa: 'ریلود',
    descriptionFa: 'پرتاب خشاب خالی، جاگذاری روان هسته انرژی و کشیدن گلنگدن',
    frameCount: 48,
    defaultFps: 44,
    loop: true,
  },
  {
    id: 'hit',
    labelFa: 'ضربه',
    descriptionFa: 'تکانه عقب، فلش آسیب، جرقه کارتونی و بازیابی نرم تعادل',
    frameCount: 28,
    defaultFps: 44,
    loop: true,
  },
  {
    id: 'death',
    labelFa: 'مرگ',
    descriptionFa: 'پرت شدن تفنگ، سقوط نرم روی زمین و چرخش پیوسته ستاره‌ها',
    frameCount: 40,
    defaultFps: 40,
    loop: false,
  },
];

export const ANIMATION_MAP: Record<AnimationState, AnimationMeta> = ANIMATIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AnimationState, AnimationMeta>
);

export const TOTAL_FRAMES_PER_DIR = ANIMATIONS.reduce((sum, a) => sum + a.frameCount, 0);
export const TOTAL_ALL_FRAMES = TOTAL_FRAMES_PER_DIR * DIRECTIONS.length;

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 'celestial',
    name: 'والکری کیهانی',
    roleFa: 'تکاور ستاره‌ای',
    config: {
      id: 'celestial',
      name: 'والکری کیهانی',
      suitColor: '#486CE0',
      trimColor: '#F7C95B',
      skinColor: '#FCD6BC',
      headColor: '#F5F7FE',
      visorColor: '#47D7FF',
      bootColor: '#2A3352',
      packColor: '#8BE7FF',
      weaponBodyColor: '#36466E',
      weaponTrimColor: '#F7C95B',
      energyColor: '#56EAFF',
      outlineColor: '#21253B',
      outlineWidth: 0.5,
      headStyle: 'valkyrie',
      weaponStyle: 'star_rifle',
      weaponMod: 'wings',
      shotStyle: 'star_nova',
      weaponOwnerId: 'celestial',
      weaponId: 'celestial_01',
      gloveColor: '#F7C95B',
      pantsColor: '#2E438F',
      pantsTrimColor: '#F7C95B',
      shoeTrimColor: '#F7C95B',
      hatId: 'celestial_hat_1',
      shirtId: 'celestial_shirt_1',
      glovesId: 'celestial_gloves_1',
      pantsId: 'celestial_pants_1',
      shoesId: 'celestial_shoes_1',
      hatVariant: 0,
      shirtVariant: 0,
      glovesVariant: 0,
      pantsVariant: 0,
      shoesVariant: 0,
      backStyle: 'wings',
      showShadow: true,
      showCapeFlutter: true,
      showAura: true,
      showCompanion: true,
    },
  },
  {
    id: 'kitsune',
    name: 'کیتسونه روباهی',
    roleFa: 'شکارچی جنگل',
    config: {
      id: 'kitsune',
      name: 'کیتسونه روباهی',
      suitColor: '#E45F46',
      trimColor: '#F9CC66',
      skinColor: '#FCD4B6',
      headColor: '#F57A4B',
      visorColor: '#FFE066',
      bootColor: '#3F2F2C',
      packColor: '#F57A4B',
      weaponBodyColor: '#523C38',
      weaponTrimColor: '#F9CC66',
      energyColor: '#FFAC3E',
      outlineColor: '#2B1C20',
      outlineWidth: 0.5,
      headStyle: 'fox',
      weaponStyle: 'dragon',
      weaponMod: 'spikes',
      shotStyle: 'flame_wave',
      weaponOwnerId: 'kitsune',
      weaponId: 'kitsune_01',
      gloveColor: '#F9CC66',
      pantsColor: '#4D3631',
      pantsTrimColor: '#F9CC66',
      shoeTrimColor: '#F9CC66',
      hatId: 'kitsune_hat_1',
      shirtId: 'kitsune_shirt_1',
      glovesId: 'kitsune_gloves_1',
      pantsId: 'kitsune_pants_1',
      shoesId: 'kitsune_shoes_1',
      hatVariant: 0,
      shirtVariant: 0,
      glovesVariant: 0,
      pantsVariant: 0,
      shoesVariant: 0,
      backStyle: 'tail',
      showShadow: true,
      showCapeFlutter: true,
      showAura: true,
      showCompanion: true,
    },
  },
  {
    id: 'alchemist',
    name: 'ساحر زمردین',
    roleFa: 'استاد منشور',
    config: {
      id: 'alchemist',
      name: 'ساحر زمردین',
      suitColor: '#269B7F',
      trimColor: '#F5BA5D',
      skinColor: '#FAD0B4',
      headColor: '#67419A',
      visorColor: '#6EF5AC',
      bootColor: '#483129',
      packColor: '#8E4878',
      weaponBodyColor: '#594258',
      weaponTrimColor: '#F5BA5D',
      energyColor: '#5EFFAE',
      outlineColor: '#231C33',
      outlineWidth: 0.5,
      headStyle: 'wizard',
      weaponStyle: 'prism',
      weaponMod: 'halo',
      shotStyle: 'star_nova',
      weaponOwnerId: 'alchemist',
      weaponId: 'alchemist_01',
      gloveColor: '#F5BA5D',
      pantsColor: '#47364A',
      pantsTrimColor: '#F5BA5D',
      shoeTrimColor: '#F5BA5D',
      hatId: 'alchemist_hat_1',
      shirtId: 'alchemist_shirt_1',
      glovesId: 'alchemist_gloves_1',
      pantsId: 'alchemist_pants_1',
      shoesId: 'alchemist_shoes_1',
      hatVariant: 0,
      shirtVariant: 0,
      glovesVariant: 0,
      pantsVariant: 0,
      shoesVariant: 0,
      backStyle: 'runes',
      showShadow: true,
      showCapeFlutter: true,
      showAura: true,
      showCompanion: true,
    },
  },
  {
    id: 'neko',
    name: 'نینجا گربه‌ای',
    roleFa: 'ققنوس سرخ',
    config: {
      id: 'neko',
      name: 'نینجا گربه‌ای',
      suitColor: '#383B5B',
      trimColor: '#FF7096',
      skinColor: '#FCD5BA',
      headColor: '#2B2D45',
      visorColor: '#FF7BB0',
      bootColor: '#222338',
      packColor: '#D6456B',
      weaponBodyColor: '#45354B',
      weaponTrimColor: '#FF7096',
      energyColor: '#FF7F51',
      outlineColor: '#1E1A2B',
      outlineWidth: 0.5,
      headStyle: 'cat',
      weaponStyle: 'phoenix',
      weaponMod: 'wings',
      shotStyle: 'flame_wave',
      weaponOwnerId: 'neko',
      weaponId: 'neko_01',
      gloveColor: '#FF7096',
      pantsColor: '#292B42',
      pantsTrimColor: '#FF7096',
      shoeTrimColor: '#FF7096',
      hatId: 'neko_hat_1',
      shirtId: 'neko_shirt_1',
      glovesId: 'neko_gloves_1',
      pantsId: 'neko_pants_1',
      shoesId: 'neko_shoes_1',
      hatVariant: 0,
      shirtVariant: 0,
      glovesVariant: 0,
      pantsVariant: 0,
      shoesVariant: 0,
      backStyle: 'cape',
      showShadow: true,
      showCapeFlutter: true,
      showAura: true,
      showCompanion: true,
    },
  },
  {
    id: 'sovereign',
    name: 'شهبانوی کریستال',
    roleFa: 'نگهبان تاج',
    config: {
      id: 'sovereign',
      name: 'شهبانوی کریستال',
      suitColor: '#7B4CE2',
      trimColor: '#FAD066',
      skinColor: '#FBD5BC',
      headColor: '#FFF3E2',
      visorColor: '#A978FF',
      bootColor: '#362759',
      packColor: '#C59EFF',
      weaponBodyColor: '#493575',
      weaponTrimColor: '#FAD066',
      energyColor: '#D67BFF',
      outlineColor: '#23193B',
      outlineWidth: 0.5,
      headStyle: 'crown',
      weaponStyle: 'crystal',
      weaponMod: 'halo',
      shotStyle: 'single_bolt',
      weaponOwnerId: 'sovereign',
      weaponId: 'sovereign_01',
      gloveColor: '#FAD066',
      pantsColor: '#4F3299',
      pantsTrimColor: '#FAD066',
      shoeTrimColor: '#FAD066',
      hatId: 'sovereign_hat_1',
      shirtId: 'sovereign_shirt_1',
      glovesId: 'sovereign_gloves_1',
      pantsId: 'sovereign_pants_1',
      shoesId: 'sovereign_shoes_1',
      hatVariant: 0,
      shirtVariant: 0,
      glovesVariant: 0,
      pantsVariant: 0,
      shoesVariant: 0,
      backStyle: 'halo',
      showShadow: true,
      showCapeFlutter: true,
      showAura: true,
      showCompanion: false,
    },
  },
  {
    id: 'ranger',
    name: 'کاپیتان آریا',
    roleFa: 'تکاور فضایی',
    config: {
      id: 'ranger',
      name: 'کاپیتان آریا',
      suitColor: '#4376EA',
      trimColor: '#F7C24E',
      skinColor: '#FAD1B5',
      headColor: '#F3F6FB',
      visorColor: '#35D4FF',
      bootColor: '#2D374C',
      packColor: '#526280',
      weaponBodyColor: '#39435A',
      weaponTrimColor: '#F7C24E',
      energyColor: '#3EEBFF',
      outlineColor: '#212636',
      outlineWidth: 0.5,
      headStyle: 'visor',
      weaponStyle: 'plasma',
      weaponMod: 'scope',
      shotStyle: 'single_bolt',
      weaponOwnerId: 'ranger',
      weaponId: 'ranger_01',
      gloveColor: '#F7C24E',
      pantsColor: '#2E498F',
      pantsTrimColor: '#F7C24E',
      shoeTrimColor: '#F7C24E',
      hatId: 'ranger_hat_1',
      shirtId: 'ranger_shirt_1',
      glovesId: 'ranger_gloves_1',
      pantsId: 'ranger_pants_1',
      shoesId: 'ranger_shoes_1',
      hatVariant: 0,
      shirtVariant: 0,
      glovesVariant: 0,
      pantsVariant: 0,
      shoesVariant: 0,
      backStyle: 'jetpack',
      showShadow: true,
      showCapeFlutter: true,
      showAura: false,
      showCompanion: false,
    },
  },
  {
    id: 'scout',
    name: 'کاوشگر راد',
    roleFa: 'ماجراجوی کیمیا',
    config: {
      id: 'scout',
      name: 'کاوشگر راد',
      suitColor: '#EE6D3B',
      trimColor: '#384154',
      skinColor: '#FAD0B2',
      headColor: '#5B392A',
      visorColor: '#FFD670',
      bootColor: '#443934',
      packColor: '#987A57',
      weaponBodyColor: '#515B6E',
      weaponTrimColor: '#D99B43',
      energyColor: '#FFA82E',
      outlineColor: '#261F1E',
      outlineWidth: 0.5,
      headStyle: 'hair',
      weaponStyle: 'alchemist',
      weaponMod: 'orb',
      shotStyle: 'bubble_orb',
      weaponOwnerId: 'scout',
      weaponId: 'scout_01',
      gloveColor: '#49546B',
      pantsColor: '#3E4554',
      pantsTrimColor: '#EE6D3B',
      shoeTrimColor: '#D99B43',
      hatId: 'scout_hat_1',
      shirtId: 'scout_shirt_1',
      glovesId: 'scout_gloves_1',
      pantsId: 'scout_pants_1',
      shoesId: 'scout_shoes_1',
      hatVariant: 0,
      shirtVariant: 0,
      glovesVariant: 0,
      pantsVariant: 0,
      shoesVariant: 0,
      backStyle: 'pack',
      showShadow: true,
      showCapeFlutter: true,
      showAura: false,
      showCompanion: false,
    },
  },
  {
    id: 'warden',
    name: 'دیده‌بان نوا',
    roleFa: 'مهندس بخار',
    config: {
      id: 'warden',
      name: 'دیده‌بان نوا',
      suitColor: '#7056A6',
      trimColor: '#E9B268',
      skinColor: '#F4C5A4',
      headColor: '#433859',
      visorColor: '#FF759B',
      bootColor: '#2C283A',
      packColor: '#A87545',
      weaponBodyColor: '#4D4059',
      weaponTrimColor: '#E9B268',
      energyColor: '#FF75B5',
      outlineColor: '#211B2E',
      outlineWidth: 0.5,
      headStyle: 'cap',
      weaponStyle: 'railgun',
      weaponMod: 'scope',
      shotStyle: 'piercing_beam',
      weaponOwnerId: 'warden',
      weaponId: 'warden_01',
      gloveColor: '#E9B268',
      pantsColor: '#3B2F52',
      pantsTrimColor: '#E9B268',
      shoeTrimColor: '#E9B268',
      hatId: 'warden_hat_1',
      shirtId: 'warden_shirt_1',
      glovesId: 'warden_gloves_1',
      pantsId: 'warden_pants_1',
      shoesId: 'warden_shoes_1',
      hatVariant: 0,
      shirtVariant: 0,
      glovesVariant: 0,
      pantsVariant: 0,
      shoesVariant: 0,
      backStyle: 'tanks',
      showShadow: true,
      showCapeFlutter: true,
      showAura: true,
      showCompanion: false,
    },
  },
];

export const HEAD_STYLES = [
  { id: 'valkyrie', labelFa: 'تاج والکری بال‌دار' },
  { id: 'cat', labelFa: 'کلاه گربه‌ای نینجا' },
  { id: 'fox', labelFa: 'کلاه روباهی' },
  { id: 'crown', labelFa: 'تاج و پر سلطنتی' },
  { id: 'wizard', labelFa: 'کلاه جادویی' },
  { id: 'visor', labelFa: 'کلاه‌خود فضایی' },
  { id: 'hair', labelFa: 'مو کارتونی' },
  { id: 'cap', labelFa: 'کلاه تاکتیکی' },
] as const;

export const WEAPON_STYLES = [
  { id: 'star_rifle', labelFa: 'تفنگ ستاره‌ای' },
  { id: 'twin_blaster', labelFa: 'دولول پالس' },
  { id: 'revolver', labelFa: 'هفت‌تیر فانتزی' },
  { id: 'smg', labelFa: 'مسلسل سبک' },
  { id: 'frost_cannon', labelFa: 'تفنگ یخی' },
  { id: 'tesla_gun', labelFa: 'تفنگ تسلا' },
  { id: 'phoenix', labelFa: 'تفنگ ققنوس' },
  { id: 'prism', labelFa: 'تفنگ منشوری' },
  { id: 'dragon', labelFa: 'تفنگ اژدها' },
  { id: 'crystal', labelFa: 'تفنگ کریستالی' },
  { id: 'plasma', labelFa: 'پلاسما بلستر' },
  { id: 'alchemist', labelFa: 'توپ کیمیا' },
  { id: 'railgun', labelFa: 'ریل‌گان بخار' },
  { id: 'gatling', labelFa: 'گاتلینگ چرخان' },
  { id: 'sniper', labelFa: 'تک‌تیرانداز لیزری' },
  { id: 'shotgun', labelFa: 'شات‌گان دولول' },
] as const;

export const BACK_STYLES = [
  { id: 'wings', labelFa: 'بال نوری' },
  { id: 'tail', labelFa: 'دم روباهی پشمالو' },
  { id: 'runes', labelFa: 'رون‌های جادویی' },
  { id: 'halo', labelFa: 'حلقه جادویی' },
  { id: 'cape', labelFa: 'شنل سلطنتی' },
  { id: 'jetpack', labelFa: 'جت‌پک' },
  { id: 'pack', labelFa: 'کوله‌پشتی' },
  { id: 'tanks', labelFa: 'مخزن کیمیا' },
] as const;

/** Helper to snap any screen-space vector/angle to nearest of the 8 direction indices */
export function angleToDirectionIndex(angleRad: number): number {
  let bestIdx = 0;
  let bestDiff = Infinity;
  for (const dir of DIRECTIONS) {
    let diff = Math.abs(Math.atan2(Math.sin(angleRad - dir.angleRad), Math.cos(angleRad - dir.angleRad)));
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = dir.index;
    }
  }
  return bestIdx;
}

/** Compass 3x3 grid mapping for visual layout (row, col -> direction index or null for center) */
export const COMPASS_GRID_LAYOUT: (number | null)[][] = [
  [5, 4, 3], // NW, N, NE
  [6, null, 2], // W, CENTER, E
  [7, 0, 1], // SW, S, SE
];

export type ExportDirectionMode = 1 | 8 | 16 | 32;

const DIR_16_CODES = [
  'S', 'SSE', 'SE', 'ESE',
  'E', 'ENE', 'NE', 'NNE',
  'N', 'NNW', 'NW', 'WNW',
  'W', 'WSW', 'SW', 'SSW',
] as const;

const DIR_16_LABELS_FA = [
  'جنوب', 'جنوب‌جنوب‌شرقی', 'جنوب‌شرقی', 'شرق‌جنوب‌شرقی',
  'شرق', 'شرق‌شمال‌شرقی', 'شمال‌شرقی', 'شمال‌شمال‌شرقی',
  'شمال', 'شمال‌شمال‌غربی', 'شمال‌غربی', 'غرب‌شمال‌غربی',
  'غرب', 'غرب‌جنوب‌غربی', 'جنوب‌غربی', 'جنوب‌جنوب‌غربی',
] as const;

const DIR_32_CODES = [
  'S', 'SbE', 'SSE', 'SEbS', 'SE', 'SEbE', 'ESE', 'EbS',
  'E', 'EbN', 'ENE', 'NEbE', 'NE', 'NEbN', 'NNE', 'NbE',
  'N', 'NbW', 'NNW', 'NWbN', 'NW', 'NWbW', 'WNW', 'WbN',
  'W', 'WbS', 'WSW', 'SWbW', 'SW', 'SWbS', 'SSW', 'SbW',
] as const;

const DIR_32_LABELS_FA = [
  'جنوب', 'جنوب‌به‌شرق', 'جنوب‌جنوب‌شرقی', 'ج‌ش‌به‌جنوب',
  'جنوب‌شرقی', 'ج‌ش‌به‌شرق', 'شرق‌جنوب‌شرقی', 'شرق‌به‌جنوب',
  'شرق', 'شرق‌به‌شمال', 'شرق‌شمال‌شرقی', 'ش‌ش‌به‌شرق',
  'شمال‌شرقی', 'ش‌ش‌به‌شمال', 'شمال‌شمال‌شرقی', 'شمال‌به‌شرق',
  'شمال', 'شمال‌به‌غرب', 'شمال‌شمال‌غربی', 'ش‌غ‌به‌شمال',
  'شمال‌غربی', 'ش‌غ‌به‌غرب', 'غرب‌شمال‌غربی', 'غرب‌به‌شمال',
  'غرب', 'غرب‌به‌جنوب', 'غرب‌جنوب‌غربی', 'ج‌غ‌به‌غرب',
  'جنوب‌غربی', 'ج‌غ‌به‌جنوب', 'جنوب‌جنوب‌غربی', 'جنوب‌به‌غرب',
] as const;

const DIRECTIONS_1: DirectionInfo[] = [
  { index: 0, code: 'E', labelFa: 'شرق (۰° — چرخش ۳۶۰°)', shortFa: '۰°', angleRad: 0 },
];

function buildCompassDirections(codes: readonly string[], labelsFa: readonly string[]): DirectionInfo[] {
  const count = codes.length;
  return codes.map((code, i) => {
    const raw = Math.PI / 2 - (i * Math.PI * 2) / count;
    const angleRad = Math.atan2(Math.sin(raw), Math.cos(raw));
    const deg = Math.round(((angleRad * 180) / Math.PI) * 10) / 10;
    return {
      index: i,
      code,
      labelFa: `${labelsFa[i]} (${deg}°)`,
      shortFa: code,
      angleRad,
    };
  });
}

export const DIRECTIONS_16: DirectionInfo[] = buildCompassDirections(DIR_16_CODES, DIR_16_LABELS_FA);
export const DIRECTIONS_32: DirectionInfo[] = buildCompassDirections(DIR_32_CODES, DIR_32_LABELS_FA);

/** Returns direction metadata for any studio/export mode (1-dir 360°, 8-dir, 16-dir, or 32-dir) */
export function getExportDirections(mode: ExportDirectionMode): DirectionInfo[] {
  if (mode === 1) return DIRECTIONS_1;
  if (mode === 16) return DIRECTIONS_16;
  if (mode === 32) return DIRECTIONS_32;
  return DIRECTIONS;
}

/**
 * Gapless snapping of any 360° angleRad to the nearest direction row index [0..mode-1].
 * Matches Godot 4: `posmod(roundi((PI * 0.5 - dir.angle()) / (TAU / mode)), mode)`.
 */
export function angleToDirectionIndexForMode(angleRad: number, mode: ExportDirectionMode): number {
  if (mode === 1) return 0;
  const step = (Math.PI * 2) / mode;
  const idx = Math.round((Math.PI * 0.5 - angleRad) / step);
  return ((idx % mode) + mode) % mode;
}

/** Converts a direction angle from screen space to intuitive 0..360° clockwise display (0° = N or 0° = E) */
export function formatScreenAngleDeg(angleRad: number): string {
  const deg = ((((angleRad * 180) / Math.PI) % 360) + 360) % 360;
  return `${Math.round(deg * 100) / 100}°`;
}

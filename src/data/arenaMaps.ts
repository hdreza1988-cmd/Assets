import {
  ArenaMapDefinition,
  MapBiome,
  MapDividerKind,
  MapFeatures,
  MapIslandShape,
  MapPalette,
  MapStageMeta,
  MapTreeStyle,
  MapWaterKind,
  MapWeatherKind,
} from '../types/map';

export interface BiomeMeta {
  id: MapBiome;
  labelFa: string;
  descFa: string;
  color: string;
}

export const MAP_BIOMES: BiomeMeta[] = [
  {
    id: 'enchanted_forest',
    labelFa: 'جنگل جادویی',
    descFa: 'درختان انبوه، رودهای پهن و جزایر سبز با پل‌های چوبی',
    color: '#2ECC71',
  },
  {
    id: 'desert_oasis',
    labelFa: 'کویر و واحه',
    descFa: 'تپه‌های شنی، دره‌های عمیق و واحه‌های جدا از هم',
    color: '#F59E0B',
  },
  {
    id: 'haunted_ruins',
    labelFa: 'شهر و دژ کهن',
    descFa: 'محله‌های شهری و قلعه‌های سنگی متصل با پل‌های چوبی',
    color: '#64748B',
  },
  {
    id: 'sakura_sanctuary',
    labelFa: 'باغ شکوفه',
    descFa: 'درختان ساکورا، برکه‌های نیلوفر و پل‌های چوبی باغی',
    color: '#F472B6',
  },
  {
    id: 'frost_glacier',
    labelFa: 'یخ و بلور',
    descFa: 'جزایر برفی، تنگه‌های یخی و صخره‌های بلورین',
    color: '#38BDF8',
  },
  {
    id: 'volcanic_ember',
    labelFa: 'آتشفشان و اخگر',
    descFa: 'جزایر بازالتی میان رودخانه‌های گدازه و دره‌های آتشین',
    color: '#FF6B35',
  },
  {
    id: 'mushroom_swamp',
    labelFa: 'مرداب نورانی',
    descFa: 'قارچ‌های درخشان، آبگیرهای زمردی و تالاب‌های انبوه',
    color: '#84CC16',
  },
  {
    id: 'cyber_citadel',
    labelFa: 'شهر سایبری',
    descFa: 'بخش‌های شهری نئونی و کانال‌های پلاسما با پل‌های ارتباطی',
    color: '#6366F1',
  },
  {
    id: 'sky_floating',
    labelFa: 'جزایر معلق',
    descFa: 'جزایر ابری معلق بر فراز آسمان با پل‌های چوبی هوایی',
    color: '#0EA5E9',
  },
  {
    id: 'cosmic_crystal',
    labelFa: 'دشت کیهانی',
    descFa: 'سیارک‌های بلورین و رصدخانه‌های کهکشانی در خلأ ستاره‌ای',
    color: '#C084FC',
  },
];

export const MAP_STAGES: MapStageMeta[] = [
  {
    stage: 1,
    id: 'stage_1',
    labelFa: 'استیج ۱: جنگل‌های سرسبز',
    shortLabelFa: 'استیج ۱ · جنگلی',
    descFa: '۱۵ جزیره و محوطه جنگلی جدا از هم در اقلیم‌های مختلف، متصل با پل‌های چوبی میان جنگل انبوه و رودخانه‌های پهن',
    color: '#2ECC71',
    biome: 'enchanted_forest',
  },
  {
    stage: 2,
    id: 'stage_2',
    labelFa: 'استیج ۲: بیابان و واحه‌ها',
    shortLabelFa: 'استیج ۲ · بیابانی',
    descFa: '۱۵ نقشه بیابانی با شکل‌ها و اقلیم‌های گوناگون؛ فلات‌های شنی و واحه‌ها با پل چوبی روی دره‌های عمیق',
    color: '#F59E0B',
    biome: 'desert_oasis',
  },
  {
    stage: 3,
    id: 'stage_3',
    labelFa: 'استیج ۳: کلان‌شهر و دژهای کهن',
    shortLabelFa: 'استیج ۳ · شهری',
    descFa: '۱۵ نقشه شهری و محله‌های سنگی مجزا با کانال‌های پهن، خندق‌ها و پل‌های چوبی ارتباطی',
    color: '#64748B',
    biome: 'haunted_ruins',
  },
  {
    stage: 4,
    id: 'stage_4',
    labelFa: 'استیج ۴: مجمع‌الجزایر دریای آبی',
    shortLabelFa: 'استیج ۴ · دریایی',
    descFa: '۱۵ نقشه مجمع‌الجزایر اقیانوسی در اقلیم‌های مختلف که جزایر جدا را با پل‌های چوبی طولانی به هم وصل می‌کند',
    color: '#0EA5E9',
    biome: 'sky_floating',
  },
  {
    stage: 5,
    id: 'stage_5',
    labelFa: 'استیج ۵: دره‌های عمیق و کوهستان',
    shortLabelFa: 'استیج ۵ · دره و کوه',
    descFa: '۱۵ نقشه فلات صخره‌ای در اقلیم‌های مختلف با دره‌های عمیق بین جزایر و پل‌های چوبی معلق',
    color: '#94A3B8',
    biome: 'haunted_ruins',
  },
  {
    stage: 6,
    id: 'stage_6',
    labelFa: 'استیج ۶: باغ‌های شکوفه ساکورا',
    shortLabelFa: 'استیج ۶ · ساکورا',
    descFa: '۱۵ نقشه باغ شکوفه در اقلیم‌های بهاری و شاعرانه با آبگیرهای پهن و پل‌های چوبی سرخ',
    color: '#F472B6',
    biome: 'sakura_sanctuary',
  },
  {
    stage: 7,
    id: 'stage_7',
    labelFa: 'استیج ۷: یخبندان و جزایر برفی',
    shortLabelFa: 'استیج ۷ · یخبندان',
    descFa: '۱۵ نقشه برفی و یخچالی با جزایر سپید میان دریاهای یخ‌زده و تنگه‌های عمیق قطبی',
    color: '#38BDF8',
    biome: 'frost_glacier',
  },
  {
    stage: 8,
    id: 'stage_8',
    labelFa: 'استیج ۸: آتشفشان و جزایر گدازه',
    shortLabelFa: 'استیج ۸ · آتشفشانی',
    descFa: '۱۵ نقشه آتشین با جزایر بازالتی بر فراز رودخانه‌های پهن مذاب و دره‌های ماگمایی',
    color: '#FF6B35',
    biome: 'volcanic_ember',
  },
  {
    stage: 9,
    id: 'stage_9',
    labelFa: 'استیج ۹: مرداب قارچ‌های نورانی',
    shortLabelFa: 'استیج ۹ · مردابی',
    descFa: '۱۵ نقشه تالاب و مرداب نورانی با جزایر خزه‌پوش میان آب‌های پهن و جنگل درختان کهنسال',
    color: '#84CC16',
    biome: 'mushroom_swamp',
  },
  {
    stage: 10,
    id: 'stage_10',
    labelFa: 'استیج ۱۰: ویرانه‌های مه‌آلود',
    shortLabelFa: 'استیج ۱۰ · ویرانه‌ها',
    descFa: '۱۵ نقشه خرابه‌های کهن با جزایر طلسم‌شده در میان دره‌های مه‌گرفته و بیشه‌های انبوه',
    color: '#6B7280',
    biome: 'haunted_ruins',
  },
  {
    stage: 11,
    id: 'stage_11',
    labelFa: 'استیج ۱۱: جزایر معلق آسمان',
    shortLabelFa: 'استیج ۱۱ · آسمانی',
    descFa: '۱۵ نقشه جزایر شناور در ارتفاعات ابری با پل‌های چوبی طولانی میان دریای ابر و آسمان',
    color: '#38BDF8',
    biome: 'sky_floating',
  },
  {
    stage: 12,
    id: 'stage_12',
    labelFa: 'استیج ۱۲: کلان‌شهر سایبری',
    shortLabelFa: 'استیج ۱۲ · سایبری',
    descFa: '۱۵ نقشه سکوها و بلوک‌های شهری مدرن در اقلیم‌های نئونی با کانال‌های پلاسما و پل‌های ارتباطی',
    color: '#6366F1',
    biome: 'cyber_citadel',
  },
  {
    stage: 13,
    id: 'stage_13',
    labelFa: 'استیج ۱۳: دشت کیهانی و بلورین',
    shortLabelFa: 'استیج ۱۳ · کیهانی',
    descFa: '۱۵ نقشه سیارک‌های بلورین در اقلیم‌های کهکشانی که با پل‌های جادویی روی دره ستاره‌ها به هم وصل می‌شوند',
    color: '#C084FC',
    biome: 'cosmic_crystal',
  },
  {
    stage: 14,
    id: 'stage_14',
    labelFa: 'استیج ۱۴: تنگه‌های پاییزی و طلایی',
    shortLabelFa: 'استیج ۱۴ · پاییزی',
    descFa: '۱۵ نقشه جنگل‌های پاییزی و کوهپایه طلایی با جزایر برگ‌ریزان و پل‌های چوبی روی رودها و دره‌ها',
    color: '#EA580C',
    biome: 'enchanted_forest',
  },
  {
    stage: 15,
    id: 'stage_15',
    labelFa: 'استیج ۱۵: دژ اژدهایان و معبد نهایی',
    shortLabelFa: 'استیج ۱۵ · دژ اژدها',
    descFa: '۱۵ نقشه قلمرو نهایی نبرد با جزایر امپراطوری، دیوارهای سنگی و پل‌های بزرگ روی دره‌ها و دریای خروشان',
    color: '#DC2626',
    biome: 'cosmic_crystal',
  },
];

export const ISLAND_SHAPES: { id: MapIslandShape; labelFa: string; descFa: string }[] = [
  { id: 'four_quad_cross', labelFa: 'چهار گوشه + جزیره مرکزی', descFa: 'چهار جزیره بزرگ در چهار گوشه با حلقه پل‌های بیرونی و پل‌های مورب به دژ مرکزی' },
  { id: 'twin_halves', labelFa: '۲ قاره شرقی و غربی + ۳ پل چوبی', descFa: 'دو خشکی بزرگ در چپ و راست که توسط تنگه پهن از هم جدا و با سه پل وصل شده‌اند' },
  { id: 'three_step_chain', labelFa: 'زنجیره جزایر (S شکل)', descFa: 'پنج جزیره پلکانی در مسیر مارپیچ مورب که با پل‌های چوبی متوالی پیوند خورده‌اند' },
  { id: 'central_citadel_ring', labelFa: 'جزیره مرکزی بزرگ + ۶ جزیره اقماری', descFa: 'دژ عظیم در مرکز نقشه با شش جزیره پیرامونی و پل‌های شعاعی در تمام جهات' },
  { id: 'five_archipelago', labelFa: 'چهار جزیره اصلی + جزیره میانی', descFa: 'چهار جزیره بزرگ در اطراف و یک جزیره دیده‌بانی در مرکز کانال با پل‌های ارتباطی' },
  { id: 'hourglass_strait', labelFa: '۲ خشکی شمالی و جنوبی + تنگه میانی', descFa: 'دو جزیره پهن بالا و پایین با گذرگاه آبی/دره‌ای عریض و سه پل چوبی' },
  { id: 'crescent_atoll', labelFa: 'مسیر مارپیچ جزیره‌ای (Spiral)', descFa: 'مجمع‌الجزایر حلزونی و مارپیچ که جزایر را از مرکز تا حاشیه با پل‌های چوبی متصل می‌کند' },
  { id: 'diamond_islands', labelFa: 'خوشه جزایر الماسی + مرکز', descFa: 'پنج جزیره خوشه‌ای و نامتقارن پیرامون جزیره مرکزی با شبکه پل‌های چوبی' },
  { id: 'forest_clearings_4', labelFa: '۴ سنگر مجزا + کانال‌های متقاطع', descFa: 'چهار محوطه نبرد مستقل در میان آب، دره یا جنگل انبوه متصل با جاده و پل' },
  { id: 'six_stepping_stones', labelFa: 'شبکه چندجزیره‌ای (Grid)', descFa: 'نه جزیره در یک شبکه گره‌ای کامل با پل‌های متقاطع و مسیرهای چندگانه' },
  { id: 'split_trident', labelFa: 'جزیره غربی + ۲ شبه‌جزیره شرقی', descFa: 'یک جزیره بزرگ در غرب و دو جزیره جدا در شمال‌شرق و جنوب‌شرق با پل‌های دوگانه' },
  { id: 'dual_bastions_center', labelFa: '۲ سنگر بزرگ + جزیره محراب میانی', descFa: 'دو قاره کناری و یک جزیره کوچک میانی متصل با پل‌های دوقلو' },
  { id: 'seven_lagoon_isles', labelFa: 'ساختار حلقه‌ای + هسته مرکزی', descFa: 'حلقه کامل شش جزیره پیرامونی دور جزیره مرکزی با پل‌های محیطی و شعاعی' },
  { id: 'serpent_bank_islands', labelFa: 'ساحل‌های موج‌دار + ۲ جزیره میانی', descFa: 'دو ساحل بزرگ با دو جزیره بین راهی که زنجیره‌ای از پل‌های چوبی آن‌ها را پیوند می‌دهد' },
  { id: 'grand_sanctum_crossroads', labelFa: 'چیدمان صلیبی کلاسیک (Cross)', descFa: 'جزیره مرکزی متصل با چهار پل مستقیم شمال، جنوب، شرق و غرب به چهار قلعه بیرونی' },
];

export const DIVIDER_LABELS: Record<MapDividerKind, string> = {
  sea: 'دریای پهن',
  wide_river: 'رودخانه خیلی پهن',
  deep_canyon: 'دره عمیق',
  dense_forest: 'جنگل انبوه و بزرگ',
};

interface ClimateMod {
  labelFa: string;
  groundTint: string;
  groundMix: number;
  waterTint: string;
  waterMix: number;
  foliageTint: string;
  foliageMix: number;
  weatherOverride?: MapWeatherKind;
}

const CLIMATE_VARIATIONS: ClimateMod[] = [
  { labelFa: 'اقلیم بهاری زلال', groundTint: '#65C466', groundMix: 0.14, waterTint: '#38BDF8', waterMix: 0.18, foliageTint: '#4ADE80', foliageMix: 0.16 },
  { labelFa: 'اقلیم مه‌آلود سحرگاهی', groundTint: '#7C93A6', groundMix: 0.24, waterTint: '#5B8EA8', waterMix: 0.25, foliageTint: '#6BA39B', foliageMix: 0.22, weatherOverride: 'mist' },
  { labelFa: 'اقلیم غروب طلایی', groundTint: '#F59E0B', groundMix: 0.22, waterTint: '#D97706', waterMix: 0.14, foliageTint: '#FB923C', foliageMix: 0.26, weatherOverride: 'leaves' },
  { labelFa: 'اقلیم شب مهتابی', groundTint: '#1E293B', groundMix: 0.34, waterTint: '#1D4ED8', waterMix: 0.28, foliageTint: '#3B82F6', foliageMix: 0.2, weatherOverride: 'fireflies' },
  { labelFa: 'اقلیم استوایی درخشان', groundTint: '#10B981', groundMix: 0.22, waterTint: '#06B6D4', waterMix: 0.3, foliageTint: '#22C55E', foliageMix: 0.25, weatherOverride: 'fireflies' },
  { labelFa: 'اقلیم کهربایی پاییزی', groundTint: '#C26D2D', groundMix: 0.28, waterTint: '#4B8FA6', waterMix: 0.18, foliageTint: '#EA580C', foliageMix: 0.36, weatherOverride: 'leaves' },
  { labelFa: 'اقلیم بارانی نقره‌ای', groundTint: '#475569', groundMix: 0.26, waterTint: '#38BDF8', waterMix: 0.22, foliageTint: '#34D399', foliageMix: 0.16, weatherOverride: 'magic_rain' },
  { labelFa: 'اقلیم سپیده‌دم ارغوانی', groundTint: '#9D4EDD', groundMix: 0.2, waterTint: '#7C3AED', waterMix: 0.22, foliageTint: '#E879F9', foliageMix: 0.24, weatherOverride: 'petals' },
  { labelFa: 'اقلیم زمردین ژرف', groundTint: '#065F46', groundMix: 0.26, waterTint: '#0E7490', waterMix: 0.24, foliageTint: '#059669', foliageMix: 0.26 },
  { labelFa: 'اقلیم تالاب فیروزه‌ای', groundTint: '#2DD4BF', groundMix: 0.18, waterTint: '#14B8A6', waterMix: 0.32, foliageTint: '#5EEAD4', foliageMix: 0.18, weatherOverride: 'spores' },
  { labelFa: 'اقلیم طوفانی تیره', groundTint: '#334155', groundMix: 0.32, waterTint: '#0F172A', waterMix: 0.3, foliageTint: '#64748B', foliageMix: 0.24, weatherOverride: 'sparks' },
  { labelFa: 'اقلیم برف‌زده سرد', groundTint: '#E0F2FE', groundMix: 0.34, waterTint: '#7DD3FC', waterMix: 0.28, foliageTint: '#BAE6FD', foliageMix: 0.32, weatherOverride: 'snow' },
  { labelFa: 'اقلیم گرمسیری سرخ', groundTint: '#E11D48', groundMix: 0.2, waterTint: '#FB7185', waterMix: 0.18, foliageTint: '#F43F5E', foliageMix: 0.26, weatherOverride: 'embers' },
  { labelFa: 'اقلیم آفتابی روشن', groundTint: '#FDE047', groundMix: 0.18, waterTint: '#22D3EE', waterMix: 0.22, foliageTint: '#84CC16', foliageMix: 0.22 },
  { labelFa: 'اقلیم ستاره‌ای اسرارآمیز', groundTint: '#312E81', groundMix: 0.3, waterTint: '#6366F1', waterMix: 0.28, foliageTint: '#A78BFA', foliageMix: 0.26, weatherOverride: 'stars' },
];

function mixHexColor(a: string, b: string, t: number): string {
  const ha = a.replace('#', '');
  const hb = b.replace('#', '');
  if (ha.length !== 6 || hb.length !== 6) return a;
  const r1 = parseInt(ha.slice(0, 2), 16);
  const g1 = parseInt(ha.slice(2, 4), 16);
  const b1 = parseInt(ha.slice(4, 6), 16);
  const r2 = parseInt(hb.slice(0, 2), 16);
  const g2 = parseInt(hb.slice(2, 4), 16);
  const b2 = parseInt(hb.slice(4, 6), 16);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

function applyClimateToPalette(base: MapPalette, clim: ClimateMod, stage: number): MapPalette {
  // Keep iconic volcanic lava glowing and cyber neon sharp while still shifting atmosphere noticeably
  const wMix = stage === 8 || stage === 12 ? clim.waterMix * 0.45 : clim.waterMix;
  const gMix = stage === 7 ? clim.groundMix * 0.55 : clim.groundMix;
  return {
    ...base,
    groundBase: mixHexColor(base.groundBase, clim.groundTint, gMix),
    groundAlt: mixHexColor(base.groundAlt, clim.groundTint, gMix * 0.9),
    groundEdge: mixHexColor(base.groundEdge, clim.groundTint, gMix * 0.8),
    waterColor: mixHexColor(base.waterColor, clim.waterTint, wMix),
    waterDeep: mixHexColor(base.waterDeep, clim.waterTint, wMix * 0.85),
    waterRim: mixHexColor(base.waterRim, clim.waterTint, wMix * 0.65),
    foliageMain: mixHexColor(base.foliageMain, clim.foliageTint, clim.foliageMix),
    foliageAlt: mixHexColor(base.foliageAlt, clim.foliageTint, clim.foliageMix * 0.85),
  };
}

interface StageBlueprint {
  stage: number;
  biome: MapBiome;
  biomeFa: string;
  stageModelFa: string;
  treeStyle: MapTreeStyle;
  waterKind: MapWaterKind;
  weather: MapWeatherKind;
  dividers: MapDividerKind[];
  isUrban?: boolean;
  isMountain?: boolean;
  isAutumn?: boolean;
  isDragonCitadel?: boolean;
  names: string[];
  lores: string[];
  palettes: [MapPalette, MapPalette, MapPalette];
}

const STAGE_BLUEPRINTS: StageBlueprint[] = [
  // STAGE 1: FOREST
  {
    stage: 1,
    biome: 'enchanted_forest',
    biomeFa: 'جنگل سرسبز',
    stageModelFa: 'جنگلی',
    treeStyle: 'lush',
    waterKind: 'water',
    weather: 'fireflies',
    dividers: ['dense_forest', 'wide_river', 'sea', 'dense_forest', 'wide_river'],
    names: [
      'چهارراه بیشه زمرد', 'دو قاره جنگل کهن', 'جزایر پلکانی بلوط', 'دژ سبز مرکزی',
      'مجمع‌الجزایر تالاب سبز', 'تنگه چنار و نهر', 'هلالی سرخس و خزه', 'چهار اقلیم جنگل‌بانان',
      'محوطه‌های پنهان انبوه', 'گذرگاه شش جزیره', 'سه‌شاخه بیشه شبنم', 'دو سنگر ریشه طلایی',
      'هفت جزیره پری‌ها', 'سواحل مارپیچ رود سبز', 'معبد چهارراه جنگل',
    ],
    lores: [
      'جزایر سرسبز جنگلی که با پل‌های چوبی مستحکم روی رودخانه‌ها و میان درختان عظیم به هم وصل شده‌اند.',
      'بخش‌های مختلف جنگل با دیوارهای انبوه درختان و جاده‌های خاکی و پل‌های چوبی از هم جدا شده‌اند.',
    ],
    palettes: [
      { groundBase: '#4D8B55', groundAlt: '#427C4B', groundEdge: '#2A5534', pathColor: '#BFA177', waterColor: '#3BA9D4', waterDeep: '#1E6C8E', waterRim: '#8BE0F5', foliageMain: '#2E9E56', foliageAlt: '#64C96C', trunkColor: '#7A5236', stoneColor: '#8B96A3', stoneLight: '#C6CED8', ruinColor: '#9E978B', bridgeColor: '#A46D43', glowColor: '#D9FF70', borderColor: '#234229' },
      { groundBase: '#5B9A4F', groundAlt: '#4C8943', groundEdge: '#2D592C', pathColor: '#CCB084', waterColor: '#45B8C9', waterDeep: '#247485', waterRim: '#A3ECF2', foliageMain: '#388E3C', foliageAlt: '#9CCC65', trunkColor: '#6D4C41', stoneColor: '#7F8C8D', stoneLight: '#BDC3C7', ruinColor: '#A1998C', bridgeColor: '#9C6238', glowColor: '#FFE066', borderColor: '#254224' },
      { groundBase: '#3F7D58', groundAlt: '#366E4D', groundEdge: '#204731', pathColor: '#AE956F', waterColor: '#2C9FB5', waterDeep: '#185A6B', waterRim: '#7EE8FA', foliageMain: '#24826B', foliageAlt: '#52C4A0', trunkColor: '#684737', stoneColor: '#83919A', stoneLight: '#BAC6CE', ruinColor: '#918C84', bridgeColor: '#8D5B3C', glowColor: '#7EF5B1', borderColor: '#1B3A2A' },
    ],
  },
  // STAGE 2: DESERT
  {
    stage: 2,
    biome: 'desert_oasis',
    biomeFa: 'بیابان و واحه',
    stageModelFa: 'بیابانی',
    treeStyle: 'palm',
    waterKind: 'water',
    weather: 'sand',
    dividers: ['deep_canyon', 'wide_river', 'deep_canyon', 'sea', 'deep_canyon'],
    names: [
      'چهار فلات شن طلایی', 'دو سوی دره کویر', 'واحه‌های پلکانی نخل', 'دژ وسط ریگزار',
      'جزایر سراب فیروزه', 'تنگه آفتاب و صخره', 'هلالی کاروان‌سرا', 'چهار قطب ماسه‌ای',
      'چهار محوطه تپه‌های سرخ', 'گذرگاه شش صخره شنی', 'سه‌راه نخلستان کهن', 'دو سنگر دره عمیق',
      'هفت واحه آبگیر بیابان', 'رودخانه مارپیچ نخل', 'میدان امپراطور شن',
    ],
    lores: [
      'فلات‌ها و واحه‌های بیابانی که دره‌های عمیق شن و صخره آن‌ها را جدا کرده و پل‌های چوبی متصل‌شان می‌کنند.',
      'تپه‌های شنی در اقلیم‌های مختلف از بیابان طلایی تا شب صحرا با گذرگاه‌های چوبی.',
    ],
    palettes: [
      { groundBase: '#E0BA79', groundAlt: '#D2A663', groundEdge: '#A87842', pathColor: '#EFE0BE', waterColor: '#36B8C9', waterDeep: '#1E7E94', waterRim: '#B4F3FA', foliageMain: '#4D9E52', foliageAlt: '#84CC5C', trunkColor: '#8D6748', stoneColor: '#BA9B72', stoneLight: '#E8D5B5', ruinColor: '#D4B68C', bridgeColor: '#A87343', glowColor: '#FFD166', borderColor: '#7C5832' },
      { groundBase: '#D49A6A', groundAlt: '#C28554', groundEdge: '#945B32', pathColor: '#EAD0AE', waterColor: '#48A9D4', waterDeep: '#246D96', waterRim: '#B6EBFA', foliageMain: '#5EA04E', foliageAlt: '#97C95B', trunkColor: '#7E5A3E', stoneColor: '#B58869', stoneLight: '#E3C3AC', ruinColor: '#C99E7D', bridgeColor: '#9C6238', glowColor: '#FFB703', borderColor: '#694024' },
      { groundBase: '#E6CB8E', groundAlt: '#D6B778', groundEdge: '#AD8C4F', pathColor: '#F5E7C6', waterColor: '#2EC4B6', waterDeep: '#1B827C', waterRim: '#BFFAF2', foliageMain: '#4A8E4A', foliageAlt: '#7CC468', trunkColor: '#8A6B4F', stoneColor: '#C2AE86', stoneLight: '#ECE0C6', ruinColor: '#DAC79F', bridgeColor: '#9E744B', glowColor: '#FFE066', borderColor: '#755D37' },
    ],
  },
  // STAGE 3: URBAN CITY
  {
    stage: 3,
    biome: 'haunted_ruins',
    biomeFa: 'شهری و دژ',
    stageModelFa: 'شهری',
    treeStyle: 'autumn',
    waterKind: 'water',
    weather: 'leaves',
    isUrban: true,
    dividers: ['wide_river', 'deep_canyon', 'wide_river', 'sea', 'wide_river'],
    names: [
      'چهار محله بازار کهن', 'دو بخش شهر و کانال', 'پلکان محلات سنگی', 'میدان اصلی شهر قدیمی',
      'بندرگاه پنج جزیره', 'تنگه خندق شمالی-جنوبی', 'محله هلالی ساعت', 'چهار دروازه شهر',
      'محوطه‌های حیاط کاخ', 'شش بلوک سنگفرش', 'سه‌راه محله صنعتگران', 'دو دژ و پل میان‌شهر',
      'هفت اسکله شهر آبی', 'کانال مارپیچ شهر', 'میدان بزرگ شهرداری',
    ],
    lores: [
      'محله‌های سنگی و کلبه‌های شهری که با کانال‌های آب پهن و خندق‌ها جدا شده و پل‌های چوبی آن‌ها را به هم می‌رسانند.',
      'بافت شهری کهن با دیوارها، برج‌ها، جعبه‌های تدارکات و سنگفرش‌های متنوع در هر اقلیم.',
    ],
    palettes: [
      { groundBase: '#8C929C', groundAlt: '#7A818C', groundEdge: '#505661', pathColor: '#B8B2A6', waterColor: '#3B82A6', waterDeep: '#1E4E68', waterRim: '#9AD4F0', foliageMain: '#4F8C5A', foliageAlt: '#7AB874', trunkColor: '#6E513E', stoneColor: '#9CA3AF', stoneLight: '#D1D5DB', ruinColor: '#ABA69E', bridgeColor: '#96623B', glowColor: '#FBBF24', borderColor: '#374151' },
      { groundBase: '#9A8E80', groundAlt: '#877B6E', groundEdge: '#595047', pathColor: '#C9BFA9', waterColor: '#4596AD', waterDeep: '#246275', waterRim: '#A8E1F0', foliageMain: '#5E8A48', foliageAlt: '#94BA65', trunkColor: '#6B4C38', stoneColor: '#A89F94', stoneLight: '#DCD4CA', ruinColor: '#B5ACA0', bridgeColor: '#8C5834', glowColor: '#F59E0B', borderColor: '#443B32' },
      { groundBase: '#727B8C', groundAlt: '#636C7D', groundEdge: '#3F4756', pathColor: '#A3A8B5', waterColor: '#2E779E', waterDeep: '#194963', waterRim: '#8CC8E8', foliageMain: '#3E7A66', foliageAlt: '#6AB096', trunkColor: '#5C443B', stoneColor: '#858E9E', stoneLight: '#C0C8D6', ruinColor: '#949CA8', bridgeColor: '#825236', glowColor: '#38BDF8', borderColor: '#2B3240' },
    ],
  },
  // STAGE 4: OCEAN ARCHIPELAGO
  {
    stage: 4,
    biome: 'sky_floating',
    biomeFa: 'دریایی',
    stageModelFa: 'دریایی',
    treeStyle: 'palm',
    waterKind: 'water',
    weather: 'clouds',
    dividers: ['sea', 'sea', 'wide_river', 'sea', 'sea'],
    names: [
      'چهار جزیره مرجانی', 'دو قاره اقیانوس آبی', 'زنجیره جزایر ساحلی', 'جزیره فانوس دریایی',
      'مجمع‌الجزایر پنج ستاره', 'تنگه موج و صخره', 'آتول هلالی فیروزه', 'چهار جهت دریانوردان',
      'جزایر پنهان صخره‌ای', 'شش جزیره مروارید', 'سه‌شاخه خلیج آرام', 'دو بندر و جزیره میانی',
      'هفت جزیره دزدان دریا', 'دلتای مارپیچ دریایی', 'امپراطوری اقیانوس',
    ],
    lores: [
      'جزایر سبز و شنی احاطه‌شده با دریای پهن و عمیق که تنها با پل‌های چوبی ساحلی به هم راه دارند.',
      'موج‌های آبی دریا دور سواحل جزایر می‌چرخند و عبور فقط از روی پل‌های چوبی ممکن است.',
    ],
    palettes: [
      { groundBase: '#69A868', groundAlt: '#D9C38C', groundEdge: '#C7AC72', pathColor: '#E8D8B0', waterColor: '#1E96C8', waterDeep: '#0D5E8C', waterRim: '#99E9FA', foliageMain: '#2FA35A', foliageAlt: '#6ED478', trunkColor: '#7D583C', stoneColor: '#8C9BA5', stoneLight: '#CBD6DE', ruinColor: '#B8B09E', bridgeColor: '#A87447', glowColor: '#7CE7FF', borderColor: '#1D4D6B' },
      { groundBase: '#78AD62', groundAlt: '#DEC78E', groundEdge: '#BEA168', pathColor: '#EDE0BC', waterColor: '#25A8B8', waterDeep: '#106A7A', waterRim: '#B0F5F2', foliageMain: '#38964B', foliageAlt: '#7DD468', trunkColor: '#785237', stoneColor: '#8FA0A6', stoneLight: '#D0DCE0', ruinColor: '#C2B79F', bridgeColor: '#9E683B', glowColor: '#FFE066', borderColor: '#1F5461' },
      { groundBase: '#57966B', groundAlt: '#C9B585', groundEdge: '#A69062', pathColor: '#DDD0AE', waterColor: '#2B7DC4', waterDeep: '#144B85', waterRim: '#9CD4FC', foliageMain: '#288766', foliageAlt: '#5CC99C', trunkColor: '#6E4C3B', stoneColor: '#7E8F9E', stoneLight: '#C2CFD9', ruinColor: '#ABA599', bridgeColor: '#8F5D3A', glowColor: '#67E8F9', borderColor: '#193C66' },
    ],
  },
  // STAGE 5: DEEP CANYONS & ROCKY PEAKS
  {
    stage: 5,
    biome: 'haunted_ruins',
    biomeFa: 'دره و کوه',
    stageModelFa: 'دره‌ای و کوهستانی',
    treeStyle: 'pine',
    waterKind: 'void',
    weather: 'mist',
    isMountain: true,
    dividers: ['deep_canyon', 'deep_canyon', 'wide_river', 'deep_canyon', 'deep_canyon'],
    names: [
      'چهار قله دره ژرف', 'دو صخره شکاف بزرگ', 'قله‌های پلکانی کوه', 'فلات مرکزی عقاب',
      'پنج قله مهتابی', 'تنگه عمیق دو کوه', 'فلات هلالی سنگ', 'چهار برج دره باد',
      'چهار پرتگاه خاموش', 'شش ستون سنگی دره', 'سه‌قله گذرگاه کوه', 'دو قلعه و پل معلق',
      'هفت صخره آسمان‌خراش', 'دره مارپیچ سنگی', 'تخت‌گاه صخره اعظم',
    ],
    lores: [
      'جزایر صخره‌ای مرتفع که دره‌های بسیار عمیق و تاریک میان آن‌ها قرار دارد و پل‌های چوبی معلق راه عبورند.',
      'صخره‌های چندلایه، کاج‌های کوهستانی و شکاف‌های عمیق که نبردی استراتژیک روی پل‌ها می‌سازند.',
    ],
    palettes: [
      { groundBase: '#8D847C', groundAlt: '#787068', groundEdge: '#4F4944', pathColor: '#B5ABA0', waterColor: '#2B3548', waterDeep: '#111622', waterRim: '#6B778D', foliageMain: '#386E52', foliageAlt: '#5C9672', trunkColor: '#594238', stoneColor: '#9C948C', stoneLight: '#D1CAC3', ruinColor: '#A39A91', bridgeColor: '#96633D', glowColor: '#F59E0B', borderColor: '#292524' },
      { groundBase: '#9E7B66', groundAlt: '#8A6956', groundEdge: '#5C4438', pathColor: '#C4A893', waterColor: '#362A38', waterDeep: '#17111A', waterRim: '#7D6A7E', foliageMain: '#4E7A48', foliageAlt: '#78A36A', trunkColor: '#5E4133', stoneColor: '#AB8D7B', stoneLight: '#DEC5B6', ruinColor: '#B09280', bridgeColor: '#8F5834', glowColor: '#FB923C', borderColor: '#36261E' },
      { groundBase: '#727D8A', groundAlt: '#616B78', groundEdge: '#3D444F', pathColor: '#9FAAB5', waterColor: '#242F42', waterDeep: '#0D121C', waterRim: '#61718A', foliageMain: '#2E665C', foliageAlt: '#539486', trunkColor: '#4E3E3B', stoneColor: '#85919E', stoneLight: '#C2CDD9', ruinColor: '#8C96A3', bridgeColor: '#82553B', glowColor: '#38BDF8', borderColor: '#202630' },
    ],
  },
  // STAGE 6: SAKURA GARDENS
  {
    stage: 6,
    biome: 'sakura_sanctuary',
    biomeFa: 'باغ ساکورا',
    stageModelFa: 'باغ شکوفه',
    treeStyle: 'sakura',
    waterKind: 'water',
    weather: 'petals',
    dividers: ['wide_river', 'sea', 'dense_forest', 'wide_river', 'sea'],
    names: [
      'چهار باغ ساکورا', 'دو سوی برکه نیلوفر', 'جزایر پلکانی شکوفه', 'معبد میانی گلبرگ',
      'پنج جزیره ابریشم', 'تنگه رودخانه صورتی', 'باغ هلالی بامبو', 'چهار دروازه بهار',
      'چهار بیشه شکوفه‌باران', 'شش جزیره فانوس', 'سه‌باغ جویبار کوی', 'دو عمارت و پل سرخ',
      'هفت جزیره شکوفه ماه', 'نهر مارپیچ ساکورا', 'زیارتگاه بزرگ بهار',
    ],
    lores: [
      'باغ‌های شکوفه جدا از هم روی برکه‌ها و رودهای پهن که با پل‌های چوبی لاکی سرخ به هم متصل می‌شوند.',
      'باران گلبرگ‌های ساکورا در اقلیم‌های بهاری، بارانی و مهتابی بر فراز جزایر آرام.',
    ],
    palettes: [
      { groundBase: '#69A065', groundAlt: '#5A8E58', groundEdge: '#39613B', pathColor: '#D6C4A8', waterColor: '#48A8CF', waterDeep: '#24688A', waterRim: '#AEE8FA', foliageMain: '#F48FB1', foliageAlt: '#FCE4EC', trunkColor: '#6B4842', stoneColor: '#9AA3AF', stoneLight: '#DFE5EC', ruinColor: '#B5AEA6', bridgeColor: '#C84B47', glowColor: '#FFB3C6', borderColor: '#3D4C3C' },
      { groundBase: '#77A86B', groundAlt: '#67975C', groundEdge: '#41663D', pathColor: '#E3CFB3', waterColor: '#56B8D6', waterDeep: '#2B7694', waterRim: '#C7F2FF', foliageMain: '#EC6FA0', foliageAlt: '#FFD6E7', trunkColor: '#754C4A', stoneColor: '#8E97A6', stoneLight: '#D1D7E0', ruinColor: '#A9A098', bridgeColor: '#B93E3B', glowColor: '#FFD6E0', borderColor: '#454840' },
      { groundBase: '#588266', groundAlt: '#4C7359', groundEdge: '#304D3B', pathColor: '#C7B8A6', waterColor: '#4295B8', waterDeep: '#1F5670', waterRim: '#99DDF5', foliageMain: '#E07AB2', foliageAlt: '#F9D8EC', trunkColor: '#5E4246', stoneColor: '#8A8FA0', stoneLight: '#CDD3E0', ruinColor: '#9E9696', bridgeColor: '#AD414B', glowColor: '#FFE8A3', borderColor: '#2E3A3C' },
    ],
  },
  // STAGE 7: FROST & GLACIER
  {
    stage: 7,
    biome: 'frost_glacier',
    biomeFa: 'یخبندان',
    stageModelFa: 'برفی و یخی',
    treeStyle: 'pine',
    waterKind: 'ice',
    weather: 'snow',
    dividers: ['sea', 'deep_canyon', 'wide_river', 'sea', 'deep_canyon'],
    names: [
      'چهار جزیره برفی قطب', 'دو فلات یخچال بزرگ', 'پله‌های یخی شمال', 'دژ بلورین مرکزی',
      'پنج جزیره یخ‌توده', 'تنگه یخ‌بسته شفق', 'هلالی برف و کاج', 'چهار برج سرمای ابدی',
      'محوطه‌های بیشه سپید', 'شش صخره یخی', 'سه‌شاخه دریای منجمد', 'دو قلعه و پل یخی',
      'هفت جزیره کریستال', 'رودخانه یخی مارپیچ', 'تخت‌گاه امپراطوری یخ',
    ],
    lores: [
      'جزایر برفی احاطه‌شده با آب‌های سرد قطبی و شکاف‌های یخی که پل‌های چوبی مستحکم آن‌ها را وصل می‌کنند.',
      'درختان کاج برف‌نشسته و بلورهای درخشان در اقلیم‌های یخی گوناگون.',
    ],
    palettes: [
      { groundBase: '#CFE7F5', groundAlt: '#BDD9EC', groundEdge: '#85B3D1', pathColor: '#E8F3FA', waterColor: '#42A8D6', waterDeep: '#1D6B9E', waterRim: '#E0F7FF', foliageMain: '#2E7D8C', foliageAlt: '#EAF7FF', trunkColor: '#5D4E55', stoneColor: '#8CA8C0', stoneLight: '#DCEBF7', ruinColor: '#B5C9DC', bridgeColor: '#8F6A4C', glowColor: '#7CE7FF', borderColor: '#5B84A3' },
      { groundBase: '#D9EBF7', groundAlt: '#C7DFF0', groundEdge: '#90B8D6', pathColor: '#F2F8FC', waterColor: '#53BBE0', waterDeep: '#257AA3', waterRim: '#FFFFFF', foliageMain: '#367588', foliageAlt: '#F0FAFF', trunkColor: '#66535E', stoneColor: '#98AFC4', stoneLight: '#E3EFFA', ruinColor: '#BCCEE0', bridgeColor: '#967255', glowColor: '#A5F3FC', borderColor: '#6389A8' },
      { groundBase: '#C4DCF0', groundAlt: '#B0CCE6', groundEdge: '#769DC2', pathColor: '#E0EEF8', waterColor: '#499ECC', waterDeep: '#1F6194', waterRim: '#DDF6FF', foliageMain: '#2A6B8A', foliageAlt: '#E2F3FF', trunkColor: '#544658', stoneColor: '#829CB8', stoneLight: '#D5E5F5', ruinColor: '#A6BDD4', bridgeColor: '#856248', glowColor: '#67E8F9', borderColor: '#4F7499' },
    ],
  },
  // STAGE 8: VOLCANIC EMBER
  {
    stage: 8,
    biome: 'volcanic_ember',
    biomeFa: 'آتشفشانی',
    stageModelFa: 'آتشفشان و گدازه',
    treeStyle: 'ember',
    waterKind: 'lava',
    weather: 'embers',
    dividers: ['wide_river', 'deep_canyon', 'sea', 'wide_river', 'deep_canyon'],
    names: [
      'چهار جزیره بازالتی', 'دو ساحل دریای گدازه', 'پلکان سنگی ماگما', 'قلعه میانی آتش',
      'پنج جزیره خاکستر', 'تنگه رودخانه مذاب', 'هلالی آتشفشان', 'چهار محراب اخگر',
      'چهار دهانه دودآلود', 'شش صخره ابسیدین', 'سه‌راه شکاف گدازه', 'دو سنگر روی مذاب',
      'هفت جزیره شعله‌ور', 'نهر ماگمای خروشان', 'معبد قلب آتشفشان',
    ],
    lores: [
      'جزایر سنگی تیره بر فراز دریاچه‌ها و رودهای پهن گدازه که پل‌های مقاوم میانشان کشیده شده است.',
      'شکاف‌های آتشین و درختان سوخته در اقلیم‌های مختلف آتشفشانی.',
    ],
    palettes: [
      { groundBase: '#574246', groundAlt: '#4A373B', groundEdge: '#2E2126', pathColor: '#7D6059', waterColor: '#FF6B2B', waterDeep: '#B82514', waterRim: '#FFD166', foliageMain: '#D94E28', foliageAlt: '#FF9F40', trunkColor: '#3A2A2D', stoneColor: '#695B63', stoneLight: '#9A8B93', ruinColor: '#6B5558', bridgeColor: '#7D5742', glowColor: '#FFB703', borderColor: '#2A1D22' },
      { groundBase: '#634843', groundAlt: '#543C38', groundEdge: '#362422', pathColor: '#8B6A58', waterColor: '#FF7D26', waterDeep: '#B32B0E', waterRim: '#FFE066', foliageMain: '#E65C2E', foliageAlt: '#FFB347', trunkColor: '#402B29', stoneColor: '#746260', stoneLight: '#A89491', ruinColor: '#765D56', bridgeColor: '#855B40', glowColor: '#FF9F1C', borderColor: '#301F1F' },
      { groundBase: '#4A3C49', groundAlt: '#3F323E', groundEdge: '#261E28', pathColor: '#6E5A68', waterColor: '#FF5436', waterDeep: '#991522', waterRim: '#FFBA5A', foliageMain: '#C73E3A', foliageAlt: '#FF8552', trunkColor: '#312630', stoneColor: '#5D5263', stoneLight: '#908498', ruinColor: '#5F5160', bridgeColor: '#704F45', glowColor: '#FFD166', borderColor: '#211924' },
    ],
  },
  // STAGE 9: LUMINOUS SWAMP
  {
    stage: 9,
    biome: 'mushroom_swamp',
    biomeFa: 'مرداب نورانی',
    stageModelFa: 'مردابی',
    treeStyle: 'mushroom',
    waterKind: 'acid',
    weather: 'spores',
    dividers: ['wide_river', 'dense_forest', 'sea', 'wide_river', 'dense_forest'],
    names: [
      'چهار جزیره قارچ آبی', 'دو سوی باتلاق زمرد', 'پله‌های تالاب شب‌تاب', 'جزیره مادر قارچ‌ها',
      'پنج جزیره مه سبز', 'تنگه مرداب ژرف', 'هلالی خزه و ریشه', 'چهار محراب هاگ',
      'چهار خلوت‌گاه بیشه خزه', 'شش جزیره تالابی', 'سه‌شاخه باتلاق نور', 'دو کلبه و پل چوبی',
      'هفت جزیره فسفری', 'جویبار مارپیچ مرداب', 'معبد باتلاق کهن',
    ],
    lores: [
      'جزایر خزه‌پوش با قارچ‌های غول‌پیکر درخشان که با پل‌های تخته چوبی روی آب‌های پهن مرداب به هم می‌رسند.',
      'انبوه درختان و آبگیرهای زمردین در ۱۵ اقلیم متنوع مردابی.',
    ],
    palettes: [
      { groundBase: '#43694F', groundAlt: '#385943', groundEdge: '#23382B', pathColor: '#8B9170', waterColor: '#3CB371', waterDeep: '#1E6E46', waterRim: '#99F6B4', foliageMain: '#63D471', foliageAlt: '#B5FF7D', trunkColor: '#5C4D46', stoneColor: '#697870', stoneLight: '#9DB0A5', ruinColor: '#768275', bridgeColor: '#87603E', glowColor: '#A3FF66', borderColor: '#1B2D22' },
      { groundBase: '#3C5F5C', groundAlt: '#32514E', groundEdge: '#1E3331', pathColor: '#7F8E85', waterColor: '#2EC492', waterDeep: '#197559', waterRim: '#8FFFE0', foliageMain: '#4CE0B3', foliageAlt: '#A6FFE6', trunkColor: '#524950', stoneColor: '#647678', stoneLight: '#9EB3B5', ruinColor: '#738282', bridgeColor: '#7D5B42', glowColor: '#66FFE3', borderColor: '#182928' },
      { groundBase: '#506444', groundAlt: '#445539', groundEdge: '#2A3623', pathColor: '#918E6B', waterColor: '#78C24C', waterDeep: '#447A26', waterRim: '#C8FA96', foliageMain: '#97DB4F', foliageAlt: '#DCFF8A', trunkColor: '#5E4B3E', stoneColor: '#74786A', stoneLight: '#AAB09C', ruinColor: '#828270', bridgeColor: '#8A633C', glowColor: '#D9FF66', borderColor: '#222B1C' },
    ],
  },
  // STAGE 10: HAUNTED RUINS
  {
    stage: 10,
    biome: 'haunted_ruins',
    biomeFa: 'خرابه‌های نفرین‌شده',
    stageModelFa: 'ویرانه‌های کهن',
    treeStyle: 'dead',
    waterKind: 'void',
    weather: 'mist',
    dividers: ['deep_canyon', 'dense_forest', 'wide_river', 'deep_canyon', 'dense_forest'],
    names: [
      'چهار قلعه متروکه', 'دو سوی دره ارواح', 'ویرانه‌های پلکانی', 'گورستان سنگی مرکزی',
      'پنج جزیره مه خاکستری', 'تنگه برج‌های شکسته', 'هلالی بیشه خاموش', 'چهار محراب سایه',
      'چهار خلوت‌گاه جنگل خشک', 'شش سنگ‌چین کهن', 'سه‌راه خرابه‌های شب', 'دو برج و پل پوسیده',
      'هفت جزیره فراموشی', 'دره مارپیچ مه', 'معبد سایه‌های باستان',
    ],
    lores: [
      'بقایای قلعه‌ها و درختان پیچ‌خورده روی جزایری که با دره‌های مه‌آلود و جنگل‌های خشک از هم جدا شده‌اند.',
      'پل‌های چوبی کهنه تنها راه اتصال میان خرابه‌های تاریک و مه‌گرفته هستند.',
    ],
    palettes: [
      { groundBase: '#56616E', groundAlt: '#4A5461', groundEdge: '#2E3540', pathColor: '#868F9C', waterColor: '#486875', waterDeep: '#263B45', waterRim: '#99C7B8', foliageMain: '#4F6658', foliageAlt: '#829E88', trunkColor: '#453B38', stoneColor: '#7A8391', stoneLight: '#B0BAC7', ruinColor: '#858E99', bridgeColor: '#7A563E', glowColor: '#7CF5A8', borderColor: '#232830' },
      { groundBase: '#5F5C6E', groundAlt: '#524F61', groundEdge: '#33303E', pathColor: '#8D899C', waterColor: '#566B82', waterDeep: '#2E3D4F', waterRim: '#A5C7DB', foliageMain: '#5A6170', foliageAlt: '#8C94A6', trunkColor: '#473D45', stoneColor: '#817E91', stoneLight: '#B8B4C9', ruinColor: '#8B8799', bridgeColor: '#785546', glowColor: '#96E6FF', borderColor: '#262430' },
      { groundBase: '#4E5C57', groundAlt: '#434F4B', groundEdge: '#28312E', pathColor: '#7E8C84', waterColor: '#4B7869', waterDeep: '#26473D', waterRim: '#9CE3C2', foliageMain: '#4B6956', foliageAlt: '#7FA389', trunkColor: '#403B36', stoneColor: '#72807A', stoneLight: '#A8B8B0', ruinColor: '#7E8A84', bridgeColor: '#73543E', glowColor: '#66FFAA', borderColor: '#1E2623' },
    ],
  },
  // STAGE 11: FLOATING SKY ISLANDS
  {
    stage: 11,
    biome: 'sky_floating',
    biomeFa: 'جزایر معلق آسمان',
    stageModelFa: 'جزایر ابری و آسمانی',
    treeStyle: 'lush',
    waterKind: 'sky',
    weather: 'clouds',
    dividers: ['sea', 'deep_canyon', 'sea', 'sea', 'deep_canyon'],
    names: [
      'چهار جزیره ابر سفید', 'دو سکوی بادهای بلند', 'پله‌های آسمانی', 'مرکز رصدخانه باد',
      'پنج جزیره نور خورشید', 'تنگه آسمان نیلگون', 'جزیره هلالی عقاب', 'چهار جهت ابرها',
      'چهار باغچه معلق', 'شش صخره پروازی', 'سه‌جزیره نسیم سحر', 'دو برج و پل ابری',
      'هفت جزیره رنگین‌کمان', 'گذرگاه مارپیچ آسمان', 'معبد ابرهای طلایی',
    ],
    lores: [
      'جزایر شناور بر فراز دریای ابرها و آسمان که با پل‌های چوبی بلند و مطمئن به هم پیوند خورده‌اند.',
      'چمن‌های روشن و ابرهای درخشان در ۱۵ اقلیم آسمانی.',
    ],
    palettes: [
      { groundBase: '#6AB87D', groundAlt: '#5CA66F', groundEdge: '#397349', pathColor: '#EDE0C2', waterColor: '#56C2F0', waterDeep: '#2B87C4', waterRim: '#FFFFFF', foliageMain: '#38B268', foliageAlt: '#82E68F', trunkColor: '#8A6447', stoneColor: '#A3B6C9', stoneLight: '#E8F2FA', ruinColor: '#D6CFC0', bridgeColor: '#B37B48', glowColor: '#FFE066', borderColor: '#2B5B6E' },
      { groundBase: '#78BF8E', groundAlt: '#68AD7D', groundEdge: '#417853', pathColor: '#F5E7CE', waterColor: '#67D1FA', waterDeep: '#3196CC', waterRim: '#FFFFFF', foliageMain: '#47BA75', foliageAlt: '#96ED9E', trunkColor: '#916A4C', stoneColor: '#AEBFD1', stoneLight: '#EEF6FC', ruinColor: '#DFD8C8', bridgeColor: '#C28B53', glowColor: '#FFD166', borderColor: '#34667A' },
      { groundBase: '#62A88B', groundAlt: '#54967B', groundEdge: '#336652', pathColor: '#E3D9C3', waterColor: '#4EB4E6', waterDeep: '#2475B0', waterRim: '#F2FAFF', foliageMain: '#309E7D', foliageAlt: '#77DEC0', trunkColor: '#7E5E4B', stoneColor: '#96ABB8', stoneLight: '#DFECF2', ruinColor: '#C9C4B8', bridgeColor: '#A67247', glowColor: '#7CE7FF', borderColor: '#264E61' },
    ],
  },
  // STAGE 12: CYBER CITADEL
  {
    stage: 12,
    biome: 'cyber_citadel',
    biomeFa: 'شهر سایبری',
    stageModelFa: 'سایبری و نئونی',
    treeStyle: 'cyber',
    waterKind: 'void',
    weather: 'sparks',
    isUrban: true,
    dividers: ['wide_river', 'deep_canyon', 'sea', 'wide_river', 'deep_canyon'],
    names: [
      'چهار بخش نئون‌سیتی', 'دو منطقه رآکتور پلاسما', 'سکوهای پلکانی سایبر', 'مرکز فرماندهی کلان‌شهر',
      'پنج بلوک فناوری', 'کانال پلاسمای آبی', 'جزیره هلالی لیزر', 'چهار ایستگاه نوری',
      'چهار بخش سرورهای مرکزی', 'شش سکوی مدار', 'سه‌راه برج‌های نئون', 'دو دژ و پل پلاسما',
      'هفت ناحیه متروپلیس', 'کانال مارپیچ انرژی', 'برج اعظم سایبری',
    ],
    lores: [
      'سکوها و بلوک‌های شهری سایبری که کانال‌های پلاسما و شکاف‌های نئونی میانشان کشیده شده است.',
      'طراحی شهری مدرن با شبکه‌های مداری، پل‌های مستحکم و اقلیم‌های نئونی گوناگون.',
    ],
    palettes: [
      { groundBase: '#333D52', groundAlt: '#2B3447', groundEdge: '#1A202E', pathColor: '#4D5B78', waterColor: '#00E5FF', waterDeep: '#007A9E', waterRim: '#A5F7FF', foliageMain: '#00D9C0', foliageAlt: '#70FFEE', trunkColor: '#4B556B', stoneColor: '#52607A', stoneLight: '#8FA2C4', ruinColor: '#455169', bridgeColor: '#4B6584', glowColor: '#00F5D4', borderColor: '#131722' },
      { groundBase: '#3A3554', groundAlt: '#312C47', groundEdge: '#1E1A2E', pathColor: '#564E78', waterColor: '#C06CFF', waterDeep: '#6A22A6', waterRim: '#F2C7FF', foliageMain: '#B366FF', foliageAlt: '#F0A8FF', trunkColor: '#52496B', stoneColor: '#5B527A', stoneLight: '#9C8EC4', ruinColor: '#4E4669', bridgeColor: '#5D4E80', glowColor: '#E07BFF', borderColor: '#151221' },
      { groundBase: '#2F404D', groundAlt: '#273642', groundEdge: '#172129', pathColor: '#486073', waterColor: '#3B9EFF', waterDeep: '#195499', waterRim: '#B5DCFF', foliageMain: '#38B6FF', foliageAlt: '#99DBFF', trunkColor: '#475966', stoneColor: '#4D6475', stoneLight: '#89A8BF', ruinColor: '#425666', bridgeColor: '#486882', glowColor: '#38BDF8', borderColor: '#111921' },
    ],
  },
  // STAGE 13: COSMIC CRYSTAL
  {
    stage: 13,
    biome: 'cosmic_crystal',
    biomeFa: 'دشت کیهانی',
    stageModelFa: 'کیهانی و بلورین',
    treeStyle: 'crystal',
    waterKind: 'void',
    weather: 'stars',
    dividers: ['sea', 'deep_canyon', 'wide_river', 'sea', 'deep_canyon'],
    names: [
      'چهار سیارک منشوری', 'دو قاره کهکشانی', 'سیارک‌های پلکانی ستاره', 'رصدخانه مرکزی نور',
      'پنج جزیره سحابی', 'شکاف کیهانی عمیق', 'سیارک هلالی ماه', 'چهار قطب ستارگان',
      'چهار باغ بلور کیهان', 'شش سنگ آسمانی', 'سه‌شاخه رود کهکشان', 'دو معبد و پل ستاره‌ای',
      'هفت جزیره آذرخش', 'جریان مارپیچ کیهان', 'قلب کهکشان بلورین',
    ],
    lores: [
      'سیارک‌ها و جزایر بلورین شناور در فضای ستاره‌ای که با پل‌های ارتباطی و رودهای نورانی به هم پیوسته‌اند.',
      'بلورهای منشوری و رصدخانه‌های باستانی در اقلیم‌های کهکشانی.',
    ],
    palettes: [
      { groundBase: '#3E335C', groundAlt: '#352B50', groundEdge: '#211936', pathColor: '#66548C', waterColor: '#B56BFF', waterDeep: '#5E24A6', waterRim: '#EBD1FF', foliageMain: '#A86BFF', foliageAlt: '#F0B8FF', trunkColor: '#725B94', stoneColor: '#65578A', stoneLight: '#AD9ED4', ruinColor: '#5B4E7D', bridgeColor: '#7B60A6', glowColor: '#E07BFF', borderColor: '#181229' },
      { groundBase: '#313F63', groundAlt: '#293554', groundEdge: '#182138', pathColor: '#536794', waterColor: '#5EA8FF', waterDeep: '#1D4ED8', waterRim: '#E0F2FE', foliageMain: '#7DD3FC', foliageAlt: '#F0ABFC', trunkColor: '#667AA8', stoneColor: '#5D6E99', stoneLight: '#A5B6DE', ruinColor: '#54648C', bridgeColor: '#7084B5', glowColor: '#7DD3FC', borderColor: '#171E36' },
      { groundBase: '#4C3659', groundAlt: '#412D4D', groundEdge: '#291B33', pathColor: '#755687', waterColor: '#F472B6', waterDeep: '#9D174D', waterRim: '#FCE7F3', foliageMain: '#F9A8D4', foliageAlt: '#FDE68A', trunkColor: '#8A6799', stoneColor: '#7A5B8A', stoneLight: '#C7A6D6', ruinColor: '#6B4F7A', bridgeColor: '#9E7458', glowColor: '#FFE066', borderColor: '#22162B' },
    ],
  },
  // STAGE 14: AUTUMN HIGHLANDS
  {
    stage: 14,
    biome: 'enchanted_forest',
    biomeFa: 'تنگه‌های پاییزی',
    stageModelFa: 'پاییزی و طلایی',
    treeStyle: 'autumn',
    waterKind: 'water',
    weather: 'leaves',
    isAutumn: true,
    dividers: ['dense_forest', 'deep_canyon', 'wide_river', 'dense_forest', 'wide_river'],
    names: [
      'چهار بیشه طلایی پاییز', 'دو سوی رود افرا', 'جزایر پلکانی برگ‌ریزان', 'دژ پاییزی مرکزی',
      'پنج جزیره کهربایی', 'تنگه درختان نارنجی', 'هلالی بلوط سرخ', 'چهار باغ پاییز',
      'چهار خلوت‌گاه جنگل سرخ', 'شش تپه طلایی', 'سه‌شاخه نهر پاییز', 'دو آسیاب و پل چوبی',
      'هفت جزیره افرا', 'رودخانه مارپیچ برگ', 'معبد فصل زرین',
    ],
    lores: [
      'جزایر پاییزی پوشیده از برگ‌های طلایی و سرخ که دره‌ها و جنگل‌های انبوه افرا میان آن‌ها قرار دارند.',
      'بارش آرام برگ‌های رنگارنگ روی پل‌های چوبی و چمنزارهای طلایی.',
    ],
    palettes: [
      { groundBase: '#9C7A42', groundAlt: '#8A6A38', groundEdge: '#594222', pathColor: '#D1B382', waterColor: '#3A94B5', waterDeep: '#1E5B75', waterRim: '#9EE2F5', foliageMain: '#E07024', foliageAlt: '#FBBF24', trunkColor: '#63412C', stoneColor: '#8F8478', stoneLight: '#C9BEB3', ruinColor: '#A69684', bridgeColor: '#945B33', glowColor: '#FDE047', borderColor: '#3B2B17' },
      { groundBase: '#8C623E', groundAlt: '#7A5434', groundEdge: '#4D331E', pathColor: '#C9A37B', waterColor: '#408CA6', waterDeep: '#22566B', waterRim: '#A5DDF0', foliageMain: '#C94426', foliageAlt: '#F59E0B', trunkColor: '#593B2A', stoneColor: '#87796E', stoneLight: '#C2B4A8', ruinColor: '#9E8978', bridgeColor: '#8A512D', glowColor: '#FDBA74', borderColor: '#332014' },
      { groundBase: '#7D7B42', groundAlt: '#6D6B38', groundEdge: '#454322', pathColor: '#C4BC87', waterColor: '#3B9E9C', waterDeep: '#1E6163', waterRim: '#9EF0EB', foliageMain: '#D9822B', foliageAlt: '#FDE047', trunkColor: '#5C442E', stoneColor: '#858474', stoneLight: '#C2C1B0', ruinColor: '#9C9882', bridgeColor: '#8C5B35', glowColor: '#FEF08A', borderColor: '#2E2D17' },
    ],
  },
  // STAGE 15: DRAGON SANCTUM (FINAL)
  {
    stage: 15,
    biome: 'cosmic_crystal',
    biomeFa: 'دژ اژدهایان',
    stageModelFa: 'قلعه نهایی اژدها',
    treeStyle: 'ember',
    waterKind: 'lava',
    weather: 'embers',
    isDragonCitadel: true,
    dividers: ['deep_canyon', 'wide_river', 'sea', 'deep_canyon', 'wide_river'],
    names: [
      'چهار سنگر اژدها', 'دو دژ تاج طلایی', 'جزایر پلکانی تاج‌گذاری', 'حیاط اعظم اژدهایان',
      'پنج جزیره امپراطوری', 'تنگه آتش و بلور', 'قلعه هلالی شاهین', 'چهار دروازه نبرد نهایی',
      'چهار تالار نگهبانان', 'شش دژ سلحشوران', 'سه‌شاخه خندق سلطنتی', 'دو ارگ و پل امپراطور',
      'هفت جزیره افسانه‌ای', 'رودخانه مارپیچ سرنوشت', 'محراب نهایی اژدهای اعظم',
    ],
    lores: [
      'بزرگ‌ترین قلعه‌های جزیره‌ای قلمرو اژدهایان؛ هر بخش توسط دره‌های ژرف و رودهای پهن جدا شده و پل‌های باشکوه پیوندشان می‌دهند.',
      'میدان نبرد نهایی با برج‌های بلند، مشعل‌های فروزان و ۱۵ شکل و اقلیم حماسی.',
    ],
    palettes: [
      { groundBase: '#4B3A47', groundAlt: '#3E2F3B', groundEdge: '#251B24', pathColor: '#876B6B', waterColor: '#F97316', waterDeep: '#991B1B', waterRim: '#FDE047', foliageMain: '#DC2626', foliageAlt: '#F59E0B', trunkColor: '#3B282C', stoneColor: '#6D6170', stoneLight: '#A89BAD', ruinColor: '#7A6875', bridgeColor: '#9C663B', glowColor: '#FACC15', borderColor: '#1E151D' },
      { groundBase: '#363E57', groundAlt: '#2C334A', groundEdge: '#1A1F30', pathColor: '#6E7A9C', waterColor: '#38BDF8', waterDeep: '#1E3A8A', waterRim: '#BAE6FD', foliageMain: '#6366F1', foliageAlt: '#38BDF8', trunkColor: '#3B425E', stoneColor: '#616C8A', stoneLight: '#A3B0D1', ruinColor: '#667191', bridgeColor: '#8B684C', glowColor: '#7CE7FF', borderColor: '#141826' },
      { groundBase: '#52443A', groundAlt: '#45382F', groundEdge: '#29201A', pathColor: '#967C63', waterColor: '#EA580C', waterDeep: '#7C2D12', waterRim: '#FDE68A', foliageMain: '#B91C1C', foliageAlt: '#FBBF24', trunkColor: '#423027', stoneColor: '#7A6D63', stoneLight: '#B8AA9E', ruinColor: '#8A796B', bridgeColor: '#A16838', glowColor: '#FDE047', borderColor: '#211A15' },
    ],
  },
];

function buildStageFeatures(bp: StageBlueprint, shape: MapIslandShape, divider: MapDividerKind, i: number): MapFeatures {
  const hasRiver = divider === 'wide_river';
  const hasLake = divider === 'sea' || divider === 'wide_river' || i % 3 === 1;
  const hasBridge = true; // Every island map connects its separate landmasses with wooden bridges / causeways!
  const hasDenseForest = divider === 'dense_forest' || bp.stage === 1 || bp.stage === 9 || bp.stage === 14;
  const hasDeadTrees = bp.stage === 10 || bp.stage === 8 || (bp.stage === 5 && i % 3 === 0);
  const hasRuinedHouses = Boolean(bp.isUrban || bp.isDragonCitadel || i % 2 === 0);
  const hasRuinedTowers = Boolean(bp.isUrban || bp.isDragonCitadel || i % 3 === 0);
  const hasCliffs = divider === 'deep_canyon' || Boolean(bp.isMountain || bp.stage === 2 || bp.stage === 8);
  const hasCrystals = bp.stage === 7 || bp.stage === 13 || bp.stage === 12 || bp.stage === 9 || bp.stage === 15;
  const hasBraziers = Boolean(bp.isUrban || bp.isDragonCitadel || bp.stage === 8 || bp.stage === 10);
  const hasPaths = true;

  return {
    hasRiver,
    hasBridge,
    hasLake,
    hasDenseForest,
    hasDeadTrees,
    hasRuinedHouses,
    hasRuinedTowers,
    hasCliffs,
    hasCrystals,
    hasBraziers,
    hasPaths,
    treeDensity:
      divider === 'dense_forest'
        ? 0.96
        : bp.stage === 1 || bp.stage === 6 || bp.stage === 9 || bp.stage === 14
          ? 0.82
          : bp.stage === 2 || bp.stage === 12
            ? 0.36
            : 0.62,
    bushDensity: bp.stage === 8 || bp.stage === 12 ? 0.35 : 0.78,
    rockDensity: divider === 'deep_canyon' || bp.isMountain ? 0.92 : 0.62,
    ruinCount: bp.isUrban ? 5 : bp.isDragonCitadel ? 4 : hasRuinedHouses ? 2 : 0,
    towerCount: bp.isDragonCitadel ? 5 : bp.isUrban ? 4 : hasRuinedTowers ? 2 : 0,
  };
}

function buildTags(f: MapFeatures, stageModelFa: string, climateFa: string, dividerFa: string): string[] {
  const tags: string[] = [stageModelFa, climateFa, dividerFa, 'پل چوبی'];
  if (f.hasDenseForest) tags.push('جنگل انبوه');
  if (f.hasRuinedHouses) tags.push('ساختمان و خرابه');
  if (f.hasRuinedTowers) tags.push('برج و دژ');
  if (f.hasCrystals) tags.push('کریستال');
  return tags;
}

export const ARENA_MAPS_DATA: ArenaMapDefinition[] = (() => {
  const maps: ArenaMapDefinition[] = [];
  let index = 1;

  for (const bp of STAGE_BLUEPRINTS) {
    for (let i = 0; i < 15; i++) {
      // Every map within the same stage gets a DIFFERENT island shape (shifted cleanly per stage)
      const shapeIndex = (i + (bp.stage - 1) * 3) % ISLAND_SHAPES.length;
      const shapeInfo = ISLAND_SHAPES[shapeIndex];

      // Choose divider matching stage world model & shape
      let dividerKind: MapDividerKind = bp.dividers[i % bp.dividers.length];
      if (shapeInfo.id === 'forest_clearings_4' && (bp.stage === 1 || bp.stage === 6 || bp.stage === 9 || bp.stage === 14)) {
        dividerKind = 'dense_forest';
      }

      // Every map in the stage gets a DIFFERENT climate variation
      const clim = CLIMATE_VARIATIONS[(i + bp.stage * 2) % CLIMATE_VARIATIONS.length];
      const basePal = bp.palettes[i % bp.palettes.length];
      const palette = applyClimateToPalette(basePal, clim, bp.stage);

      const weather: MapWeatherKind = clim.weatherOverride ?? bp.weather;
      const waterKind: MapWaterKind =
        clim.labelFa.includes('برف') && bp.stage !== 8 && bp.stage !== 15 ? 'ice' : bp.waterKind;

      const features = buildStageFeatures(bp, shapeInfo.id, dividerKind, i);
      const dividerFa = DIVIDER_LABELS[dividerKind];
      const nameFa = bp.names[i];
      const loreFa = `${bp.lores[i % bp.lores.length]} (${shapeInfo.labelFa} · ${clim.labelFa})`;

      maps.push({
        id: `arena_map_${index}`,
        index,
        stage: bp.stage,
        stageMapIndex: i + 1,
        stageNameFa: `استیج ${bp.stage}: ${bp.biomeFa}`,
        seed: index * 7919 + bp.stage * 313 + i * 131 + 42,
        nameFa,
        biome: bp.biome,
        biomeFa: bp.biomeFa,
        climateFa: clim.labelFa,
        layout: shapeInfo.id,
        layoutFa: shapeInfo.labelFa,
        dividerKind,
        dividerFa,
        treeStyle:
          features.hasDeadTrees && bp.treeStyle !== 'ember' && i % 4 === 1
            ? 'dead'
            : bp.treeStyle,
        waterKind,
        weather,
        palette,
        features,
        tagsFa: buildTags(features, bp.stageModelFa, clim.labelFa, dividerFa),
        loreFa,
      });

      index++;
    }
  }

  return maps;
})();

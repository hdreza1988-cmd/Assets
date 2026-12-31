import {
  AggregatedEquipmentBonuses,
  CharacterConfig,
  EquipmentRarity,
  EquipmentSlot,
  EquipmentSpecialEffect,
  EquipmentStats,
  PresetEquipment,
} from '../types/character';

export const EQUIPMENT_SLOT_META: {
  slot: EquipmentSlot;
  labelFa: string;
  shortFa: string;
}[] = [
  { slot: 'hat', labelFa: 'کلاه', shortFa: 'کلاه و سربند' },
  { slot: 'shirt', labelFa: 'پیراهن', shortFa: 'پیراهن و زره' },
  { slot: 'gloves', labelFa: 'دستکش', shortFa: 'دستکش و مچ‌بند' },
  { slot: 'pants', labelFa: 'شلوار', shortFa: 'شلوار و کمربند' },
  { slot: 'shoes', labelFa: 'کفش', shortFa: 'کفش و پوتین' },
];

export interface RarityTierMeta {
  id: EquipmentRarity;
  labelFa: string;
  patternLabelFa: string;
  textColor: string;
  borderColor: string;
  tintBg: string;
  swatchColor: string;
}

export const RARITY_TIERS: RarityTierMeta[] = [
  {
    id: 'common',
    labelFa: 'معمولی',
    patternLabelFa: 'طرح ساده پایه',
    textColor: '#475569',
    borderColor: '#CBD5E1',
    tintBg: '#F8FAFC',
    swatchColor: '#64748B',
  },
  {
    id: 'uncommon',
    labelFa: 'غیر معمولی',
    patternLabelFa: 'حاشیه برگ‌نشان',
    textColor: '#15803D',
    borderColor: '#86EFAC',
    tintBg: '#F0FDF4',
    swatchColor: '#16A34A',
  },
  {
    id: 'rare',
    labelFa: 'کمیاب',
    patternLabelFa: 'زره‌تراش یاقوتی',
    textColor: '#1D4ED8',
    borderColor: '#93C5FD',
    tintBg: '#EFF6FF',
    swatchColor: '#2563EB',
  },
  {
    id: 'epic',
    labelFa: 'حماسی',
    patternLabelFa: 'نقش‌مایع جادویی',
    textColor: '#7E22CE',
    borderColor: '#D8B4FE',
    tintBg: '#FAF5FF',
    swatchColor: '#9333EA',
  },
  {
    id: 'legendary',
    labelFa: 'افسانه ای',
    patternLabelFa: 'طلاکوب سلطنتی',
    textColor: '#B45309',
    borderColor: '#FCD34D',
    tintBg: '#FFFBEB',
    swatchColor: '#D97706',
  },
  {
    id: 'mythic',
    labelFa: 'اسطوره ای',
    patternLabelFa: 'ستاره‌نشان کیهانی',
    textColor: '#BE123C',
    borderColor: '#FDA4AF',
    tintBg: '#FFF1F2',
    swatchColor: '#E11D48',
  },
];

export const RARITY_MAP: Record<EquipmentRarity, RarityTierMeta> = Object.fromEntries(
  RARITY_TIERS.map((r) => [r.id, r])
) as Record<EquipmentRarity, RarityTierMeta>;

const RARITY_ORDER: EquipmentRarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
];

interface GearBlueprint {
  nameFa: string;
  styleLabelFa: string;
  primary: string;
  secondary: string;
  accent: string;
}

// Each slot array contains exact 6 tiers in order:
// 0: معمولی | 1: غیر معمولی | 2: کمیاب | 3: حماسی | 4: افسانه ای | 5: اسطوره ای
type OwnerGearSet = Record<EquipmentSlot, GearBlueprint[]>;

const RAW_CHARACTER_GEAR: Record<string, OwnerGearSet> = {
  // 1. والکری کیهانی
  celestial: {
    hat: [
      { nameFa: 'کلاهخود پایه والکری', styleLabelFa: 'سربند سفید ساده', primary: '#F5F7FE', secondary: '#C8D3E6', accent: '#68BBE3' },
      { nameFa: 'تاج شفق سبز والکری', styleLabelFa: 'باله زمردی تقویت‌شده', primary: '#E2F7EC', secondary: '#27A876', accent: '#4FF7B0' },
      { nameFa: 'خود یاقوتی آسترال', styleLabelFa: 'فلز لاجوردی جلاخورده', primary: '#2D58B8', secondary: '#9CEBFF', accent: '#4CE8FF' },
      { nameFa: 'تاج بنفش کهکشان', styleLabelFa: 'هاله آمتیست درخشان', primary: '#5B399E', secondary: '#E0B4FF', accent: '#D67BFF' },
      { nameFa: 'تاج زرین آفتاب', styleLabelFa: 'طلاکوب بالدار سرافیم', primary: '#FFF2C9', secondary: '#F5B841', accent: '#FFE066' },
      { nameFa: 'دیهیم اسطوره‌ای سرافیم', styleLabelFa: 'کریستال سرخ‌کیهانی', primary: '#8F214C', secondary: '#FFD670', accent: '#5CEBFF' },
    ],
    shirt: [
      { nameFa: 'زره پایه والکری', styleLabelFa: 'تن‌پوش کلاسیک آبی', primary: '#3E5FE0', secondary: '#D4DCEB', accent: '#56EAFF' },
      { nameFa: 'پیراهن شفق زمردی', styleLabelFa: 'یقه سبز یشمی', primary: '#258768', secondary: '#A3F7CE', accent: '#64FFC2' },
      { nameFa: 'زره صفیر آسمان', styleLabelFa: 'صفحه‌بندی آبی کیهانی', primary: '#2957AD', secondary: '#7EE8FF', accent: '#E0FCFF' },
      { nameFa: 'ردای ارغوانی ثریا', styleLabelFa: 'بندهای جادویی بنفش', primary: '#633BB5', secondary: '#E6B8FF', accent: '#FF85E0' },
      { nameFa: 'زره طلایی خورشید', styleLabelFa: 'حمایل سلطنتی سرافیم', primary: '#C47B1A', secondary: '#FFE37A', accent: '#FFF6B8' },
      { nameFa: 'زره اسطوره‌ای ابرنواختر', styleLabelFa: 'ستاره‌نشان یاقوت سرخ', primary: '#A31F52', secondary: '#FFD978', accent: '#5CEBFF' },
    ],
    gloves: [
      { nameFa: 'دستکش پایه والکری', styleLabelFa: 'پنجه‌بند ساده', primary: '#D8E0EF', secondary: '#3E5FE0', accent: '#75C9FF' },
      { nameFa: 'دستکش سبز شفق', styleLabelFa: 'مچ‌بند یشمی مقاوم', primary: '#36A87A', secondary: '#1D5944', accent: '#8CFFD1' },
      { nameFa: 'دستکش صفیر ستاره', styleLabelFa: 'نگین‌آذین آبی درخشان', primary: '#3A7FF0', secondary: '#B3EEFF', accent: '#FFFFFF' },
      { nameFa: 'پنجه‌بند آمتیست', styleLabelFa: 'پنجه جادویی ارغوانی', primary: '#9656E8', secondary: '#45267A', accent: '#F09EFF' },
      { nameFa: 'دستکش طلایی سرافیم', styleLabelFa: 'زرکوب درخشان', primary: '#F7C245', secondary: '#8A4E11', accent: '#FFF2A6' },
      { nameFa: 'دستکش اسطوره‌ای ثریا', styleLabelFa: 'تراش کیهانی سرخ‌فام', primary: '#E02868', secondary: '#FFE082', accent: '#64FFF4' },
    ],
    pants: [
      { nameFa: 'شلوار پایه والکری', styleLabelFa: 'پارچه‌ای سرمه‌ای', primary: '#2E438F', secondary: '#B8C4DB', accent: '#56EAFF' },
      { nameFa: 'شلوار چالاک شفق', styleLabelFa: 'نوار جانبی زمردی', primary: '#215E4D', secondary: '#70E6B0', accent: '#8CFFD1' },
      { nameFa: 'ران‌پوش صفیر آسمان', styleLabelFa: 'ساق‌بند آبی فولادی', primary: '#214585', secondary: '#7CE4FF', accent: '#E0FCFF' },
      { nameFa: 'شلوار سحرآمیز ثریا', styleLabelFa: 'حاشیه ارغوانی درخشان', primary: '#492B80', secondary: '#D99EFF', accent: '#FF85E0' },
      { nameFa: 'شلوار زرین خورشید', styleLabelFa: 'تزئین طلای ۲۴ عیار', primary: '#6E4618', secondary: '#FFE075', accent: '#FFF4B8' },
      { nameFa: 'شلوار اسطوره‌ای کیهان', styleLabelFa: 'نشان یاقوت سرخ‌نور', primary: '#691538', secondary: '#FFD978', accent: '#64FFF4' },
    ],
    shoes: [
      { nameFa: 'کفش پایه والکری', styleLabelFa: 'پوتین سبک سرمه‌ای', primary: '#2A3352', secondary: '#B8C4DB', accent: '#56EAFF' },
      { nameFa: 'چکمه یشمی شفق', styleLabelFa: 'تسمه سبز تقویتی', primary: '#215242', secondary: '#63E8A4', accent: '#8CFFD1' },
      { nameFa: 'پوتین بالدار صفیر', styleLabelFa: 'بالچه نقره‌ای آبی', primary: '#244A8A', secondary: '#8AE8FF', accent: '#FFFFFF' },
      { nameFa: 'پوتین بنفش کهکشان', styleLabelFa: 'درخشش جادویی پاشنه', primary: '#432578', secondary: '#DFB2FF', accent: '#FF85E0' },
      { nameFa: 'چکمه زرین سرافیم', styleLabelFa: 'سگک طلایی درخشان', primary: '#784A14', secondary: '#FFE075', accent: '#FFF6B8' },
      { nameFa: 'پوتین اسطوره‌ای ستاره', styleLabelFa: 'تراش کیهانی بالدار', primary: '#6E143A', secondary: '#FFE082', accent: '#64FFF4' },
    ],
  },

  // 2. کیتسونه روباهی
  kitsune: {
    hat: [
      { nameFa: 'سربند پایه کیتسونه', styleLabelFa: 'گوش‌دار ساده نارنجی', primary: '#E46A42', secondary: '#D4B89B', accent: '#FFCC66' },
      { nameFa: 'تاج برگ جنگل', styleLabelFa: 'یشمی تازه بهاری', primary: '#3A7D4D', secondary: '#A3F09E', accent: '#B8FF6E' },
      { nameFa: 'ماسک روباه برف‌کوه', styleLabelFa: 'آبی یخی صیقلی', primary: '#326BA8', secondary: '#A8ECFF', accent: '#5CE6FF' },
      { nameFa: 'کلاه شبح آمتیست', styleLabelFa: 'بنفش مهتابی', primary: '#6B348F', secondary: '#E5AAFF', accent: '#F28CFF' },
      { nameFa: 'تاج آتش طلایی روباه', styleLabelFa: 'زرین خورشید شرقی', primary: '#CC7818', secondary: '#FFE278', accent: '#FFF0A8' },
      { nameFa: 'تاج اسطوره‌ای نهدم', styleLabelFa: 'یاقوت سرخ شعله‌ور', primary: '#9C173E', secondary: '#FFD66E', accent: '#56FFE0' },
    ],
    shirt: [
      { nameFa: 'قبای پایه کیتسونه', styleLabelFa: 'مرجانی کلاسیک', primary: '#E45F46', secondary: '#DEC2A2', accent: '#FFAC3E' },
      { nameFa: 'جلیقه بیشه‌زار سبز', styleLabelFa: 'سبز یشمی جنگل', primary: '#2D7D4E', secondary: '#9CF2A1', accent: '#B8FF6E' },
      { nameFa: 'کیمونوی رود یخ‌زده', styleLabelFa: 'لاجوردی شکارچی', primary: '#295D9C', secondary: '#9BE8FF', accent: '#6CEBFF' },
      { nameFa: 'قبای روح بنفش', styleLabelFa: 'ارغوانی اسرارآمیز', primary: '#63308C', secondary: '#DFA6FF', accent: '#FF85D0' },
      { nameFa: 'تن‌پوش طلایی نهدم', styleLabelFa: 'زربفت آتشین', primary: '#C47119', secondary: '#FFE070', accent: '#FFF2A6' },
      { nameFa: 'قبای اسطوره‌ای ققنوس', styleLabelFa: 'شعله یاقوتی نهدم', primary: '#A8183F', secondary: '#FFD973', accent: '#56FFE0' },
    ],
    gloves: [
      { nameFa: 'دستکش پایه کیتسونه', styleLabelFa: 'چرم ساده شکارچی', primary: '#C99E72', secondary: '#543A35', accent: '#FFAC3E' },
      { nameFa: 'پنجه‌بند بامبوی سبز', styleLabelFa: 'چرم سبز طبیعی', primary: '#3E9C5C', secondary: '#264D34', accent: '#B8FF6E' },
      { nameFa: 'دستکش یاقوتی شکار', styleLabelFa: 'آبی براق سرد', primary: '#3680E0', secondary: '#1F3B63', accent: '#6CEBFF' },
      { nameFa: 'پنجه جادویی کیتسونه', styleLabelFa: 'مخمل بنفش تیره', primary: '#9751E8', secondary: '#3B215E', accent: '#F28CFF' },
      { nameFa: 'پنجه طلایی آفتاب', styleLabelFa: 'چنگال زرکوب', primary: '#F5B83B', secondary: '#784412', accent: '#FFF2A6' },
      { nameFa: 'دستکش اسطوره‌ای نهدم', styleLabelFa: 'یاقوت سرخ‌شعله', primary: '#DE235B', secondary: '#FFE075', accent: '#56FFE0' },
    ],
    pants: [
      { nameFa: 'شلوار پایه کیتسونه', styleLabelFa: 'قهوه‌ای ساده', primary: '#4D3631', secondary: '#C99E72', accent: '#FFAC3E' },
      { nameFa: 'شلوار جنگل یشمی', styleLabelFa: 'سبز برگ تازه', primary: '#265938', secondary: '#87E89E', accent: '#B8FF6E' },
      { nameFa: 'هاکامای کوهستان آبی', styleLabelFa: 'سرمه‌ای یخی', primary: '#234473', secondary: '#8AE4FF', accent: '#6CEBFF' },
      { nameFa: 'شلوار شب مهتابی', styleLabelFa: 'بنفش مخملی', primary: '#482469', secondary: '#D99EFF', accent: '#FF85D0' },
      { nameFa: 'هاکامای زرین روباه', styleLabelFa: 'حاشیه‌طلا درخشان', primary: '#6E3F14', secondary: '#FFE070', accent: '#FFF2A6' },
      { nameFa: 'شلوار اسطوره‌ای آتش', styleLabelFa: 'براق یاقوتی سرخ', primary: '#6B1330', secondary: '#FFD973', accent: '#56FFE0' },
    ],
    shoes: [
      { nameFa: 'کفش پایه کیتسونه', styleLabelFa: 'چرم تیره‌رنگ', primary: '#3F2F2C', secondary: '#C99E72', accent: '#FFAC3E' },
      { nameFa: 'چکمه ریشه‌نورد سبز', styleLabelFa: 'سبز بیشه‌زار', primary: '#224F32', secondary: '#87E89E', accent: '#B8FF6E' },
      { nameFa: 'چکمه برفی آبی', styleLabelFa: 'سفید و آبی سرد', primary: '#22416B', secondary: '#96E8FF', accent: '#6CEBFF' },
      { nameFa: 'صندل ارغوانی شبح', styleLabelFa: 'بنفش جادویی', primary: '#422063', secondary: '#D99EFF', accent: '#FF85D0' },
      { nameFa: 'پوتین زرین شعله', styleLabelFa: 'طلاکوب براق', primary: '#703F12', secondary: '#FFE070', accent: '#FFF2A6' },
      { nameFa: 'پوتین اسطوره‌ای نهدم', styleLabelFa: 'تراش سرخ‌کیهانی', primary: '#66122E', secondary: '#FFD973', accent: '#56FFE0' },
    ],
  },

  // 3. ساحر زمردین
  alchemist: {
    hat: [
      { nameFa: 'کلاه پایه کیمیاگر', styleLabelFa: 'نمدی ساده بنفش', primary: '#5E4B78', secondary: '#C7B89E', accent: '#5EFFAE' },
      { nameFa: 'کلاه برگ کیمیا', styleLabelFa: 'سبز یشمی روشن', primary: '#218260', secondary: '#98F5B3', accent: '#9DFF66' },
      { nameFa: 'شاپوی آسترال کبود', styleLabelFa: 'آبی منشوری', primary: '#2957A6', secondary: '#8CE5FF', accent: '#4CE8FF' },
      { nameFa: 'کلاه آمتیست جادو', styleLabelFa: 'بنفش رمزدار', primary: '#6D34A6', secondary: '#E5B2FF', accent: '#D882FF' },
      { nameFa: 'تاج طلای فیلسوف', styleLabelFa: 'زرین خورشیدی', primary: '#BA7816', secondary: '#FFE37A', accent: '#FFE96B' },
      { nameFa: 'کلاه اسطوره‌ای اعظم', styleLabelFa: 'یاقوت سرخ کیمیا', primary: '#991B49', secondary: '#FFD973', accent: '#5EFFAE' },
    ],
    shirt: [
      { nameFa: 'ردای پایه ساحر', styleLabelFa: 'سبز مایل به خاکی', primary: '#3A7D6D', secondary: '#D1C09E', accent: '#5EFFAE' },
      { nameFa: 'کت آزمایشگاه سبز', styleLabelFa: 'زمرد خالص', primary: '#229E6E', secondary: '#9EF7BA', accent: '#9DFF66' },
      { nameFa: 'جبه منشور لاجوردی', styleLabelFa: 'آبی شفاف آسمان', primary: '#2761B5', secondary: '#8AE8FF', accent: '#4CE8FF' },
      { nameFa: 'ردای جادوی ارغوانی', styleLabelFa: 'بنفش پرانرژی', primary: '#6E35AD', secondary: '#E5B2FF', accent: '#D882FF' },
      { nameFa: 'جبه طلاساز اعظم', styleLabelFa: 'ابریشم طلایی', primary: '#BD7917', secondary: '#FFE37A', accent: '#FFE96B' },
      { nameFa: 'ردای اسطوره‌ای حکیم', styleLabelFa: 'سرخ و زر کیمیایی', primary: '#A11D4C', secondary: '#FFD973', accent: '#5EFFAE' },
    ],
    gloves: [
      { nameFa: 'دستکش پایه ساحر', styleLabelFa: 'کتان آزمایشگاه', primary: '#C4B59B', secondary: '#3A7D6D', accent: '#5EFFAE' },
      { nameFa: 'دستکش اکسیر سبز', styleLabelFa: 'مقاوم زمردی', primary: '#3BB87F', secondary: '#1D5940', accent: '#9DFF66' },
      { nameFa: 'مچ‌بند بلور کبود', styleLabelFa: 'یاقوت آبی شفاف', primary: '#3D8AF0', secondary: '#214585', accent: '#4CE8FF' },
      { nameFa: 'دستکش آمتیست رون', styleLabelFa: 'حکاکی بنفش', primary: '#9D5AE8', secondary: '#452275', accent: '#D882FF' },
      { nameFa: 'پنجه‌بند طلاساز', styleLabelFa: 'دستکش زرین', primary: '#F5BD42', secondary: '#784A12', accent: '#FFE96B' },
      { nameFa: 'دستکش اسطوره‌ای کیمیا', styleLabelFa: 'یاقوت سرخ جاودان', primary: '#DE235B', secondary: '#FFE075', accent: '#5EFFAE' },
    ],
    pants: [
      { nameFa: 'شلوار پایه کیمیاگر', styleLabelFa: 'قهوه‌ای مایل به خاکستری', primary: '#473D4A', secondary: '#C4B59B', accent: '#5EFFAE' },
      { nameFa: 'شلوار خزه‌ای اکسیر', styleLabelFa: 'سبز تیره با خط روشن', primary: '#1F5C45', secondary: '#8FF2AC', accent: '#9DFF66' },
      { nameFa: 'شلوار منشور آبی', styleLabelFa: 'سرمه‌ای براق', primary: '#21447D', secondary: '#8AE8FF', accent: '#4CE8FF' },
      { nameFa: 'شلوار مخمل آمتیست', styleLabelFa: 'ارغوانی اسرارآمیز', primary: '#4D2378', secondary: '#DFA6FF', accent: '#D882FF' },
      { nameFa: 'شلوار حکیم زرین', styleLabelFa: 'طلاکوب مجلسی', primary: '#6E4514', secondary: '#FFE075', accent: '#FFE96B' },
      { nameFa: 'شلوار اسطوره‌ای ساحر', styleLabelFa: 'یاقوت سرخ شاهانه', primary: '#691435', secondary: '#FFD973', accent: '#5EFFAE' },
    ],
    shoes: [
      { nameFa: 'کفش پایه ساحر', styleLabelFa: 'چرم ساده قهوه‌ای', primary: '#483933', secondary: '#C4B59B', accent: '#5EFFAE' },
      { nameFa: 'پوتین زمردی جنگل', styleLabelFa: 'سبز تیره آزمایشگاه', primary: '#1D4D3A', secondary: '#8FF2AC', accent: '#9DFF66' },
      { nameFa: 'چکمه بلورین کبود', styleLabelFa: 'آبی شفاف', primary: '#203E6E', secondary: '#8AE8FF', accent: '#4CE8FF' },
      { nameFa: 'کفش جادویی آمتیست', styleLabelFa: 'بنفش رمزدار', primary: '#432069', secondary: '#DFA6FF', accent: '#D882FF' },
      { nameFa: 'پوتین زرین کیمیاگر', styleLabelFa: 'سگک طلایی', primary: '#6B4212', secondary: '#FFE075', accent: '#FFE96B' },
      { nameFa: 'چکمه اسطوره‌ای حکیم', styleLabelFa: 'سرخ جلاخورده', primary: '#661233', secondary: '#FFD973', accent: '#5EFFAE' },
    ],
  },

  // 4. نینجا گربه‌ای
  neko: {
    hat: [
      { nameFa: 'هود پایه نینجا نکو', styleLabelFa: 'سرمه‌ای ساده', primary: '#2E3247', secondary: '#A5AEBF', accent: '#FF7BB0' },
      { nameFa: 'ماسک بامبو نکو', styleLabelFa: 'سبز یشمی شینوبی', primary: '#276B52', secondary: '#8CEBB0', accent: '#75FFB8' },
      { nameFa: 'هود سایبر کبود', styleLabelFa: 'آبی لیزری شب', primary: '#254C99', secondary: '#7DE2FF', accent: '#5CEBFF' },
      { nameFa: 'سربند ارغوانی شبح', styleLabelFa: 'بنفش مرموز', primary: '#602E94', secondary: '#DFA8FF', accent: '#D67BFF' },
      { nameFa: 'ماسک ببر طلایی', styleLabelFa: 'طلاکوب آتشفشانی', primary: '#BA7014', secondary: '#FFE070', accent: '#FFE566' },
      { nameFa: 'هود اسطوره‌ای ققنوس', styleLabelFa: 'یاقوت سرخ ساکورا', primary: '#9E1740', secondary: '#FFD978', accent: '#FF85B3' },
    ],
    shirt: [
      { nameFa: 'لباس پایه نینجا', styleLabelFa: 'سرمه‌ای تاکتیکال', primary: '#383B5B', secondary: '#B3BDCF', accent: '#FF7F51' },
      { nameFa: 'تن‌پوش یشمی نکو', styleLabelFa: 'سبز مخفی‌کار', primary: '#257859', secondary: '#92F2B6', accent: '#75FFB8' },
      { nameFa: 'زره آبی سایه', styleLabelFa: 'نیلی لیزری', primary: '#2654A6', secondary: '#85E5FF', accent: '#5CEBFF' },
      { nameFa: 'لباس شب ارغوانی', styleLabelFa: 'بنفش پرسرعت', primary: '#5D3196', secondary: '#DFA8FF', accent: '#FF85E0' },
      { nameFa: 'کیمونوی طلایی شینوبی', styleLabelFa: 'زربفت آفتاب', primary: '#BA7314', secondary: '#FFE070', accent: '#FFE566' },
      { nameFa: 'زره اسطوره‌ای ساکورا', styleLabelFa: 'یاقوتی آتشین نکو', primary: '#A31742', secondary: '#FFD978', accent: '#61EFFF' },
    ],
    gloves: [
      { nameFa: 'دستکش پایه نکو', styleLabelFa: 'نخی ساده تیره', primary: '#B3BDCF', secondary: '#383B5B', accent: '#FF7F51' },
      { nameFa: 'پنجه‌بند سبز شینوبی', styleLabelFa: 'سبز چابک', primary: '#45BA85', secondary: '#21543E', accent: '#75FFB8' },
      { nameFa: 'دستکش لیزری آبی', styleLabelFa: 'آبی براق', primary: '#3D88F0', secondary: '#1F3F75', accent: '#5CEBFF' },
      { nameFa: 'پنجه جادویی سایه', styleLabelFa: 'بنفش درخشان', primary: '#9D56EB', secondary: '#40206E', accent: '#FF85E0' },
      { nameFa: 'پنجه‌بند طلایی ببر', styleLabelFa: 'چنگال زرین', primary: '#F5B83B', secondary: '#734210', accent: '#FFE566' },
      { nameFa: 'پنجه اسطوره‌ای ساکورا', styleLabelFa: 'یاقوتی تیز نکو', primary: '#E0245E', secondary: '#FFE075', accent: '#61EFFF' },
    ],
    pants: [
      { nameFa: 'شلوار پایه نکو', styleLabelFa: 'سرمه‌ای ساده', primary: '#292B42', secondary: '#A5AEBF', accent: '#FF7F51' },
      { nameFa: 'شلوار جنگل نکو', styleLabelFa: 'سبز تیره مخفی', primary: '#1E5440', secondary: '#82E8A8', accent: '#75FFB8' },
      { nameFa: 'شلوار آبی سایبر', styleLabelFa: 'سرمه‌ای نئون', primary: '#1F417A', secondary: '#7CE4FF', accent: '#5CEBFF' },
      { nameFa: 'شلوار ارغوانی شبح', styleLabelFa: 'بنفش چابک', primary: '#44206E', secondary: '#D99EFF', accent: '#FF85E0' },
      { nameFa: 'شلوار ببر طلایی', styleLabelFa: 'طلاکوب نینجا', primary: '#6E4012', secondary: '#FFE070', accent: '#FFE566' },
      { nameFa: 'شلوار اسطوره‌ای ققنوس', styleLabelFa: 'یاقوت سرخ‌فام', primary: '#6B1331', secondary: '#FFD978', accent: '#61EFFF' },
    ],
    shoes: [
      { nameFa: 'کفش پایه نکو', styleLabelFa: 'بی‌صدا ساده', primary: '#222338', secondary: '#A5AEBF', accent: '#FF7F51' },
      { nameFa: 'چکمه یشمی نکو', styleLabelFa: 'سبز چابک', primary: '#1C4A38', secondary: '#82E8A8', accent: '#75FFB8' },
      { nameFa: 'پوتین آبی سایه', styleLabelFa: 'آبی لیزری', primary: '#1D3A6B', secondary: '#7CE4FF', accent: '#5CEBFF' },
      { nameFa: 'کفش بنفش شینوبی', styleLabelFa: 'ارغوانی سریع', primary: '#3D1E63', secondary: '#D99EFF', accent: '#FF85E0' },
      { nameFa: 'چکمه زرین ببر', styleLabelFa: 'طلایی درخشان', primary: '#6B3E10', secondary: '#FFE070', accent: '#FFE566' },
      { nameFa: 'پوتین اسطوره‌ای نکو', styleLabelFa: 'یاقوت سرخ بالدار', primary: '#66112F', secondary: '#FFD978', accent: '#61EFFF' },
    ],
  },

  // 5. شهبانوی کریستال
  sovereign: {
    hat: [
      { nameFa: 'تاج پایه شهبانو', styleLabelFa: 'عاجی و نقره ساده', primary: '#F5EFE6', secondary: '#C9CEDB', accent: '#A978FF' },
      { nameFa: 'تیارای زمرد دربار', styleLabelFa: 'نگین سبز شاهانه', primary: '#DDF5EA', secondary: '#269C6E', accent: '#64FFC2' },
      { nameFa: 'نیم‌تاج یاقوت کبود', styleLabelFa: 'آبی اقیانوس دربار', primary: '#DAE8FC', secondary: '#2C6CE0', accent: '#5CE6FF' },
      { nameFa: 'تاج بنفش امپراتوری', styleLabelFa: 'آمتیست باشکوه', primary: '#5E389E', secondary: '#DFB0FF', accent: '#E07BFF' },
      { nameFa: 'تاج خورشید زرین', styleLabelFa: 'طلای ناب سلطنتی', primary: '#FFF2CC', secondary: '#F2B138', accent: '#FFE375' },
      { nameFa: 'تاج اسطوره‌ای الماس سرخ', styleLabelFa: 'یاقوت سرخ بی‌همتا', primary: '#961A48', secondary: '#FFD978', accent: '#FF8CE0' },
    ],
    shirt: [
      { nameFa: 'ردای پایه شهبانو', styleLabelFa: 'بنفش ملایم دربار', primary: '#6E4AC2', secondary: '#D1CCE0', accent: '#D67BFF' },
      { nameFa: 'قبای زمردین ملکه', styleLabelFa: 'سبز یشمی اشرافی', primary: '#258768', secondary: '#9BF5C6', accent: '#64FFC2' },
      { nameFa: 'لباس صفیر اقیانوس', styleLabelFa: 'آبی لاجوردی براق', primary: '#2A5EC7', secondary: '#8CE5FF', accent: '#5CE6FF' },
      { nameFa: 'زره ارغوانی بلور', styleLabelFa: 'بنفش درخشان', primary: '#7B4CE2', secondary: '#E8C2FF', accent: '#E07BFF' },
      { nameFa: 'ردای طلایی امپراتور', styleLabelFa: 'زربفت سلطنتی', primary: '#C47E18', secondary: '#FFE278', accent: '#FFF2A6' },
      { nameFa: 'ردای اسطوره‌ای کریستال', styleLabelFa: 'سرخ و زر کیهانی', primary: '#A81C4D', secondary: '#FFD978', accent: '#5CEBFF' },
    ],
    gloves: [
      { nameFa: 'دستکش پایه شهبانو', styleLabelFa: 'ابریشم ساده', primary: '#DED7EB', secondary: '#6E4AC2', accent: '#D67BFF' },
      { nameFa: 'دستکش زمردین دربار', styleLabelFa: 'سبز یشمی ظریف', primary: '#45BD8B', secondary: '#1F5C44', accent: '#64FFC2' },
      { nameFa: 'مچ‌بند الماس کبود', styleLabelFa: 'آبی یخی درخشان', primary: '#428AF0', secondary: '#1F4485', accent: '#5CE6FF' },
      { nameFa: 'دستکش ارغوانی بلور', styleLabelFa: 'مخمل بنفش', primary: '#A35CF0', secondary: '#452478', accent: '#E07BFF' },
      { nameFa: 'دستکش طلای شهبانو', styleLabelFa: 'زرکوب جواهرنشان', primary: '#FAD066', secondary: '#7D4B12', accent: '#FFF2A6' },
      { nameFa: 'پنجه‌بند اسطوره‌ای سرخ', styleLabelFa: 'یاقوت سرخ ملکه', primary: '#E0245E', secondary: '#FFE082', accent: '#5CEBFF' },
    ],
    pants: [
      { nameFa: 'دامن‌شلوار پایه شهبانو', styleLabelFa: 'بنفش ساده', primary: '#4F3885', secondary: '#D1CCE0', accent: '#D67BFF' },
      { nameFa: 'شلوار ابریشم زمرد', styleLabelFa: 'سبز دربار', primary: '#1F5E48', secondary: '#8EEBB5', accent: '#64FFC2' },
      { nameFa: 'شلوار صفیر لاجورد', styleLabelFa: 'آبی سلطنتی', primary: '#21458C', secondary: '#8CE5FF', accent: '#5CE6FF' },
      { nameFa: 'دامن‌شلوار ارغوانی بلور', styleLabelFa: 'بنفش درخشان', primary: '#522994', secondary: '#E5B2FF', accent: '#E07BFF' },
      { nameFa: 'شلوار زربفت ملکه', styleLabelFa: 'طلاکوب مجلسی', primary: '#6E4614', secondary: '#FFE278', accent: '#FFF2A6' },
      { nameFa: 'شلوار اسطوره‌ای کریستال', styleLabelFa: 'یاقوت سرخ شاهانه', primary: '#6B1334', secondary: '#FFD978', accent: '#5CEBFF' },
    ],
    shoes: [
      { nameFa: 'کفش پایه شهبانو', styleLabelFa: 'کفش ساده دربار', primary: '#3B2C61', secondary: '#D1CCE0', accent: '#D67BFF' },
      { nameFa: 'کفش زمردین ملکه', styleLabelFa: 'سبز یشمی', primary: '#1C523E', secondary: '#8EEBB5', accent: '#64FFC2' },
      { nameFa: 'پوتین صفیر اقیانوس', styleLabelFa: 'آبی یاقوتی', primary: '#1E3F7A', secondary: '#8CE5FF', accent: '#5CE6FF' },
      { nameFa: 'کفش ارغوانی بلور', styleLabelFa: 'بنفش جادویی', primary: '#452278', secondary: '#E5B2FF', accent: '#E07BFF' },
      { nameFa: 'پوتین زرین شهبانو', styleLabelFa: 'طلایی نگین‌دار', primary: '#704412', secondary: '#FFE278', accent: '#FFF2A6' },
      { nameFa: 'پوتین اسطوره‌ای الماس', styleLabelFa: 'تراش سرخ‌کیهانی', primary: '#691233', secondary: '#FFD978', accent: '#5CEBFF' },
    ],
  },

  // 6. کاپیتان آریا
  ranger: {
    hat: [
      { nameFa: 'هلمت پایه کاپیتان', styleLabelFa: 'سفید استاندارد', primary: '#EAEFF7', secondary: '#B6C0D1', accent: '#35D4FF' },
      { nameFa: 'کلاهخود رادار سبز', styleLabelFa: 'استتار مدار زمردی', primary: '#2D6E59', secondary: '#88EBC0', accent: '#6EFFA8' },
      { nameFa: 'هلمت کبالت تکاور', styleLabelFa: 'آبی اتمسفر براق', primary: '#2B56B8', secondary: '#8CE5FF', accent: '#3EEBFF' },
      { nameFa: 'کلاهخود پلاسما بنفش', styleLabelFa: 'نیروی ویژه کوانتوم', primary: '#5B349E', secondary: '#DFB0FF', accent: '#D67BFF' },
      { nameFa: 'هلمت فرمانده طلایی', styleLabelFa: 'طلای فضایی درخشان', primary: '#F5EAD0', secondary: '#F5B841', accent: '#FFE066' },
      { nameFa: 'کلاهخود اسطوره‌ای نوا', styleLabelFa: 'سرخ‌کیهانی پرچمدار', primary: '#991C42', secondary: '#FFD973', accent: '#52F2FF' },
    ],
    shirt: [
      { nameFa: 'زره پایه کاپیتان', styleLabelFa: 'آبی استاندارد ناوگان', primary: '#4376EA', secondary: '#C9D2E3', accent: '#3EEBFF' },
      { nameFa: 'لباس مدار زمردی', styleLabelFa: 'سبزآبی تاکتیکال', primary: '#257D63', secondary: '#92F2C7', accent: '#6EFFA8' },
      { nameFa: 'زره تکاور لاجوردی', styleLabelFa: 'آبی عمیق فضایی', primary: '#2857B8', secondary: '#85E5FF', accent: '#3EEBFF' },
      { nameFa: 'زره کوانتوم ارغوانی', styleLabelFa: 'بنفش پرقدرت', primary: '#6235AD', secondary: '#E5B2FF', accent: '#D67BFF' },
      { nameFa: 'جلیقه زرین فرمانده', styleLabelFa: 'زره طلاکوب فضایی', primary: '#BF7917', secondary: '#FFE275', accent: '#FFF2A6' },
      { nameFa: 'زره اسطوره‌ای کهکشان', styleLabelFa: 'یاقوت سرخ مداری', primary: '#A11942', secondary: '#FFD973', accent: '#52F2FF' },
    ],
    gloves: [
      { nameFa: 'دستکش پایه کاپیتان', styleLabelFa: 'فولادی ساده', primary: '#C9D2E3', secondary: '#4376EA', accent: '#3EEBFF' },
      { nameFa: 'دستکش رادار زمرد', styleLabelFa: 'سبز مقاوم', primary: '#3FB884', secondary: '#1F5944', accent: '#6EFFA8' },
      { nameFa: 'مچ‌بند تکاور کبود', styleLabelFa: 'آبی کامپوزیت', primary: '#3D8AF0', secondary: '#214585', accent: '#3EEBFF' },
      { nameFa: 'دستکش کوانتوم بنفش', styleLabelFa: 'ارغوانی پیشرفته', primary: '#9D56EB', secondary: '#452478', accent: '#D67BFF' },
      { nameFa: 'دستکش طلایی فرمانده', styleLabelFa: 'تیتانیوم طلاکوب', primary: '#F7C24E', secondary: '#7D4B12', accent: '#FFF2A6' },
      { nameFa: 'دستکش اسطوره‌ای آریا', styleLabelFa: 'یاقوت سرخ فضایی', primary: '#E0245B', secondary: '#FFE075', accent: '#52F2FF' },
    ],
    pants: [
      { nameFa: 'شلوار پایه کاپیتان', styleLabelFa: 'سرمه‌ای استاندارد', primary: '#2E498F', secondary: '#B6C0D1', accent: '#3EEBFF' },
      { nameFa: 'شلوار استتار زمرد', styleLabelFa: 'سبز فنی', primary: '#1F5946', secondary: '#88EBC0', accent: '#6EFFA8' },
      { nameFa: 'شلوار تکاور کبود', styleLabelFa: 'آبی اتمسفر', primary: '#21448A', secondary: '#85E5FF', accent: '#3EEBFF' },
      { nameFa: 'شلوار کوانتوم شب', styleLabelFa: 'بنفش تاکتیکال', primary: '#49257D', secondary: '#DFA8FF', accent: '#D67BFF' },
      { nameFa: 'شلوار فرماندهی زرین', styleLabelFa: 'طلای ناوگان', primary: '#6E4514', secondary: '#FFE275', accent: '#FFF2A6' },
      { nameFa: 'شلوار اسطوره‌ای مدار', styleLabelFa: 'سرخ‌کیهانی تیره', primary: '#691330', secondary: '#FFD973', accent: '#52F2FF' },
    ],
    shoes: [
      { nameFa: 'پوتین پایه کاپیتان', styleLabelFa: 'فولادی استاندارد', primary: '#2D374C', secondary: '#B6C0D1', accent: '#3EEBFF' },
      { nameFa: 'پوتین زمردی مدار', styleLabelFa: 'سبزآبی عایق', primary: '#1C4D3D', secondary: '#88EBC0', accent: '#6EFFA8' },
      { nameFa: 'چکمه پرش کبالت', styleLabelFa: 'آبی فضایی', primary: '#1E3E7A', secondary: '#85E5FF', accent: '#3EEBFF' },
      { nameFa: 'پوتین کوانتوم بنفش', styleLabelFa: 'نیروی ویژه بنفش', primary: '#40206E', secondary: '#DFA8FF', accent: '#D67BFF' },
      { nameFa: 'چکمه زرین فرمانده', styleLabelFa: 'سگک طلایی فضایی', primary: '#6B4212', secondary: '#FFE275', accent: '#FFF2A6' },
      { nameFa: 'پوتین اسطوره‌ای ستاره', styleLabelFa: 'پیشران یاقوت سرخ', primary: '#66112E', secondary: '#FFD973', accent: '#52F2FF' },
    ],
  },

  // 7. کاوشگر راد
  scout: {
    hat: [
      { nameFa: 'عینک و موی پایه راد', styleLabelFa: 'قهوه‌ای ساده', primary: '#5B392A', secondary: '#9E9389', accent: '#FFD670' },
      { nameFa: 'عینک جنگلبان سبز', styleLabelFa: 'یشمی ماجراجو', primary: '#3A6B52', secondary: '#8CEBB0', accent: '#88FFD4' },
      { nameFa: 'عینک کاوشگر کبود', styleLabelFa: 'آبی دریایی', primary: '#2B538C', secondary: '#8CE5FF', accent: '#5CE6FF' },
      { nameFa: 'گیسوی کیمیای بنفش', styleLabelFa: 'ارغوانی اسرار', primary: '#5D3585', secondary: '#DFB0FF', accent: '#D67BFF' },
      { nameFa: 'عینک گنج‌جوی طلایی', styleLabelFa: 'طلایی صحراگرد', primary: '#C48423', secondary: '#FFE275', accent: '#FFE96B' },
      { nameFa: 'تاج‌عینک اسطوره‌ای راد', styleLabelFa: 'یاقوت سرخ باستان', primary: '#8F1D3D', secondary: '#FFD973', accent: '#5CEBFF' },
    ],
    shirt: [
      { nameFa: 'کت پایه کاوشگر', styleLabelFa: 'نارنجی ساده', primary: '#D96D43', secondary: '#A89B8E', accent: '#FFA82E' },
      { nameFa: 'کت بیشه‌زار زمردی', styleLabelFa: 'سبز صحرایی', primary: '#2D7D57', secondary: '#92F2BA', accent: '#88FFD4' },
      { nameFa: 'جلیقه دریایی راد', styleLabelFa: 'آبی کبود مقاوم', primary: '#28599E', secondary: '#85E5FF', accent: '#5CE6FF' },
      { nameFa: 'لباس غارنشین ارغوانی', styleLabelFa: 'بنفش کیمیایی', primary: '#63359E', secondary: '#DFA8FF', accent: '#D67BFF' },
      { nameFa: 'کت گنج‌جوی طلایی', styleLabelFa: 'چرم طلاکوب', primary: '#C27817', secondary: '#FFE275', accent: '#FFE96B' },
      { nameFa: 'کت اسطوره‌ای اکسیر', styleLabelFa: 'یاقوتی آتش‌فام', primary: '#A1193E', secondary: '#FFD973', accent: '#5CEBFF' },
    ],
    gloves: [
      { nameFa: 'دستکش پایه راد', styleLabelFa: 'چرم قهوه‌ای ساده', primary: '#8C705C', secondary: '#384154', accent: '#FFA82E' },
      { nameFa: 'دستکش حلال زمردی', styleLabelFa: 'سبز محافظ', primary: '#3FA875', secondary: '#1F543A', accent: '#88FFD4' },
      { nameFa: 'دستکش غواصی آبی', styleLabelFa: 'آبی ضدآب', primary: '#3B82E0', secondary: '#1E3F73', accent: '#5CE6FF' },
      { nameFa: 'مچ‌بند جادوگر غار', styleLabelFa: 'بنفش کیمیا', primary: '#9452DE', secondary: '#3E2069', accent: '#D67BFF' },
      { nameFa: 'دستکش گنج طلایی', styleLabelFa: 'برنج جلاخورده', primary: '#F5BC42', secondary: '#734412', accent: '#FFE96B' },
      { nameFa: 'دستکش اسطوره‌ای گنج', styleLabelFa: 'یاقوت سرخ باستان', primary: '#DE2356', secondary: '#FFE075', accent: '#5CEBFF' },
    ],
    pants: [
      { nameFa: 'شلوار پایه راد', styleLabelFa: 'خاکستری کار', primary: '#3E4554', secondary: '#A89B8E', accent: '#FFA82E' },
      { nameFa: 'شلوار جنگلی سبز', styleLabelFa: 'سبز مقاوم', primary: '#21593F', secondary: '#8CEBB0', accent: '#88FFD4' },
      { nameFa: 'شلوار دریایی کبود', styleLabelFa: 'آبی تیره', primary: '#204273', secondary: '#85E5FF', accent: '#5CE6FF' },
      { nameFa: 'شلوار معدن ارغوانی', styleLabelFa: 'بنفش دودی', primary: '#472573', secondary: '#DFA8FF', accent: '#D67BFF' },
      { nameFa: 'شلوار صحراگرد زرین', styleLabelFa: 'قهوه‌ای طلاکوب', primary: '#6E4516', secondary: '#FFE275', accent: '#FFE96B' },
      { nameFa: 'شلوار اسطوره‌ای راد', styleLabelFa: 'سرخ‌یاقوت باستان', primary: '#69142E', secondary: '#FFD973', accent: '#5CEBFF' },
    ],
    shoes: [
      { nameFa: 'پوتین پایه راد', styleLabelFa: 'چرم ساده', primary: '#443934', secondary: '#A89B8E', accent: '#FFA82E' },
      { nameFa: 'چکمه بیشه‌زار سبز', styleLabelFa: 'سبز خزه‌ای', primary: '#1E4D36', secondary: '#8CEBB0', accent: '#88FFD4' },
      { nameFa: 'چکمه دریایی آبی', styleLabelFa: 'آبی ضدآب', primary: '#1D3B66', secondary: '#85E5FF', accent: '#5CE6FF' },
      { nameFa: 'پوتین بنفش کیمیا', styleLabelFa: 'ارغوانی مقاوم', primary: '#3F2066', secondary: '#DFA8FF', accent: '#D67BFF' },
      { nameFa: 'کفش طلایی گنج‌جو', styleLabelFa: 'برنز درخشان', primary: '#6B4214', secondary: '#FFE275', accent: '#FFE96B' },
      { nameFa: 'پوتین اسطوره‌ای کاوش', styleLabelFa: 'یاقوت سرخ‌نشان', primary: '#66112B', secondary: '#FFD973', accent: '#5CEBFF' },
    ],
  },

  // 8. دیده‌بان نوا
  warden: {
    hat: [
      { nameFa: 'کلاه پایه دیده‌بان نوا', styleLabelFa: 'بنفش ساده کارگاه', primary: '#4E4463', secondary: '#B8B0C7', accent: '#FF759B' },
      { nameFa: 'کلاه بخار زمردی', styleLabelFa: 'سبز برنجی ساعت', primary: '#246B57', secondary: '#88EBC0', accent: '#64FFC2' },
      { nameFa: 'شاپوی فولادی کبود', styleLabelFa: 'آبی ریل‌گان', primary: '#28529E', secondary: '#85E5FF', accent: '#5CE6FF' },
      { nameFa: 'کلاه ولتاژ ارغوانی', styleLabelFa: 'بنفش پرانرژی', primary: '#6635A6', secondary: '#E5B2FF', accent: '#FF75B5' },
      { nameFa: 'کلاه برنجی طلاکوب', styleLabelFa: 'طلای استیم‌پانک', primary: '#BA7616', secondary: '#FFE275', accent: '#FFE96B' },
      { nameFa: 'کلاه اسطوره‌ای نوا', styleLabelFa: 'یاقوت سرخ بخار', primary: '#961942', secondary: '#FFD973', accent: '#5CEBFF' },
    ],
    shirt: [
      { nameFa: 'لباس پایه دیده‌بان', styleLabelFa: 'بنفش کلاسیک', primary: '#7056A6', secondary: '#C4BDD4', accent: '#FF75B5' },
      { nameFa: 'روپوش سبز کارگاه', styleLabelFa: 'سبز یشمی مهندسی', primary: '#257D63', secondary: '#92F2C7', accent: '#64FFC2' },
      { nameFa: 'کت مهندسی کبالت', styleLabelFa: 'آبی عایق فشار', primary: '#2759B5', secondary: '#85E5FF', accent: '#5CE6FF' },
      { nameFa: 'جلیقه ولتاژ بنفش', styleLabelFa: 'ارغوانی برق‌آسا', primary: '#6E35B5', secondary: '#E8C2FF', accent: '#FF75B5' },
      { nameFa: 'کت ساعت‌ساز زرین', styleLabelFa: 'طلای برنجی براق', primary: '#BD7918', secondary: '#FFE275', accent: '#FFE96B' },
      { nameFa: 'کت اسطوره‌ای نوا', styleLabelFa: 'یاقوتی آتش‌بخار', primary: '#A11944', secondary: '#FFD973', accent: '#5CEBFF' },
    ],
    gloves: [
      { nameFa: 'دستکش پایه نوا', styleLabelFa: 'چرم ساده کارگاه', primary: '#C4BDD4', secondary: '#7056A6', accent: '#FF75B5' },
      { nameFa: 'دستکش عایق زمردی', styleLabelFa: 'سبز محافظ', primary: '#3DB884', secondary: '#1F543F', accent: '#64FFC2' },
      { nameFa: 'دستکش ریل‌گان آبی', styleLabelFa: 'آبی فولادی', primary: '#3D88F0', secondary: '#1F4280', accent: '#5CE6FF' },
      { nameFa: 'دستکش ولتاژ بنفش', styleLabelFa: 'ارغوانی رسانای نور', primary: '#9E56EB', secondary: '#452478', accent: '#FF75B5' },
      { nameFa: 'دستکش طلای برنجی', styleLabelFa: 'طلای ساعت‌ساز', primary: '#F5BE42', secondary: '#784A12', accent: '#FFE96B' },
      { nameFa: 'دستکش اسطوره‌ای بخار', styleLabelFa: 'یاقوت سرخ‌نور', primary: '#DE235B', secondary: '#FFE075', accent: '#5CEBFF' },
    ],
    pants: [
      { nameFa: 'شلوار پایه دیده‌بان', styleLabelFa: 'بادمجانی ساده', primary: '#3B2F52', secondary: '#C4BDD4', accent: '#FF75B5' },
      { nameFa: 'شلوار مهندسی سبز', styleLabelFa: 'سبز تیره کارگاه', primary: '#1F5946', secondary: '#88EBC0', accent: '#64FFC2' },
      { nameFa: 'شلوار فولادی آبی', styleLabelFa: 'سرمه‌ای مقاوم', primary: '#204282', secondary: '#85E5FF', accent: '#5CE6FF' },
      { nameFa: 'شلوار ولتاژ ارغوانی', styleLabelFa: 'بنفش پرانرژی', primary: '#49257D', secondary: '#E5B2FF', accent: '#FF75B5' },
      { nameFa: 'شلوار برنجی زرین', styleLabelFa: 'طلاکوب کارگاه', primary: '#6E4514', secondary: '#FFE275', accent: '#FFE96B' },
      { nameFa: 'شلوار اسطوره‌ای نوا', styleLabelFa: 'یاقوت سرخ شاهانه', primary: '#691332', secondary: '#FFD973', accent: '#5CEBFF' },
    ],
    shoes: [
      { nameFa: 'پوتین پایه دیده‌بان', styleLabelFa: 'ساده کارگاه', primary: '#2C283A', secondary: '#C4BDD4', accent: '#FF75B5' },
      { nameFa: 'چکمه یشمی بخار', styleLabelFa: 'سبز عایق', primary: '#1C4D3D', secondary: '#88EBC0', accent: '#64FFC2' },
      { nameFa: 'پوتین فولادی کبود', styleLabelFa: 'آبی ریل‌گان', primary: '#1E3C75', secondary: '#85E5FF', accent: '#5CE6FF' },
      { nameFa: 'کفش ولتاژ بنفش', styleLabelFa: 'بنفش درخشان', primary: '#40206E', secondary: '#E5B2FF', accent: '#FF75B5' },
      { nameFa: 'چکمه زرین ساعت‌ساز', styleLabelFa: 'برنج طلاکوب', primary: '#6B4212', secondary: '#FFE275', accent: '#FFE96B' },
      { nameFa: 'پوتین اسطوره‌ای نوا', styleLabelFa: 'یاقوت سرخ‌کیهانی', primary: '#661130', secondary: '#FFD973', accent: '#5CEBFF' },
    ],
  },
};

interface SlotStatProfile {
  armor: number;
  maxHp: number;
  moveSpeed: number;
  attackPower: number;
  reloadSpeed: number;
  critBonus: number;
  specialPool: EquipmentSpecialEffect[];
}

const SLOT_PROFILES: Record<EquipmentSlot, SlotStatProfile> = {
  hat: {
    armor: 3.2,
    maxHp: 5.5,
    moveSpeed: 0.4,
    attackPower: 1.6,
    reloadSpeed: 1.0,
    critBonus: 2.2,
    specialPool: ['crit_boost', 'ammo_saver', 'blast_guard', 'shield_regen'],
  },
  shirt: {
    armor: 5.0,
    maxHp: 8.5,
    moveSpeed: 0,
    attackPower: 1.0,
    reloadSpeed: 0.4,
    critBonus: 0.4,
    specialPool: ['blast_guard', 'shield_regen', 'thorns', 'vampiric_aura'],
  },
  gloves: {
    armor: 2.0,
    maxHp: 2.8,
    moveSpeed: 0.2,
    attackPower: 2.8,
    reloadSpeed: 3.6,
    critBonus: 1.8,
    specialPool: ['ammo_saver', 'crit_boost', 'vampiric_aura', 'thorns'],
  },
  pants: {
    armor: 3.6,
    maxHp: 6.2,
    moveSpeed: 1.6,
    attackPower: 0.8,
    reloadSpeed: 1.8,
    critBonus: 0.6,
    specialPool: ['swift_dodge', 'shield_regen', 'blast_guard', 'thorns'],
  },
  shoes: {
    armor: 2.2,
    maxHp: 3.2,
    moveSpeed: 3.5,
    attackPower: 0.4,
    reloadSpeed: 1.4,
    critBonus: 0.8,
    specialPool: ['swift_dodge', 'thorns', 'vampiric_aura', 'ammo_saver'],
  },
};

const HERO_GEAR_BIAS: Record<
  string,
  { armor: number; hp: number; speed: number; atk: number; reload: number; crit: number; pref: EquipmentSpecialEffect }
> = {
  celestial: { armor: 1.05, hp: 1.05, speed: 1.05, atk: 1.08, reload: 1.05, crit: 1.1, pref: 'shield_regen' },
  kitsune: { armor: 0.92, hp: 0.95, speed: 1.18, atk: 1.06, reload: 1.1, crit: 1.18, pref: 'swift_dodge' },
  alchemist: { armor: 0.96, hp: 1.08, speed: 1.0, atk: 1.1, reload: 1.14, crit: 1.02, pref: 'vampiric_aura' },
  neko: { armor: 0.9, hp: 0.92, speed: 1.22, atk: 1.05, reload: 1.18, crit: 1.16, pref: 'swift_dodge' },
  sovereign: { armor: 1.08, hp: 1.1, speed: 0.98, atk: 1.18, reload: 1.0, crit: 1.12, pref: 'crit_boost' },
  ranger: { armor: 1.1, hp: 1.02, speed: 1.05, atk: 1.1, reload: 1.16, crit: 1.12, pref: 'ammo_saver' },
  scout: { armor: 1.18, hp: 1.15, speed: 1.04, atk: 1.02, reload: 1.02, crit: 0.96, pref: 'blast_guard' },
  warden: { armor: 1.16, hp: 1.12, speed: 0.96, atk: 1.12, reload: 1.06, crit: 1.04, pref: 'thorns' },
};

const RARITY_MULT = [1.0, 1.45, 2.0, 2.65, 3.4, 4.3];

function hashGearSeed(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildEquipmentStats(
  ownerId: string,
  slot: EquipmentSlot,
  variant: number,
  nameFa: string
): EquipmentStats {
  const prof = SLOT_PROFILES[slot];
  const bias = HERO_GEAR_BIAS[ownerId] ?? HERO_GEAR_BIAS.celestial;
  const rMult = RARITY_MULT[variant] ?? 1;
  const h = hashGearSeed(`${ownerId}:${slot}:${variant}:${nameFa}`);
  const jitter = () => 0.92 + ((h % 17) / 100);
  const jitter2 = () => 0.92 + (((h >> 6) % 17) / 100);

  const armor = Math.max(1, Math.round(prof.armor * rMult * bias.armor * jitter()));
  const maxHpBonus = Math.max(2, Math.round(prof.maxHp * rMult * bias.hp * jitter2()));
  const moveSpeedPct =
    prof.moveSpeed > 0
      ? Math.max(variant >= 2 ? 1 : 0, Math.round(prof.moveSpeed * rMult * bias.speed * jitter()))
      : 0;
  const attackPowerPct =
    prof.attackPower > 0
      ? Math.max(variant >= 1 ? 1 : 0, Math.round(prof.attackPower * rMult * bias.atk * jitter2()))
      : 0;
  const reloadSpeedPct =
    prof.reloadSpeed > 0
      ? Math.max(variant >= 1 ? 1 : 0, Math.round(prof.reloadSpeed * rMult * bias.reload * jitter()))
      : 0;
  let critBonusPct =
    prof.critBonus > 0
      ? Math.max(variant >= 2 ? 1 : 0, Math.round(prof.critBonus * rMult * bias.crit * jitter2()))
      : 0;

  let special: EquipmentSpecialEffect = 'none';
  let specialValue = 0;
  let specialLabelFa = 'استقامت استاندارد پایه';

  if (variant >= 1) {
    const pickIdx = (variant + (h % 4)) % prof.specialPool.length;
    special = variant === 5 && (h % 2 === 0) ? bias.pref : prof.specialPool[pickIdx];
    const tierScale = variant; // 1..5

    if (special === 'thorns') {
      specialValue = Math.round(4 + tierScale * 3.5);
      specialLabelFa = `بازتاب ${specialValue} آسیب به مهاجم`;
    } else if (special === 'shield_regen') {
      specialValue = Number((0.4 + tierScale * 0.45).toFixed(1));
      specialLabelFa = `بازیابی ${specialValue} جان در ثانیه`;
    } else if (special === 'crit_boost') {
      specialValue = Math.round(2 + tierScale * 2);
      critBonusPct += specialValue;
      specialLabelFa = `تمرکز مرگبار (+${specialValue}٪ کریت)`;
    } else if (special === 'swift_dodge') {
      specialValue = Math.round(3 + tierScale * 2.6);
      specialLabelFa = `شانس جاخالی ${specialValue}٪`;
    } else if (special === 'ammo_saver') {
      specialValue = Math.round(4 + tierScale * 3.2);
      specialLabelFa = `${specialValue}٪ شانس ذخیره تیر`;
    } else if (special === 'blast_guard') {
      specialValue = Math.round(5 + tierScale * 4);
      specialLabelFa = `کاهش ${specialValue}٪ آسیب انفجاری`;
    } else if (special === 'vampiric_aura') {
      specialValue = Math.round(2 + tierScale * 2.2);
      specialLabelFa = `جذب ${specialValue} جان با هر شکست`;
    }
  }

  const powerRating = Math.min(
    99,
    Math.max(
      18,
      Math.round(
        armor * 1.4 +
          maxHpBonus * 0.75 +
          moveSpeedPct * 1.15 +
          attackPowerPct * 1.6 +
          reloadSpeedPct * 1.1 +
          critBonusPct * 1.4 +
          variant * 4
      )
    )
  );

  return {
    armor,
    maxHpBonus,
    moveSpeedPct,
    attackPowerPct,
    reloadSpeedPct,
    critBonusPct,
    special,
    specialValue,
    specialLabelFa,
    powerRating,
  };
}

export function getEquipmentForOwner(ownerId: string): PresetEquipment[] {
  const gearSet = RAW_CHARACTER_GEAR[ownerId] ?? RAW_CHARACTER_GEAR.celestial;
  const resolvedOwner = RAW_CHARACTER_GEAR[ownerId] ? ownerId : 'celestial';
  const result: PresetEquipment[] = [];
  const slots: EquipmentSlot[] = ['hat', 'shirt', 'gloves', 'pants', 'shoes'];

  for (const slot of slots) {
    gearSet[slot].forEach((bp, idx) => {
      result.push({
        id: `${resolvedOwner}_${slot}_${idx + 1}`,
        ownerId: resolvedOwner,
        slot,
        index: idx + 1,
        rarity: RARITY_ORDER[idx] ?? 'common',
        nameFa: bp.nameFa,
        styleLabelFa: bp.styleLabelFa,
        primaryColor: bp.primary,
        secondaryColor: bp.secondary,
        accentColor: bp.accent,
        variant: idx,
        stats: buildEquipmentStats(resolvedOwner, slot, idx, bp.nameFa),
      });
    });
  }
  return result;
}

export function getEquipmentBySlotForOwner(
  ownerId: string,
  slot: EquipmentSlot
): PresetEquipment[] {
  return getEquipmentForOwner(ownerId).filter((item) => item.slot === slot);
}

export function findEquipmentById(id?: string): PresetEquipment | undefined {
  if (!id) return undefined;
  for (const ownerId of Object.keys(RAW_CHARACTER_GEAR)) {
    const match = getEquipmentForOwner(ownerId).find((item) => item.id === id);
    if (match) return match;
  }
  return undefined;
}

export function getEquippedItemsForConfig(config: CharacterConfig): PresetEquipment[] {
  const ownerFallback =
    config.weaponOwnerId ?? (config.id !== 'custom' ? config.id : 'celestial');
  const slots: { slot: EquipmentSlot; idKey?: string; variantKey?: number }[] = [
    { slot: 'hat', idKey: config.hatId, variantKey: config.hatVariant },
    { slot: 'shirt', idKey: config.shirtId, variantKey: config.shirtVariant },
    { slot: 'gloves', idKey: config.glovesId, variantKey: config.glovesVariant },
    { slot: 'pants', idKey: config.pantsId, variantKey: config.pantsVariant },
    { slot: 'shoes', idKey: config.shoesId, variantKey: config.shoesVariant },
  ];

  return slots.map(({ slot, idKey, variantKey }) => {
    const direct = findEquipmentById(idKey);
    if (direct && direct.slot === slot) return direct;
    const pool = getEquipmentBySlotForOwner(ownerFallback, slot);
    if (typeof variantKey === 'number' && pool[variantKey]) {
      return pool[variantKey];
    }
    return pool[0];
  });
}

export function getAggregatedEquipmentBonuses(
  config: CharacterConfig
): AggregatedEquipmentBonuses {
  const items = getEquippedItemsForConfig(config);
  let totalArmor = 0;
  let totalMaxHpBonus = 0;
  let totalMoveSpeedPct = 0;
  let totalAttackPowerPct = 0;
  let totalReloadSpeedPct = 0;
  let totalCritBonusPct = 0;
  let dodgeChancePct = 0;
  let thornsDamage = 0;
  let regenPerSec = 0;
  let ammoSaveChancePct = 0;
  let blastReductionPct = 0;
  let killHeal = 0;
  let gearPowerRating = 0;
  const activeTraitsFa: string[] = [];

  for (const item of items) {
    const st = item.stats;
    totalArmor += st.armor;
    totalMaxHpBonus += st.maxHpBonus;
    totalMoveSpeedPct += st.moveSpeedPct;
    totalAttackPowerPct += st.attackPowerPct;
    totalReloadSpeedPct += st.reloadSpeedPct;
    totalCritBonusPct += st.critBonusPct;
    gearPowerRating += st.powerRating;

    if (st.special === 'swift_dodge') dodgeChancePct += st.specialValue;
    else if (st.special === 'thorns') thornsDamage += st.specialValue;
    else if (st.special === 'shield_regen') regenPerSec += st.specialValue;
    else if (st.special === 'ammo_saver') ammoSaveChancePct += st.specialValue;
    else if (st.special === 'blast_guard') blastReductionPct += st.specialValue;
    else if (st.special === 'vampiric_aura') killHeal += st.specialValue;

    if (st.special !== 'none') {
      activeTraitsFa.push(st.specialLabelFa);
    }
  }

  return {
    totalArmor,
    totalMaxHpBonus,
    totalMoveSpeedPct,
    totalAttackPowerPct,
    totalReloadSpeedPct,
    totalCritBonusPct,
    dodgeChancePct: Math.min(48, dodgeChancePct),
    thornsDamage,
    regenPerSec: Number(regenPerSec.toFixed(1)),
    ammoSaveChancePct: Math.min(45, ammoSaveChancePct),
    blastReductionPct: Math.min(55, blastReductionPct),
    killHeal,
    activeTraitsFa,
    gearPowerRating: Math.round(gearPowerRating / Math.max(1, items.length)),
  };
}

export function applyEquipmentToConfig(
  config: CharacterConfig,
  item: PresetEquipment
): CharacterConfig {
  const next: CharacterConfig = { ...config };
  if (item.slot === 'hat') {
    next.hatId = item.id;
    next.hatVariant = item.variant;
    next.headColor = item.primaryColor;
    next.visorColor = item.accentColor;
  } else if (item.slot === 'shirt') {
    next.shirtId = item.id;
    next.shirtVariant = item.variant;
    next.suitColor = item.primaryColor;
    next.trimColor = item.secondaryColor;
  } else if (item.slot === 'gloves') {
    next.glovesId = item.id;
    next.glovesVariant = item.variant;
    next.gloveColor = item.primaryColor;
  } else if (item.slot === 'pants') {
    next.pantsId = item.id;
    next.pantsVariant = item.variant;
    next.pantsColor = item.primaryColor;
    next.pantsTrimColor = item.secondaryColor;
  } else if (item.slot === 'shoes') {
    next.shoesId = item.id;
    next.shoesVariant = item.variant;
    next.bootColor = item.primaryColor;
    next.shoeTrimColor = item.secondaryColor;
  }
  return next;
}

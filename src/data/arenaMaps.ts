import {
  ArenaMapDefinition,
  MapBiome,
  MapFeatures,
  MapLayoutArchetype,
  MapPalette,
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
    descFa: 'درختان انبوه، بوته‌های گل‌دار، نهرهای شفاف، پل‌های چوبی و کلبه‌های متروکه',
    color: '#2ECC71',
  },
  {
    id: 'sakura_sanctuary',
    labelFa: 'باغ شکوفه',
    descFa: 'درختان ساکورای صورتی، برکه‌های نیلوفر، فانوس‌های سنگی و زیارتگاه‌های ویران',
    color: '#F472B6',
  },
  {
    id: 'volcanic_ember',
    labelFa: 'آتشفشان و اخگر',
    descFa: 'رودخانه‌های گدازه، صخره‌های ابسیدین، درختان سوخته و برج‌های آتش‌گرفته',
    color: '#FF6B35',
  },
  {
    id: 'frost_glacier',
    labelFa: 'یخ و بلور',
    descFa: 'دریاچه‌های یخ‌زده، کاج‌های برفی، کریستال‌های یخی و قلعه‌های سپید',
    color: '#38BDF8',
  },
  {
    id: 'desert_oasis',
    labelFa: 'کویر و واحه',
    descFa: 'تپه‌های شنی، نخلستان‌های واحه، ستون‌ها و خانه‌های گلی باستانی',
    color: '#F59E0B',
  },
  {
    id: 'haunted_ruins',
    labelFa: 'خرابه‌های نفرین‌شده',
    descFa: 'درختان خشک و پیچ‌خورده، برج‌های فروریخته، مه سبز و سنگ‌های کهن',
    color: '#64748B',
  },
  {
    id: 'mushroom_swamp',
    labelFa: 'مرداب قارچ‌های نورانی',
    descFa: 'قارچ‌های غول‌پیکر درخشان، آبگیرهای زمردی، پل‌های تخته و ریشه‌های خزه',
    color: '#84CC16',
  },
  {
    id: 'cyber_citadel',
    labelFa: 'شهر سایبری',
    descFa: 'سکوهای فلزی، کانال‌های پلاسما، پل‌های نئونی، برجک‌ها و آوار مکانیکی',
    color: '#6366F1',
  },
  {
    id: 'sky_floating',
    labelFa: 'جزایر معلق',
    descFa: 'سکوهای ابری و صخره‌های شناور بر فراز آسمان با پل‌های طلایی و درختان بادی',
    color: '#0EA5E9',
  },
  {
    id: 'cosmic_crystal',
    labelFa: 'دشت کیهانی',
    descFa: 'زمین ستاره‌ای، رودهای انرژی کهکشانی، بلورهای منشوری و رصدخانه‌های باستانی',
    color: '#C084FC',
  },
];

const LAYOUT_LIST: { id: MapLayoutArchetype; labelFa: string }[] = [
  { id: 'river_bridge', labelFa: 'رودخانه و پل مرکزی' },
  { id: 'twin_lakes', labelFa: 'دریاچه‌های دوقلو' },
  { id: 'ruined_village', labelFa: 'دهکده ویران' },
  { id: 'forest_glade', labelFa: 'چمنزار انبوه' },
  { id: 'citadel_courtyard', labelFa: 'حیاط قلعه کهن' },
  { id: 'crossroads', labelFa: 'چهارراه سنگی' },
  { id: 'canyon_pass', labelFa: 'گذرگاه صخره‌ای' },
  { id: 'sacred_ring', labelFa: 'محراب حلقه‌ای' },
  { id: 'archipelago', labelFa: 'مجمع‌الجزایر' },
  { id: 'fortress_plaza', labelFa: 'میدان دژ باستانی' },
  { id: 'winding_creek', labelFa: 'نهر پرپیچ‌وخم' },
  { id: 'crater_basin', labelFa: 'گودال شهابی' },
  { id: 'twin_towers', labelFa: 'برج‌های دوقلو' },
  { id: 'meadow_brook', labelFa: 'دشت و جویبار' },
  { id: 'abyssal_sanctum', labelFa: 'معبد ژرف' },
];

interface BiomeBlueprint {
  id: MapBiome;
  labelFa: string;
  treeStyle: MapTreeStyle;
  waterKind: MapWaterKind;
  weather: MapWeatherKind;
  names: string[];
  lores: string[];
  palettes: [MapPalette, MapPalette, MapPalette];
}

const BLUEPRINTS: BiomeBlueprint[] = [
  {
    id: 'enchanted_forest',
    labelFa: 'جنگل جادویی',
    treeStyle: 'lush',
    waterKind: 'water',
    weather: 'fireflies',
    names: [
      'چمنزار زمردین',
      'گذرگاه پل چوبی',
      'برکه پری‌ها',
      'روستای فراموش‌شده',
      'بیشه کهنسال',
      'چهارراه جنگل‌بانان',
      'تنگه خزه‌پوش',
      'حلقه بلوط مقدس',
      'جزایر آبگیر سبز',
      'دژ چوبین باستانی',
      'نهر زمزمه‌گر',
      'گودال شهاب خزه',
      'برج‌های پیچک‌دار',
      'دشت شبنم و بوته',
      'محراب ریشه طلایی',
    ],
    lores: [
      'جنگلی زنده و سرسبز با کرم‌های شب‌تاب و سایه‌سار درختان تنومند.',
      'نهر زلال از میانه بیشه می‌گذرد و پلی چوبی دو سوی نبرد را به هم پیوند می‌دهد.',
      'دو دریاچه فیروزه‌ای اطراف این میدان نبرد آرام را احاطه کرده‌اند.',
      'کلبه‌های چوبی و دیوارهای سنگی فروریخته داستان ساکنان قدیمی جنگل را می‌گویند.',
      'انبوه درختان جادویی با برگ‌های زمردین دور تا دور میدان را پوشانده است.',
    ],
    palettes: [
      {
        groundBase: '#4D8B55',
        groundAlt: '#427C4B',
        groundEdge: '#2A5534',
        pathColor: '#BFA177',
        waterColor: '#3BA9D4',
        waterDeep: '#247BA0',
        waterRim: '#8BE0F5',
        foliageMain: '#2E9E56',
        foliageAlt: '#64C96C',
        trunkColor: '#7A5236',
        stoneColor: '#8B96A3',
        stoneLight: '#C6CED8',
        ruinColor: '#9E978B',
        bridgeColor: '#A46D43',
        glowColor: '#D9FF70',
        borderColor: '#234229',
      },
      {
        groundBase: '#5B9A4F',
        groundAlt: '#4C8943',
        groundEdge: '#2D592C',
        pathColor: '#CCB084',
        waterColor: '#45B8C9',
        waterDeep: '#298395',
        waterRim: '#A3ECF2',
        foliageMain: '#388E3C',
        foliageAlt: '#9CCC65',
        trunkColor: '#6D4C41',
        stoneColor: '#7F8C8D',
        stoneLight: '#BDC3C7',
        ruinColor: '#A1998C',
        bridgeColor: '#9C6238',
        glowColor: '#FFE066',
        borderColor: '#254224',
      },
      {
        groundBase: '#3F7D58',
        groundAlt: '#366E4D',
        groundEdge: '#204731',
        pathColor: '#AE956F',
        waterColor: '#2C9FB5',
        waterDeep: '#1D6B7D',
        waterRim: '#7EE8FA',
        foliageMain: '#24826B',
        foliageAlt: '#52C4A0',
        trunkColor: '#684737',
        stoneColor: '#83919A',
        stoneLight: '#BAC6CE',
        ruinColor: '#918C84',
        bridgeColor: '#8D5B3C',
        glowColor: '#7EF5B1',
        borderColor: '#1B3A2A',
      },
    ],
  },
  {
    id: 'sakura_sanctuary',
    labelFa: 'باغ شکوفه',
    treeStyle: 'sakura',
    waterKind: 'water',
    weather: 'petals',
    names: [
      'باغ شکوفه‌های سحر',
      'پل سرخ برکه کوی',
      'دو دریاچه نیلوفر',
      'دهکده بامبو و چای',
      'بیشه صورتی باد',
      'گذرگاه فانوس‌های سنگی',
      'تنگه شکوفه‌باران',
      'زیارتگاه حلقه گل',
      'جزایر برکه مرجان',
      'حیاط معبد ابریشم',
      'جویبار گلبرگ‌ها',
      'گودال ماه و ساکورا',
      'برج‌های ناقوس ویران',
      'دشت چای بهاری',
      'محراب شکوفه ابدی',
    ],
    lores: [
      'گلبرگ‌های صورتی روی زمین سبز و مسیرهای سنگی آرام می‌چرخند.',
      'پلی با نرده‌های لاکی سرخ روی برکه پر از نیلوفرهای سفید کشیده شده است.',
      'فانوس‌های سنگی و زیارتگاه‌های فروریخته فضا را شاعرانه و رازآلود می‌کنند.',
      'نسیم بهاری از میان درختان ساکورای پرپشت و بوته‌های گل عبور می‌کند.',
      'این باغ باستانی روزگاری محل تمرین سامورایی‌های افسانه‌ای بوده است.',
    ],
    palettes: [
      {
        groundBase: '#69A065',
        groundAlt: '#5A8E58',
        groundEdge: '#39613B',
        pathColor: '#D6C4A8',
        waterColor: '#48A8CF',
        waterDeep: '#2C7BA1',
        waterRim: '#AEE8FA',
        foliageMain: '#F48FB1',
        foliageAlt: '#FCE4EC',
        trunkColor: '#6B4842',
        stoneColor: '#9AA3AF',
        stoneLight: '#DFE5EC',
        ruinColor: '#B5AEA6',
        bridgeColor: '#C84B47',
        glowColor: '#FFB3C6',
        borderColor: '#3D4C3C',
      },
      {
        groundBase: '#77A86B',
        groundAlt: '#67975C',
        groundEdge: '#41663D',
        pathColor: '#E3CFB3',
        waterColor: '#56B8D6',
        waterDeep: '#3388A8',
        waterRim: '#C7F2FF',
        foliageMain: '#EC6FA0',
        foliageAlt: '#FFD6E7',
        trunkColor: '#754C4A',
        stoneColor: '#8E97A6',
        stoneLight: '#D1D7E0',
        ruinColor: '#A9A098',
        bridgeColor: '#B93E3B',
        glowColor: '#FFD6E0',
        borderColor: '#454840',
      },
      {
        groundBase: '#588266',
        groundAlt: '#4C7359',
        groundEdge: '#304D3B',
        pathColor: '#C7B8A6',
        waterColor: '#4295B8',
        waterDeep: '#256682',
        waterRim: '#99DDF5',
        foliageMain: '#E07AB2',
        foliageAlt: '#F9D8EC',
        trunkColor: '#5E4246',
        stoneColor: '#8A8FA0',
        stoneLight: '#CDD3E0',
        ruinColor: '#9E9696',
        bridgeColor: '#AD414B',
        glowColor: '#FFE8A3',
        borderColor: '#2E3A3C',
      },
    ],
  },
  {
    id: 'volcanic_ember',
    labelFa: 'آتشفشان و اخگر',
    treeStyle: 'ember',
    waterKind: 'lava',
    weather: 'embers',
    names: [
      'گذرگاه پل گدازه‌ای',
      'دریاچه دو شعله',
      'روستای خاکسترگرفته',
      'بیشه درختان سوخته',
      'حیاط دژ ابسیدین',
      'چهارراه سنگ‌های سرخ',
      'تنگه آتش‌فشان',
      'حلقه محراب اخگر',
      'جزایر ماگمای خروشان',
      'میدان اژدهای سرخ',
      'رودخانه مذاب پرپیچ',
      'دهانه شهاب آتشین',
      'برج‌های دوقلوی دود',
      'دشت سنگ‌پاره‌های داغ',
      'معبد قلب آتشفشان',
    ],
    lores: [
      'گدازه‌های درخشان از شکاف‌های زمین می‌گذرند و هوا پر از اخگرهای شناور است.',
      'درختان خشک و سوخته با رگه‌های نارنجی میان صخره‌های ابسیدین ایستاده‌اند.',
      'بقایای قلعه‌ای باستانی هنوز در برابر گرمای بی‌پایان آتشفشان مقاومت می‌کند.',
      'پل سنگی تیره تنها مسیر امن عبور از روی رودخانه مذاب است.',
      'این میدان داغ زیستگاه اصلی اژدهایان آتش و خورشید است.',
    ],
    palettes: [
      {
        groundBase: '#574246',
        groundAlt: '#4A373B',
        groundEdge: '#2E2126',
        pathColor: '#7D6059',
        waterColor: '#FF6B2B',
        waterDeep: '#D9381E',
        waterRim: '#FFD166',
        foliageMain: '#D94E28',
        foliageAlt: '#FF9F40',
        trunkColor: '#3A2A2D',
        stoneColor: '#695B63',
        stoneLight: '#9A8B93',
        ruinColor: '#6B5558',
        bridgeColor: '#7C6568',
        glowColor: '#FFB703',
        borderColor: '#2A1D22',
      },
      {
        groundBase: '#634843',
        groundAlt: '#543C38',
        groundEdge: '#362422',
        pathColor: '#8B6A58',
        waterColor: '#FF7D26',
        waterDeep: '#C93B14',
        waterRim: '#FFE066',
        foliageMain: '#E65C2E',
        foliageAlt: '#FFB347',
        trunkColor: '#402B29',
        stoneColor: '#746260',
        stoneLight: '#A89491',
        ruinColor: '#765D56',
        bridgeColor: '#846861',
        glowColor: '#FF9F1C',
        borderColor: '#301F1F',
      },
      {
        groundBase: '#4A3C49',
        groundAlt: '#3F323E',
        groundEdge: '#261E28',
        pathColor: '#6E5A68',
        waterColor: '#FF5436',
        waterDeep: '#B81D2C',
        waterRim: '#FFBA5A',
        foliageMain: '#C73E3A',
        foliageAlt: '#FF8552',
        trunkColor: '#312630',
        stoneColor: '#5D5263',
        stoneLight: '#908498',
        ruinColor: '#5F5160',
        bridgeColor: '#706072',
        glowColor: '#FFD166',
        borderColor: '#211924',
      },
    ],
  },
  {
    id: 'frost_glacier',
    labelFa: 'یخ و بلور',
    treeStyle: 'pine',
    waterKind: 'ice',
    weather: 'snow',
    names: [
      'گذرگاه پل یخی',
      'برکه‌های آینه‌ای قطب',
      'روستای برفی متروکه',
      'بیشه کاج‌های سپید',
      'حیاط قلعه یخبندان',
      'چهارراه بلورین',
      'تنگه بادهای شمالی',
      'حلقه کریستال یخ',
      'جزایر یخ‌توده‌های آبی',
      'میدان دژ زمستان',
      'رودخانه منجمد آرام',
      'گودال شهاب برفی',
      'برج‌های دوقلوی شفق',
      'دشت برف و کاج',
      'معبد قلب یخچال',
    ],
    lores: [
      'برف تازه روی زمین آبی‌سفید نشسته و کاج‌های برفی دور میدان صف کشیده‌اند.',
      'سطح دریاچه‌های یخ‌زده زیر نور شفق برق می‌زند و ترک‌های ظریف دارد.',
      'کریستال‌های شفاف یخی انرژی سرد را در هوای زمستانی پخش می‌کنند.',
      'برج‌های سنگی سفید و کلبه‌های متروکه زیر لایه‌ای از برف و قندیل پنهان‌اند.',
      'میدانی عالی برای رویارویی با اژدهایان یخ و کریستال.',
    ],
    palettes: [
      {
        groundBase: '#CFE7F5',
        groundAlt: '#BDD9EC',
        groundEdge: '#85B3D1',
        pathColor: '#E8F3FA',
        waterColor: '#5EC2E6',
        waterDeep: '#318EC4',
        waterRim: '#E0F7FF',
        foliageMain: '#2E7D8C',
        foliageAlt: '#EAF7FF',
        trunkColor: '#5D4E55',
        stoneColor: '#8CA8C0',
        stoneLight: '#DCEBF7',
        ruinColor: '#B5C9DC',
        bridgeColor: '#8FA9BE',
        glowColor: '#7CE7FF',
        borderColor: '#5B84A3',
      },
      {
        groundBase: '#D9EBF7',
        groundAlt: '#C7DFF0',
        groundEdge: '#90B8D6',
        pathColor: '#F2F8FC',
        waterColor: '#6AD4E8',
        waterDeep: '#3699C2',
        waterRim: '#FFFFFF',
        foliageMain: '#367588',
        foliageAlt: '#F0FAFF',
        trunkColor: '#66535E',
        stoneColor: '#98AFC4',
        stoneLight: '#E3EFFA',
        ruinColor: '#BCCEE0',
        bridgeColor: '#94AABF',
        glowColor: '#A5F3FC',
        borderColor: '#6389A8',
      },
      {
        groundBase: '#C4DCF0',
        groundAlt: '#B0CCE6',
        groundEdge: '#769DC2',
        pathColor: '#E0EEF8',
        waterColor: '#59B4E0',
        waterDeep: '#2C7AB5',
        waterRim: '#DDF6FF',
        foliageMain: '#2A6B8A',
        foliageAlt: '#E2F3FF',
        trunkColor: '#544658',
        stoneColor: '#8299B5',
        stoneLight: '#CFDFEE',
        ruinColor: '#A8BCD4',
        bridgeColor: '#8398B0',
        glowColor: '#93C5FD',
        borderColor: '#4F7499',
      },
    ],
  },
  {
    id: 'desert_oasis',
    labelFa: 'کویر و واحه',
    treeStyle: 'palm',
    waterKind: 'water',
    weather: 'sand',
    names: [
      'پل واحه طلایی',
      'دریاچه‌های دوقلوی شن',
      'روستای خشتی باستانی',
      'نخلستان زمردی',
      'حیاط کاخ فرعون',
      'چهارراه کاروان‌سرا',
      'تنگه صخره‌های سرخ',
      'حلقه خورشید کویر',
      'جزایر تالاب نخل',
      'میدان دژ ماسه‌ای',
      'جویبار پنهان واحه',
      'گودال شهاب طلایی',
      'برج‌های دوقلوی بادی',
      'دشت شن‌های روان',
      'معبد آفتاب باستانی',
    ],
    lores: [
      'شن‌های طلایی با نوارهای بادخورده، نخل‌های بلند و آبگیرهای فیروزه‌ای آراسته‌اند.',
      'بقایای خانه‌های خشتی، ستون‌های شکسته و برج‌های دیده‌بانی یادگار دوران کهن است.',
      'بوته‌های خار کویری و صخره‌های سرخ سایه کوتاهی روی زمین گرم می‌اندازند.',
      'پلی چوبی و حصیری دو سوی نهر آرام واحه را به هم وصل می‌کند.',
      'باد آرام ذرات ریز شن طلایی را بر فراز میدان می‌چرخاند.',
    ],
    palettes: [
      {
        groundBase: '#E5BF7E',
        groundAlt: '#D8AF6E',
        groundEdge: '#A87D44',
        pathColor: '#F3D8A8',
        waterColor: '#37B5C2',
        waterDeep: '#1E7F8F',
        waterRim: '#A8F0F5',
        foliageMain: '#3E9B56',
        foliageAlt: '#77C96E',
        trunkColor: '#8B5E3C',
        stoneColor: '#B8845B',
        stoneLight: '#E0B88D',
        ruinColor: '#CFA372',
        bridgeColor: '#9E6B40',
        glowColor: '#FFE066',
        borderColor: '#8A6332',
      },
      {
        groundBase: '#DCA974',
        groundAlt: '#CF9862',
        groundEdge: '#9E6A3E',
        pathColor: '#EFC999',
        waterColor: '#2EA8B8',
        waterDeep: '#1B6F82',
        waterRim: '#99E8F0',
        foliageMain: '#47944C',
        foliageAlt: '#84C965',
        trunkColor: '#7E5233',
        stoneColor: '#AD6F4E',
        stoneLight: '#DBA47E',
        ruinColor: '#C99368',
        bridgeColor: '#935F3A',
        glowColor: '#FFB703',
        borderColor: '#7D512D',
      },
      {
        groundBase: '#E8CC90',
        groundAlt: '#DBBC7D',
        groundEdge: '#A88C4E',
        pathColor: '#F7E5B8',
        waterColor: '#45C1C7',
        waterDeep: '#258791',
        waterRim: '#BDF5F7',
        foliageMain: '#369262',
        foliageAlt: '#6FC990',
        trunkColor: '#8C6642',
        stoneColor: '#B5946B',
        stoneLight: '#E3CAA0',
        ruinColor: '#D4B688',
        bridgeColor: '#A3774B',
        glowColor: '#FFF3B0',
        borderColor: '#876D3C',
      },
    ],
  },
  {
    id: 'haunted_ruins',
    labelFa: 'خرابه‌های نفرین‌شده',
    treeStyle: 'dead',
    waterKind: 'acid',
    weather: 'mist',
    names: [
      'پل مه و سایه',
      'برکه‌های خاموش گورستان',
      'دهکده متروکه خاکستری',
      'بیشه درختان خشک',
      'حیاط قلعه نفرین‌شده',
      'چهارراه سنگ‌نوشته‌ها',
      'تنگه بادهای سرگردان',
      'حلقه طلسم باستانی',
      'جزایر باتلاق خاکستر',
      'میدان دژ فراموش‌شده',
      'نهر تاریک و مه‌آلود',
      'گودال سقوط ناقوس',
      'برج‌های دوقلوی جادوگر',
      'دشت بوته‌های پژمرده',
      'معبد ارواح کهن',
    ],
    lores: [
      'درختان خشک و بدون برگ کنار برج‌ها و خانه‌های سنگ‌فروریخته قد کشیده‌اند.',
      'مه سبزرنگ آرام روی سنگ‌فرش‌های ترک‌خورده و آبگیرهای تاریک می‌خزد.',
      'شمع‌ها و آتشدان‌های آبی هنوز در گوشه و کنار این خرابه‌های کهن می‌سوزند.',
      'دیوارهای نصفه‌ویران و تخته سنگ‌های خزه‌گرفته سنگرهای طبیعی می‌سازند.',
      'فضایی تخیلی و پرجزئیات برای نبرد با باس‌ها و موجودات اسطوره‌ای.',
    ],
    palettes: [
      {
        groundBase: '#5C646B',
        groundAlt: '#50575E',
        groundEdge: '#323840',
        pathColor: '#7A8187',
        waterColor: '#4C9A7F',
        waterDeep: '#2C6353',
        waterRim: '#99E6C7',
        foliageMain: '#637568',
        foliageAlt: '#8EA394',
        trunkColor: '#494245',
        stoneColor: '#7C8591',
        stoneLight: '#B6C0CC',
        ruinColor: '#6D747E',
        bridgeColor: '#6B625C',
        glowColor: '#7EF5B1',
        borderColor: '#2A2F38',
      },
      {
        groundBase: '#545666',
        groundAlt: '#484A59',
        groundEdge: '#2D2F3B',
        pathColor: '#727488',
        waterColor: '#5B8FB9',
        waterDeep: '#355A7D',
        waterRim: '#A5D8FF',
        foliageMain: '#5C6773',
        foliageAlt: '#8894A3',
        trunkColor: '#423E48',
        stoneColor: '#76798C',
        stoneLight: '#B2B6C9',
        ruinColor: '#65687A',
        bridgeColor: '#625D6B',
        glowColor: '#99E9F2',
        borderColor: '#252733',
      },
      {
        groundBase: '#635C58',
        groundAlt: '#56504C',
        groundEdge: '#383330',
        pathColor: '#857B74',
        waterColor: '#58996B',
        waterDeep: '#346342',
        waterRim: '#A8E6B8',
        foliageMain: '#6B6A5C',
        foliageAlt: '#969482',
        trunkColor: '#4A403C',
        stoneColor: '#857D77',
        stoneLight: '#C2B8B0',
        ruinColor: '#736B65',
        bridgeColor: '#706055',
        glowColor: '#D8F5A2',
        borderColor: '#2E2A27',
      },
    ],
  },
  {
    id: 'mushroom_swamp',
    labelFa: 'مرداب قارچ‌های نورانی',
    treeStyle: 'mushroom',
    waterKind: 'acid',
    weather: 'spores',
    names: [
      'پل چوب‌پوسیده قارچستان',
      'برکه‌های شب‌تاب زمردی',
      'روستای کلاه‌قارچی',
      'بیشه قارچ‌های غول‌پیکر',
      'حیاط معبد هاگ‌های نور',
      'چهارراه ریشه‌های پیچیده',
      'تنگه آبگیرهای درخشان',
      'حلقه قارچ‌های بنفش',
      'جزایر خزه و نیلوفر',
      'میدان کیمیاگر جنگل',
      'نهر درخشان فیروزه‌ای',
      'گودال هاگ‌های طلایی',
      'برج‌های دوقلوی خزه',
      'دشت بوته‌های شب‌تاب',
      'محراب قارچ مادر',
    ],
    lores: [
      'قارچ‌های غول‌پیکر با کلاهک‌های رنگارنگ و نقطه‌های نورانی سایه انداخته‌اند.',
      'هاگ‌های طلایی و بنفش میان درختان خزه‌پوش و آبگیرهای زمردی معلق‌اند.',
      'کلبه‌های فروریخته در دل مرداب با چراغ‌های جادویی روشن مانده‌اند.',
      'تخته‌سنگ‌های مرطوب و پل‌های چوبی مسیرهای مطمئن میان آبگیرها می‌سازند.',
      'سرزمینی شگفت‌انگیز و پررنگ برای ماجراجویی‌های فانتزی.',
    ],
    palettes: [
      {
        groundBase: '#4B7255',
        groundAlt: '#3F6349',
        groundEdge: '#264230',
        pathColor: '#91876E',
        waterColor: '#56C271',
        waterDeep: '#2E804B',
        waterRim: '#C0FF99',
        foliageMain: '#A855F7',
        foliageAlt: '#F0ABFC',
        trunkColor: '#D6C9B8',
        stoneColor: '#6D8578',
        stoneLight: '#A8C4B5',
        ruinColor: '#7A8072',
        bridgeColor: '#8B6240',
        glowColor: '#D9FF66',
        borderColor: '#213829',
      },
      {
        groundBase: '#446A63',
        groundAlt: '#3A5C56',
        groundEdge: '#223B37',
        pathColor: '#8A8475',
        waterColor: '#45C4A0',
        waterDeep: '#268068',
        waterRim: '#A8FFE4',
        foliageMain: '#F472B6',
        foliageAlt: '#FDE68A',
        trunkColor: '#DDD0C0',
        stoneColor: '#657F82',
        stoneLight: '#A1BFC2',
        ruinColor: '#737E7A',
        bridgeColor: '#8A5E42',
        glowColor: '#7EF5FF',
        borderColor: '#1D3330',
      },
      {
        groundBase: '#576D47',
        groundAlt: '#4A5E3D',
        groundEdge: '#2D3D24',
        pathColor: '#9C8F70',
        waterColor: '#77C957',
        waterDeep: '#498A31',
        waterRim: '#D8FF99',
        foliageMain: '#FB7185',
        foliageAlt: '#FFE08A',
        trunkColor: '#E0D5C5',
        stoneColor: '#76826B',
        stoneLight: '#B4C2A7',
        ruinColor: '#84826D',
        bridgeColor: '#94673D',
        glowColor: '#FFE066',
        borderColor: '#25331E',
      },
    ],
  },
  {
    id: 'cyber_citadel',
    labelFa: 'شهر سایبری',
    treeStyle: 'cyber',
    waterKind: 'void',
    weather: 'sparks',
    names: [
      'پل نئونی مرکزی',
      'حوضچه‌های خنک‌کننده',
      'بخش متروکه کارخانه',
      'پارک درختان هولوگرافیک',
      'حیاط قلعه دیجیتال',
      'چهارراه مدار طلایی',
      'تنگه دیوارهای فولادی',
      'حلقه رآکتور پلاسما',
      'سکوهای شناور بندر',
      'میدان برج مکا',
      'کانال انرژی فیروزه‌ای',
      'گودال آزمایش ربات‌ها',
      'برج‌های دوقلوی سرور',
      'عرشه پنل‌های نئونی',
      'هسته مرکزی سایبر',
    ],
    lores: [
      'کف فلزی با خطوط مدار درخشان و کانال‌های انرژی آبی روشن شده است.',
      'آوار ساختمان‌های مکانیکی، برج‌های شکسته و جعبه‌های صنعتی در میدان پخش‌اند.',
      'درختان هولوگرافیک نئونی با شاخه‌های شفاف جلوه علمی‌تخیلی خاصی می‌سازند.',
      'پل‌های فولادی و چراغ‌های رآکتوری مسیر نبرد میان سکوها را مشخص می‌کنند.',
      'مناسب‌ترین زمین برای مبارزه با مکاها و اژدهایان سایبری.',
    ],
    palettes: [
      {
        groundBase: '#3A435C',
        groundAlt: '#31394F',
        groundEdge: '#1E2436',
        pathColor: '#566385',
        waterColor: '#22D3EE',
        waterDeep: '#0E7490',
        waterRim: '#A5F3FC',
        foliageMain: '#38BDF8',
        foliageAlt: '#E0F2FE',
        trunkColor: '#64748B',
        stoneColor: '#62708C',
        stoneLight: '#9AA8C4',
        ruinColor: '#56617A',
        bridgeColor: '#7C8BA8',
        glowColor: '#38BDF8',
        borderColor: '#1B2130',
      },
      {
        groundBase: '#3D3B5E',
        groundAlt: '#343252',
        groundEdge: '#201F36',
        pathColor: '#5A5885',
        waterColor: '#A855F7',
        waterDeep: '#6B21A8',
        waterRim: '#F0ABFC',
        foliageMain: '#F472B6',
        foliageAlt: '#FCE7F3',
        trunkColor: '#6E6D8C',
        stoneColor: '#6B6A8C',
        stoneLight: '#A8A7C7',
        ruinColor: '#5D5B7A',
        bridgeColor: '#8180A3',
        glowColor: '#F472B6',
        borderColor: '#1C1B30',
      },
      {
        groundBase: '#364A57',
        groundAlt: '#2E3F4A',
        groundEdge: '#1D2930',
        pathColor: '#506A7A',
        waterColor: '#34D399',
        waterDeep: '#047857',
        waterRim: '#A7F3D0',
        foliageMain: '#2DD4BF',
        foliageAlt: '#CCFBF1',
        trunkColor: '#5E7580',
        stoneColor: '#5A7382',
        stoneLight: '#95B3C2',
        ruinColor: '#4E6573',
        bridgeColor: '#7591A1',
        glowColor: '#34D399',
        borderColor: '#19242B',
      },
    ],
  },
  {
    id: 'sky_floating',
    labelFa: 'جزایر معلق',
    treeStyle: 'autumn',
    waterKind: 'sky',
    weather: 'clouds',
    names: [
      'پل طلایی آسمان',
      'برکه‌های ابرین',
      'دهکده بادی متروکه',
      'بیشه پاییزی معلق',
      'حیاط دژ ابری',
      'چهارراه سنگ‌های شناور',
      'تنگه بادگیرهای کهن',
      'حلقه ستاره آسمان',
      'مجمع‌الجزایر سپید',
      'میدان نگهبان ابر',
      'آبراه شفاف آسمانی',
      'گودال سقوط فرشته',
      'برج‌های دوقلوی خورشید',
      'دشت طلایی باد',
      'معبد اوج ابرستان',
    ],
    lores: [
      'میدانی مرتفع در دل آسمان با ابرهای نرم و درختان پاییزی طلایی‌نارنجی.',
      'رودهای آسمانی و پل‌های سفید مرمرین جزایر معلق را به هم می‌پیوندند.',
      'برج‌های فروریخته و طاق‌های باستانی در برابر پس‌زمینه آبی می‌درخشند.',
      'نسیم ملایم ابرهای سفید و برگ‌های طلایی را روی میدان حرکت می‌دهد.',
      'نبردی رؤیایی میان زمین و آسمان با نور گرم خورشید.',
    ],
    palettes: [
      {
        groundBase: '#78AD70',
        groundAlt: '#6A9C63',
        groundEdge: '#436B44',
        pathColor: '#E5DCC5',
        waterColor: '#70C7FF',
        waterDeep: '#3D97DB',
        waterRim: '#EBF8FF',
        foliageMain: '#F59E0B',
        foliageAlt: '#FEF08A',
        trunkColor: '#7A543E',
        stoneColor: '#B8C4D4',
        stoneLight: '#EDF2F7',
        ruinColor: '#D6D9DE',
        bridgeColor: '#E2C078',
        glowColor: '#FFE066',
        borderColor: '#4D7EA8',
      },
      {
        groundBase: '#85A66D',
        groundAlt: '#779660',
        groundEdge: '#4B633F',
        pathColor: '#EFE4CE',
        waterColor: '#7BD4FF',
        waterDeep: '#45A3E0',
        waterRim: '#F2FAFF',
        foliageMain: '#FB7185',
        foliageAlt: '#FDE68A',
        trunkColor: '#7C5242',
        stoneColor: '#C4CCD9',
        stoneLight: '#F3F6FA',
        ruinColor: '#DEDCD5',
        bridgeColor: '#E6B86E',
        glowColor: '#FFF3B0',
        borderColor: '#568BB5',
      },
      {
        groundBase: '#6FA38A',
        groundAlt: '#61917A',
        groundEdge: '#3C6352',
        pathColor: '#DFE8E4',
        waterColor: '#66C2FF',
        waterDeep: '#368ED4',
        waterRim: '#E6F5FF',
        foliageMain: '#EA580C',
        foliageAlt: '#FDBA74',
        trunkColor: '#6E4C3E',
        stoneColor: '#AEBFCC',
        stoneLight: '#E8F0F5',
        ruinColor: '#D2DADE',
        bridgeColor: '#D9B66F',
        glowColor: '#FDE68A',
        borderColor: '#45769E',
      },
    ],
  },
  {
    id: 'cosmic_crystal',
    labelFa: 'دشت کیهانی',
    treeStyle: 'crystal',
    waterKind: 'void',
    weather: 'stars',
    names: [
      'پل کهکشان بنفش',
      'برکه‌های نور ستاره',
      'ویرانه رصدخانه کهن',
      'بیشه درختان بلورین',
      'حیاط کاخ سحابی',
      'چهارراه آسترولاب',
      'تنگه کریستال منشوری',
      'حلقه بُعد صفر',
      'جزایر شناور شهاب',
      'میدان نگهبان کیهان',
      'رودخانه غبار ستاره‌ای',
      'گودال برخورد سیاهچاله',
      'برج‌های دوقلوی قمر',
      'دشت بلور و شهاب',
      'معبد تاج کیهانی',
    ],
    lores: [
      'درختان و صخره‌های بلورین بنفش و فیروزه‌ای زیر بارش ستارگان می‌درخشند.',
      'رودهای انرژی کهکشانی از میانه میدان عبور می‌کنند و پل‌های نوری روی آن‌هاست.',
      'ویرانه‌های رصدخانه باستانی با حلقه‌های طلایی اسطرلاب تزیین شده‌اند.',
      'زمین تاریک‌ارغوانی کنتراست بی‌نظیری برای کاراکترهای کارتونی ایجاد می‌کند.',
      'بهترین میدان برای نبرد نهایی با اژدهایان کیهانی و اسطوره‌ای.',
    ],
    palettes: [
      {
        groundBase: '#453A66',
        groundAlt: '#3B3159',
        groundEdge: '#241E3B',
        pathColor: '#6D5E96',
        waterColor: '#C084FC',
        waterDeep: '#6D28D9',
        waterRim: '#F5D0FE',
        foliageMain: '#E879F9',
        foliageAlt: '#BAE6FD',
        trunkColor: '#7E6CA8',
        stoneColor: '#6E6494',
        stoneLight: '#B4A9DB',
        ruinColor: '#625885',
        bridgeColor: '#C4B5FD',
        glowColor: '#F0ABFC',
        borderColor: '#211A36',
      },
      {
        groundBase: '#33426B',
        groundAlt: '#2B385C',
        groundEdge: '#1A233D',
        pathColor: '#56689E',
        waterColor: '#38BDF8',
        waterDeep: '#1D4ED8',
        waterRim: '#E0F2FE',
        foliageMain: '#7DD3FC',
        foliageAlt: '#F0ABFC',
        trunkColor: '#667AA8',
        stoneColor: '#5D6E99',
        stoneLight: '#A5B6DE',
        ruinColor: '#54648C',
        bridgeColor: '#93C5FD',
        glowColor: '#7DD3FC',
        borderColor: '#171E36',
      },
      {
        groundBase: '#4C3659',
        groundAlt: '#412D4D',
        groundEdge: '#291B33',
        pathColor: '#755687',
        waterColor: '#F472B6',
        waterDeep: '#9D174D',
        waterRim: '#FCE7F3',
        foliageMain: '#F9A8D4',
        foliageAlt: '#FDE68A',
        trunkColor: '#8A6799',
        stoneColor: '#7A5B8A',
        stoneLight: '#C7A6D6',
        ruinColor: '#6B4F7A',
        bridgeColor: '#E9C46A',
        glowColor: '#FFE066',
        borderColor: '#22162B',
      },
    ],
  },
];

function buildFeatures(
  biome: MapBiome,
  layout: MapLayoutArchetype,
  idx: number
): MapFeatures {
  const hasRiver =
    layout === 'river_bridge' ||
    layout === 'winding_creek' ||
    layout === 'meadow_brook' ||
    layout === 'archipelago';
  const hasLake =
    layout === 'twin_lakes' ||
    layout === 'archipelago' ||
    layout === 'crater_basin' ||
    (idx % 5 === 2 && !hasRiver);
  const hasBridge = hasRiver;
  const hasDenseForest =
    layout === 'forest_glade' ||
    biome === 'enchanted_forest' ||
    biome === 'sakura_sanctuary' ||
    biome === 'mushroom_swamp' ||
    idx % 3 === 0;
  const hasDeadTrees =
    biome === 'haunted_ruins' ||
    biome === 'volcanic_ember' ||
    layout === 'crater_basin' ||
    idx % 4 === 1;
  const hasRuinedHouses =
    layout === 'ruined_village' ||
    layout === 'crossroads' ||
    layout === 'meadow_brook' ||
    idx % 3 === 1;
  const hasRuinedTowers =
    layout === 'twin_towers' ||
    layout === 'citadel_courtyard' ||
    layout === 'fortress_plaza' ||
    layout === 'abyssal_sanctum' ||
    layout === 'sacred_ring' ||
    idx % 4 === 0;
  const hasCliffs =
    layout === 'canyon_pass' ||
    layout === 'crater_basin' ||
    biome === 'volcanic_ember' ||
    biome === 'frost_glacier' ||
    biome === 'desert_oasis';
  const hasCrystals =
    biome === 'frost_glacier' ||
    biome === 'cosmic_crystal' ||
    biome === 'cyber_citadel' ||
    biome === 'mushroom_swamp' ||
    layout === 'sacred_ring';
  const hasBraziers =
    hasRuinedTowers ||
    biome === 'volcanic_ember' ||
    biome === 'haunted_ruins';
  const hasPaths =
    layout === 'crossroads' ||
    layout === 'river_bridge' ||
    layout === 'ruined_village' ||
    layout === 'citadel_courtyard' ||
    layout === 'fortress_plaza' ||
    layout === 'twin_towers';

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
      layout === 'forest_glade'
        ? 0.95
        : biome === 'desert_oasis'
          ? 0.42
          : biome === 'cyber_citadel'
            ? 0.35
            : 0.72,
    bushDensity:
      biome === 'volcanic_ember' || biome === 'cyber_citadel' ? 0.35 : 0.78,
    rockDensity:
      layout === 'canyon_pass' || layout === 'crater_basin' ? 0.9 : 0.6,
    ruinCount: hasRuinedHouses
      ? layout === 'ruined_village'
        ? 4
        : 2
      : 0,
    towerCount: hasRuinedTowers
      ? layout === 'twin_towers' || layout === 'fortress_plaza'
        ? 4
        : 2
      : 0,
  };
}

function buildTags(f: MapFeatures, biomeFa: string): string[] {
  const tags: string[] = [biomeFa];
  if (f.hasRiver) tags.push('رودخانه');
  if (f.hasBridge) tags.push('پل');
  if (f.hasLake) tags.push('دریاچه');
  if (f.hasDenseForest) tags.push('انبوه درخت');
  if (f.hasDeadTrees) tags.push('درخت خشک');
  if (f.hasRuinedHouses) tags.push('خانه ویران');
  if (f.hasRuinedTowers) tags.push('برج ویران');
  if (f.hasCliffs) tags.push('صخره و تخته سنگ');
  if (f.hasCrystals) tags.push('کریستال');
  return tags;
}

export const ARENA_MAPS_DATA: ArenaMapDefinition[] = (() => {
  const maps: ArenaMapDefinition[] = [];
  let index = 1;

  for (const bp of BLUEPRINTS) {
    for (let i = 0; i < 15; i++) {
      const layoutInfo = LAYOUT_LIST[i % LAYOUT_LIST.length];
      const palette = bp.palettes[i % bp.palettes.length];
      const features = buildFeatures(bp.id, layoutInfo.id, i);
      const nameFa = bp.names[i];
      const loreFa = bp.lores[i % bp.lores.length];

      maps.push({
        id: `arena_map_${index}`,
        index,
        seed: index * 7919 + i * 131 + 42,
        nameFa,
        biome: bp.id,
        biomeFa: bp.labelFa,
        layout: layoutInfo.id,
        layoutFa: layoutInfo.labelFa,
        treeStyle: features.hasDeadTrees && bp.id !== 'volcanic_ember' && i % 4 === 1 ? 'dead' : bp.treeStyle,
        waterKind: bp.waterKind,
        weather: bp.weather,
        palette,
        features,
        tagsFa: buildTags(features, bp.labelFa),
        loreFa,
      });

      index++;
    }
  }

  return maps;
})();

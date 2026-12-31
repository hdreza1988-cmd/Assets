import {
  CharacterConfig,
  PresetWeapon,
  ShotStyle,
  WeaponMod,
  WeaponSpecialEffect,
  WeaponStats,
  WeaponStyle,
} from '../types/character';

export const SHOT_STYLE_LABELS: Record<ShotStyle, string> = {
  single_bolt: 'تک‌تیر تیز',
  triple_fan: 'رگبار سه‌لول',
  twin_parallel: 'دوتایی موازی',
  star_nova: 'شلیک ستاره‌ای',
  flame_wave: 'آتش‌پاش گرم',
  piercing_beam: 'لیزر نافذ',
  bubble_orb: 'گوی جادویی',
  crescent_slash: 'موج پلاسمایی',
  shuriken_spin: 'تیر چرخان',
  homing_spark: 'تیر هدایت‌شونده',
};

interface WeaponBlueprint {
  nameFa: string;
  shape: WeaponStyle;
  mod: WeaponMod;
  shot: ShotStyle;
  body: string;
  trim: string;
  energy: string;
}

const RAW_CHARACTER_ARSENALS: Record<string, WeaponBlueprint[]> = {
  // 1. والکری کیهانی - 20 Celestial & Astral Fantasy Guns
  celestial: [
    { nameFa: 'تفنگ ستاره‌ای والکری', shape: 'star_rifle', mod: 'wings', shot: 'star_nova', body: '#374978', trim: '#F7CC66', energy: '#59EAFF' },
    { nameFa: 'دوتفنگ پالس سرافیم', shape: 'twin_blaster', mod: 'halo', shot: 'twin_parallel', body: '#45589E', trim: '#FFE28A', energy: '#7BF2FF' },
    { nameFa: 'تفنگ ققنوس کیهانی', shape: 'phoenix', mod: 'wings', shot: 'flame_wave', body: '#3D528C', trim: '#FFD46B', energy: '#6BFFF4' },
    { nameFa: 'رولور شهاب‌سنگ', shape: 'revolver', mod: 'orb', shot: 'single_bolt', body: '#3E3675', trim: '#F5C45E', energy: '#FF8BE8' },
    { nameFa: 'تفنگ منشوری کهکشان', shape: 'prism', mod: 'wings', shot: 'triple_fan', body: '#2D487A', trim: '#8CE8FF', energy: '#FFE875' },
    { nameFa: 'اسنایپر لیزری آفتاب', shape: 'sniper', mod: 'scope', shot: 'piercing_beam', body: '#2B3759', trim: '#EAC05C', energy: '#4DF3FF' },
    { nameFa: 'مسلسل شفق قطبی', shape: 'smg', mod: 'wings', shot: 'crescent_slash', body: '#29546E', trim: '#B3FAFF', energy: '#64FFC2' },
    { nameFa: 'گاتلینگ نورانی ثریا', shape: 'gatling', mod: 'halo', shot: 'triple_fan', body: '#3D4E7A', trim: '#F8D47A', energy: '#66E8FF' },
    { nameFa: 'شات‌گان سحابی سفید', shape: 'shotgun', mod: 'wings', shot: 'flame_wave', body: '#4C3D7A', trim: '#F5C98E', energy: '#FF85C8' },
    { nameFa: 'ریل‌گان وگا', shape: 'railgun', mod: 'scope', shot: 'piercing_beam', body: '#2B4063', trim: '#75E5FF', energy: '#E0FCFF' },
    { nameFa: 'تفنگ تسلای آسمان', shape: 'tesla_gun', mod: 'halo', shot: 'homing_spark', body: '#364A82', trim: '#FAD16E', energy: '#69FFF0' },
    { nameFa: 'پلاسما کارباین سحر', shape: 'plasma', mod: 'orb', shot: 'single_bolt', body: '#3E5B96', trim: '#FFC875', energy: '#FFA6E8' },
    { nameFa: 'تفنگ کریستال ماه', shape: 'crystal', mod: 'halo', shot: 'bubble_orb', body: '#373D73', trim: '#DDE8FF', energy: '#9BF2FF' },
    { nameFa: 'تفنگ یخی پرستاره', shape: 'frost_cannon', mod: 'wings', shot: 'shuriken_spin', body: '#2E4D7A', trim: '#C9F2FF', energy: '#6EE8FF' },
    { nameFa: 'تفنگ اژدهای آسمانی', shape: 'dragon', mod: 'wings', shot: 'flame_wave', body: '#30497A', trim: '#A3F0FF', energy: '#4CE8FF' },
    { nameFa: 'توپ اکسیر ستاره', shape: 'alchemist', mod: 'orb', shot: 'bubble_orb', body: '#463E7A', trim: '#FCE08B', energy: '#88FFD4' },
    { nameFa: 'کارباین ماه نقره‌ای', shape: 'star_rifle', mod: 'scope', shot: 'crescent_slash', body: '#3E4963', trim: '#E5ECF7', energy: '#B4B8FF' },
    { nameFa: 'بلستر منشوری وستا', shape: 'prism', mod: 'halo', shot: 'star_nova', body: '#2A3A6E', trim: '#FFCD61', energy: '#59FFEA' },
    { nameFa: 'رولور طلایی نگهبان', shape: 'revolver', mod: 'wings', shot: 'twin_parallel', body: '#485A94', trim: '#FFF0A8', energy: '#63E2FF' },
    { nameFa: 'مسلسل امپراتوری', shape: 'smg', mod: 'halo', shot: 'triple_fan', body: '#382B6B', trim: '#FFD95A', energy: '#6EFFFF' },
  ],

  // 2. کیتسونه روباهی - 20 Kitsune Foxfire & Forest Hunter Guns
  kitsune: [
    { nameFa: 'تفنگ اژدهای سرخ', shape: 'dragon', mod: 'spikes', shot: 'flame_wave', body: '#543A35', trim: '#F9CC66', energy: '#FFAC3E' },
    { nameFa: 'تفنگ ستاره‌ای روباه', shape: 'star_rifle', mod: 'orb', shot: 'star_nova', body: '#5E3830', trim: '#FFE08A', energy: '#FF6B4A' },
    { nameFa: 'بلستر ققنوس کیتسونه', shape: 'phoenix', mod: 'wings', shot: 'flame_wave', body: '#4A2F35', trim: '#F7B756', energy: '#FF7D3B' },
    { nameFa: 'هفت‌تیر برگ پاییزی', shape: 'revolver', mod: 'spikes', shot: 'crescent_slash', body: '#45362E', trim: '#FFBA5C', energy: '#FF5E5E' },
    { nameFa: 'مسلسل روح جنگل', shape: 'smg', mod: 'spikes', shot: 'shuriken_spin', body: '#3C4736', trim: '#F3C669', energy: '#8FF578' },
    { nameFa: 'تفنگ تسلای مه‌آلود', shape: 'tesla_gun', mod: 'halo', shot: 'homing_spark', body: '#4C334D', trim: '#FFD27D', energy: '#56FFE0' },
    { nameFa: 'دولول یشم و کهربا', shape: 'twin_blaster', mod: 'orb', shot: 'twin_parallel', body: '#5E3535', trim: '#F6CD7A', energy: '#FF85A1' },
    { nameFa: 'شات‌گان بلوط طلایی', shape: 'shotgun', mod: 'spikes', shot: 'triple_fan', body: '#634432', trim: '#EBB85E', energy: '#FFC847' },
    { nameFa: 'تفنگ بامبوی سبک', shape: 'plasma', mod: 'none', shot: 'single_bolt', body: '#38573B', trim: '#E8CC7D', energy: '#9AFF75' },
    { nameFa: 'رایفل کریستال کهربا', shape: 'crystal', mod: 'orb', shot: 'bubble_orb', body: '#573F33', trim: '#FFD782', energy: '#FF9E2C' },
    { nameFa: 'اسنایپر سایه برگ', shape: 'sniper', mod: 'scope', shot: 'piercing_beam', body: '#364538', trim: '#D9A75B', energy: '#70FFB8' },
    { nameFa: 'گاتلینگ آتش روباه', shape: 'gatling', mod: 'spikes', shot: 'triple_fan', body: '#4F3733', trim: '#F5C469', energy: '#FF7043' },
    { nameFa: 'منشور ماه نارنجی', shape: 'prism', mod: 'halo', shot: 'star_nova', body: '#593346', trim: '#FFCD73', energy: '#FF9A5C' },
    { nameFa: 'توپ شهد جنگل', shape: 'alchemist', mod: 'orb', shot: 'bubble_orb', body: '#3E5440', trim: '#F7C96B', energy: '#A4FF69' },
    { nameFa: 'کارباین دم‌آتشین', shape: 'plasma', mod: 'wings', shot: 'single_bolt', body: '#5C3434', trim: '#FFD67A', energy: '#FF5C77' },
    { nameFa: 'ریل‌گان یشم کوهستان', shape: 'railgun', mod: 'scope', shot: 'piercing_beam', body: '#334B46', trim: '#EBC26E', energy: '#5CFFD6' },
    { nameFa: 'تفنگ یخی مهتاب', shape: 'frost_cannon', mod: 'halo', shot: 'homing_spark', body: '#2D4159', trim: '#FFD175', energy: '#4DF3FF' },
    { nameFa: 'رولور شکارچی برف', shape: 'revolver', mod: 'wings', shot: 'crescent_slash', body: '#4A5168', trim: '#FCE2AE', energy: '#9EEFFF' },
    { nameFa: 'شعله‌تفنگ یاقوت', shape: 'phoenix', mod: 'spikes', shot: 'twin_parallel', body: '#692C3A', trim: '#FFD06E', energy: '#FF5468' },
    { nameFa: 'تفنگ سلطنتی نهدم', shape: 'star_rifle', mod: 'wings', shot: 'triple_fan', body: '#593A4D', trim: '#FFE084', energy: '#FF9E5E' },
  ],

  // 3. ساحر زمردین - 20 Arcane Prism & Crystal Guns
  alchemist: [
    { nameFa: 'تفنگ منشوری زمردین', shape: 'prism', mod: 'halo', shot: 'star_nova', body: '#574059', trim: '#F5BC62', energy: '#5EFFAE' },
    { nameFa: 'رایفل کریستال ابدی', shape: 'crystal', mod: 'orb', shot: 'single_bolt', body: '#3B5E57', trim: '#F2C166', energy: '#6EFFD1' },
    { nameFa: 'تفنگ تسلای کیمیا', shape: 'tesla_gun', mod: 'halo', shot: 'homing_spark', body: '#4A3A6E', trim: '#FAD170', energy: '#68FFB3' },
    { nameFa: 'توپ حباب اکسیر', shape: 'alchemist', mod: 'orb', shot: 'bubble_orb', body: '#3F5C4D', trim: '#EBB054', energy: '#9DFF66' },
    { nameFa: 'تفنگ ستاره‌ای رون', shape: 'star_rifle', mod: 'halo', shot: 'shuriken_spin', body: '#483963', trim: '#F7C968', energy: '#4CE8FF' },
    { nameFa: 'هفت‌تیر یاقوت کبود', shape: 'revolver', mod: 'orb', shot: 'crescent_slash', body: '#364F5E', trim: '#F5BF69', energy: '#5CF5C8' },
    { nameFa: 'دوتفنگ اکسیر سبز', shape: 'twin_blaster', mod: 'halo', shot: 'twin_parallel', body: '#4B3E6B', trim: '#E6D67A', energy: '#88FF9E' },
    { nameFa: 'تفنگ یخی کریستالی', shape: 'frost_cannon', mod: 'orb', shot: 'shuriken_spin', body: '#35594D', trim: '#F7C96D', energy: '#4DFFEA' },
    { nameFa: 'ریل‌گان جادوی ناب', shape: 'railgun', mod: 'scope', shot: 'piercing_beam', body: '#3C4761', trim: '#E0B967', energy: '#70FF9E' },
    { nameFa: 'گاتلینگ اکسیر درخشان', shape: 'gatling', mod: 'orb', shot: 'bubble_orb', body: '#4D3D5C', trim: '#F2C26B', energy: '#B3FF5C' },
    { nameFa: 'تفنگ اژدهای سبز', shape: 'dragon', mod: 'spikes', shot: 'flame_wave', body: '#2F5243', trim: '#ECC36E', energy: '#78FF59' },
    { nameFa: 'شات‌گان شیشه جادو', shape: 'shotgun', mod: 'orb', shot: 'triple_fan', body: '#52415E', trim: '#F7BE68', energy: '#FF8CE0' },
    { nameFa: 'اسنایپر آسترال', shape: 'sniper', mod: 'scope', shot: 'piercing_beam', body: '#394D5C', trim: '#E8C574', energy: '#5CFFDD' },
    { nameFa: 'تفنگ ققنوس یشمی', shape: 'phoenix', mod: 'wings', shot: 'flame_wave', body: '#2E594B', trim: '#FAD06E', energy: '#5CFF95' },
    { nameFa: 'مسلسل بلورین', shape: 'smg', mod: 'halo', shot: 'shuriken_spin', body: '#493B66', trim: '#F5C66E', energy: '#6BFAFF' },
    { nameFa: 'پلاسما بلستر زمرد', shape: 'plasma', mod: 'orb', shot: 'single_bolt', body: '#385C52', trim: '#F2BA5E', energy: '#66FFB2' },
    { nameFa: 'منشور سحر بنفش', shape: 'prism', mod: 'wings', shot: 'homing_spark', body: '#58376E', trim: '#F7C978', energy: '#C97BFF' },
    { nameFa: 'توپ طلای کیمیاگر', shape: 'alchemist', mod: 'halo', shot: 'star_nova', body: '#59483B', trim: '#FFE075', energy: '#FFE561' },
    { nameFa: 'تفنگ کریستال نیلوفری', shape: 'crystal', mod: 'wings', shot: 'crescent_slash', body: '#3B486E', trim: '#D6E8FF', energy: '#7AA8FF' },
    { nameFa: 'کارباین اعظم ساحر', shape: 'star_rifle', mod: 'wings', shot: 'triple_fan', body: '#2D5748', trim: '#FFD86B', energy: '#6EFFA3' },
  ],

  // 4. نینجا گربه‌ای - 20 Sakura, Shadow & Phoenix Guns
  neko: [
    { nameFa: 'تفنگ ققنوس ساکورا', shape: 'phoenix', mod: 'wings', shot: 'flame_wave', body: '#45354B', trim: '#FF7096', energy: '#FF8559' },
    { nameFa: 'مسلسل سایه نکو', shape: 'smg', mod: 'spikes', shot: 'shuriken_spin', body: '#2E314A', trim: '#FF85AC', energy: '#FF5C8D' },
    { nameFa: 'هفت‌تیر شب‌گرد', shape: 'revolver', mod: 'spikes', shot: 'crescent_slash', body: '#2B2940', trim: '#F59EBF', energy: '#D966FF' },
    { nameFa: 'دوتفنگ نیلوفر سرخ', shape: 'twin_blaster', mod: 'halo', shot: 'twin_parallel', body: '#422C3E', trim: '#FF8FA3', energy: '#FF4D6D' },
    { nameFa: 'کارباین نینجای چابک', shape: 'plasma', mod: 'none', shot: 'single_bolt', body: '#343652', trim: '#FFA3C0', energy: '#70F0FF' },
    { nameFa: 'اسنایپر سایه ماه', shape: 'sniper', mod: 'scope', shot: 'piercing_beam', body: '#27293D', trim: '#E888B0', energy: '#FF66B3' },
    { nameFa: 'منشور شکوفه گیلاس', shape: 'prism', mod: 'orb', shot: 'star_nova', body: '#4A314C', trim: '#FFB3C6', energy: '#FF85B3' },
    { nameFa: 'شات‌گان پنجه ببر', shape: 'shotgun', mod: 'spikes', shot: 'triple_fan', body: '#3B2C38', trim: '#FF758F', energy: '#FF9E5E' },
    { nameFa: 'تفنگ ستاره‌ای شب', shape: 'star_rifle', mod: 'wings', shot: 'homing_spark', body: '#2D3047', trim: '#F59CC4', energy: '#B87BFF' },
    { nameFa: 'تفنگ اژدهای ظلمات', shape: 'dragon', mod: 'spikes', shot: 'flame_wave', body: '#33283D', trim: '#FF7597', energy: '#FF5470' },
    { nameFa: 'گاتلینگ برش سریع', shape: 'gatling', mod: 'spikes', shot: 'triple_fan', body: '#32364E', trim: '#FF8EB0', energy: '#6BFAFF' },
    { nameFa: 'تفنگ تسلای پنجه', shape: 'tesla_gun', mod: 'orb', shot: 'homing_spark', body: '#442E4D', trim: '#FFC2D1', energy: '#FF66C4' },
    { nameFa: 'تفنگ کریستال الماس', shape: 'crystal', mod: 'halo', shot: 'single_bolt', body: '#3B3054', trim: '#FFA6C9', energy: '#FF7AC6' },
    { nameFa: 'ریل‌گان کاتانا', shape: 'railgun', mod: 'spikes', shot: 'piercing_beam', body: '#292D42', trim: '#FF7BA3', energy: '#5CFFFF' },
    { nameFa: 'بلستر دودبنفش', shape: 'plasma', mod: 'scope', shot: 'twin_parallel', body: '#3B2F4A', trim: '#F294B8', energy: '#CE78FF' },
    { nameFa: 'توپ معجون ساکورا', shape: 'alchemist', mod: 'orb', shot: 'bubble_orb', body: '#4B3249', trim: '#FFB5C8', energy: '#FF85A1' },
    { nameFa: 'تفنگ یخی مهتابی', shape: 'frost_cannon', mod: 'halo', shot: 'crescent_slash', body: '#242638', trim: '#FFFFFF', energy: '#61EFFF' },
    { nameFa: 'مسلسل لیزری نکو', shape: 'smg', mod: 'wings', shot: 'shuriken_spin', body: '#313654', trim: '#66EAFF', energy: '#FF66A3' },
    { nameFa: 'ققنوس طلایی شینوبی', shape: 'phoenix', mod: 'halo', shot: 'star_nova', body: '#4D323A', trim: '#FFD166', energy: '#FF8C42' },
    { nameFa: 'رولور شبح آبی', shape: 'revolver', mod: 'wings', shot: 'triple_fan', body: '#293352', trim: '#99E8FF', energy: '#63E2FF' },
  ],

  // 5. شهبانوی کریستال - 20 Royal Amethyst & Jewel Guns
  sovereign: [
    { nameFa: 'تفنگ کریستال یاقوت', shape: 'crystal', mod: 'halo', shot: 'single_bolt', body: '#493575', trim: '#FAD066', energy: '#D67BFF' },
    { nameFa: 'تفنگ تاج ابدیت', shape: 'star_rifle', mod: 'wings', shot: 'star_nova', body: '#533582', trim: '#FFE07A', energy: '#E38CFF' },
    { nameFa: 'منشور الماس ملکه', shape: 'prism', mod: 'halo', shot: 'triple_fan', body: '#423678', trim: '#F7C95B', energy: '#7CE8FF' },
    { nameFa: 'رولور نجیب‌زاده', shape: 'revolver', mod: 'wings', shot: 'homing_spark', body: '#4E3170', trim: '#FFD670', energy: '#FF7AD9' },
    { nameFa: 'دوتفنگ زمرد و طلا', shape: 'twin_blaster', mod: 'halo', shot: 'twin_parallel', body: '#394D7A', trim: '#FAD166', energy: '#5CFFD6' },
    { nameFa: 'تفنگ تسلای جواهر', shape: 'tesla_gun', mod: 'halo', shot: 'homing_spark', body: '#5C387A', trim: '#FFE082', energy: '#FF85E0' },
    { nameFa: 'مسلسل سلطنتی بنفش', shape: 'smg', mod: 'wings', shot: 'crescent_slash', body: '#3C2A63', trim: '#F5C45E', energy: '#C77DFF' },
    { nameFa: 'ققنوس دربار شاهی', shape: 'phoenix', mod: 'wings', shot: 'flame_wave', body: '#5E306E', trim: '#FFD966', energy: '#FF70A6' },
    { nameFa: 'اسنایپر عقیق شاهی', shape: 'sniper', mod: 'scope', shot: 'piercing_beam', body: '#382C5C', trim: '#E8BF5A', energy: '#D480FF' },
    { nameFa: 'گاتلینگ جواهرات', shape: 'gatling', mod: 'halo', shot: 'triple_fan', body: '#4A3673', trim: '#FAD066', energy: '#FF85C8' },
    { nameFa: 'شات‌گان نگین‌دار', shape: 'shotgun', mod: 'orb', shot: 'bubble_orb', body: '#54357A', trim: '#FFE084', energy: '#A385FF' },
    { nameFa: 'توپ معجون سلطنتی', shape: 'alchemist', mod: 'halo', shot: 'bubble_orb', body: '#47316B', trim: '#F7C968', energy: '#FF94E8' },
    { nameFa: 'اژدهای آمیتیست', shape: 'dragon', mod: 'wings', shot: 'flame_wave', body: '#422B66', trim: '#FAD46B', energy: '#D66BFF' },
    { nameFa: 'ریل‌گان کریستال سفید', shape: 'railgun', mod: 'scope', shot: 'piercing_beam', body: '#4B4478', trim: '#FFF3CC', energy: '#88F5FF' },
    { nameFa: 'بلستر قصر بلورین', shape: 'plasma', mod: 'orb', shot: 'single_bolt', body: '#4A3A7A', trim: '#F5CA69', energy: '#B488FF' },
    { nameFa: 'تفنگ یخی الماس', shape: 'frost_cannon', mod: 'halo', shot: 'shuriken_spin', body: '#3E336E', trim: '#FFE599', energy: '#7BE8FF' },
    { nameFa: 'رولور شفق بنفش', shape: 'revolver', mod: 'orb', shot: 'single_bolt', body: '#5C2F6B', trim: '#FFD166', energy: '#FF6B9E' },
    { nameFa: 'کریستال دوپیکر طلایی', shape: 'crystal', mod: 'wings', shot: 'twin_parallel', body: '#3C326B', trim: '#FFE066', energy: '#FFAC59' },
    { nameFa: 'منشور هاله شاهی', shape: 'prism', mod: 'orb', shot: 'star_nova', body: '#462D69', trim: '#F7C96E', energy: '#E68FFF' },
    { nameFa: 'تفنگ ستاره بخت', shape: 'star_rifle', mod: 'halo', shot: 'crescent_slash', body: '#4E3880', trim: '#FFF0A8', energy: '#75FFFF' },
  ],

  // 6. کاپیتان آریا - 20 Sci-Fi Ion, Laser & Plasma Guns
  ranger: [
    { nameFa: 'پلاسما بلستر M-1', shape: 'plasma', mod: 'scope', shot: 'single_bolt', body: '#39435A', trim: '#F7C24E', energy: '#3EEBFF' },
    { nameFa: 'ریل‌گان هایپر-آیون', shape: 'railgun', mod: 'scope', shot: 'piercing_beam', body: '#2E3A54', trim: '#56E2FF', energy: '#E0FCFF' },
    { nameFa: 'اسنایپر مداری آریا', shape: 'sniper', mod: 'scope', shot: 'piercing_beam', body: '#293247', trim: '#F5B841', energy: '#4DF5FF' },
    { nameFa: 'مینی‌گان لیزری فضا', shape: 'gatling', mod: 'scope', shot: 'triple_fan', body: '#354057', trim: '#FFD166', energy: '#3CEBFF' },
    { nameFa: 'شات‌گان پالس نوری', shape: 'shotgun', mod: 'none', shot: 'triple_fan', body: '#424D66', trim: '#F7C24E', energy: '#FF7B54' },
    { nameFa: 'دوتفنگ لیزری سیگما', shape: 'twin_blaster', mod: 'wings', shot: 'twin_parallel', body: '#314469', trim: '#66E8FF', energy: '#5CFFB8' },
    { nameFa: 'منشور هسته فیوژن', shape: 'prism', mod: 'orb', shot: 'star_nova', body: '#333F5C', trim: '#F7C24E', energy: '#4CE8FF' },
    { nameFa: 'مسلسل تایتان', shape: 'smg', mod: 'halo', shot: 'shuriken_spin', body: '#3A4663', trim: '#70E4FF', energy: '#48FFEA' },
    { nameFa: 'رولور پلاسما تاکتیکی', shape: 'revolver', mod: 'scope', shot: 'single_bolt', body: '#384159', trim: '#FFA63B', energy: '#FFD166' },
    { nameFa: 'کارباین آیون سریع', shape: 'star_rifle', mod: 'wings', shot: 'twin_parallel', body: '#2F3D5E', trim: '#5CD6FF', energy: '#66FFE0' },
    { nameFa: 'تفنگ تسلای سایبر', shape: 'tesla_gun', mod: 'scope', shot: 'homing_spark', body: '#2B354D', trim: '#47D7FF', energy: '#38F5FF' },
    { nameFa: 'اژدهای موتور یونی', shape: 'dragon', mod: 'spikes', shot: 'flame_wave', body: '#3A4259', trim: '#F7B733', energy: '#3EEBFF' },
    { nameFa: 'تفنگ یخی نیتروژن', shape: 'frost_cannon', mod: 'scope', shot: 'crescent_slash', body: '#34476E', trim: '#82E9FF', energy: '#99F6FF' },
    { nameFa: 'کریستال کوانتوم آبی', shape: 'crystal', mod: 'orb', shot: 'bubble_orb', body: '#363C59', trim: '#78DAFF', energy: '#A685FF' },
    { nameFa: 'توپ پلاسما کروی', shape: 'alchemist', mod: 'orb', shot: 'bubble_orb', body: '#3E4863', trim: '#F7C24E', energy: '#4CE8FF' },
    { nameFa: 'تفنگ ققنوس استارلایت', shape: 'phoenix', mod: 'wings', shot: 'flame_wave', body: '#33466E', trim: '#FFAE42', energy: '#5CEEFF' },
    { nameFa: 'ریل‌گان سنگین نئون', shape: 'railgun', mod: 'wings', shot: 'triple_fan', body: '#2B3145', trim: '#FF5C8D', energy: '#FF6BB5' },
    { nameFa: 'گاتلینگ طوفان پلاسما', shape: 'gatling', mod: 'orb', shot: 'star_nova', body: '#3C4761', trim: '#4AE8FF', energy: '#75FFDA' },
    { nameFa: 'اسنایپر لیزر سبز', shape: 'sniper', mod: 'halo', shot: 'piercing_beam', body: '#2B424E', trim: '#FFD45C', energy: '#66FFB2' },
    { nameFa: 'بلستر فرمانده کهکشان', shape: 'plasma', mod: 'halo', shot: 'triple_fan', body: '#2D416E', trim: '#FFD45C', energy: '#4DF3FF' },
  ],

  // 7. کاوشگر راد - 20 Steampunk, Brass & Alchemy Guns
  scout: [
    { nameFa: 'توپ کیمیای راد', shape: 'alchemist', mod: 'orb', shot: 'bubble_orb', body: '#515B6E', trim: '#D99B43', energy: '#FFA82E' },
    { nameFa: 'شات‌گان دو لول برنجی', shape: 'shotgun', mod: 'none', shot: 'triple_fan', body: '#5C4438', trim: '#E6AF4E', energy: '#FF8533' },
    { nameFa: 'تفنگ اژدهای دودکش', shape: 'dragon', mod: 'spikes', shot: 'flame_wave', body: '#4D3D35', trim: '#D9A048', energy: '#FF7033' },
    { nameFa: 'گاتلینگ چرخ‌دنده‌ای', shape: 'gatling', mod: 'none', shot: 'triple_fan', body: '#4B505E', trim: '#E8B354', energy: '#FFBA3B' },
    { nameFa: 'اسنایپر دوربین‌دار', shape: 'sniper', mod: 'scope', shot: 'piercing_beam', body: '#594233', trim: '#D9A44E', energy: '#FFD166' },
    { nameFa: 'ریل‌گان مس و بخار', shape: 'railgun', mod: 'scope', shot: 'twin_parallel', body: '#4E443B', trim: '#E69F45', energy: '#78F5FF' },
    { nameFa: 'تفنگ ققنوس مشعل', shape: 'phoenix', mod: 'wings', shot: 'flame_wave', body: '#5E3F33', trim: '#F2B84B', energy: '#FF6B2E' },
    { nameFa: 'مسلسل چرخ‌دنده‌ای', shape: 'smg', mod: 'spikes', shot: 'shuriken_spin', body: '#474D59', trim: '#E2A648', energy: '#FFB703' },
    { nameFa: 'هفت‌تیر کلانتر بخار', shape: 'revolver', mod: 'none', shot: 'single_bolt', body: '#5C4636', trim: '#F5C45E', energy: '#FF9E3B' },
    { nameFa: 'توپ معجون اسیدی', shape: 'alchemist', mod: 'halo', shot: 'bubble_orb', body: '#3F5246', trim: '#E6B24E', energy: '#88FF59' },
    { nameFa: 'تفنگ برنجی کارباین', shape: 'star_rifle', mod: 'scope', shot: 'single_bolt', body: '#544338', trim: '#D9A048', energy: '#FFB833' },
    { nameFa: 'دولول مکانیکی راد', shape: 'twin_blaster', mod: 'none', shot: 'twin_parallel', body: '#48505C', trim: '#EBB354', energy: '#FF9233' },
    { nameFa: 'منشور خورشید مصنوعی', shape: 'prism', mod: 'orb', shot: 'star_nova', body: '#57483B', trim: '#F5C256', energy: '#FFE066' },
    { nameFa: 'رایفل معدن کریستال', shape: 'crystal', mod: 'orb', shot: 'homing_spark', body: '#49403C', trim: '#E6AE4C', energy: '#4CE8FF' },
    { nameFa: 'بلستر جوشکار', shape: 'plasma', mod: 'scope', shot: 'single_bolt', body: '#4C5463', trim: '#F2A93B', energy: '#FF7B29' },
    { nameFa: 'تفنگ تسلای مسی', shape: 'tesla_gun', mod: 'spikes', shot: 'homing_spark', body: '#544038', trim: '#EBB452', energy: '#FFA82E' },
    { nameFa: 'تفنگ یخی کاوشگر', shape: 'frost_cannon', mod: 'orb', shot: 'crescent_slash', body: '#3E4C5E', trim: '#F5C45E', energy: '#5CFFD6' },
    { nameFa: 'شات‌گان باروت شاهی', shape: 'shotgun', mod: 'spikes', shot: 'flame_wave', body: '#633F32', trim: '#FFD166', energy: '#FF5C33' },
    { nameFa: 'توپ نیترو یخی', shape: 'alchemist', mod: 'scope', shot: 'piercing_beam', body: '#3B4C5E', trim: '#D9A84E', energy: '#66E8FF' },
    { nameFa: 'گاتلینگ طلایی راد', shape: 'gatling', mod: 'halo', shot: 'star_nova', body: '#59473A', trim: '#FFE075', energy: '#FFB703' },
  ],

  // 8. دیده‌بان نوا - 20 Cyber-Steam, Neon & Magnetic Guns
  warden: [
    { nameFa: 'ریل‌گان بخار نوا', shape: 'railgun', mod: 'scope', shot: 'piercing_beam', body: '#4D4059', trim: '#E9B268', energy: '#FF75B5' },
    { nameFa: 'منشور نئون مهندس', shape: 'prism', mod: 'halo', shot: 'star_nova', body: '#463759', trim: '#F2BC6D', energy: '#FF66C4' },
    { nameFa: 'اسنایپر مگنتی نوا', shape: 'sniper', mod: 'scope', shot: 'piercing_beam', body: '#3C344D', trim: '#E9B268', energy: '#FF759B' },
    { nameFa: 'گاتلینگ الکتریکی', shape: 'gatling', mod: 'orb', shot: 'triple_fan', body: '#453A57', trim: '#F5C270', energy: '#70F0FF' },
    { nameFa: 'بلستر ولتاژ بالا', shape: 'plasma', mod: 'scope', shot: 'homing_spark', body: '#4F3D5E', trim: '#E9B268', energy: '#FF75B5' },
    { nameFa: 'تفنگ تسلای سایبری', shape: 'tesla_gun', mod: 'halo', shot: 'homing_spark', body: '#423654', trim: '#F2BC6D', energy: '#D97BFF' },
    { nameFa: 'توپ جوش کیمیایی', shape: 'alchemist', mod: 'orb', shot: 'bubble_orb', body: '#4A3B54', trim: '#E9B268', energy: '#FF85D0' },
    { nameFa: 'دولول مغناطیسی', shape: 'twin_blaster', mod: 'wings', shot: 'twin_parallel', body: '#3F3659', trim: '#8CE8FF', energy: '#FF75B5' },
    { nameFa: 'مسلسل آرک-لیزر', shape: 'smg', mod: 'spikes', shot: 'crescent_slash', body: '#473652', trim: '#F2BD6B', energy: '#FF5C9E' },
    { nameFa: 'شات‌گان شوک صوتی', shape: 'shotgun', mod: 'orb', shot: 'triple_fan', body: '#52405C', trim: '#E9B268', energy: '#FF85A1' },
    { nameFa: 'رایفل قلب کوارتز', shape: 'crystal', mod: 'halo', shot: 'single_bolt', body: '#4B3A63', trim: '#FAD075', energy: '#FF94D2' },
    { nameFa: 'هفت‌تیر پالس نوا', shape: 'revolver', mod: 'orb', shot: 'shuriken_spin', body: '#3D3552', trim: '#F2B968', energy: '#63F2FF' },
    { nameFa: 'تفنگ ققنوس پلاسما', shape: 'phoenix', mod: 'wings', shot: 'flame_wave', body: '#543852', trim: '#F5C46E', energy: '#FF6B9D' },
    { nameFa: 'تفنگ اژدهای بخار', shape: 'dragon', mod: 'spikes', shot: 'flame_wave', body: '#47334F', trim: '#E9B268', energy: '#D966FF' },
    { nameFa: 'کارباین موج رادیویی', shape: 'star_rifle', mod: 'halo', shot: 'crescent_slash', body: '#443861', trim: '#F5C470', energy: '#FF75B5' },
    { nameFa: 'تفنگ یخی فرکانس', shape: 'frost_cannon', mod: 'orb', shot: 'bubble_orb', body: '#4B3B66', trim: '#FFE082', energy: '#9BF2FF' },
    { nameFa: 'ریل‌گان دوقلو توربو', shape: 'railgun', mod: 'wings', shot: 'twin_parallel', body: '#3B3452', trim: '#70E4FF', energy: '#FF66B3' },
    { nameFa: 'منشور قلب هسته', shape: 'prism', mod: 'wings', shot: 'triple_fan', body: '#57395E', trim: '#FAD075', energy: '#FF80C8' },
    { nameFa: 'گاتلینگ امواج پینک', shape: 'gatling', mod: 'halo', shot: 'star_nova', body: '#4A3959', trim: '#F5BE6B', energy: '#FF59A8' },
    { nameFa: 'ابراسنایپر مهندس نوا', shape: 'sniper', mod: 'halo', shot: 'piercing_beam', body: '#382E4F', trim: '#FFE078', energy: '#75FFFF' },
  ],
};

interface BaseShapeProfile {
  damage: number;
  fireRate: number;
  reloadTime: number;
  magazineSize: number;
  bulletSpeed: number;
  critChance: number;
  rangeSec: number;
  pierceCount: number;
  special: WeaponSpecialEffect;
  specialLabelFa: string;
}

const SHAPE_PROFILES: Record<WeaponStyle, BaseShapeProfile> = {
  sniper: {
    damage: 64,
    fireRate: 1.35,
    reloadTime: 1.75,
    magazineSize: 6,
    bulletSpeed: 920,
    critChance: 32,
    rangeSec: 1.45,
    pierceCount: 2,
    special: 'piercing',
    specialLabelFa: 'نفوذ زره · شانس کریتیکال بالا',
  },
  railgun: {
    damage: 68,
    fireRate: 1.45,
    reloadTime: 1.65,
    magazineSize: 7,
    bulletSpeed: 960,
    critChance: 24,
    rangeSec: 1.35,
    pierceCount: 3,
    special: 'piercing',
    specialLabelFa: 'پرتو الکترومغناطیس نافذ (۳ هدف)',
  },
  shotgun: {
    damage: 54,
    fireRate: 1.85,
    reloadTime: 1.55,
    magazineSize: 7,
    bulletSpeed: 540,
    critChance: 14,
    rangeSec: 0.95,
    pierceCount: 0,
    special: 'knockback',
    specialLabelFa: 'پخش ساچمه سنگین و پس‌زننده',
  },
  gatling: {
    damage: 14,
    fireRate: 8.4,
    reloadTime: 2.15,
    magazineSize: 36,
    bulletSpeed: 610,
    critChance: 10,
    rangeSec: 1.2,
    pierceCount: 0,
    special: 'knockback',
    specialLabelFa: 'رگبار بی‌وقفه با خشاب عظیم',
  },
  smg: {
    damage: 16,
    fireRate: 6.7,
    reloadTime: 0.85,
    magazineSize: 26,
    bulletSpeed: 620,
    critChance: 15,
    rangeSec: 1.15,
    pierceCount: 0,
    special: 'crit',
    specialLabelFa: 'ریلود برق‌آسا و شلیک سریع',
  },
  revolver: {
    damage: 42,
    fireRate: 2.55,
    reloadTime: 1.15,
    magazineSize: 6,
    bulletSpeed: 680,
    critChance: 28,
    rangeSec: 1.3,
    pierceCount: 0,
    special: 'crit',
    specialLabelFa: 'تک‌ضربه کالیبر بالا و مرگبار',
  },
  twin_blaster: {
    damage: 38,
    fireRate: 3.9,
    reloadTime: 1.12,
    magazineSize: 18,
    bulletSpeed: 620,
    critChance: 16,
    rangeSec: 1.25,
    pierceCount: 0,
    special: 'shock',
    specialLabelFa: 'دوتایی موازی با تخلیه پلاسما',
  },
  frost_cannon: {
    damage: 36,
    fireRate: 2.5,
    reloadTime: 1.38,
    magazineSize: 12,
    bulletSpeed: 540,
    critChance: 14,
    rangeSec: 1.3,
    pierceCount: 0,
    special: 'frost',
    specialLabelFa: 'انجماد و کاهش ۴۲٪ سرعت دشمن',
  },
  tesla_gun: {
    damage: 29,
    fireRate: 4.15,
    reloadTime: 1.18,
    magazineSize: 16,
    bulletSpeed: 590,
    critChance: 18,
    rangeSec: 1.25,
    pierceCount: 0,
    special: 'shock',
    specialLabelFa: 'رعد زنجیره‌ای به دشمن مجاور',
  },
  phoenix: {
    damage: 39,
    fireRate: 3.15,
    reloadTime: 1.22,
    magazineSize: 14,
    bulletSpeed: 560,
    critChance: 19,
    rangeSec: 1.15,
    pierceCount: 0,
    special: 'burn',
    specialLabelFa: 'شعله ماندگار و آسیب سوختگی',
  },
  dragon: {
    damage: 44,
    fireRate: 2.7,
    reloadTime: 1.45,
    magazineSize: 12,
    bulletSpeed: 530,
    critChance: 17,
    rangeSec: 1.1,
    pierceCount: 0,
    special: 'burn',
    specialLabelFa: 'نفس آتشین سنگین و سوزان',
  },
  alchemist: {
    damage: 40,
    fireRate: 2.55,
    reloadTime: 1.28,
    magazineSize: 11,
    bulletSpeed: 440,
    critChance: 16,
    rangeSec: 1.6,
    pierceCount: 0,
    special: 'vampiric',
    specialLabelFa: 'جذب جان و انفجار کیمیایی',
  },
  crystal: {
    damage: 34,
    fireRate: 3.65,
    reloadTime: 1.08,
    magazineSize: 15,
    bulletSpeed: 640,
    critChance: 22,
    rangeSec: 1.35,
    pierceCount: 1,
    special: 'piercing',
    specialLabelFa: 'تراشه بلورین برنده و دقیق',
  },
  prism: {
    damage: 32,
    fireRate: 3.95,
    reloadTime: 1.06,
    magazineSize: 16,
    bulletSpeed: 610,
    critChance: 21,
    rangeSec: 1.35,
    pierceCount: 0,
    special: 'vampiric',
    specialLabelFa: 'بازتاب نور و بازیابی سلامتی',
  },
  star_rifle: {
    damage: 29,
    fireRate: 4.55,
    reloadTime: 1.02,
    magazineSize: 20,
    bulletSpeed: 630,
    critChance: 20,
    rangeSec: 1.35,
    pierceCount: 0,
    special: 'crit',
    specialLabelFa: 'کارباین کیهانی خوش‌دست و دقیق',
  },
  plasma: {
    damage: 27,
    fireRate: 4.95,
    reloadTime: 0.94,
    magazineSize: 22,
    bulletSpeed: 620,
    critChance: 16,
    rangeSec: 1.3,
    pierceCount: 0,
    special: 'shock',
    specialLabelFa: 'پلاسمای پایدار با بار الکتریکی',
  },
};

const SPECIAL_LABELS: Record<WeaponSpecialEffect, string> = {
  none: 'شلیک متعادل استاندارد',
  piercing: 'عبور گلوله از چند دشمن',
  burn: 'آتش ماندگار و سوختگی پیوسته',
  frost: 'انجماد و کندکردن ۴۲٪ دشمن',
  shock: 'جرقه زنجیره‌ای به هدف مجاور',
  crit: 'شانس بالای ضربه بحرانی (۱.۷۵×)',
  vampiric: 'جذب جان هنگام اصابت و شکست دشمن',
  knockback: 'موج ضربه و پس‌زدن دشمنان',
};

function hashWeaponSeed(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildWeaponStats(
  shape: WeaponStyle,
  mod: WeaponMod,
  shotStyle: ShotStyle,
  seedKey: string,
  indexOneBased = 1
): WeaponStats {
  const base = SHAPE_PROFILES[shape];
  const h = hashWeaponSeed(seedKey);

  // Subtle unique tuning per weapon (-7% to +11%) + slight mastery progression across #01..#20
  const tierFactor = 1 + ((indexOneBased - 1) / 19) * 0.06;
  const dmgVar = 0.93 + ((h % 19) / 100);
  const rateVar = 0.93 + (((h >> 5) % 17) / 100);
  const reloadVar = 0.92 + (((h >> 10) % 16) / 100);
  const magVar = (((h >> 15) % 5) - 2); // -2..+2 rounds variation

  let damage = base.damage * dmgVar * tierFactor;
  let fireRate = base.fireRate * rateVar;
  let reloadTime = base.reloadTime * reloadVar;
  let magazineSize = base.magazineSize + magVar;
  let bulletSpeed = base.bulletSpeed;
  let critChance = base.critChance + ((h >> 19) % 7) - 2;
  let rangeSec = base.rangeSec;
  let pierceCount = base.pierceCount;
  let special: WeaponSpecialEffect = base.special;

  // Pellets & projectile adjustments from ShotStyle
  let pellets = 1;
  if (shotStyle === 'triple_fan') {
    pellets = shape === 'shotgun' && (h % 3 === 0) ? 5 : 3;
    damage *= 1.14;
    fireRate *= 0.88;
    rangeSec *= 0.88;
  } else if (shotStyle === 'twin_parallel') {
    pellets = 2;
    damage *= 1.08;
    fireRate *= 0.96;
  } else if (shotStyle === 'flame_wave') {
    pellets = 2;
    damage *= 1.06;
    bulletSpeed *= 0.88;
    rangeSec = Math.min(rangeSec, 1.05);
    if (special === 'none' || special === 'crit') special = 'burn';
  } else if (shotStyle === 'homing_spark') {
    pellets = 2;
    damage *= 1.04;
    if (special === 'none' || special === 'crit') special = 'shock';
  } else if (shotStyle === 'piercing_beam') {
    pierceCount = Math.max(pierceCount, 2);
    bulletSpeed = Math.max(bulletSpeed, 840);
    damage *= 1.1;
    fireRate *= 0.9;
    special = 'piercing';
  } else if (shotStyle === 'bubble_orb') {
    bulletSpeed *= 0.78;
    rangeSec *= 1.25;
    damage *= 1.08;
  } else if (shotStyle === 'shuriken_spin') {
    fireRate *= 1.08;
    critChance += 5;
  } else if (shotStyle === 'crescent_slash') {
    damage *= 1.05;
    pierceCount = Math.max(pierceCount, 1);
  } else if (shotStyle === 'star_nova') {
    critChance += 6;
    damage *= 1.04;
  }

  // Attachment Mod adjustments
  if (mod === 'scope') {
    bulletSpeed *= 1.14;
    rangeSec *= 1.12;
    critChance += 6;
  } else if (mod === 'wings') {
    reloadTime *= 0.84;
    fireRate *= 1.06;
  } else if (mod === 'orb') {
    damage *= 1.1;
    critChance += 6;
  } else if (mod === 'spikes') {
    damage *= 1.14;
    if (special === 'none') special = 'knockback';
  } else if (mod === 'halo') {
    magazineSize = Math.round(magazineSize * 1.2);
    fireRate *= 1.08;
  }

  // Clamp and round cleanly
  const finalDamage = Math.max(10, Math.round(damage));
  const finalFireRate = Math.max(1.0, Math.min(10.5, Number(fireRate.toFixed(1))));
  const finalReload = Math.max(0.65, Math.min(2.6, Number(reloadTime.toFixed(2))));
  const finalMag = Math.max(4, Math.min(48, Math.round(magazineSize)));
  const finalSpeed = Math.max(360, Math.min(1080, Math.round(bulletSpeed / 10) * 10));
  const finalCrit = Math.max(5, Math.min(48, Math.round(critChance)));
  const finalRange = Math.max(0.85, Math.min(1.9, Number(rangeSec.toFixed(2))));

  const dps = finalDamage * finalFireRate * (1 + (finalCrit / 100) * 0.75);
  const sustainBoost = Math.min(1.18, 0.9 + finalMag / 60 - finalReload * 0.08);
  const powerRating = Math.max(48, Math.min(99, Math.round((dps * sustainBoost) / 2.25 + 24)));

  const specialLabelFa =
    special === base.special ? base.specialLabelFa : SPECIAL_LABELS[special];

  return {
    damage: finalDamage,
    fireRate: finalFireRate,
    reloadTime: finalReload,
    magazineSize: finalMag,
    bulletSpeed: finalSpeed,
    critChance: finalCrit,
    rangeSec: finalRange,
    pellets,
    pierceCount,
    special,
    specialLabelFa,
    powerRating,
  };
}

export const CHARACTER_WEAPONS: Record<string, PresetWeapon[]> = Object.fromEntries(
  Object.entries(RAW_CHARACTER_ARSENALS).map(([ownerId, list]) => [
    ownerId,
    list.map((bp, idx) => ({
      id: `${ownerId}_${String(idx + 1).padStart(2, '0')}`,
      ownerId,
      index: idx + 1,
      nameFa: bp.nameFa,
      shape: bp.shape,
      mod: bp.mod,
      shotStyle: bp.shot,
      shotLabelFa: SHOT_STYLE_LABELS[bp.shot],
      bodyColor: bp.body,
      trimColor: bp.trim,
      energyColor: bp.energy,
      stats: buildWeaponStats(bp.shape, bp.mod, bp.shot, `${ownerId}:${idx + 1}:${bp.nameFa}`, idx + 1),
    })),
  ])
);

export function getWeaponsForOwner(ownerId?: string): PresetWeapon[] {
  if (ownerId && CHARACTER_WEAPONS[ownerId]) {
    return CHARACTER_WEAPONS[ownerId];
  }
  return CHARACTER_WEAPONS.celestial;
}

export function findWeaponById(weaponId?: string): PresetWeapon | undefined {
  if (!weaponId) return undefined;
  for (const list of Object.values(CHARACTER_WEAPONS)) {
    const match = list.find((w) => w.id === weaponId);
    if (match) return match;
  }
  return undefined;
}

export function getEffectiveWeaponStats(config: CharacterConfig): {
  weapon?: PresetWeapon;
  nameFa: string;
  stats: WeaponStats;
} {
  const found = findWeaponById(config.weaponId);
  if (
    found &&
    found.shape === config.weaponStyle &&
    found.mod === (config.weaponMod ?? 'none')
  ) {
    return {
      weapon: found,
      nameFa: found.nameFa,
      stats: found.stats,
    };
  }
  const style = config.weaponStyle;
  const mod = config.weaponMod ?? 'none';
  const shot = config.shotStyle ?? 'single_bolt';
  return {
    weapon: found,
    nameFa: found?.nameFa ?? 'سلاح سفارشی',
    stats: buildWeaponStats(style, mod, shot, `custom:${style}:${mod}:${shot}`, 10),
  };
}

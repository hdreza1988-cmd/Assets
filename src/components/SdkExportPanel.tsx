import { useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  Copy,
  FileCode2,
  FolderArchive,
  Map as MapIcon,
  Skull,
  Smartphone,
  User,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_SDK_SELECTION,
  SdkModuleId,
  SdkSelection,
  buildMobileStarterPrompt,
  downloadProjectSdkZip,
  estimateSdkSelection,
} from '../engine/sdkExport';
import { CharacterConfig } from '../types/character';
import { ArenaMapDefinition } from '../types/map';

interface SdkExportPanelProps {
  config: CharacterConfig;
  activeMap?: ArenaMapDefinition;
}

const MODULE_ITEMS: {
  id: SdkModuleId;
  title: string;
  desc: string;
  badge: string;
  icon: typeof User;
  locked?: boolean;
}[] = [
  {
    id: 'characters',
    title: 'هسته و کاراکترها',
    desc: '۸ هیرو آماده + کاراکتر سفارشی فعلی، انیمیشن‌ها و رسم پیوسته ۳۶۰ درجه روی Canvas',
    badge: 'الزامی',
    icon: User,
    locked: true,
  },
  {
    id: 'inventory',
    title: 'اینونتوری، سلاح‌ها و تجهیزات',
    desc: 'دیتابیس کامل سلاح‌ها و لباس‌ها، محاسبه بونوس‌ها و رسم آیکون روی Canvas بدون React',
    badge: 'توصیه‌شده',
    icon: Backpack,
  },
  {
    id: 'enemies',
    title: '۵۰ دشمن و ۵۰ باس اژدها',
    desc: 'رندر انیمیشنی دشمنان و اژدهاها، افکت‌های VFX و حملات ویژه تلگراف‌شده باس‌ها',
    badge: '۱۰۰ یونیت',
    icon: Skull,
  },
  {
    id: 'maps',
    title: '۲۲۵ زمین بازی (۹۰۰۰×۶۰۰۰)',
    desc: 'موتور نقشه زنده با برخورد دقیق، رودخانه و آبشار انیمیشنی، مینی‌مپ و افکت‌های آب‌وهوا',
    badge: '۱۵ استیج',
    icon: MapIcon,
  },
  {
    id: 'audio',
    title: 'افکت‌های صوتی (Web Audio)',
    desc: 'صدای شلیک، ریلود، برخورد، هشدار و ضربه باس بدون نیاز به فایل صوتی خارجی',
    badge: 'فوق‌سبک',
    icon: Volume2,
  },
];

export function SdkExportPanel({ config, activeMap }: SdkExportPanelProps) {
  const [selection, setSelection] = useState<SdkSelection>(DEFAULT_SDK_SELECTION);
  const [downloading, setDownloading] = useState(false);
  const [lastResult, setLastResult] = useState<{ fileCount: number; zipKb: number } | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedImport, setCopiedImport] = useState(false);

  const estimate = useMemo(
    () => estimateSdkSelection(selection, config, activeMap),
    [selection, config, activeMap]
  );

  const starterPrompt = useMemo(
    () => buildMobileStarterPrompt(selection, config, activeMap),
    [selection, config, activeMap]
  );

  const importSnippet = useMemo(() => {
    const imports = ['CURRENT_CHARACTER', 'drawCharacterFrame'];
    if (selection.inventory) imports.push('getWeaponsForOwner', 'applyEquipmentToConfig');
    if (selection.enemies) imports.push('ENEMIES_DATA', 'DRAGON_BOSSES_DATA', 'drawEnemyFrame', 'drawDragonBossFrame');
    if (selection.maps) imports.push('ARENA_MAPS_DATA', 'resolveMapCollisions', 'drawMapViewport', 'drawMapWaterAnimation');
    if (selection.audio) imports.push('playShootSfx', 'playHitSfx');
    return `import {\n  ${imports.join(',\n  ')},\n} from './game-assets';\n\n// مثال رسم کاراکتر در جهت دقیق جوی‌استیک لمسی (۳۶۰° پیوسته):\nconst angleRad = Math.atan2(joyY, joyX);\ndrawCharacterFrame(ctx, CURRENT_CHARACTER, 'walk', frame, 0, size, angleRad);`;
  }, [selection]);

  const toggleModule = (id: SdkModuleId) => {
    if (id === 'characters') return;
    setSelection((prev) => ({ ...prev, [id]: !prev[id] }));
    setLastResult(null);
  };

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const res = await downloadProjectSdkZip(selection, config, activeMap);
      setLastResult(res);
    } finally {
      setDownloading(false);
    }
  };

  const copyText = async (text: string, which: 'prompt' | 'import') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'prompt') {
        setCopiedPrompt(true);
        setTimeout(() => setCopiedPrompt(false), 1800);
      } else {
        setCopiedImport(true);
        setTimeout(() => setCopiedImport(false), 1800);
      }
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <div className="space-y-5">
      {/* Main Bundle Hero Card */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#E85D2A]" />
            <h2 className="text-base font-extrabold text-[#181C26]">
              پکیج سورس پروژه برای بازی موبایل (AI Studio SDK)
            </h2>
            <span className="text-[10px] font-bold text-[#1F8A70] bg-[#1F8A70]/10 px-2 py-0.5 rounded whitespace-nowrap">
              بدون کتابخانه اضافه
            </span>
          </div>
          <p className="text-xs text-[#5A6275] leading-relaxed max-w-2xl">
            تمام کدهای خالص TypeScript و Canvas 2D همین استودیو را در یک پوشه آماده{' '}
            <code className="font-mono text-[#181C26]">game-assets/</code> دانلود کنید تا مستقیم داخل{' '}
            <code className="font-mono text-[#181C26]">src/game-assets/</code> پروژه موبایلی جدیدتان قرار دهید و با{' '}
            <code className="font-mono text-[#181C26]">import</code> استفاده کنید.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#4A5264] pt-1">
            <span>{estimate.fileCount} فایل</span>
            <span className="text-[#C5CCD8]" aria-hidden="true">·</span>
            <span>حدود {estimate.totalKb} KB سورس خام</span>
            <span className="text-[#C5CCD8]" aria-hidden="true">·</span>
            <span>کاراکتر فعلی: {config.name}</span>
          </div>
        </div>

        <div className="flex flex-col items-stretch sm:items-end gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <FolderArchive className="w-4 h-4" />
            <span>{downloading ? 'در حال بسته‌بندی…' : 'دانلود پکیج SDK (ZIP)'}</span>
          </button>
          {lastResult && (
            <span className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-[#1F8A70]">
              <Check className="w-3.5 h-3.5" />
              آماده شد ({lastResult.fileCount} فایل · {lastResult.zipKb} KB فشرده)
            </span>
          )}
        </div>
      </section>

      {/* Module Selector Grid */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#181C26]">انتخاب بخش‌های داخل پکیج</h3>
          <button
            type="button"
            onClick={() => setSelection(DEFAULT_SDK_SELECTION)}
            className="text-xs font-semibold text-[#E85D2A] hover:underline whitespace-nowrap"
          >
            انتخاب همه
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {MODULE_ITEMS.map((mod) => {
            const Icon = mod.icon;
            const checked = selection[mod.id];
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => toggleModule(mod.id)}
                disabled={mod.locked}
                className={`text-right p-3 rounded-lg border transition-all flex items-start gap-3 ${
                  checked
                    ? 'border-[#E85D2A] bg-[#E85D2A]/[0.05] ring-1 ring-[#E85D2A]/20'
                    : 'border-[#DCE1EA] bg-[#F9FAFC] hover:border-[#9CA6B8]'
                } ${mod.locked ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    checked ? 'bg-[#E85D2A] text-white' : 'bg-[#E7EBF2] text-[#4A5264]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-extrabold text-[#181C26]">{mod.title}</span>
                    <span className="text-[10px] font-bold text-[#4A5264] bg-white border border-[#DCE1EA] px-1.5 py-0.5 rounded whitespace-nowrap">
                      {mod.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5A6275] leading-relaxed">{mod.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Import Snippet */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-[#E85D2A]" />
            <h3 className="text-xs font-bold text-[#181C26]">
              نحوه ایمپورت در پروژه جدید (۱ خط ورودی)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => copyText(importSnippet, 'import')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-md transition-colors whitespace-nowrap"
          >
            {copiedImport ? <Check className="w-3.5 h-3.5 text-[#1F8A70]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedImport ? 'کپی شد' : 'کپی کد'}</span>
          </button>
        </div>
        <pre
          dir="ltr"
          className="p-4 text-xs font-mono leading-relaxed text-[#E6EDF7] bg-[#181C26] overflow-x-auto"
        >
          {importSnippet}
        </pre>
      </section>

      {/* Ready-to-paste Mobile Game Prompt */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-[#181C26]">
              پرامپت آماده برای شروع بازی موبایل در Google AI Studio
            </h3>
            <p className="text-[11px] text-[#6D7688] mt-0.5">
              پس از قرار دادن پوشه <code className="font-mono">src/game-assets/</code> در پروژه جدید، این متن را ارسال کنید.
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyText(starterPrompt, 'prompt')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#E85D2A] bg-[#E85D2A]/10 hover:bg-[#E85D2A]/15 rounded-md transition-colors whitespace-nowrap"
          >
            {copiedPrompt ? <Check className="w-3.5 h-3.5 text-[#1F8A70]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedPrompt ? 'کپی شد' : 'کپی پرامپت'}</span>
          </button>
        </div>
        <pre
          dir="rtl"
          className="p-4 text-xs leading-relaxed text-[#E6EDF7] bg-[#1E2430] whitespace-pre-wrap font-sans"
        >
          {starterPrompt}
        </pre>
      </section>

      {/* Compact File Tree Preview */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-2.5">
        <h3 className="text-xs font-bold text-[#181C26]">
          فهرست فایل‌های داخل <code className="font-mono">game-assets/</code> ({estimate.fileCount} فایل)
        </h3>
        <div dir="ltr" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 text-[11px] font-mono text-[#4A5264]">
          {estimate.files.map((f) => (
            <div key={f} className="truncate">
              {f}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

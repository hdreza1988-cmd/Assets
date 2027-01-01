import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  Check,
  Compass,
  Copy,
  Crown,
  Download,
  FileCode2,
  FileJson,
  FolderArchive,
  Image as ImageIcon,
  Map as MapIcon,
  Skull,
  Smartphone,
  User,
} from 'lucide-react';
import { getEquipmentForOwner } from '../data/equipment';
import {
  ANIMATIONS,
  ANIMATION_MAP,
  ExportDirectionMode,
  TOTAL_FRAMES_PER_DIR,
  getExportDirections,
} from '../data/presets';
import { getWeaponsForOwner } from '../data/weapons';
import {
  DEFAULT_IMAGE_FORMAT,
  DEFAULT_IMAGE_QUALITY,
  ExportImageFormat,
  getFormatExt,
} from '../engine/exportFormat';
import {
  GodotControlMode,
  buildCharacterSpriteFramesTres,
  buildGodotControllerScript,
  buildMasterAtlas,
  downloadAllCharactersGodotZip,
  downloadAnimationSheetPng,
  downloadCompleteZipBundle,
  downloadJsonAtlas,
  downloadMasterSheetPng,
  downloadTextFile,
  getDirTag,
} from '../engine/spriteExport';
import { CellSize, CharacterConfig } from '../types/character';
import { ArenaMapDefinition } from '../types/map';
import {
  EntityExportPanel,
  InventoryExportPanel,
  MapsExportPanel,
} from './ExtraExportPanels';
import { GodotFormatPicker } from './GodotFormatPicker';
import { SdkExportPanel } from './SdkExportPanel';

interface ExportViewProps {
  config: CharacterConfig;
  cellSize: CellSize;
  dirMode: ExportDirectionMode;
  onDirModeChange: (mode: ExportDirectionMode) => void;
  activeOwnerId: string;
  activeMap?: ArenaMapDefinition;
}

type ExportHubSection = 'character' | 'inventory' | 'enemies' | 'bosses' | 'maps' | 'sdk';

const HUB_SECTIONS: { id: ExportHubSection; label: string; icon: typeof User }[] = [
  { id: 'character', label: 'کاراکتر', icon: User },
  { id: 'inventory', label: 'اینونتوری', icon: Backpack },
  { id: 'enemies', label: 'دشمنان (۵۰)', icon: Skull },
  { id: 'bosses', label: 'باس اژدها (۵۰)', icon: Crown },
  { id: 'maps', label: 'زمین بازی (۲۲۵)', icon: MapIcon },
  { id: 'sdk', label: 'پکیج موبایل (SDK)', icon: Smartphone },
];

type EngineGuide = 'godot' | 'unity' | 'phaser' | 'canvas';

const DIR_MODES: {
  id: ExportDirectionMode;
  title: string;
  badge?: string;
  desc: string;
}[] = [
  {
    id: 16,
    title: '۱۶ جهت پیشرفته · ۲۲.۵°',
    badge: 'پوشش پیوسته',
    desc: 'زوایای میانی مثل بین بالا و بالا-چپ (NNW, WNW, ...) کاملاً پوشش داده می‌شوند',
  },
  {
    id: 32,
    title: '۳۲ جهت پیشرفته · ۱۱.۲۵°',
    badge: 'فوق‌نرم گودوت',
    desc: 'چرخش تقریباً پیوسته ۳۶۰° با نورپردازی ثابت جهان (به‌همراه اسکریپت شیت‌های جداگانه)',
  },
  {
    id: 8,
    title: '۸ جهت کلاسیک · ۴۵°',
    desc: 'ردیف‌های S, SE, E, NE, N, NW, W, SW — سبک‌تر برای بازی‌های رترو',
  },
  {
    id: 1,
    title: '۱ جهت · چرخش ۳۶۰°',
    badge: 'سبک‌ترین',
    desc: 'تک‌ردیف در زاویه ۰° (شرق) — چرخش نرم با کد در گودوت و ۸ برابر کم‌حجم‌تر',
  },
];

export function ExportView({
  config,
  cellSize,
  dirMode,
  onDirModeChange,
  activeOwnerId,
  activeMap,
}: ExportViewProps) {
  const [hubSection, setHubSection] = useState<ExportHubSection>('character');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [guide, setGuide] = useState<EngineGuide>('godot');
  const [hideShadow, setHideShadow] = useState(false);
  const [includeLoadout, setIncludeLoadout] = useState(true);
  const [imageFormat, setImageFormat] = useState<ExportImageFormat>(DEFAULT_IMAGE_FORMAT);
  const [imageQuality, setImageQuality] = useState<number>(DEFAULT_IMAGE_QUALITY);
  const [godotControlMode, setGodotControlMode] = useState<GodotControlMode>('auto');
  const [mapFormat, setMapFormat] = useState<ExportImageFormat>('webp_lossless');
  const [mapQuality, setMapQuality] = useState<number>(1.0);
  const [charProgress, setCharProgress] = useState<{ done: number; total: number; label: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const exportOpts = useMemo(
    () => ({
      dirMode,
      hideShadow,
      format: imageFormat,
      quality: imageQuality,
      includeLoadout,
      defaultControlMode: godotControlMode,
    }),
    [dirMode, hideShadow, imageFormat, imageQuality, includeLoadout, godotControlMode]
  );

  const ext = getFormatExt(imageFormat);
  const heroWeaponCount = useMemo(() => getWeaponsForOwner(config.id).length, [config.id]);
  const heroGearCount = useMemo(() => getEquipmentForOwner(config.id).length, [config.id]);
  const dirs = useMemo(() => getExportDirections(dirMode), [dirMode]);
  const dirTag = getDirTag(dirMode);
  const angleStepDeg = dirMode === 1 ? 0 : Math.round((360 / dirs.length) * 100) / 100;

  const atlasSample = useMemo(
    () => buildMasterAtlas(config, cellSize, exportOpts),
    [config, cellSize, exportOpts]
  );

  const jsonPreviewText = useMemo(() => {
    const trimmed = {
      meta: atlasSample.meta,
      frames: atlasSample.frames.slice(0, 6),
    };
    return JSON.stringify(trimmed, null, 2) + '\n// ... سایر فریم‌ها در فایل دانلودشده قرار دارند';
  }, [atlasSample]);

  const maxCols = useMemo(() => Math.max(...ANIMATIONS.map((a) => a.frameCount)), []);
  const totalRows = ANIMATIONS.length * dirs.length;
  const totalFrames = TOTAL_FRAMES_PER_DIR * dirs.length;
  const masterWidthPx = maxCols * cellSize;
  const masterHeightPx = totalRows * cellSize;
  const masterExceedsLimit = masterHeightPx > 16384 || masterWidthPx > 16384;
  const walkAnim = ANIMATION_MAP.walk;

  const rowOffsetEntries = useMemo(
    () =>
      ANIMATIONS.map((a, idx) => ({
        id: a.id,
        rowStart: idx * dirs.length,
        frameCount: a.frameCount,
        fps: a.defaultFps,
      })),
    [dirs.length]
  );

  const godotSnippet = useMemo(
    () => buildGodotControllerScript(config, cellSize, dirMode, imageFormat, godotControlMode),
    [config, cellSize, dirMode, imageFormat, godotControlMode]
  );

  const guideSnippets: Record<EngineGuide, { label: string; code: string }> = {
    godot: {
      label: 'Godot 4',
      code: godotSnippet,
    },
    unity: {
      label: 'Unity 2D',
      code: `// Sprite Mode: Multiple -> Slice Type: Grid By Cell Size
// Pixel Size: X = ${cellSize}, Y = ${cellSize}
// Pivot: Center (0.5, 0.5)
// تعداد ردیف برای هر انیمیشن: ${dirs.length} (گام زاویه ${angleStepDeg}°)
// ترتیب ردیف‌ها: ${dirs.map((d) => d.code).join(', ')}
${
  dirMode === 1
    ? '// چرخش ۳۶۰°: transform.right = moveDir;'
    : '// نکته: از شیت‌های جداگانه داخل پوشه /sheets در فایل ZIP استفاده کنید.'
}`,
    },
    phaser: {
      label: 'Phaser 3',
      code: `// preload()
this.load.spritesheet('${config.id}_walk', '${config.id}_walk_${dirTag}_${cellSize}px.png', {
  frameWidth: ${cellSize},
  frameHeight: ${cellSize},
});

// create() — ${dirMode === 1 ? 'تک‌ردیف قابل چرخش ۳۶۰°' : `ساخت انیمیشن ${dirs.length} جهت برای walk`}
${
  dirMode === 1
    ? `this.anims.create({
  key: 'walk',
  frames: this.anims.generateFrameNumbers('${config.id}_walk', { start: 0, end: ${walkAnim.frameCount - 1} }),
  frameRate: ${walkAnim.defaultFps},
  repeat: -1,
});
// در update(): player.setRotation(Math.atan2(vy, vx));`
    : `const dirs = [${dirs.map((d) => `'${d.code}'`).join(', ')}];
dirs.forEach((d, row) => {
  this.anims.create({
    key: 'walk_' + d,
    frames: this.anims.generateFrameNumbers('${config.id}_walk', {
      start: row * ${walkAnim.frameCount},
      end: row * ${walkAnim.frameCount} + ${walkAnim.frameCount - 1},
    }),
    frameRate: ${walkAnim.defaultFps},
    repeat: -1,
  });
});`
}`,
    },
    canvas: {
      label: 'HTML5 Canvas',
      code: `// رسم فریم از شیت جامع (${maxCols} ستون × ${totalRows} ردیف)
const CELL = ${cellSize};
const ROW_START = { ${rowOffsetEntries.map((e) => `${e.id}: ${e.rowStart}`).join(', ')} };

function drawSprite(ctx, img, anim, dirIdx, frameIdx, x, y, drawSize, angleRad = 0) {
  const sx = frameIdx * CELL;
  const sy = (ROW_START[anim] + ${dirMode === 1 ? '0' : 'dirIdx'}) * CELL;
  ctx.save();
  ctx.translate(x, y);
  ${dirMode === 1 ? 'ctx.rotate(angleRad);' : '// چرخش درون شیت انجام شده است'}
  ctx.drawImage(img, sx, sy, CELL, CELL, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  ctx.restore();
}`,
    },
  };

  const runAction = async (key: string, fn: () => Promise<void> | void) => {
    try {
      setBusyKey(key);
      await fn();
    } finally {
      setBusyKey(null);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(guideSnippets[guide].code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-5 max-w-5xl">
      {/* Unified Export Hub Section Tabs */}
      <nav
        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-[#DDE2EA] rounded-xl"
        aria-label="بخش‌های خروجی"
      >
        {HUB_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const active = hubSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setHubSection(sec.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-lg transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#E85D2A] text-white'
                  : 'text-[#4A5264] hover:text-[#181C26] hover:bg-[#F4F6F9]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </nav>

      {hubSection === 'inventory' && (
        <InventoryExportPanel
          activeOwnerId={activeOwnerId}
          format={imageFormat}
          quality={imageQuality}
          onFormatChange={setImageFormat}
          onQualityChange={setImageQuality}
        />
      )}

      {hubSection === 'enemies' && (
        <EntityExportPanel
          isBoss={false}
          dirMode={dirMode}
          onDirModeChange={onDirModeChange}
          format={imageFormat}
          quality={imageQuality}
          onFormatChange={setImageFormat}
          onQualityChange={setImageQuality}
        />
      )}

      {hubSection === 'bosses' && (
        <EntityExportPanel
          isBoss={true}
          dirMode={dirMode}
          onDirModeChange={onDirModeChange}
          format={imageFormat}
          quality={imageQuality}
          onFormatChange={setImageFormat}
          onQualityChange={setImageQuality}
        />
      )}

      {hubSection === 'maps' && (
        <MapsExportPanel
          activeMap={activeMap}
          format={mapFormat}
          quality={mapQuality}
          onFormatChange={setMapFormat}
          onQualityChange={setMapQuality}
        />
      )}

      {hubSection === 'sdk' && (
        <SdkExportPanel config={config} activeMap={activeMap} />
      )}

      {hubSection === 'character' && (
        <>
      {/* Direction Mode Selector (16 / 32 / 8 / 1-Dir 360°) */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#E85D2A]" />
            <h2 className="text-sm font-extrabold text-[#181C26]">
              حالت زاویه‌بندی و خروجی گودوت ({dirs.length} جهت)
            </h2>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#3D4556] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hideShadow}
              onChange={(e) => setHideShadow(e.target.checked)}
              className="accent-[#E85D2A] w-3.5 h-3.5"
            />
            <span>حذف سایه زمین از خروجی</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {DIR_MODES.map((m) => {
            const active = dirMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onDirModeChange(m.id)}
                className={`text-right p-3 rounded-lg border transition-all ${
                  active
                    ? 'border-[#E85D2A] bg-[#E85D2A]/[0.06] ring-1 ring-[#E85D2A]/25'
                    : 'border-[#DCE1EA] bg-[#F9FAFC] hover:border-[#9CA6B8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className={`text-xs font-extrabold ${active ? 'text-[#E85D2A]' : 'text-[#181C26]'}`}>
                    {m.title}
                  </span>
                  {m.badge && (
                    <span className="text-[10px] font-bold text-[#1F8A70] bg-[#1F8A70]/10 px-1.5 py-0.5 rounded whitespace-nowrap">
                      {m.badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#5A6275] leading-relaxed mt-1.5">
                  {m.desc}
                </p>
              </button>
            );
          })}
        </div>

        <GodotFormatPicker
          format={imageFormat}
          quality={imageQuality}
          onFormatChange={setImageFormat}
          onQualityChange={setImageQuality}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#ECEFF4]">
          <span className="text-xs font-bold text-[#181C26]">
            حالت پیش‌فرض کنترل موبایل در خروجی گودوت (به‌همراه دکمه شلیک و ریلود):
          </span>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F6F9] rounded-lg">
            {(
              [
                { id: 'auto', label: 'خودکار' },
                { id: 'joystick', label: 'لمسی با جوی‌استیک' },
                { id: 'touch_direct', label: 'لمسی بدون جوی‌استیک' },
                { id: 'keyboard', label: 'فقط کیبورد' },
              ] as { id: GodotControlMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGodotControlMode(opt.id)}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                  godotControlMode === opt.id
                    ? 'bg-[#E85D2A] text-white'
                    : 'text-[#5A6275] hover:text-[#181C26]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {masterExceedsLimit && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[#FFF4E5] border border-[#F5C584] text-[#8A4B08] text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              ابعاد شیت جامع ({masterWidthPx}×{masterHeightPx}px) از سقف بافت GPU گودوت (16384px) بزرگ‌تر است. در پکیج ZIP، فایل <code className="font-mono">.tres</code> و کد GDScript به‌صورت خودکار ۶ شیت جداگانه پوشه <code className="font-mono">/sheets</code> استفاده می‌شود تا بدون خطا در گودوت اجرا شوند.
            </span>
          </div>
        )}
      </section>

      {/* Primary Complete Bundle Card */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-base font-extrabold text-[#181C26]">
              پکیج کامل گودوت ۴ کاراکتر «{config.name}» ({dirs.length} جهت · {ext.toUpperCase()})
            </h2>
            <p className="text-xs text-[#5A6275] leading-relaxed">
              {includeLoadout
                ? `شامل اسپرایت‌شیت‌ها، ${heroWeaponCount} سلاح اختصاصی، ${heroGearCount} تجهیزات مخصوص همین کاراکتر، loadout.json، فایل آماده sprite_frames.tres و اسکریپت کنترلر گودوت.`
                : 'شامل شیت‌های انیمیشن، فایل اطلس JSON، فایل آماده sprite_frames.tres و اسکریپت کنترلر گودوت.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#181C26] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeLoadout}
                  onChange={(e) => setIncludeLoadout(e.target.checked)}
                  className="accent-[#E85D2A] w-3.5 h-3.5"
                />
                <span>شامل سلاح‌ها ({heroWeaponCount}) و تجهیزات ({heroGearCount}) اختصاصی</span>
              </label>
              <span className="text-xs font-mono tabular-nums text-[#5A6275]">
                {totalFrames} فریم کل · {cellSize}×{cellSize}px
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                runAction('zip', async () => {
                  try {
                    await downloadCompleteZipBundle(config, cellSize, exportOpts, (done, total, label) => {
                      setCharProgress({ done, total, label });
                    });
                  } finally {
                    setCharProgress(null);
                  }
                })
              }
              disabled={busyKey !== null}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <FolderArchive className="w-4 h-4" />
              <span>{busyKey === 'zip' ? 'در حال آماده‌سازی…' : 'دانلود پکیج کامل ZIP'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                runAction('all8', async () => {
                  try {
                    await downloadAllCharactersGodotZip(cellSize, exportOpts, (done, total, label) => {
                      setCharProgress({ done, total, label });
                    });
                  } finally {
                    setCharProgress(null);
                  }
                })
              }
              disabled={busyKey !== null}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-bold text-white bg-[#181C26] hover:bg-[#2B3142] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Download className="w-4 h-4 text-[#E85D2A]" />
              <span>{busyKey === 'all8' ? 'در حال ساخت…' : 'همه ۸ کاراکتر + تجهیزات'}</span>
            </button>
          </div>
        </div>

        {charProgress && (
          <div className="bg-[#FFF7F3] border border-[#F5C5B2] rounded-lg p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#9A3412]">
              <span className="truncate">{charProgress.label}</span>
              <span className="font-mono tabular-nums">
                {charProgress.done}/{charProgress.total}
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#FDEAD9] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#E85D2A] transition-all duration-150"
                style={{
                  width: `${Math.min(100, Math.round((charProgress.done / Math.max(1, charProgress.total)) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Master Sheet + JSON Downloads */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#181C26]">شیت جامع ({ext.toUpperCase()} شفاف)</h3>
            <p className="text-xs font-mono tabular-nums text-[#5A6275] mt-1">
              {maxCols}×{totalRows} سلول · {masterWidthPx}×{masterHeightPx}px
            </p>
          </div>
          <button
            type="button"
            onClick={() => runAction('master', () => downloadMasterSheetPng(config, cellSize, exportOpts))}
            disabled={busyKey === 'master' || masterExceedsLimit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#181C26] hover:bg-[#2B3142] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-45"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>دانلود {ext.toUpperCase()}</span>
          </button>
        </section>

        <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#181C26]">فایل اطلس مختصات (JSON)</h3>
            <p className="text-xs font-mono tabular-nums text-[#5A6275] mt-1">
              {totalFrames} فریم با زاویه دقیق و محور (0.5, 0.5)
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              runAction('json', () => downloadJsonAtlas(atlasSample, `${config.id}_${dirTag}_atlas.json`))
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>دانلود JSON</span>
          </button>
        </section>
      </div>

      {/* Individual Sheets Table */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4]">
          <h3 className="text-sm font-bold text-[#181C26]">
            {dirMode === 1
              ? 'دانلود جداگانه هر انیمیشن (۱ ردیف در زاویه ۰° — آماده چرخش ۳۶۰°)'
              : `دانلود جداگانه هر انیمیشن (${dirs.length} ردیف برای ${dirs.length} جهت)`}
          </h3>
        </div>
        <div className="divide-y divide-[#ECEFF4]">
          {ANIMATIONS.map((anim) => {
            const w = anim.frameCount * cellSize;
            const h = dirs.length * cellSize;
            return (
              <div
                key={anim.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F9FAFC] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#181C26]">{anim.labelFa}</span>
                    <span className="text-[#C5CCD8]" aria-hidden="true">·</span>
                    <span className="text-xs font-mono text-[#5A6275]">{anim.id}</span>
                  </div>
                  <p className="text-xs text-[#6D7688] mt-0.5">{anim.descriptionFa}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-xs font-mono tabular-nums text-[#5A6275]">
                    {anim.frameCount}×{dirs.length} فریم · {w}×{h}px
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(anim.id, () => downloadAnimationSheetPng(config, anim.id, cellSize, exportOpts))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود {ext.toUpperCase()}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Engine Integration Snippets */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F4F6F9] rounded-lg">
            {(['godot', 'unity', 'phaser', 'canvas'] as EngineGuide[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGuide(g)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  guide === g
                    ? 'bg-white text-[#181C26] shadow-sm'
                    : 'text-[#5A6275] hover:text-[#181C26]'
                }`}
              >
                {guideSnippets[g].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {guide === 'godot' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      buildCharacterSpriteFramesTres(config, cellSize, exportOpts),
                      `${config.id}_sprite_frames.tres`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1F8A70] bg-[#1F8A70]/10 hover:bg-[#1F8A70]/15 rounded-md transition-colors whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>دانلود .tres</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(godotSnippet, `godot_player_${dirTag}.gd`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#E85D2A] bg-[#E85D2A]/10 hover:bg-[#E85D2A]/15 rounded-md transition-colors whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>دانلود .gd</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-md transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#1F8A70]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'کپی شد' : 'کپی کد'}</span>
            </button>
          </div>
        </div>

        <pre
          dir="ltr"
          className="p-4 text-xs font-mono leading-relaxed text-[#E6EDF7] bg-[#181C26] overflow-x-auto"
        >
          {guideSnippets[guide].code}
        </pre>
      </section>

      {/* Sample JSON Preview */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4]">
          <h3 className="text-xs font-bold text-[#181C26]">پیش‌نمایش ساختار JSON</h3>
        </div>
        <pre
          dir="ltr"
          className="p-4 text-xs font-mono leading-relaxed text-[#D8DEE9] bg-[#1E2430] overflow-x-auto max-h-60"
        >
          {jsonPreviewText}
        </pre>
      </section>
        </>
      )}
    </div>
  );
}

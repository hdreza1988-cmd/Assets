import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FolderArchive,
  Gauge,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';
import { ARENA_MAPS_DATA, MAP_STAGES } from '../data/arenaMaps';
import { DRAGON_BOSSES_DATA, DRAGON_CLANS } from '../data/dragonBosses';
import { ENEMIES_DATA, ENEMY_CATEGORIES } from '../data/enemies';
import { getEquipmentForOwner } from '../data/equipment';
import { CHARACTER_PRESETS, ExportDirectionMode } from '../data/presets';
import { getWeaponsForOwner } from '../data/weapons';
import {
  ENTITY_ANIMATIONS,
  EntityAnimState,
  MAP_EXPORT_RESOLUTIONS,
  MapExportResolution,
  MapSavingsEstimate,
  TileExportSummary,
  buildArenaMapDataJson,
  buildArenaMapGodotScript,
  buildEntityGodotScript,
  buildEntitySpriteFramesTres,
  buildInventoryDatabaseJson,
  buildInventoryGodotScript,
  downloadArenaMapDataJson,
  downloadArenaMapPng,
  downloadArenaMapZipBundle,
  downloadEntityBatchZip,
  downloadEntitySheetPng,
  downloadEntityZipBundle,
  downloadInventoryAtlasSheetPng,
  downloadInventoryZipBundle,
  downloadStageMapsZipBundle,
  estimateMapTileSavings,
  getAllOwnerIds,
  getBossesByClan,
  getEnemiesByCategory,
  getStageMaps,
} from '../engine/assetExport';
import {
  ExportImageFormat,
  buildGodotWaterShader,
  getFormatExt,
} from '../engine/exportFormat';
import { downloadTextFile, getDirTag } from '../engine/spriteExport';
import { DragonClan } from '../types/dragon';
import { EnemyCategory } from '../types/enemy';
import { ArenaMapDefinition } from '../types/map';
import { GodotFormatPicker } from './GodotFormatPicker';

interface FormatProps {
  format: ExportImageFormat;
  quality: number;
  onFormatChange: (fmt: ExportImageFormat) => void;
  onQualityChange: (q: number) => void;
}

interface ProgressState {
  done: number;
  total: number;
  label: string;
}

function ProgressBanner({ progress }: { progress: ProgressState | null }) {
  if (!progress) return null;
  const pct = progress.total > 0 ? Math.min(100, Math.round((progress.done / progress.total) * 100)) : 0;
  return (
    <div className="bg-[#FFF7F3] border border-[#F5C5B2] rounded-xl p-3.5 space-y-2">
      <div className="flex items-center justify-between text-xs font-bold text-[#9A3412]">
        <span className="truncate">در حال پردازش: {progress.label}</span>
        <span className="font-mono tabular-nums shrink-0 mr-2">
          {progress.done}/{progress.total} ({pct}%)
        </span>
      </div>
      <div className="w-full h-2 bg-[#FDEAD9] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#E85D2A] transition-all duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function CodeBox({
  code,
  filename,
  label,
}: {
  code: string;
  filename: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#ECEFF4] flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#181C26]">{label}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadTextFile(code, filename)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#E85D2A] bg-[#E85D2A]/10 hover:bg-[#E85D2A]/15 rounded-md transition-colors whitespace-nowrap"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>دانلود .gd</span>
          </button>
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
        className="p-4 text-xs font-mono leading-relaxed text-[#E6EDF7] bg-[#181C26] overflow-x-auto max-h-72"
      >
        {code}
      </pre>
    </section>
  );
}

// ---------- INVENTORY EXPORT PANEL ----------
export function InventoryExportPanel({
  activeOwnerId,
  format,
  quality,
  onFormatChange,
  onQualityChange,
}: { activeOwnerId: string } & FormatProps) {
  const [ownerId, setOwnerId] = useState(activeOwnerId);
  const [iconSize, setIconSize] = useState<128 | 256>(128);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);

  const fmtOpts = useMemo(() => ({ format, quality }), [format, quality]);
  const ext = getFormatExt(format);
  const ownerPreset = CHARACTER_PRESETS.find((p) => p.id === ownerId) ?? CHARACTER_PRESETS[0];
  const weaponCount = getWeaponsForOwner(ownerPreset.id).length;
  const gearCount = getEquipmentForOwner(ownerPreset.id).length;
  const allOwners = useMemo(() => getAllOwnerIds(), []);
  const godotCode = useMemo(() => buildInventoryGodotScript(ownerPreset.name), [ownerPreset.name]);

  const runZip = async (key: string, owners: string[]) => {
    try {
      setBusy(key);
      await downloadInventoryZipBundle(
        owners,
        iconSize,
        (done, total, label) => {
          setProgress({ done, total, label });
        },
        fmtOpts
      );
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  const downloadDbJson = (owners: string[], name: string) => {
    const db = buildInventoryDatabaseJson(owners, iconSize, fmtOpts);
    downloadTextFile(JSON.stringify(db, null, 2), `${name}_inventory_db.json`);
  };

  return (
    <div className="space-y-5">
      <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#181C26]">خروجی اینونتوری (اسلحه‌ها و تجهیزات)</h2>
            <p className="text-xs text-[#5A6275] mt-0.5">
              شامل آیکون‌های شفاف {ext.toUpperCase()} هر اسلحه و لباس (با قاب کمیابی)، شیت اطلس، فایل آمار JSON و لودر گودوت
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F4F6F9] rounded-lg">
            {([128, 256] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setIconSize(sz)}
                className={`px-3 py-1.5 text-xs font-mono font-bold rounded-md transition-colors ${
                  iconSize === sz ? 'bg-white text-[#181C26] shadow-sm' : 'text-[#5A6275]'
                }`}
              >
                {sz}×{sz}px
              </button>
            ))}
          </div>
        </div>

        <GodotFormatPicker
          format={format}
          quality={quality}
          onFormatChange={onFormatChange}
          onQualityChange={onQualityChange}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CHARACTER_PRESETS.map((p) => {
            const active = p.id === ownerPreset.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setOwnerId(p.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-right transition-colors ${
                  active
                    ? 'border-[#E85D2A] bg-[#E85D2A]/[0.06] text-[#181C26]'
                    : 'border-[#DCE1EA] bg-[#F9FAFC] text-[#4A5264] hover:border-[#9CA6B8]'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                  style={{ backgroundColor: p.config.suitColor }}
                />
                <span className="text-xs font-bold truncate">{p.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <ProgressBanner progress={progress} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white border border-[#DDE2EA] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-extrabold text-[#181C26]">
              اینونتوری «{ownerPreset.name}»
            </h3>
            <p className="text-xs text-[#5A6275]">
              {weaponCount} اسلحه + {gearCount} قطعه تجهیزات در {iconSize}×{iconSize}px
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => runZip('single', [ownerPreset.id])}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] rounded-lg disabled:opacity-55"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>دانلود ZIP</span>
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => downloadInventoryAtlasSheetPng(ownerPreset.id, iconSize, fmtOpts)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#181C26] hover:bg-[#2B3142] rounded-lg disabled:opacity-55"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>شیت اطلس {ext.toUpperCase()}</span>
            </button>
            <button
              type="button"
              onClick={() => downloadDbJson([ownerPreset.id], ownerPreset.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-lg"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>آمار JSON</span>
            </button>
          </div>
        </section>

        <section className="bg-white border border-[#DDE2EA] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-extrabold text-[#181C26]">
              پکیج کامل اینونتوری همه کاراکترها
            </h3>
            <p className="text-xs text-[#5A6275]">
              {allOwners.length} کاراکتر · مجموعاً {allOwners.length * 20} اسلحه و {allOwners.length * 30} تجهیزات در یک ZIP مرتب
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => runZip('all', allOwners)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#181C26] hover:bg-[#2B3142] rounded-lg disabled:opacity-55"
            >
              <FolderArchive className="w-3.5 h-3.5 text-[#E85D2A]" />
              <span>دانلود ZIP همه کاراکترها</span>
            </button>
            <button
              type="button"
              onClick={() => downloadDbJson(allOwners, 'all_characters')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-lg"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>دیتابیس کل JSON</span>
            </button>
          </div>
        </section>
      </div>

      <CodeBox
        label="اسکریپت لودر اینونتوری برای Godot 4"
        filename="inventory_database.gd"
        code={godotCode}
      />
    </div>
  );
}

// ---------- ENEMY & BOSS EXPORT PANEL ----------
export function EntityExportPanel({
  isBoss,
  dirMode,
  onDirModeChange,
  format,
  quality,
  onFormatChange,
  onQualityChange,
}: {
  isBoss: boolean;
  dirMode: ExportDirectionMode;
  onDirModeChange: (mode: ExportDirectionMode) => void;
} & FormatProps) {
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [cellSize, setCellSize] = useState<number>(isBoss ? 192 : 128);
  const [selectedId, setSelectedId] = useState<string>(
    isBoss ? DRAGON_BOSSES_DATA[0].id : ENEMIES_DATA[0].id
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);

  const fmtOpts = useMemo(() => ({ format, quality }), [format, quality]);
  const ext = getFormatExt(format);

  const groupItems = useMemo(() => {
    if (isBoss) {
      return [
        { id: 'all', label: 'همه قبیله‌ها (۵۰)' },
        ...DRAGON_CLANS.map((c) => ({ id: c.id, label: c.labelFa })),
      ];
    }
    return [
      { id: 'all', label: 'همه دسته‌ها (۵۰)' },
      ...ENEMY_CATEGORIES.map((c) => ({ id: c.id, label: c.labelFa })),
    ];
  }, [isBoss]);

  const filteredList = useMemo(() => {
    if (isBoss) return getBossesByClan(groupFilter as DragonClan | 'all');
    return getEnemiesByCategory(groupFilter as EnemyCategory | 'all');
  }, [isBoss, groupFilter]);

  const selectedEntity = useMemo(() => {
    const found = filteredList.find((e) => e.id === selectedId);
    return found ?? filteredList[0];
  }, [filteredList, selectedId]);

  const tag = getDirTag(dirMode);
  const godotCode = useMemo(
    () => buildEntityGodotScript(selectedEntity, cellSize, dirMode, isBoss, fmtOpts),
    [selectedEntity, cellSize, dirMode, isBoss, fmtOpts]
  );

  const runSingleZip = async () => {
    try {
      setBusy('single');
      await downloadEntityZipBundle(selectedEntity, cellSize, dirMode, isBoss, fmtOpts);
    } finally {
      setBusy(null);
    }
  };

  const runSheet = async (animId: EntityAnimState) => {
    try {
      setBusy(`sheet_${animId}`);
      await downloadEntitySheetPng(selectedEntity, animId, cellSize, dirMode, isBoss, fmtOpts);
    } finally {
      setBusy(null);
    }
  };

  const runBatchZip = async (mode: 'group' | 'all') => {
    const list = mode === 'all' ? (isBoss ? DRAGON_BOSSES_DATA : ENEMIES_DATA) : filteredList;
    const bundleName =
      mode === 'all'
        ? isBoss
          ? 'all_50_dragon_bosses'
          : 'all_50_enemies'
        : `${isBoss ? 'bosses' : 'enemies'}_${groupFilter}`;
    try {
      setBusy(mode);
      await downloadEntityBatchZip(
        list,
        bundleName,
        cellSize,
        dirMode,
        isBoss,
        (done, total, label) => {
          setProgress({ done, total, label });
        },
        fmtOpts
      );
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  const handleDownloadTres = () => {
    const tres = buildEntitySpriteFramesTres(selectedEntity, cellSize, dirMode, isBoss, fmtOpts);
    downloadTextFile(tres, `${selectedEntity.id}_sprite_frames.tres`);
  };

  return (
    <div className="space-y-5">
      <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#181C26]">
              {isBoss ? 'خروجی باس‌های اژدها (۵۰ باس)' : 'خروجی دشمنان (۵۰ دشمن)'}
            </h2>
            <p className="text-xs text-[#5A6275] mt-0.5">
              ۵ انیمیشن ({ext.toUpperCase()}) به‌همراه فایل آماده SpriteFrames (.tres)، آمار JSON و اسکریپت گودوت ۴
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#F4F6F9] rounded-lg">
              {([16, 32, 8, 1] as ExportDirectionMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onDirModeChange(m)}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                    dirMode === m ? 'bg-[#E85D2A] text-white' : 'text-[#5A6275] hover:text-[#181C26]'
                  }`}
                >
                  {m === 1 ? '۳۶۰°' : `${m} جهت`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F4F6F9] rounded-lg">
              {(isBoss ? [128, 192, 256] : [96, 128, 192]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setCellSize(sz)}
                  className={`px-2.5 py-1.5 text-xs font-mono font-bold rounded-md transition-colors ${
                    cellSize === sz ? 'bg-white text-[#181C26] shadow-sm' : 'text-[#5A6275]'
                  }`}
                >
                  {sz}px
                </button>
              ))}
            </div>
          </div>
        </div>

        <GodotFormatPicker
          format={format}
          quality={quality}
          onFormatChange={onFormatChange}
          onQualityChange={onQualityChange}
        />

        <div className="flex flex-wrap gap-1.5">
          {groupItems.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setGroupFilter(g.id);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                groupFilter === g.id
                  ? 'border-[#181C26] bg-[#181C26] text-white'
                  : 'border-[#DDE2EA] bg-[#F9FAFC] text-[#4A5264] hover:border-[#9CA6B8]'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#3D4556]">
              انتخاب {isBoss ? 'باس اژدها' : 'دشمن'} برای خروجی تکی:
            </span>
            <select
              value={selectedEntity.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-[#F9FAFC] border border-[#DDE2EA] rounded-lg focus:outline-none focus:border-[#E85D2A]"
            >
              {filteredList.map((item) => (
                <option key={item.id} value={item.id}>
                  #{item.index} — {item.nameFa} (HP {item.maxHp} · DMG {item.damage})
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={runSingleZip}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] rounded-lg disabled:opacity-55"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>ZIP «{selectedEntity.nameFa}»</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTres}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#E85D2A] bg-[#E85D2A]/10 hover:bg-[#E85D2A]/15 rounded-lg"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>دانلود .tres</span>
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => runBatchZip('group')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#181C26] hover:bg-[#2B3142] rounded-lg disabled:opacity-55"
            >
              <Download className="w-3.5 h-3.5 text-[#E85D2A]" />
              <span>ZIP دسته ({filteredList.length})</span>
            </button>
            {groupFilter !== 'all' && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => runBatchZip('all')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-lg disabled:opacity-55"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                <span>ZIP همه ۵۰</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <ProgressBanner progress={progress} />

      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#181C26]">
            شیت‌های جداگانه «{selectedEntity.nameFa}» ({dirMode === 1 ? '۱ جهت ۳۶۰°' : `${dirMode} جهت`})
          </h3>
          <span className="text-xs font-mono text-[#5A6275]">{cellSize}×{cellSize}px</span>
        </div>
        <div className="divide-y divide-[#ECEFF4]">
          {ENTITY_ANIMATIONS.map((anim) => {
            const rows = dirMode;
            const w = anim.frameCount * cellSize;
            const h = rows * cellSize;
            return (
              <div
                key={anim.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F9FAFC]"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#181C26]">{anim.labelFa}</span>
                  <span className="text-xs font-mono text-[#5A6275]">{anim.id}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-mono tabular-nums text-[#5A6275]">
                    {anim.frameCount}×{rows} · {w}×{h}px
                  </span>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => runSheet(anim.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-md disabled:opacity-55"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{ext.toUpperCase()}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <CodeBox
        label={`اسکریپت Godot 4 برای ${selectedEntity.nameFa}`}
        filename={`godot_${selectedEntity.id}_${tag}.gd`}
        code={godotCode}
      />
    </div>
  );
}

function formatBytesLabel(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// ---------- ARENA MAPS EXPORT PANEL ----------
export function MapsExportPanel({
  activeMap,
  format,
  quality,
  onFormatChange,
  onQualityChange,
}: { activeMap?: ArenaMapDefinition } & FormatProps) {
  const [stageNum, setStageNum] = useState<number>(activeMap?.stage ?? 1);
  const [mapId, setMapId] = useState<string>(activeMap?.id ?? ARENA_MAPS_DATA[0].id);
  const [resId, setResId] = useState<MapExportResolution>('tiled_1024_9000x6000');
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [estimate, setEstimate] = useState<MapSavingsEstimate | null>(null);
  const [lastSummary, setLastSummary] = useState<TileExportSummary | null>(null);

  const fmtOpts = useMemo(() => ({ format, quality }), [format, quality]);
  const ext = getFormatExt(format);
  const stageMaps = useMemo(() => getStageMaps(stageNum), [stageNum]);
  const selectedMap = useMemo(
    () => stageMaps.find((m) => m.id === mapId) ?? stageMaps[0] ?? ARENA_MAPS_DATA[0],
    [stageMaps, mapId]
  );

  useEffect(() => {
    setEstimate(null);
    setLastSummary(null);
  }, [selectedMap.id, resId, format, quality]);

  const selectedResMeta = useMemo(
    () => MAP_EXPORT_RESOLUTIONS.find((r) => r.id === resId) ?? MAP_EXPORT_RESOLUTIONS[0],
    [resId]
  );

  const godotCode = useMemo(
    () => buildArenaMapGodotScript(selectedMap, resId, false, fmtOpts),
    [selectedMap, resId, fmtOpts]
  );

  const mapSamplePreview = useMemo(() => {
    const sample = buildArenaMapDataJson(selectedMap, resId, false, fmtOpts);
    return JSON.stringify(
      {
        meta: sample.meta,
        spawnCenter: sample.spawnCenter,
        islandsCount: sample.islands.length,
        bridgesCount: sample.bridges.length,
        shoreWallsCount: sample.boundaries.shoreWallCount,
        bridgeRailsCount: sample.boundaries.bridgeRailCount,
        lakesCount: sample.water.lakes.length,
        circleObstaclesCount: sample.collisions.circles.length,
        boxObstaclesCount: sample.collisions.boxes.length,
        sampleCircles: sample.collisions.circles.slice(0, 3),
      },
      null,
      2
    );
  }, [selectedMap, resId, fmtOpts]);

  const runAction = async (key: string, fn: () => Promise<void>) => {
    try {
      setBusy(key);
      await fn();
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-5">
      <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#181C26]">
              خروجی زمین‌های بازی (۱۵ استیج · ۲۲۵ نقشه)
            </h2>
            <p className="text-xs text-[#5A6275] mt-0.5 leading-relaxed">
              تایل‌های استاندارد GPU (1024×1024 و 512×512) با WebP بی‌افت، حذف خودکار تایل‌های تکراری و استریم چندنخی گودوت ۴ (ResourceLoader.load_threaded_request)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setResId('tiled_1024_9000x6000');
              onFormatChange('webp_lossless');
              onQualityChange(1.0);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap ${
              resId === 'tiled_1024_9000x6000' && format === 'webp_lossless'
                ? 'border-[#1F8A70]/40 bg-[#1F8A70]/10 text-[#1F8A70]'
                : 'border-[#DDE2EA] bg-[#F9FAFC] text-[#181C26] hover:border-[#E85D2A]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>پیشنهادی گودوت (1024 + WebP بی‌افت)</span>
          </button>
        </div>

        <GodotFormatPicker
          format={format}
          quality={quality}
          onFormatChange={onFormatChange}
          onQualityChange={onQualityChange}
        />

        {/* Resolution picker */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
          {MAP_EXPORT_RESOLUTIONS.map((r) => {
            const isRecommended = r.id === 'tiled_1024_9000x6000';
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setResId(r.id)}
                className={`p-2.5 rounded-lg border text-right transition-colors ${
                  resId === r.id
                    ? 'border-[#E85D2A] bg-[#E85D2A]/[0.06] ring-1 ring-[#E85D2A]/25'
                    : 'border-[#DCE1EA] bg-[#F9FAFC] hover:border-[#9CA6B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-mono font-extrabold text-[#181C26]">{r.label}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {isRecommended && (
                      <span className="text-[9px] font-bold text-[#E85D2A] bg-[#E85D2A]/10 px-1 py-0.5 rounded whitespace-nowrap">
                        پیشنهادی
                      </span>
                    )}
                    {r.isNative && (
                      <span className="text-[9px] font-bold text-[#1F8A70] bg-[#1F8A70]/10 px-1 py-0.5 rounded whitespace-nowrap">
                        ۱:۱
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-[11px] text-[#5A6275] mt-0.5">{r.desc}</div>
              </button>
            );
          })}
        </div>

        {/* Stage & Map selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#3D4556]">انتخاب استیج (۱ تا ۱۵):</span>
            <select
              value={stageNum}
              onChange={(e) => {
                const next = Number(e.target.value);
                setStageNum(next);
                const first = getStageMaps(next)[0];
                if (first) setMapId(first.id);
              }}
              className="w-full px-3 py-2 text-xs font-semibold bg-[#F9FAFC] border border-[#DDE2EA] rounded-lg focus:outline-none focus:border-[#E85D2A]"
            >
              {MAP_STAGES.map((s) => (
                <option key={s.stage} value={s.stage}>
                  استیج {s.stage}: {s.labelFa}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-[#3D4556]">انتخاب نقشه (۱ تا ۱۵):</span>
            <select
              value={selectedMap.id}
              onChange={(e) => setMapId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-[#F9FAFC] border border-[#DDE2EA] rounded-lg focus:outline-none focus:border-[#E85D2A]"
            >
              {stageMaps.map((m) => (
                <option key={m.id} value={m.id}>
                  #{m.stageMapIndex} — {m.nameFa} ({m.layoutFa})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              runAction('zip', async () => {
                const summary = await downloadArenaMapZipBundle(
                  selectedMap,
                  resId,
                  (done, total, label) => {
                    setProgress({ done, total, label });
                  },
                  fmtOpts
                );
                setLastSummary(summary);
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] rounded-lg disabled:opacity-55"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            <span>{busy === 'zip' ? 'در حال ساخت…' : `دانلود ZIP «${selectedMap.nameFa}»`}</span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              runAction('estimate', async () => {
                const res = await estimateMapTileSavings(selectedMap, resId, fmtOpts);
                setEstimate(res);
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181C26] bg-[#FFF7F3] border border-[#F5C5B2] hover:bg-[#FDECE4] rounded-lg disabled:opacity-55"
          >
            <Gauge className="w-3.5 h-3.5 text-[#E85D2A]" />
            <span>
              {busy === 'estimate' ? 'در حال سنجش…' : 'سنجش حجم واقعی (WebP در برابر PNG)'}
            </span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              runAction('png', () =>
                downloadArenaMapPng(
                  selectedMap,
                  resId,
                  (done, total, label) => {
                    setProgress({ done, total, label });
                  },
                  fmtOpts
                )
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#181C26] hover:bg-[#2B3142] rounded-lg disabled:opacity-55"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>
              {selectedResMeta.isTiled
                ? `دانلود تایل‌ها (${ext.toUpperCase()})`
                : `فقط ${ext.toUpperCase()}`}
            </span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() => downloadArenaMapDataJson(selectedMap, resId, fmtOpts)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-lg disabled:opacity-55"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>برخورد و داده JSON</span>
          </button>

          <button
            type="button"
            onClick={() => downloadTextFile(buildGodotWaterShader(), 'water_animated.gdshader')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1F8A70] bg-[#1F8A70]/10 hover:bg-[#1F8A70]/15 rounded-lg"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>شیدر آب .gdshader</span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              runAction('stage', () =>
                downloadStageMapsZipBundle(
                  stageNum,
                  resId,
                  (done, total, label) => {
                    setProgress({ done, total, label });
                  },
                  fmtOpts
                )
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#181C26] bg-[#EDF2F8] border border-[#C9D3E3] hover:bg-[#E1E8F2] rounded-lg disabled:opacity-55"
          >
            <Download className="w-3.5 h-3.5 text-[#E85D2A]" />
            <span>دانلود ZIP کل استیج {stageNum} (۱۵ نقشه)</span>
          </button>
        </div>

        {estimate && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-[#F4F6F9] border border-[#DCE1EA] text-xs">
            <div>
              <div className="text-[11px] text-[#5A6275]">تخمین حجم ({estimate.ext.toUpperCase()})</div>
              <div className="font-mono font-extrabold text-[#181C26] mt-0.5 tabular-nums">
                {formatBytesLabel(estimate.estimatedTotalBytes)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5A6275]">مبنای PNG</div>
              <div className="font-mono font-bold text-[#4A5264] mt-0.5 tabular-nums">
                {formatBytesLabel(estimate.estimatedPngBytes)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5A6275]">صرفه‌جویی</div>
              <div className="font-mono font-extrabold text-[#1F8A70] mt-0.5 tabular-nums">
                {estimate.savingsPct}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5A6275]">ساختار تایل (نمونه‌برداری {estimate.sampleCount})</div>
              <div className="font-mono font-bold text-[#181C26] mt-0.5 tabular-nums">
                {estimate.totalTiles} × {estimate.tileSize}px
              </div>
            </div>
          </div>
        )}

        {lastSummary && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#EDF8F5] border border-[#B5E2D6] text-xs text-[#135D4B]">
            <div className="flex items-center gap-2 font-bold">
              <Check className="w-4 h-4 shrink-0 text-[#1F8A70]" />
              <span>
                {lastSummary.usedTiled
                  ? `${lastSummary.uniqueFiles} فایل یکتا از ${lastSummary.totalTiles} تایل ${lastSummary.tileSize}px ذخیره شد`
                  : `تصویر کامل (${lastSummary.ext.toUpperCase()}) در بسته ZIP ذخیره شد`}
              </span>
              {lastSummary.dedupedCount > 0 && (
                <span className="font-semibold text-[#1F8A70]">
                  ({lastSummary.dedupedCount} تایل تکراری بدون افت کیفیت ادغام شد)
                </span>
              )}
            </div>
            <span className="font-mono font-extrabold tabular-nums">
              {formatBytesLabel(lastSummary.zipBytes)}
            </span>
          </div>
        )}
      </section>

      <ProgressBanner progress={progress} />

      <CodeBox
        label={`اسکریپت لودر خودکار نقشه و برخوردها برای Godot 4 (${selectedMap.nameFa})`}
        filename={`godot_${selectedMap.id}.gd`}
        code={godotCode}
      />

      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4]">
          <h3 className="text-xs font-bold text-[#181C26]">
            نمونه ساختار مختصات و برخوردها ({selectedMap.nameFa})
          </h3>
        </div>
        <pre
          dir="ltr"
          className="p-4 text-xs font-mono leading-relaxed text-[#D8DEE9] bg-[#1E2430] overflow-x-auto max-h-56"
        >
          {mapSamplePreview}
        </pre>
      </section>
    </div>
  );
}

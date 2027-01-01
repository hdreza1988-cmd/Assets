import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Crown,
  Download,
  Layers,
  Lock,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { ARENA_MAPS_DATA, MAP_STAGES } from '../data/arenaMaps';
import { ArenaMapDefinition } from '../types/map';
import {
  getStageArt,
  renderCroppedStageArtCanvas,
} from '../data/stageArtAssets';
import {
  ExportImageFormat,
  canvasToEncodedBlob,
  getFormatExt,
} from '../engine/exportFormat';
import {
  DEFAULT_STAGE_SELECTION,
  DEFAULT_STAGE_THEME,
  FIXED_STAGE_OUTLINE_SCALE,
  STAGE_COLOR_PALETTES,
  StageAssetKind,
  StageDisplaySelection,
  StageExportFilter,
  StageLayoutMode,
  StageNodeState,
  StageNodeStyleId,
  StagePathStyle,
  StageThemeConfig,
  buildGodotStageMapScript,
  buildGodotStageNeonShader,
  downloadSingleStageTexture,
  downloadStageUiZipBundle,
} from '../engine/stageDisplayRenderer';
import { GodotFormatPicker } from './GodotFormatPicker';
import {
  ILLUSTRATED_STAGE_FRAMES,
  IllustratedStageFrameId,
  StagePortalCard,
} from './StagePortalCard';
import { StageLevelsPanel } from './StageLevelsPanel';
import { useSwipeGesture } from '../hooks/useSwipeGesture';

const STAGE_UI_STORAGE_KEY = 'topdown_stage_display_v3';

type PreviewBg = 'dark' | 'grass' | 'checker' | 'light';
type StageExportScope = 'current' | 'custom' | 'all';

const BG_CLASSES: Record<PreviewBg, string> = {
  grass: 'bg-[radial-gradient(circle_at_28%_22%,#3E9170_0%,#215950_52%,#14353C_100%)]',
  dark: 'bg-[radial-gradient(circle_at_50%_18%,#2C2152_0%,#151228_58%,#0A0815_100%)]',
  checker:
    'bg-[linear-gradient(45deg,#E5E9F0_25%,transparent_25%),linear-gradient(-45deg,#E5E9F0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#E5E9F0_75%),linear-gradient(-45deg,transparent_75%,#E5E9F0_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0] bg-white',
  light: 'bg-[#EEF2F7]',
};

const ASSET_DOWNLOAD_LIST: { kind: StageAssetKind; label: string }[] = [
  { kind: 'stage_unlocked', label: 'قاب باز' },
  { kind: 'stage_current', label: 'قاب فعال' },
  { kind: 'stage_current_ring_anim', label: 'حلقه چرخان فعال' },
  { kind: 'stage_completed', label: 'قاب تکمیل‌شده' },
  { kind: 'stage_locked', label: 'قاب قفل‌شده' },
  { kind: 'stage_boss', label: 'قاب باس' },
  { kind: 'star_filled', label: 'ستاره پر' },
  { kind: 'star_empty', label: 'ستاره خالی' },
  { kind: 'lock_icon', label: 'آیکون قفل' },
  { kind: 'path_dot_active', label: 'نقطه مسیر فعال' },
  { kind: 'path_dot_locked', label: 'نقطه مسیر قفل' },
];

const LAYOUT_OPTIONS: { id: StageLayoutMode; label: string }[] = [
  { id: 'slider_3d', label: 'اسلایدر سه‌بعدی' },
  { id: 'winding_path', label: 'مارپیچ' },
  { id: 'grid_cards', label: 'شبکه‌ای' },
  { id: 'horizontal_carousel', label: 'افقی' },
];

const PATH_STYLE_OPTIONS: { id: StagePathStyle; label: string }[] = [
  { id: 'neon_dots', label: 'نقطه‌چین نئونی' },
  { id: 'energy_beam', label: 'خط انرژی' },
  { id: 'stone_bridge', label: 'سنگفرش' },
];

const FRAME_TO_NODE_STYLE: Record<IllustratedStageFrameId, StageNodeStyleId> = {
  orb_portal: 'cyber_glass_orb',
  poster_card: 'slate_card',
  royal_shield: 'crystal_shield',
  hex_portal: 'hex_citadel',
  diamond_relic: 'portal_rune',
  floating_medallion: 'floating_island',
};

const VALID_FRAME_STYLES = new Set<IllustratedStageFrameId>(
  ILLUSTRATED_STAGE_FRAMES.map((f) => f.id)
);
const VALID_LAYOUTS = new Set<StageLayoutMode>(LAYOUT_OPTIONS.map((o) => o.id));
const VALID_PATH_STYLES = new Set<StagePathStyle>(PATH_STYLE_OPTIONS.map((o) => o.id));

interface SavedStageState {
  frameStyle: IllustratedStageFrameId;
  selection: StageDisplaySelection;
}

function loadSavedState(): SavedStageState {
  try {
    const raw = localStorage.getItem(STAGE_UI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedStageState>;
      if (parsed.selection?.theme) {
        const frameStyle =
          parsed.frameStyle && VALID_FRAME_STYLES.has(parsed.frameStyle)
            ? parsed.frameStyle
            : 'orb_portal';
        const layoutMode =
          parsed.selection.layoutMode && VALID_LAYOUTS.has(parsed.selection.layoutMode)
            ? parsed.selection.layoutMode
            : DEFAULT_STAGE_SELECTION.layoutMode;
        const pathStyle =
          parsed.selection.pathStyle && VALID_PATH_STYLES.has(parsed.selection.pathStyle)
            ? parsed.selection.pathStyle
            : DEFAULT_STAGE_SELECTION.pathStyle;
        const rawCount = Number(parsed.selection.stageCount);
        const stageCount = Number.isFinite(rawCount)
          ? Math.min(15, Math.max(5, Math.round(rawCount)))
          : DEFAULT_STAGE_SELECTION.stageCount;
        return {
          frameStyle,
          selection: {
            ...DEFAULT_STAGE_SELECTION,
            ...parsed.selection,
            layoutMode,
            pathStyle,
            stageCount,
            theme: {
              ...DEFAULT_STAGE_THEME,
              ...parsed.selection.theme,
              outlineScale: FIXED_STAGE_OUTLINE_SCALE,
            },
          },
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    frameStyle: 'orb_portal',
    selection: {
      ...DEFAULT_STAGE_SELECTION,
      theme: { ...DEFAULT_STAGE_THEME },
    },
  };
}

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export interface StageDisplayStudioViewProps {
  onSelectMapForArena?: (map: ArenaMapDefinition) => void;
}

export function StageDisplayStudioView({ onSelectMapForArena }: StageDisplayStudioViewProps = {}) {
  const initial = useMemo(loadSavedState, []);
  const [frameStyle, setFrameStyle] = useState<IllustratedStageFrameId>(initial.frameStyle);
  const [selection, setSelection] = useState<StageDisplaySelection>(initial.selection);
  const [previewBg, setPreviewBg] = useState<PreviewBg>('dark');
  const [animEnabled, setAnimEnabled] = useState(true);
  const [autoSlide, setAutoSlide] = useState(false);

  // Interactive preview progress state
  const [unlockedStage, setUnlockedStage] = useState(8);
  const [currentStage, setCurrentStage] = useState(6);
  const [stageStars, setStageStars] = useState<Record<number, number>>({
    1: 3,
    2: 3,
    3: 2,
    4: 3,
    5: 3,
  });
  const [selectedStageNum, setSelectedStageNum] = useState(6);

  // Export state & selective scope
  const [exportSize, setExportSize] = useState<256 | 512>(512);
  const [exportFormat, setExportFormat] = useState<ExportImageFormat>('webp');
  const [exportQuality, setExportQuality] = useState(0.92);
  const [exportScope, setExportScope] = useState<StageExportScope>('current');
  const [customExportStages, setCustomExportStages] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [selectedExportTextures, setSelectedExportTextures] = useState<StageAssetKind[]>(() =>
    ASSET_DOWNLOAD_LIST.map((item) => item.kind)
  );
  const [includeStageArt, setIncludeStageArt] = useState(true);
  const [includeAnimSheet, setIncludeAnimSheet] = useState(true);
  const [includeDataJson, setIncludeDataJson] = useState(true);
  const [includeGodotCode, setIncludeGodotCode] = useState(true);
  const [showTexturePicker, setShowTexturePicker] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [exportingSingle, setExportingSingle] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<{
    totalFiles: number;
    totalBytes: number;
    ext: string;
  } | null>(null);

  // Main section tab (keeps Showcase + Levels fitting in a single viewport without page scroll)
  const [activeSection, setActiveSection] = useState<'showcase' | 'frames' | 'code'>('showcase');

  // Script / Shader preview state
  const [codeTab, setCodeTab] = useState<'gd' | 'shader'>('gd');
  const [copiedCode, setCopiedCode] = useState(false);

  const { layoutMode, pathStyle, stageCount, theme } = selection;

  useEffect(() => {
    try {
      localStorage.setItem(STAGE_UI_STORAGE_KEY, JSON.stringify({ frameStyle, selection }));
    } catch {
      // ignore storage errors
    }
  }, [frameStyle, selection]);

  useEffect(() => {
    if (!autoSlide || layoutMode !== 'slider_3d') return;
    const timer = window.setInterval(() => {
      setSelectedStageNum((curr) => (curr >= stageCount ? 1 : curr + 1));
    }, 3200);
    return () => window.clearInterval(timer);
  }, [autoSlide, layoutMode, stageCount]);

  const handleSlideStep = useCallback(
    (delta: number) => {
      setSelectedStageNum((curr) => {
        const next = curr + delta;
        if (next < 1) return stageCount;
        if (next > stageCount) return 1;
        return next;
      });
    },
    [stageCount]
  );

  const stageSwipe = useSwipeGesture({
    onSwipeLeft: useCallback(() => handleSlideStep(1), [handleSlideStep]),
    onSwipeRight: useCallback(() => handleSlideStep(-1), [handleSlideStep]),
  });

  const updateTheme = <K extends keyof StageThemeConfig>(key: K, value: StageThemeConfig[K]) => {
    setSelection((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        [key]: value,
        outlineScale: FIXED_STAGE_OUTLINE_SCALE,
      },
    }));
  };

  const applyPalette = (palette: (typeof STAGE_COLOR_PALETTES)[number]) => {
    setSelection((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        currentAccent: palette.currentAccent,
        unlockedAccent: palette.unlockedAccent,
        completedAccent: palette.completedAccent,
        bossAccent: palette.bossAccent,
        lockedAccent: palette.lockedAccent,
        baseColor: palette.baseColor,
        starColor: palette.starColor,
        outlineScale: FIXED_STAGE_OUTLINE_SCALE,
      },
    }));
  };

  const applyFrameStyle = (nextFrame: IllustratedStageFrameId) => {
    setFrameStyle(nextFrame);
    setSelection((prev) => ({
      ...prev,
      nodeStyle: FRAME_TO_NODE_STYLE[nextFrame] ?? prev.nodeStyle,
    }));
  };

  const handleReset = () => {
    setFrameStyle('orb_portal');
    setSelection({
      ...DEFAULT_STAGE_SELECTION,
      theme: { ...DEFAULT_STAGE_THEME },
    });
    setUnlockedStage(8);
    setCurrentStage(6);
    setStageStars({ 1: 3, 2: 3, 3: 2, 4: 3, 5: 3 });
    setSelectedStageNum(6);
    setExportError(null);
  };

  const getStageState = (num: number): StageNodeState => {
    if (num === currentStage && num <= unlockedStage) return 'current';
    if (num > unlockedStage) return 'locked';
    if ((stageStars[num] ?? 0) > 0) return 'completed';
    return 'unlocked';
  };

  const visibleStages = useMemo(() => MAP_STAGES.slice(0, stageCount), [stageCount]);
  const activeStageMeta =
    MAP_STAGES.find((m) => m.stage === selectedStageNum) ?? MAP_STAGES[0];
  const selectedStageMaps = useMemo(
    () => ARENA_MAPS_DATA.filter((m) => m.stage === selectedStageNum),
    [selectedStageNum]
  );
  const activeStageArt = getStageArt(selectedStageNum);
  const activeStageState = getStageState(selectedStageNum);
  const activeStageStars = stageStars[selectedStageNum] ?? 0;

  const isPoster = frameStyle === 'poster_card';

  const windingCoords = useMemo(() => {
    const colWidth = isPoster ? 136 : 128;
    const padX = 90;
    return visibleStages.map((_, i) => ({
      x: padX + i * colWidth,
      y: 132 + Math.sin(i * 0.92) * 44,
    }));
  }, [visibleStages, isPoster]);

  const windingTotalWidth = useMemo(
    () => Math.max(820, visibleStages.length * (isPoster ? 136 : 128) + 84),
    [visibleStages, isPoster]
  );

  const scriptText = useMemo(
    () => buildGodotStageMapScript(selection, getFormatExt(exportFormat), exportSize),
    [selection, exportFormat, exportSize]
  );

  const shaderText = useMemo(() => buildGodotStageNeonShader(selection), [selection]);

  const effectiveExportStages = useMemo(() => {
    if (exportScope === 'current') return [selectedStageNum];
    if (exportScope === 'all') return visibleStages.map((s) => s.stage);
    const filtered = customExportStages.filter((n) => n >= 1 && n <= stageCount);
    return filtered.length > 0 ? filtered : [selectedStageNum];
  }, [exportScope, selectedStageNum, visibleStages, customExportStages, stageCount]);

  const hasAnyExportItem =
    selectedExportTextures.length > 0 ||
    includeStageArt ||
    includeAnimSheet ||
    includeDataJson ||
    includeGodotCode;

  const toggleCustomStage = (num: number) => {
    setCustomExportStages((prev) => {
      if (prev.includes(num)) {
        return prev.length <= 1 ? prev : prev.filter((n) => n !== num);
      }
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const toggleExportTexture = (kind: StageAssetKind) => {
    setSelectedExportTextures((prev) =>
      prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind]
    );
  };

  const handleExportZip = async () => {
    if (!hasAnyExportItem) return;
    setExportError(null);
    try {
      setExportingZip(true);
      const filter: StageExportFilter = {
        selectedStages: effectiveExportStages,
        textureKinds: selectedExportTextures,
        includeAnimSheet,
        includeStageArt,
        includeDataJson,
        includeGdScript: includeGodotCode,
        includeShader: includeGodotCode,
        includeReadme: includeGodotCode,
        frameStyle,
      };
      const summary = await downloadStageUiZipBundle(
        selection,
        exportSize,
        exportFormat,
        exportQuality,
        filter
      );
      setLastSummary(summary);
    } catch (err) {
      setExportError(
        err instanceof Error && err.message
          ? `خطا در ساخت فایل ZIP: ${err.message}`
          : 'خطا در ساخت فایل ZIP خروجی گودوت.'
      );
    } finally {
      setExportingZip(false);
    }
  };

  const handleExportSingle = async (kind: StageAssetKind) => {
    setExportError(null);
    try {
      setExportingSingle(kind);
      await downloadSingleStageTexture(kind, selection, exportSize, exportFormat, exportQuality);
    } catch (err) {
      setExportError(
        err instanceof Error && err.message ? err.message : 'خطا در دانلود تکسچر انتخابی.'
      );
    } finally {
      setExportingSingle(null);
    }
  };

  const handleExportArt = async (key: string, url: string) => {
    setExportError(null);
    try {
      setExportingSingle(`art_${key}`);
      const canvas = await renderCroppedStageArtCanvas(
        url,
        Math.max(512, exportSize),
        frameStyle === 'orb_portal'
      );
      const { blob, ext } = await canvasToEncodedBlob(canvas, exportFormat, exportQuality);
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `stage_${key}_${Math.max(512, exportSize)}px.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
    } catch (err) {
      setExportError(
        err instanceof Error && err.message ? err.message : 'خطا در دانلود تصویر استیج.'
      );
    } finally {
      setExportingSingle(null);
    }
  };

  const handleCopyCode = async () => {
    const text = codeTab === 'gd' ? scriptText : shaderText;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const setStageStatusDemo = (num: number, state: StageNodeState) => {
    if (state === 'locked') {
      setUnlockedStage((u) => Math.min(u, Math.max(1, num - 1)));
      if (currentStage >= num) setCurrentStage(Math.max(1, num - 1));
      setStageStars((prev) => {
        const next = { ...prev };
        delete next[num];
        return next;
      });
    } else if (state === 'unlocked') {
      setUnlockedStage((u) => Math.max(u, num));
      if (currentStage === num) setCurrentStage(Math.min(stageCount, num + 1));
      setStageStars((prev) => {
        const next = { ...prev };
        delete next[num];
        return next;
      });
    } else if (state === 'current') {
      setUnlockedStage((u) => Math.max(u, num));
      setCurrentStage(num);
    } else if (state === 'completed') {
      setUnlockedStage((u) => Math.max(u, num));
      setStageStars((prev) => ({ ...prev, [num]: Math.max(1, prev[num] ?? 3) }));
    }
  };

  return (
    <div
      className={`flex-1 flex flex-col lg:flex-row min-h-0 lg:min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] ${
        animEnabled ? '' : 'stage-anim-paused'
      }`}
    >
      {/* Right Control Sidebar (RTL) */}
      <aside className="order-2 lg:order-1 w-full lg:w-[320px] xl:w-[340px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#DDE2EA] p-4 lg:p-5 overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#EDF0F5]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#FFF1EC] text-[#E85D2A] flex items-center justify-center shrink-0">
              <MapIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-[#181C26]">استودیو نمایش استیج‌ها</h1>
              <p className="text-[11px] text-[#5A6275]">
                ۶ تصویر جزیره فانتزی · ۶ مدل قاب · خروجی گودوت ۴
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleReset}
            title="بازنشانی تنظیمات"
            className="p-2 rounded-lg text-[#5A6275] hover:bg-[#F4F6F9] hover:text-[#181C26] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Layout Mode */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#3D4556]">چیدمان نمایش مراحل</h2>
            <span className="text-[11px] text-[#5A6275]">{stageCount} استیج</span>
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#EDF0F5] rounded-lg">
            {LAYOUT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelection((prev) => ({ ...prev, layoutMode: opt.id }))}
                className={`px-2 py-1.5 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                  layoutMode === opt.id
                    ? 'bg-white text-[#E85D2A] shadow-sm'
                    : 'text-[#5A6275] hover:text-[#181C26]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between gap-2 text-xs text-[#3D4556] pt-1">
            <span>تعداد استیج در پیش‌نمایش</span>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={5}
                max={15}
                step={1}
                value={stageCount}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setSelection((prev) => ({ ...prev, stageCount: next }));
                  if (selectedStageNum > next) setSelectedStageNum(next);
                }}
                className="w-24 accent-[#E85D2A]"
              />
              <span className="font-mono font-bold w-6 text-left tabular-nums">{stageCount}</span>
            </div>
          </label>
        </div>

        {/* Path Style */}
        <div className="space-y-2 pt-3 border-t border-[#EDF0F5]">
          <h2 className="text-xs font-bold text-[#3D4556]">مدل خط مسیر بین مراحل</h2>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#EDF0F5] rounded-lg">
            {PATH_STYLE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelection((prev) => ({ ...prev, pathStyle: opt.id }))}
                className={`px-1.5 py-1.5 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                  pathStyle === opt.id
                    ? 'bg-white text-[#1F8A70] shadow-sm'
                    : 'text-[#5A6275] hover:text-[#181C26]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Color Palettes */}
        <div className="space-y-2.5 pt-3 border-t border-[#EDF0F5]">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#3D4556]">تم رنگی قاب و نورپردازی</h2>
            <span className="text-[11px] font-mono text-[#5A6275]">حاشیه: 0.5x ثابت</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {STAGE_COLOR_PALETTES.map((pal) => (
              <button
                key={pal.id}
                type="button"
                onClick={() => applyPalette(pal)}
                className="flex items-center gap-2 px-2.5 py-2 text-[11px] font-bold text-[#2D3648] bg-[#F4F6F9] hover:bg-[#E9EDF4] border border-[#DDE2EA] rounded-lg transition-colors"
              >
                <span className="flex items-center -space-x-1 shrink-0">
                  <span
                    className="w-3 h-3 rounded-full border border-white"
                    style={{ backgroundColor: pal.currentAccent }}
                  />
                  <span
                    className="w-3 h-3 rounded-full border border-white"
                    style={{ backgroundColor: pal.completedAccent }}
                  />
                  <span
                    className="w-3 h-3 rounded-full border border-white"
                    style={{ backgroundColor: pal.bossAccent }}
                  />
                </span>
                <span className="truncate">{pal.labelFa}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Display Toggles */}
        <div className="space-y-2 pt-3 border-t border-[#EDF0F5]">
          <h2 className="text-xs font-bold text-[#3D4556]">جزئیات ظاهری</h2>
          {(
            [
              ['showStars', 'نمایش ستاره‌های امتیاز (۱ تا ۳)'],
              ['showNumber', 'نمایش شماره مرحله'],
              ['showBossBadge', 'تاج ویژه مراحل باس (۵، ۱۰، ۱۵)'],
              ['showPath', 'نمایش خط مسیر بین مراحل'],
            ] as [keyof StageThemeConfig, string][]
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between text-xs font-medium text-[#3D4556] cursor-pointer"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(theme[key])}
                onChange={(e) => updateTheme(key, e.target.checked)}
                className="w-4 h-4 accent-[#E85D2A] rounded"
              />
            </label>
          ))}
        </div>

        {/* Selective Export Options */}
        <div className="space-y-3 pt-3 border-t border-[#EDF0F5]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-[#3D4556]">خروجی انتخابی گودوت ۴</h2>
            <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#FFF1EC] text-[#E85D2A]">
              {effectiveExportStages.length} استیج انتخاب‌شده
            </span>
          </div>

          {/* Export Scope */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#EDF0F5] rounded-lg">
            {(
              [
                { id: 'current', label: `استیج ${selectedStageNum}` },
                { id: 'custom', label: 'انتخابی' },
                { id: 'all', label: `همه (${stageCount})` },
              ] as { id: StageExportScope; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setExportScope(opt.id)}
                className={`px-1.5 py-1.5 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                  exportScope === opt.id
                    ? 'bg-white text-[#E85D2A] shadow-sm'
                    : 'text-[#5A6275] hover:text-[#181C26]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {exportScope === 'custom' && (
            <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-2">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-[#475569]">
                <span>انتخاب استیج‌های داخل ZIP:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomExportStages(visibleStages.map((s) => s.stage))}
                    className="text-[#E85D2A] hover:underline"
                  >
                    همه
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomExportStages([selectedStageNum])}
                    className="text-[#1F8A70] hover:underline"
                  >
                    فقط همین
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {visibleStages.map((meta) => {
                  const selected = customExportStages.includes(meta.stage);
                  const isBoss = meta.stage % 5 === 0;
                  return (
                    <button
                      key={meta.id}
                      type="button"
                      onClick={() => toggleCustomStage(meta.stage)}
                      className={`py-1 rounded text-[11px] font-bold border transition-colors ${
                        selected
                          ? isBoss
                            ? 'bg-[#FFF7ED] border-[#F59E0B] text-[#B45309]'
                            : 'bg-[#FFF1EC] border-[#E85D2A] text-[#E85D2A]'
                          : 'bg-white border-[#DDE2EA] text-[#64748B] hover:border-[#94A3B8]'
                      }`}
                    >
                      {meta.stage}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Included Bundle Components */}
          <div className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-1.5">
            <p className="text-[11px] font-bold text-[#3D4556] mb-1">محتویات پکیج خروجی:</p>
            <label className="flex items-center justify-between text-[11px] text-[#334155] cursor-pointer">
              <span>تصویر هنری استیج‌های انتخابی</span>
              <input
                type="checkbox"
                checked={includeStageArt}
                onChange={(e) => setIncludeStageArt(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#E85D2A]"
              />
            </label>
            <label className="flex items-center justify-between text-[11px] text-[#334155] cursor-pointer">
              <span>شیت انیمیشن ۸ فریم</span>
              <input
                type="checkbox"
                checked={includeAnimSheet}
                onChange={(e) => setIncludeAnimSheet(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#E85D2A]"
              />
            </label>
            <label className="flex items-center justify-between text-[11px] text-[#334155] cursor-pointer">
              <span>فایل داده مراحل (stages_data.json)</span>
              <input
                type="checkbox"
                checked={includeDataJson}
                onChange={(e) => setIncludeDataJson(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#E85D2A]"
              />
            </label>
            <label className="flex items-center justify-between text-[11px] text-[#334155] cursor-pointer">
              <span>اسکریپت و شیدر گودوت ۴ (.gd / .gdshader)</span>
              <input
                type="checkbox"
                checked={includeGodotCode}
                onChange={(e) => setIncludeGodotCode(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#E85D2A]"
              />
            </label>

            <div className="pt-1 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setShowTexturePicker((v) => !v)}
                className="w-full flex items-center justify-between text-[11px] font-bold text-[#3D4556] hover:text-[#E85D2A]"
              >
                <span>
                  تکسچرهای قاب و آیکون ({selectedExportTextures.length}/{ASSET_DOWNLOAD_LIST.length})
                </span>
                <span className="text-[10px] text-[#64748B]">
                  {showTexturePicker ? 'بستن' : 'انتخاب / دانلود تکی'}
                </span>
              </button>

              {showTexturePicker && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-[#64748B]">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedExportTextures(ASSET_DOWNLOAD_LIST.map((item) => item.kind))
                      }
                      className="text-[#E85D2A] font-bold hover:underline"
                    >
                      انتخاب همه
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedExportTextures([])}
                      className="hover:underline"
                    >
                      حذف همه
                    </button>
                  </div>
                  <div className="space-y-1 max-h-44 overflow-y-auto pl-0.5">
                    {ASSET_DOWNLOAD_LIST.map((item) => {
                      const checked = selectedExportTextures.includes(item.kind);
                      return (
                        <div
                          key={item.kind}
                          className="flex items-center justify-between gap-1.5 px-2 py-1 bg-white border border-[#DDE2EA] rounded-md text-[10.5px]"
                        >
                          <label className="flex items-center gap-1.5 cursor-pointer truncate">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleExportTexture(item.kind)}
                              className="w-3.5 h-3.5 accent-[#E85D2A]"
                            />
                            <span className="truncate font-semibold text-[#2D3648]">{item.label}</span>
                          </label>
                          <button
                            type="button"
                            title={`دانلود تکی ${item.label}`}
                            onClick={() => handleExportSingle(item.kind)}
                            disabled={exportingSingle === item.kind}
                            className="p-1 rounded text-[#5A6275] hover:bg-[#EDF0F5] hover:text-[#E85D2A] disabled:opacity-50"
                          >
                            <Download className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#4A5264]">اندازه تکسچر:</span>
            <div className="flex items-center gap-1 p-1 bg-[#EDF0F5] rounded-lg">
              {([256, 512] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setExportSize(sz)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors ${
                    exportSize === sz
                      ? 'bg-white text-[#E85D2A] shadow-sm'
                      : 'text-[#5A6275] hover:text-[#181C26]'
                  }`}
                >
                  {sz}px
                </button>
              ))}
            </div>
          </div>

          <GodotFormatPicker
            format={exportFormat}
            quality={exportQuality}
            onFormatChange={setExportFormat}
            onQualityChange={setExportQuality}
          />

          <button
            type="button"
            onClick={handleExportZip}
            disabled={exportingZip || !hasAnyExportItem}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] active:scale-[0.99] rounded-lg transition-all disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>
              {exportingZip
                ? 'در حال ساخت خروجی انتخابی…'
                : exportScope === 'current'
                  ? `دانلود خروجی استیج ${selectedStageNum} (ZIP)`
                  : `دانلود خروجی انتخابی (${effectiveExportStages.length} استیج)`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleExportArt(activeStageArt.key, activeStageArt.url)}
            disabled={exportingSingle === `art_${activeStageArt.key}`}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#2D3648] bg-[#F4F6F9] hover:bg-[#E9EDF4] border border-[#DDE2EA] rounded-lg transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#E85D2A]" />
            <span>دانلود تکی تصویر «{activeStageArt.labelFa}»</span>
          </button>

          {exportError && (
            <div className="p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-[11px] text-[#B91C1C] flex items-center justify-between gap-2">
              <span>{exportError}</span>
              <button
                type="button"
                onClick={() => setExportError(null)}
                className="font-bold hover:underline shrink-0"
              >
                بستن
              </button>
            </div>
          )}

          {lastSummary && (
            <div className="p-2.5 bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg text-[11px] text-[#065F46] font-medium">
              خروجی آماده شد: {lastSummary.totalFiles} فایل ({lastSummary.ext.toUpperCase()}) · حجم کل{' '}
              {(lastSummary.totalBytes / 1024).toFixed(1)} کیلوبایت
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <section className="order-1 lg:order-2 flex-1 min-w-0 min-h-0 p-3 lg:p-3.5 flex flex-col gap-2.5 overflow-y-auto bg-[#F4F6F9]">
        {/* Top Compact Section Switcher & Preview Controls */}
        <div className="shrink-0 bg-white border border-[#DDE2EA] rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-1 p-0.5 bg-[#EDF0F5] rounded-lg">
            {(
              [
                { id: 'showcase', label: 'استیج‌ها و مراحل', icon: Sparkles },
                {
                  id: 'frames',
                  label: `قالب‌های قاب (${ILLUSTRATED_STAGE_FRAMES.length})`,
                  icon: Layers,
                },
                { id: 'code', label: 'کد گودوت ۴', icon: Code2 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold rounded-md transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-[#E85D2A] shadow-xs'
                      : 'text-[#5A6275] hover:text-[#181C26]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAnimEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-colors ${
                animEnabled
                  ? 'bg-[#E6F6F2] text-[#1F8A70] border-[#A7F3D0]'
                  : 'bg-[#F0F2F6] text-[#5A6275] border-[#DDE2EA]'
              }`}
            >
              {animEnabled ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{animEnabled ? 'انیمیشن زنده' : 'متوقف'}</span>
            </button>
            {activeSection === 'showcase' && layoutMode === 'slider_3d' && (
              <button
                type="button"
                onClick={() => setAutoSlide((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-colors ${
                  autoSlide
                    ? 'bg-[#FFF1EC] text-[#E85D2A] border-[#F8C4B0]'
                    : 'bg-[#F0F2F6] text-[#5A6275] border-[#DDE2EA]'
                }`}
              >
                {autoSlide ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>اسلاید خودکار</span>
              </button>
            )}
            <div className="flex items-center gap-0.5 p-0.5 bg-[#F0F2F6] rounded-lg">
              {(
                [
                  { id: 'dark', label: 'تیره' },
                  { id: 'grass', label: 'چمن' },
                  { id: 'checker', label: 'شطرنجی' },
                  { id: 'light', label: 'روشن' },
                ] as { id: PreviewBg; label: string }[]
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setPreviewBg(b.id)}
                  className={`px-2 py-1 text-[10.5px] font-bold rounded-md transition-colors ${
                    previewBg === b.id
                      ? 'bg-white text-[#181C26] shadow-xs'
                      : 'text-[#5A6275] hover:text-[#181C26]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 1: Unified Compact Stage Showcase + Inner Levels Slider (Fits in 1 screen, zero scroll) */}
        {activeSection === 'showcase' && (
          <div className="flex-1 min-h-0 flex flex-col gap-2.5">
            {/* Unified Cyberpunk Stage Showcase Card */}
            <div
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') handleSlideStep(1);
                else if (e.key === 'ArrowRight') handleSlideStep(-1);
              }}
              className={`relative flex-1 min-h-[250px] flex flex-col rounded-2xl border border-[#243049] overflow-hidden shadow-xs transition-colors focus:outline-none ${BG_CLASSES[previewBg]}`}
            >
              {/* Soft Cross-fading Stage Island Art Backdrop */}
              <img
                key={`hero-bg-${selectedStageNum}`}
                src={activeStageArt.url}
                alt={activeStageMeta.labelFa}
                className={`stage-view-enter pointer-events-none absolute inset-0 w-full h-full object-cover scale-[1.12] transition-all duration-700 ${
                  activeStageState === 'locked'
                    ? 'grayscale opacity-15 blur-[2px]'
                    : previewBg === 'light' || previewBg === 'checker'
                      ? 'opacity-15'
                      : 'opacity-28'
                }`}
              />
              {(previewBg === 'dark' || previewBg === 'grass') && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-b from-[#070612]/80 via-[#0A0815]/45 to-[#070612]/90" />
                  <div
                    className="stage-glow-float absolute -top-16 right-10 w-64 h-64 rounded-full blur-3xl opacity-35"
                    style={{
                      backgroundColor: activeStageArt.accentHex,
                    }}
                  />
                  <div
                    className="absolute -bottom-16 left-10 w-56 h-56 rounded-full blur-3xl opacity-25"
                    style={{ backgroundColor: theme.bossAccent }}
                  />
                  <div className="cyber-spatial-floor absolute inset-x-0 bottom-0 h-[56%] pointer-events-none">
                    <div className="cyber-spatial-grid" />
                  </div>
                  <div className="cyber-holo-scanlines opacity-40 absolute inset-0" />
                  <div
                    className="absolute inset-x-0 top-[44%] h-[1px] opacity-55"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${theme.currentAccent}, ${theme.bossAccent}, transparent)`,
                      boxShadow: `0 0 14px ${theme.currentAccent}`,
                    }}
                  />
                </div>
              )}

              {/* Compact Top HUD Strip inside Stage Card */}
              <div
                key={`hero-hud-${selectedStageNum}`}
                className="stage-inspector-enter relative z-20 shrink-0 px-4 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#080B18]/70 backdrop-blur-md border-b border-white/10"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <h2 className="text-sm sm:text-base font-black text-white truncate">
                    {activeStageMeta.labelFa}
                  </h2>
                  <span className="text-[11px] font-semibold text-white/70">
                    · {activeStageArt.labelFa}
                  </span>
                  {activeStageMeta.stage % 5 === 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FFE600]/15 border border-[#FFE600]/40 text-[10px] font-bold text-[#FFE600]">
                      <Crown className="w-3 h-3" />
                      باس
                    </span>
                  )}
                </div>

                {/* Inline Stage State + Star Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-0.5 p-0.5 bg-white/10 backdrop-blur-md border border-white/15 rounded-lg">
                    {(
                      [
                        { id: 'locked', label: 'قفل' },
                        { id: 'unlocked', label: 'باز' },
                        { id: 'current', label: 'فعال' },
                        { id: 'completed', label: 'تکمیل' },
                      ] as { id: StageNodeState; label: string }[]
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStageStatusDemo(selectedStageNum, st.id)}
                        className={`px-2 py-1 text-[10.5px] font-bold rounded-md transition-all ${
                          activeStageState === st.id
                            ? 'bg-white text-[#181C26] shadow-xs'
                            : 'text-white/80 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {st.id === 'locked' && <Lock className="inline w-2.5 h-2.5 ml-0.5" />}
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {activeStageState !== 'locked' && (
                    <div className="flex items-center gap-0.5 px-1.5 py-1 bg-white/10 backdrop-blur-md border border-white/15 rounded-lg">
                      {[1, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          title={`${n} ستاره`}
                          onClick={() => {
                            setUnlockedStage((u) => Math.max(u, selectedStageNum));
                            setStageStars((prev) => ({
                              ...prev,
                              [selectedStageNum]: prev[selectedStageNum] === n ? 0 : n,
                            }));
                          }}
                          className="p-0.5 cursor-pointer transition-transform hover:scale-115 active:scale-90"
                        >
                          <Star
                            className="w-3.5 h-3.5"
                            fill={n <= activeStageStars ? theme.starColor : 'transparent'}
                            stroke={n <= activeStageStars ? '#FFF5B8' : 'rgba(255,255,255,0.55)'}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive Stage Viewport */}
              <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-center overflow-hidden">
                {layoutMode === 'slider_3d' && (
                  <div
                    key={`slider-${frameStyle}`}
                    className="stage-view-enter relative py-2 px-4 select-none"
                  >
                    <div className="relative flex items-center justify-center">
                      {/* Previous Slide Button (RTL right side) */}
                      <button
                        type="button"
                        aria-label="استیج قبلی"
                        onClick={() => handleSlideStep(-1)}
                        className="absolute right-2 sm:right-5 z-30 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-slate-950/65 hover:bg-slate-900/90 border border-white/30 text-white shadow-lg transition-all duration-200 hover:scale-110 active:scale-95"
                        style={{ boxShadow: `0 0 16px ${theme.currentAccent}45` }}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      {/* Compact 3D Coverflow Stage Track (Touch & Pointer Swipeable) */}
                      <div
                        {...stageSwipe.swipeHandlers}
                        className="cyber-stage-coverflow relative w-full max-w-[780px] flex items-center justify-center touch-pan-y cursor-grab active:cursor-grabbing"
                        style={{ height: isPoster ? 200 : 178 }}
                        dir="ltr"
                      >
                        {visibleStages.map((meta) => {
                          const rawOffset = meta.stage - selectedStageNum;
                          let offset = rawOffset;
                          if (offset > stageCount / 2) offset -= stageCount;
                          if (offset < -stageCount / 2) offset += stageCount;
                          const absOff = Math.abs(offset);
                          if (absOff > 2) return null;

                          const translateX = offset * (isPoster ? 136 : 132) + stageSwipe.dragX;
                          const rotateY = -offset * 22;
                          const scale = absOff === 0 ? 1.04 : absOff === 1 ? 0.78 : 0.6;
                          const opacity = absOff === 0 ? 1 : absOff === 1 ? 0.78 : 0.44;
                          const zIndex = 30 - absOff * 10;

                          return (
                            <div
                              key={meta.id}
                              className={`absolute ${
                                stageSwipe.isDragging
                                  ? 'transition-none'
                                  : 'transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
                              }`}
                              style={{
                                transform: `perspective(1100px) translateX(${translateX}px) rotateY(${rotateY}deg) scale(${scale})`,
                                opacity,
                                zIndex,
                              }}
                            >
                              <StagePortalCard
                                frameStyle={frameStyle}
                                stageNumber={meta.stage}
                                titleShort={meta.shortLabelFa}
                                state={getStageState(meta.stage)}
                                stars={stageStars[meta.stage] ?? 0}
                                isBoss={meta.stage % 5 === 0}
                                isSelected={absOff === 0}
                                theme={theme}
                                size={108}
                                onClick={() => {
                                  if (!stageSwipe.isClickSuppressed()) {
                                    setSelectedStageNum(meta.stage);
                                  }
                                }}
                              />
                            </div>
                          );
                        })}
                      </div>

                      {/* Next Slide Button (RTL left side) */}
                      <button
                        type="button"
                        aria-label="استیج بعدی"
                        onClick={() => handleSlideStep(1)}
                        className="absolute left-2 sm:left-5 z-30 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-slate-950/65 hover:bg-slate-900/90 border border-white/30 text-white shadow-lg transition-all duration-200 hover:scale-110 active:scale-95"
                        style={{ boxShadow: `0 0 16px ${theme.bossAccent}45` }}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Glowing Cyberpunk Slider Pagination Dots */}
                    <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap" dir="rtl">
                      {visibleStages.map((meta) => {
                        const active = meta.stage === selectedStageNum;
                        const isBoss = meta.stage % 5 === 0;
                        return (
                          <button
                            key={meta.id}
                            type="button"
                            aria-label={`رفتن به استیج ${meta.stage}`}
                            onClick={() => setSelectedStageNum(meta.stage)}
                            className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                            style={{
                              width: active ? 24 : isBoss ? 10 : 7,
                              backgroundColor: active
                                ? isBoss
                                  ? theme.bossAccent
                                  : theme.currentAccent
                                : isBoss
                                  ? `${theme.bossAccent}88`
                                  : 'rgba(255,255,255,0.28)',
                              boxShadow: active
                                ? `0 0 10px ${isBoss ? theme.bossAccent : theme.currentAccent}`
                                : undefined,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

            {layoutMode === 'winding_path' && (
              <div
                key={`winding-${frameStyle}-${pathStyle}`}
                className="stage-view-enter relative z-10 overflow-x-auto py-6 px-4"
                dir="ltr"
              >
                <div
                  className="relative mx-auto"
                  style={{ width: windingTotalWidth, height: isPoster ? 310 : 272 }}
                >
                  {theme.showPath && (
                    <svg
                      width={windingTotalWidth}
                      height={isPoster ? 310 : 272}
                      className="pointer-events-none absolute inset-0"
                    >
                      {windingCoords.map((pt, i) => {
                        if (i === windingCoords.length - 1) return null;
                        const next = windingCoords[i + 1];
                        const isActive = i + 1 < unlockedStage;
                        const color = isActive ? theme.currentAccent : theme.lockedAccent;
                        if (pathStyle === 'energy_beam') {
                          return (
                            <g key={i}>
                              <line
                                x1={pt.x}
                                y1={pt.y}
                                x2={next.x}
                                y2={next.y}
                                stroke={color}
                                strokeOpacity={isActive ? 0.35 : 0.22}
                                strokeWidth={isActive ? 12 : 6}
                                strokeLinecap="round"
                              />
                              <line
                                x1={pt.x}
                                y1={pt.y}
                                x2={next.x}
                                y2={next.y}
                                stroke={isActive ? '#FFFFFF' : color}
                                strokeOpacity={isActive ? 0.88 : 0.45}
                                strokeWidth={2.8}
                                strokeDasharray={isActive ? '12 7' : '6 8'}
                                className={isActive ? 'stage-path-flow' : undefined}
                                strokeLinecap="round"
                              />
                            </g>
                          );
                        }
                        if (pathStyle === 'stone_bridge') {
                          return (
                            <line
                              key={i}
                              x1={pt.x}
                              y1={pt.y}
                              x2={next.x}
                              y2={next.y}
                              stroke={isActive ? '#E2E8F0' : '#64748B'}
                              strokeOpacity={isActive ? 0.72 : 0.35}
                              strokeWidth={12}
                              strokeDasharray="10 10"
                              strokeLinecap="round"
                            />
                          );
                        }
                        return (
                          <line
                            key={i}
                            x1={pt.x}
                            y1={pt.y}
                            x2={next.x}
                            y2={next.y}
                            stroke={color}
                            strokeOpacity={isActive ? 0.92 : 0.4}
                            strokeWidth={7}
                            strokeDasharray="2 14"
                            className={isActive ? 'stage-path-flow' : undefined}
                            strokeLinecap="round"
                          />
                        );
                      })}
                    </svg>
                  )}

                  {visibleStages.map((meta, i) => {
                    const pt = windingCoords[i];
                    const state = getStageState(meta.stage);
                    const isBoss = meta.stage % 5 === 0;
                    const isSelected = meta.stage === selectedStageNum;
                    const size = isBoss ? 102 : 90;
                    return (
                      <div
                        key={meta.id}
                        className="absolute"
                        style={{
                          left: pt.x - (size + 12) / 2,
                          top: pt.y - (isPoster ? size * 0.62 : size / 2),
                        }}
                      >
                        <StagePortalCard
                          frameStyle={frameStyle}
                          stageNumber={meta.stage}
                          titleShort={meta.shortLabelFa}
                          state={state}
                          stars={stageStars[meta.stage] ?? 0}
                          isBoss={isBoss}
                          isSelected={isSelected}
                          theme={theme}
                          size={size}
                          onClick={() => setSelectedStageNum(meta.stage)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

              {layoutMode === 'grid_cards' && (
                <div
                  key={`grid-${frameStyle}`}
                  className="stage-view-enter relative z-10 h-full p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 justify-items-center"
                >
                  {visibleStages.map((meta) => (
                    <StagePortalCard
                      key={meta.id}
                      frameStyle={frameStyle}
                      stageNumber={meta.stage}
                      titleShort={meta.shortLabelFa}
                      state={getStageState(meta.stage)}
                      stars={stageStars[meta.stage] ?? 0}
                      isBoss={meta.stage % 5 === 0}
                      isSelected={meta.stage === selectedStageNum}
                      theme={theme}
                      size={88}
                      onClick={() => setSelectedStageNum(meta.stage)}
                    />
                  ))}
                </div>
              )}

              {layoutMode === 'horizontal_carousel' && (
                <div
                  key={`carousel-${frameStyle}`}
                  className="stage-view-enter relative z-10 overflow-x-auto px-6 py-4"
                >
                  <div className="flex items-center gap-6 min-w-max">
                    {visibleStages.map((meta) => {
                      const isSelected = meta.stage === selectedStageNum;
                      return (
                        <StagePortalCard
                          key={meta.id}
                          frameStyle={frameStyle}
                          stageNumber={meta.stage}
                          titleShort={meta.shortLabelFa}
                          state={getStageState(meta.stage)}
                          stars={stageStars[meta.stage] ?? 0}
                          isBoss={meta.stage % 5 === 0}
                          isSelected={isSelected}
                          theme={theme}
                          size={isSelected ? 114 : 90}
                          onClick={() => setSelectedStageNum(meta.stage)}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
              </div>
            </div>

            {/* Levels inside the currently selected Stage (Zero-scroll 3D Slider & 5-per-page) */}
            <StageLevelsPanel
              stageMeta={activeStageMeta}
              stageArt={activeStageArt}
              maps={selectedStageMaps}
              theme={theme}
              onPlayMap={onSelectMapForArena}
            />
          </div>
        )}

        {/* SECTION 2: Gallery of all 6 Illustrated Fantasy Frame Styles */}
        {activeSection === 'frames' && (
          <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-[#DDE2EA] rounded-xl px-4 py-2.5">
              <h2 className="text-sm font-extrabold text-[#181C26]">
                مدل‌های نمایش استیج ({ILLUSTRATED_STAGE_FRAMES.length} قالب هنری فانتزی)
              </h2>
              <span className="text-xs text-[#5A6275]">
                با کلیک روی هر قالب، نمایشگر اصلی بلافاصله با آن قاب به‌روزرسانی می‌شود
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-2">
              {ILLUSTRATED_STAGE_FRAMES.map((model) => {
                const active = frameStyle === model.id;
                return (
                  <div
                    key={model.id}
                    onClick={() => {
                      applyFrameStyle(model.id);
                      setActiveSection('showcase');
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        applyFrameStyle(model.id);
                        setActiveSection('showcase');
                      }
                    }}
                    className={`text-right p-4 bg-white rounded-2xl border-2 transition-all duration-200 cursor-pointer ${
                      active
                        ? 'border-[#E85D2A] shadow-sm'
                        : 'border-[#DDE2EA] hover:border-[#B9C2D0]'
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden rounded-xl px-3 py-5 mb-3 flex items-center justify-around gap-2 ${BG_CLASSES[previewBg]}`}
                    >
                      <StagePortalCard
                        frameStyle={model.id}
                        stageNumber={1}
                        titleShort="استیج ۱ · جنگلی"
                        state="completed"
                        stars={3}
                        isBoss={false}
                        theme={theme}
                        size={78}
                        onClick={() => {
                          applyFrameStyle(model.id);
                          setActiveSection('showcase');
                        }}
                      />
                      <StagePortalCard
                        frameStyle={model.id}
                        stageNumber={6}
                        titleShort="استیج ۶ · ساکورا"
                        state="current"
                        stars={0}
                        isBoss={false}
                        isSelected={active}
                        theme={theme}
                        size={82}
                        onClick={() => {
                          applyFrameStyle(model.id);
                          setActiveSection('showcase');
                        }}
                      />
                      <StagePortalCard
                        frameStyle={model.id}
                        stageNumber={15}
                        titleShort="استیج ۱۵ · اژدها"
                        state="unlocked"
                        stars={0}
                        isBoss
                        theme={theme}
                        size={78}
                        onClick={() => {
                          applyFrameStyle(model.id);
                          setActiveSection('showcase');
                        }}
                      />
                      <StagePortalCard
                        frameStyle={model.id}
                        stageNumber={12}
                        titleShort="استیج ۱۲ · سایبری"
                        state="locked"
                        stars={0}
                        isBoss={false}
                        theme={theme}
                        size={74}
                        onClick={() => {
                          applyFrameStyle(model.id);
                          setActiveSection('showcase');
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-extrabold text-[#181C26]">{model.nameFa}</span>
                      <span
                        className={`text-[10.5px] font-semibold ${
                          active ? 'text-[#E85D2A]' : 'text-[#5A6275]'
                        }`}
                      >
                        {model.tagFa}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5A6275] leading-snug">{model.descFa}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SECTION 3: Godot 4 Script & Shader Preview */}
        {activeSection === 'code' && (
          <div className="flex-1 min-h-0 flex flex-col bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#EDF0F5]">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 text-sm font-extrabold text-[#181C26]">
                  <Code2 className="w-4 h-4 text-[#1F8A70]" />
                  <span>کد آماده Godot 4</span>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#EDF0F5] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setCodeTab('gd')}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
                      codeTab === 'gd'
                        ? 'bg-white text-[#181C26] shadow-xs'
                        : 'text-[#5A6275] hover:text-[#181C26]'
                    }`}
                  >
                    stage_map_ui.gd
                  </button>
                  <button
                    type="button"
                    onClick={() => setCodeTab('shader')}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
                      codeTab === 'shader'
                        ? 'bg-white text-[#181C26] shadow-xs'
                        : 'text-[#5A6275] hover:text-[#181C26]'
                    }`}
                  >
                    stage_glass_neon.gdshader
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#2D3648] bg-[#F4F6F9] hover:bg-[#E8ECF3] border border-[#DDE2EA] rounded-lg transition-colors"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1F8A70]" />
                      <span>کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>کپی</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadText(
                      codeTab === 'gd' ? 'stage_map_ui.gd' : 'stage_glass_neon.gdshader',
                      codeTab === 'gd' ? scriptText : shaderText
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#1F8A70] hover:bg-[#176F59] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{codeTab === 'gd' ? 'دانلود .gd' : 'دانلود .gdshader'}</span>
                </button>
              </div>
            </div>

            <pre
              dir="ltr"
              className="flex-1 min-h-0 p-4 bg-[#0F172A] text-[#E2E8F0] text-[11px] leading-relaxed font-mono overflow-auto"
            >
              {codeTab === 'gd' ? scriptText : shaderText}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}

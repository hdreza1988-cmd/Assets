import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ExportImageFormat, getFormatExt } from '../engine/exportFormat';
import {
  CONTROL_COLOR_PALETTES,
  ControlAssetKind,
  DEFAULT_CONTROLS_THEME,
  FIRE_BUTTON_STYLES,
  FIXED_OUTLINE_SCALE,
  FireButtonStyleId,
  JOYSTICK_STYLES,
  JoystickStyleId,
  MobileControlSelection,
  MobileControlsTheme,
  RELOAD_BUTTON_STYLES,
  ReloadButtonStyleId,
  buildGodotMobileHudScript,
  downloadControlTexture,
  downloadMobileControlsZipBundle,
  drawFireButton,
  drawJoystickBase,
  drawJoystickKnob,
  drawReloadButton,
} from '../engine/mobileControlsRenderer';
import { GodotFormatPicker } from './GodotFormatPicker';

const CONTROLS_STORAGE_KEY = 'topdown_mobile_controls_v1';

type PreviewBg = 'grass' | 'dark' | 'checker' | 'light';

const BG_CLASSES: Record<PreviewBg, string> = {
  grass:
    'bg-[radial-gradient(circle_at_28%_22%,#3E9170_0%,#215950_52%,#14353C_100%)]',
  dark: 'bg-[radial-gradient(circle_at_50%_18%,#2C2152_0%,#17132B_58%,#0D0A1A_100%)]',
  checker:
    'bg-[linear-gradient(45deg,#E5E9F0_25%,transparent_25%),linear-gradient(-45deg,#E5E9F0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#E5E9F0_75%),linear-gradient(-45deg,transparent_75%,#E5E9F0_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0] bg-white',
  light: 'bg-[#F4F6F9]',
};

const ASSET_DOWNLOAD_LIST: { kind: ControlAssetKind; label: string }[] = [
  { kind: 'joystick_base', label: 'پایه جوی‌استیک' },
  { kind: 'joystick_ring_anim', label: 'حلقه انیمیشن جوی‌استیک' },
  { kind: 'joystick_knob', label: 'دسته جوی‌استیک' },
  { kind: 'joystick_knob_active', label: 'دسته فعال جوی‌استیک' },
  { kind: 'btn_fire_normal', label: 'شلیک (عادی)' },
  { kind: 'btn_fire_pressed', label: 'شلیک (فشرده)' },
  { kind: 'btn_fire_ring_anim', label: 'حلقه انیمیشن شلیک' },
  { kind: 'btn_reload_normal', label: 'ریلود (عادی)' },
  { kind: 'btn_reload_pressed', label: 'ریلود (فشرده)' },
  { kind: 'btn_reload_ring', label: 'حلقه پیشرفت ریلود' },
];

function loadSavedSelection(): MobileControlSelection {
  try {
    const raw = localStorage.getItem(CONTROLS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MobileControlSelection>;
      if (parsed.joystickStyle && parsed.fireStyle && parsed.reloadStyle && parsed.theme) {
        return {
          joystickStyle: parsed.joystickStyle,
          fireStyle: parsed.fireStyle,
          reloadStyle: parsed.reloadStyle,
          theme: {
            ...DEFAULT_CONTROLS_THEME,
            ...parsed.theme,
            outlineScale: FIXED_OUTLINE_SCALE,
          },
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    joystickStyle: 'cyber_pulse',
    fireStyle: 'cyber_trigger',
    reloadStyle: 'cyber_sync',
    theme: { ...DEFAULT_CONTROLS_THEME },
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

// ---------- Live thumbnail canvas ----------

function ControlThumbCanvas({
  width = 96,
  draw,
  deps,
  animate = false,
}: {
  width?: number;
  draw: (ctx: CanvasRenderingContext2D, size: number, phase: number) => void;
  deps: unknown[];
  animate?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(width * dpr);
    if (canvas.width !== px || canvas.height !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!animate) {
      ctx.clearRect(0, 0, px, px);
      drawRef.current(ctx, px, 0.15);
      return;
    }

    let raf = 0;
    const cycleMs = 3200;
    const start = performance.now();
    let lastDraw = 0;

    const renderFrame = (now: number) => {
      if (now - lastDraw >= 32) {
        lastDraw = now;
        const phase = ((now - start) % cycleMs) / cycleMs;
        ctx.clearRect(0, 0, px, px);
        drawRef.current(ctx, px, phase);
      }
      raf = requestAnimationFrame(renderFrame);
    };

    ctx.clearRect(0, 0, px, px);
    drawRef.current(ctx, px, 0);
    raf = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, animate, ...deps]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${width}px` }}
      className="block mx-auto pointer-events-none select-none"
    />
  );
}

// ---------- Color input helper ----------

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 text-xs font-medium text-[#3D4556]">
      <span>{label}</span>
      <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-[#F4F6F9] border border-[#DDE2EA] rounded-md">
        <span className="font-mono text-[10px] text-[#5A6275] uppercase">{value}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
        />
      </span>
    </label>
  );
}

export function MobileControlsStudioView() {
  const [selection, setSelection] = useState<MobileControlSelection>(loadSavedSelection);
  const [previewBg, setPreviewBg] = useState<PreviewBg>('dark');
  const [animEnabled, setAnimEnabled] = useState(true);
  const [exportSize, setExportSize] = useState<256 | 512>(256);
  const [exportFormat, setExportFormat] = useState<ExportImageFormat>('webp_lossless');
  const [exportQuality, setExportQuality] = useState<number>(0.96);
  const [exportingZip, setExportingZip] = useState(false);
  const [exportingSingle, setExportingSingle] = useState<ControlAssetKind | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<{
    totalFiles: number;
    totalBytes: number;
    ext: 'webp' | 'png';
  } | null>(null);
  const [showScript, setShowScript] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  // Interactive test pad states
  const joyAreaRef = useRef<HTMLDivElement | null>(null);
  const [joyActive, setJoyActive] = useState(false);
  const [joyVec, setJoyVec] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [fireDown, setFireDown] = useState(false);
  const [reloadDown, setReloadDown] = useState(false);
  const [ammo, setAmmo] = useState(12);
  const maxAmmo = 12;
  const [reloadProgress, setReloadProgress] = useState<number | null>(null);
  const [shotFlash, setShotFlash] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(selection));
    } catch {
      // ignore storage errors
    }
  }, [selection]);

  // Animated reload ring simulation in test pad
  useEffect(() => {
    if (reloadProgress === null) return;
    let raf = 0;
    const start = performance.now();
    const duration = 950;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      if (p >= 1) {
        setReloadProgress(null);
        setAmmo(maxAmmo);
        return;
      }
      setReloadProgress(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reloadProgress !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateTheme = <K extends keyof MobileControlsTheme>(
    key: K,
    value: MobileControlsTheme[K]
  ) => {
    setSelection((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        [key]: value,
        outlineScale: FIXED_OUTLINE_SCALE,
      },
    }));
  };

  const applyPalette = (paletteId: string) => {
    const pal = CONTROL_COLOR_PALETTES.find((p) => p.id === paletteId);
    if (!pal) return;
    setSelection((prev) => ({
      ...prev,
      theme: { ...prev.theme, ...pal.theme },
    }));
  };

  const handleResetTheme = () => {
    setSelection({
      joystickStyle: 'cyber_pulse',
      fireStyle: 'cyber_trigger',
      reloadStyle: 'cyber_sync',
      theme: { ...DEFAULT_CONTROLS_THEME },
    });
  };

  // Interactive joystick pointer math
  const updateJoystickPointer = (clientX: number, clientY: number) => {
    const el = joyAreaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxDist = rect.width * 0.32;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxDist && dist > 0 ? maxDist / dist : 1;
    setJoyVec({
      x: (dx * scale) / maxDist,
      y: (dy * scale) / maxDist,
    });
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setJoyActive(true);
    updateJoystickPointer(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyActive) return;
    updateJoystickPointer(e.clientX, e.clientY);
  };

  const handleJoyPointerUp = () => {
    setJoyActive(false);
    setJoyVec({ x: 0, y: 0 });
  };

  const handleFirePress = () => {
    setFireDown(true);
    if (reloadProgress !== null) return;
    if (ammo > 0) {
      setAmmo((prev) => Math.max(0, prev - 1));
      setShotFlash(true);
      setTimeout(() => setShotFlash(false), 110);
    } else {
      setReloadProgress(0.01);
    }
  };

  const handleReloadPress = () => {
    setReloadDown(true);
    if (reloadProgress === null) {
      setReloadProgress(0.01);
    }
  };

  const godotScriptText = useMemo(
    () => buildGodotMobileHudScript(selection, getFormatExt(exportFormat), exportSize),
    [selection, exportFormat, exportSize]
  );

  const handleExportZip = async () => {
    try {
      setExportError(null);
      setExportingZip(true);
      const summary = await downloadMobileControlsZipBundle(
        selection,
        exportSize,
        exportFormat,
        exportQuality
      );
      setLastSummary(summary);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'خطا در ساخت فایل ZIP کنترل‌های لمسی رخ داد.'
      );
    } finally {
      setExportingZip(false);
    }
  };

  const handleExportSingle = async (kind: ControlAssetKind) => {
    try {
      setExportError(null);
      setExportingSingle(kind);
      await downloadControlTexture(kind, selection, exportSize, exportFormat, exportQuality);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'خطا در دانلود تصویر دکمه رخ داد.'
      );
    } finally {
      setExportingSingle(null);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(godotScriptText);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const { joystickStyle, fireStyle, reloadStyle, theme } = selection;

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-w-0 bg-[#F4F6F9]">
      {/* Right Sidebar (RTL): Customization & Export */}
      <aside className="order-2 lg:order-1 w-full lg:w-80 xl:w-[340px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#DDE2EA] p-4 lg:p-5 overflow-y-auto space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-[#E85D2A]" />
            <h1 className="text-base font-extrabold text-[#181C26]">طراحی کنترل‌های لمسی</h1>
          </div>
          <button
            type="button"
            onClick={handleResetTheme}
            title="بازنشانی تنظیمات"
            className="p-1.5 text-[#5A6275] hover:text-[#181C26] hover:bg-[#F4F6F9] rounded-md transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Palettes */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D4556]">
            <Sparkles className="w-3.5 h-3.5 text-[#E85D2A]" />
            <span>پالت رنگ آماده</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {CONTROL_COLOR_PALETTES.map((pal) => (
              <button
                key={pal.id}
                type="button"
                onClick={() => applyPalette(pal.id)}
                className="flex items-center gap-2 px-2.5 py-2 text-right bg-[#F9FAFC] hover:bg-[#F0F3F8] border border-[#E2E7F0] rounded-lg transition-colors"
              >
                <span className="flex items-center -space-x-1 space-x-reverse shrink-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white"
                    style={{ backgroundColor: pal.theme.joystickAccent }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white"
                    style={{ backgroundColor: pal.theme.fireAccent }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white"
                    style={{ backgroundColor: pal.theme.reloadAccent }}
                  />
                </span>
                <span className="text-[11px] font-semibold text-[#2A3242] truncate">
                  {pal.nameFa}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Color Pickers */}
        <div className="space-y-2 pt-3 border-t border-[#EDF0F5]">
          <h2 className="text-xs font-bold text-[#3D4556]">رنگ‌بندی سفارشی</h2>
          <div className="space-y-1.5">
            <ColorRow
              label="رنگ جوی‌استیک"
              value={theme.joystickAccent}
              onChange={(v) => updateTheme('joystickAccent', v)}
            />
            <ColorRow
              label="رنگ دکمه شلیک"
              value={theme.fireAccent}
              onChange={(v) => updateTheme('fireAccent', v)}
            />
            <ColorRow
              label="رنگ دکمه ریلود"
              value={theme.reloadAccent}
              onChange={(v) => updateTheme('reloadAccent', v)}
            />
            <ColorRow
              label="رنگ بدنه اصلی"
              value={theme.surfaceColor}
              onChange={(v) => updateTheme('surfaceColor', v)}
            />
            <ColorRow
              label="رنگ بدنه داخلی"
              value={theme.surfaceSecondary}
              onChange={(v) => updateTheme('surfaceSecondary', v)}
            />
            <ColorRow
              label="رنگ حاشیه"
              value={theme.outlineColor}
              onChange={(v) => updateTheme('outlineColor', v)}
            />
            <ColorRow
              label="رنگ آیکون"
              value={theme.iconColor}
              onChange={(v) => updateTheme('iconColor', v)}
            />
          </div>
        </div>

        {/* Style tuning */}
        <div className="space-y-3 pt-3 border-t border-[#EDF0F5]">
          <h2 className="text-xs font-bold text-[#3D4556]">تنظیمات ظاهری</h2>
          <div className="flex items-center justify-between text-xs text-[#4A5264]">
            <span>ضخامت حاشیه</span>
            <span className="px-2 py-0.5 rounded-md bg-[#F0F2F6] border border-[#DDE2EA] font-mono font-bold text-[#181C26]">
              0.5x ثابت
            </span>
          </div>

          <label className="flex items-center justify-between text-xs font-medium text-[#3D4556] cursor-pointer">
            <span>درخشش نورانی دور دکمه</span>
            <input
              type="checkbox"
              checked={theme.glowEnabled}
              onChange={(e) => updateTheme('glowEnabled', e.target.checked)}
              className="w-4 h-4 accent-[#E85D2A] rounded"
            />
          </label>

          <label className="flex items-center justify-between text-xs font-medium text-[#3D4556] cursor-pointer">
            <span>نمایش برچسب فارسی (شلیک / ریلود)</span>
            <input
              type="checkbox"
              checked={theme.showLabels}
              onChange={(e) => updateTheme('showLabels', e.target.checked)}
              className="w-4 h-4 accent-[#E85D2A] rounded"
            />
          </label>
        </div>

        {/* Export options */}
        <div className="space-y-3 pt-3 border-t border-[#EDF0F5]">
          <h2 className="text-xs font-bold text-[#3D4556]">خروجی آماده گودوت ۴</h2>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#4A5264]">اندازه تصویر:</span>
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
            disabled={exportingZip}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] active:scale-[0.99] rounded-lg transition-all disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>
              {exportingZip ? 'در حال ساخت پکیج گودوت…' : 'دانلود پکیج کامل ZIP گودوت'}
            </span>
          </button>
          <p className="text-[10.5px] text-[#5A6275] leading-relaxed">
            شامل تصاویر شفاف، شیت‌های ۸ فریمی، اسکریپت گودوت ۴ و شیدر نئونی شیشه‌ای{' '}
            <span dir="ltr" className="font-mono font-semibold text-[#3D4556]">
              glass_neon_button.gdshader
            </span>
          </p>

          {exportError && (
            <div className="p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-[11px] text-[#B91C1C] font-medium">
              {exportError}
            </div>
          )}

          {lastSummary && (
            <div className="p-2.5 bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg text-[11px] text-[#065F46] font-medium">
              پکیج دانلود شد: {lastSummary.totalFiles} فایل ({lastSummary.ext.toUpperCase()}) · حجم کل{' '}
              {(lastSummary.totalBytes / 1024).toFixed(1)} کیلوبایت
            </div>
          )}

          {/* Individual texture exports */}
          <div className="space-y-1.5 pt-1">
            <p className="text-[11px] font-semibold text-[#5A6275]">دانلود تکی تصاویر شفاف:</p>
            <div className="grid grid-cols-2 gap-1.5">
              {ASSET_DOWNLOAD_LIST.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => handleExportSingle(item.kind)}
                  disabled={exportingSingle === item.kind}
                  className="inline-flex items-center justify-between gap-1 px-2 py-1.5 text-[11px] font-semibold text-[#2D3648] bg-[#F4F6F9] hover:bg-[#E9EDF4] border border-[#DDE2EA] rounded-md transition-colors disabled:opacity-50"
                >
                  <span className="truncate">{item.label}</span>
                  <Download className="w-3 h-3 text-[#5A6275] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content: Live Interactive Test Pad + Style Galleries + Godot Script */}
      <section className="order-1 lg:order-2 flex-1 min-w-0 p-4 lg:p-6 overflow-y-auto space-y-6">
        {/* Live Interactive Test Pad */}
        <div className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#EDF0F5]">
            <div>
              <h2 className="text-sm font-extrabold text-[#181C26]">
                پیش‌نمایش زنده و تست لمسی
              </h2>
              <p className="text-[11px] text-[#5A6275]">
                جوی‌استیک را بکشید، روی دکمه شلیک نگه دارید و ریلود را امتحان کنید
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAnimEnabled((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-colors ${
                  animEnabled
                    ? 'bg-[#E6F6F2] text-[#1F8A70] border-[#A7F3D0]'
                    : 'bg-[#F0F2F6] text-[#5A6275] border-[#DDE2EA]'
                }`}
              >
                {animEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{animEnabled ? 'انیمیشن زنده: روشن' : 'انیمیشن زنده: خاموش'}</span>
              </button>
              <div className="flex items-center gap-1 p-1 bg-[#F0F2F6] rounded-lg">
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
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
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

          <div
            className={`relative h-[220px] sm:h-[250px] overflow-hidden flex items-end justify-between px-6 sm:px-12 pb-6 select-none transition-colors ${BG_CLASSES[previewBg]}`}
          >
            {/* Ambient neon bokeh orbs behind frosted-glass controls */}
            {(previewBg === 'dark' || previewBg === 'grass') && (
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div
                  className="stage-glow-float absolute -bottom-10 right-6 w-52 h-52 rounded-full blur-3xl opacity-35"
                  style={{
                    backgroundColor: theme.joystickAccent,
                  }}
                />
                <div
                  className="stage-glow-float absolute -top-12 left-16 w-48 h-48 rounded-full blur-3xl opacity-30"
                  style={{
                    backgroundColor: theme.fireAccent,
                  }}
                />
                <div
                  className="stage-glow-float absolute bottom-2 left-44 w-40 h-40 rounded-full blur-3xl opacity-25"
                  style={{
                    backgroundColor: theme.reloadAccent,
                  }}
                />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.08),transparent_60%)]" />
              </div>
            )}

            {/* Subtle ammo & vector readout in preview */}
            <div className="absolute top-3 inset-x-4 flex items-center justify-between pointer-events-none z-10">
              <span
                className={`px-2.5 py-1 rounded-md text-xs font-bold backdrop-blur-md border ${
                  previewBg === 'light' || previewBg === 'checker'
                    ? 'bg-white/80 text-[#181C26] border-[#DDE2EA]'
                    : 'bg-white/10 text-white border-white/20'
                }`}
              >
                خشاب: {ammo} / {maxAmmo}
                {reloadProgress !== null ? ' (در حال ریلود…)' : ''}
              </span>
              <span
                dir="ltr"
                className={`px-2.5 py-1 rounded-md font-mono text-[11px] font-semibold backdrop-blur-md border ${
                  previewBg === 'light' || previewBg === 'checker'
                    ? 'bg-white/80 text-[#181C26] border-[#DDE2EA]'
                    : 'bg-white/10 text-white border-white/20'
                }`}
              >
                joy: ({joyVec.x.toFixed(2)}, {joyVec.y.toFixed(2)})
              </span>
            </div>

            {shotFlash && (
              <div className="pointer-events-none absolute inset-0 bg-amber-300/15 transition-opacity z-10" />
            )}

            {/* Left side: Reload & Fire buttons (in RTL right visually) */}
            <div
              className="relative z-10 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
              style={{ width: 152, height: 152 }}
              ref={joyAreaRef}
              onPointerDown={handleJoyPointerDown}
              onPointerMove={handleJoyPointerMove}
              onPointerUp={handleJoyPointerUp}
              onPointerCancel={handleJoyPointerUp}
            >
              {(previewBg === 'dark' || previewBg === 'grass') && (
                <div
                  className="pointer-events-none absolute inset-3 rounded-full backdrop-blur-md bg-white/[0.06] border border-white/15"
                  style={{ boxShadow: `0 0 28px ${theme.joystickAccent}28` }}
                />
              )}
              <ControlThumbCanvas
                width={152}
                animate={animEnabled}
                deps={[joystickStyle, theme]}
                draw={(ctx, s, phase) => drawJoystickBase(ctx, joystickStyle, theme, s, phase)}
              />
              <div
                className="absolute pointer-events-none transition-transform duration-75"
                style={{
                  transform: `translate(${joyVec.x * 46}px, ${joyVec.y * 46}px)`,
                }}
              >
                <ControlThumbCanvas
                  width={88}
                  animate={animEnabled}
                  deps={[joystickStyle, theme, joyActive]}
                  draw={(ctx, s, phase) =>
                    drawJoystickKnob(ctx, joystickStyle, theme, s, joyActive, phase)
                  }
                />
              </div>
            </div>

            {/* Action buttons pair */}
            <div className="relative z-10 flex items-end gap-4 sm:gap-5 touch-none">
              <button
                type="button"
                aria-label="تست دکمه ریلود"
                onPointerDown={handleReloadPress}
                onPointerUp={() => setReloadDown(false)}
                onPointerLeave={() => setReloadDown(false)}
                className="relative focus:outline-none active:scale-[0.97] transition-transform cursor-pointer flex items-center justify-center"
              >
                {(previewBg === 'dark' || previewBg === 'grass') && (
                  <div
                    className="pointer-events-none absolute inset-2 rounded-full backdrop-blur-md bg-white/[0.06] border border-white/15"
                    style={{ boxShadow: `0 0 20px ${theme.reloadAccent}30` }}
                  />
                )}
                <ControlThumbCanvas
                  width={92}
                  animate={animEnabled}
                  deps={[reloadStyle, theme, reloadDown, reloadProgress]}
                  draw={(ctx, s, phase) =>
                    drawReloadButton(
                      ctx,
                      reloadStyle,
                      theme,
                      s,
                      reloadDown,
                      reloadProgress ?? undefined,
                      phase
                    )
                  }
                />
              </button>

              <button
                type="button"
                aria-label="تست دکمه شلیک"
                onPointerDown={handleFirePress}
                onPointerUp={() => setFireDown(false)}
                onPointerLeave={() => setFireDown(false)}
                className="relative focus:outline-none active:scale-[0.96] transition-transform cursor-pointer flex items-center justify-center"
              >
                {(previewBg === 'dark' || previewBg === 'grass') && (
                  <div
                    className="pointer-events-none absolute inset-2.5 rounded-full backdrop-blur-md bg-white/[0.06] border border-white/15"
                    style={{ boxShadow: `0 0 26px ${theme.fireAccent}35` }}
                  />
                )}
                <ControlThumbCanvas
                  width={126}
                  animate={animEnabled}
                  deps={[fireStyle, theme, fireDown]}
                  draw={(ctx, s, phase) =>
                    drawFireButton(ctx, fireStyle, theme, s, fireDown, phase)
                  }
                />
              </button>
            </div>
          </div>
        </div>

        {/* Gallery 1: Joystick Styles */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#181C26]">
              ۱. مدل‌های جوی‌استیک حرکت ({JOYSTICK_STYLES.length} مدل انیمیشنی)
            </h2>
            <span className="text-xs text-[#5A6275]">
              پایه، حلقه انیمیشنی چرخان و دسته مجزا + شیت ۸ فریمی در ZIP گودوت
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {JOYSTICK_STYLES.map((style) => {
              const active = joystickStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() =>
                    setSelection((prev) => ({ ...prev, joystickStyle: style.id as JoystickStyleId }))
                  }
                  className={`group text-right p-3 bg-white rounded-xl border-2 transition-all ${
                    active
                      ? 'border-[#E85D2A] shadow-sm'
                      : 'border-[#DDE2EA] hover:border-[#B9C2D0]'
                  }`}
                >
                  <div
                    className={`relative overflow-hidden rounded-lg p-2 mb-2.5 flex items-center justify-center ${BG_CLASSES[previewBg]}`}
                  >
                    {(previewBg === 'dark' || previewBg === 'grass') && (
                      <>
                        <div
                          className="pointer-events-none absolute -top-4 -right-4 w-16 h-16 rounded-full blur-2xl opacity-35"
                          style={{ backgroundColor: theme.joystickAccent }}
                        />
                        <div
                          className="pointer-events-none absolute -bottom-4 -left-4 w-14 h-14 rounded-full blur-2xl opacity-25"
                          style={{ backgroundColor: theme.fireAccent }}
                        />
                      </>
                    )}
                    <div className="relative z-10">
                      <ControlThumbCanvas
                        width={96}
                        deps={[style.id, theme]}
                        draw={(ctx, s, phase) => {
                          drawJoystickBase(ctx, style.id, theme, s, phase);
                          ctx.save();
                          ctx.translate(s * 0.16, s * 0.16);
                          ctx.scale(0.68, 0.68);
                          drawJoystickKnob(ctx, style.id, theme, s, false, phase);
                          ctx.restore();
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-xs font-extrabold text-[#181C26] truncate">
                      {style.nameFa}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        active
                          ? 'bg-[#FFF1EC] text-[#E85D2A]'
                          : 'bg-[#F0F2F6] text-[#5A6275]'
                      }`}
                    >
                      {style.tagFa}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5A6275] leading-snug line-clamp-2">
                    {style.descFa}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gallery 2: Fire Button Styles */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#181C26]">
              ۲. مدل‌های دکمه شلیک ({FIRE_BUTTON_STYLES.length} مدل انیمیشنی)
            </h2>
            <span className="text-xs text-[#5A6275]">
              شامل حالت عادی/فشرده، حلقه چرخان جداگانه و شیت ۸ فریمی
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {FIRE_BUTTON_STYLES.map((style) => {
              const active = fireStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() =>
                    setSelection((prev) => ({ ...prev, fireStyle: style.id as FireButtonStyleId }))
                  }
                  className={`group text-right p-3 bg-white rounded-xl border-2 transition-all ${
                    active
                      ? 'border-[#E85D2A] shadow-sm'
                      : 'border-[#DDE2EA] hover:border-[#B9C2D0]'
                  }`}
                >
                  <div
                    className={`relative overflow-hidden rounded-lg p-2 mb-2.5 flex items-center justify-center ${BG_CLASSES[previewBg]}`}
                  >
                    {(previewBg === 'dark' || previewBg === 'grass') && (
                      <>
                        <div
                          className="pointer-events-none absolute -top-4 -right-4 w-16 h-16 rounded-full blur-2xl opacity-35"
                          style={{ backgroundColor: theme.fireAccent }}
                        />
                        <div
                          className="pointer-events-none absolute -bottom-4 -left-4 w-14 h-14 rounded-full blur-2xl opacity-25"
                          style={{ backgroundColor: theme.joystickAccent }}
                        />
                      </>
                    )}
                    <div className="relative z-10">
                      <ControlThumbCanvas
                        width={96}
                        deps={[style.id, theme]}
                        draw={(ctx, s, phase) => drawFireButton(ctx, style.id, theme, s, false, phase)}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-xs font-extrabold text-[#181C26] truncate">
                      {style.nameFa}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        active
                          ? 'bg-[#FFF1EC] text-[#E85D2A]'
                          : 'bg-[#F0F2F6] text-[#5A6275]'
                      }`}
                    >
                      {style.tagFa}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5A6275] leading-snug line-clamp-2">
                    {style.descFa}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gallery 3: Reload Button Styles */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#181C26]">
              ۳. مدل‌های دکمه ریلود ({RELOAD_BUTTON_STYLES.length} مدل انیمیشنی)
            </h2>
            <span className="text-xs text-[#5A6275]">
              همراه با حلقه پیشرفت، انیمیشن چرخش و شیت ۸ فریمی گودوت
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {RELOAD_BUTTON_STYLES.map((style) => {
              const active = reloadStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() =>
                    setSelection((prev) => ({
                      ...prev,
                      reloadStyle: style.id as ReloadButtonStyleId,
                    }))
                  }
                  className={`group text-right p-3 bg-white rounded-xl border-2 transition-all ${
                    active
                      ? 'border-[#1F8A70] shadow-sm'
                      : 'border-[#DDE2EA] hover:border-[#B9C2D0]'
                  }`}
                >
                  <div
                    className={`relative overflow-hidden rounded-lg p-2 mb-2.5 flex items-center justify-center ${BG_CLASSES[previewBg]}`}
                  >
                    {(previewBg === 'dark' || previewBg === 'grass') && (
                      <>
                        <div
                          className="pointer-events-none absolute -top-4 -right-4 w-16 h-16 rounded-full blur-2xl opacity-35"
                          style={{ backgroundColor: theme.reloadAccent }}
                        />
                        <div
                          className="pointer-events-none absolute -bottom-4 -left-4 w-14 h-14 rounded-full blur-2xl opacity-25"
                          style={{ backgroundColor: theme.joystickAccent }}
                        />
                      </>
                    )}
                    <div className="relative z-10">
                      <ControlThumbCanvas
                        width={96}
                        deps={[style.id, theme]}
                        draw={(ctx, s, phase) =>
                          drawReloadButton(ctx, style.id, theme, s, false, undefined, phase)
                        }
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-xs font-extrabold text-[#181C26] truncate">
                      {style.nameFa}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        active
                          ? 'bg-[#E6F6F2] text-[#1F8A70]'
                          : 'bg-[#F0F2F6] text-[#5A6275]'
                      }`}
                    >
                      {style.tagFa}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5A6275] leading-snug line-clamp-2">
                    {style.descFa}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Godot 4 Script Preview Card */}
        <div className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#EDF0F5]">
            <button
              type="button"
              onClick={() => setShowScript((v) => !v)}
              className="inline-flex items-center gap-2 text-sm font-extrabold text-[#181C26] hover:text-[#E85D2A] transition-colors"
            >
              <Code2 className="w-4 h-4 text-[#1F8A70]" />
              <span>اسکریپت آماده Godot 4 (mobile_hud_controls.gd)</span>
              <span className="text-[11px] font-semibold text-[#5A6275]">
                {showScript ? '· پنهان کردن' : '· مشاهده کد'}
              </span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#2D3648] bg-[#F4F6F9] hover:bg-[#E8ECF3] border border-[#DDE2EA] rounded-lg transition-colors"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1F8A70]" />
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>کپی اسکریپت</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => downloadText('mobile_hud_controls.gd', godotScriptText)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#1F8A70] hover:bg-[#176F59] rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>دانلود .gd</span>
              </button>
            </div>
          </div>

          {showScript && (
            <pre
              dir="ltr"
              className="p-4 bg-[#0F172A] text-[#E2E8F0] text-[11px] leading-relaxed font-mono overflow-x-auto max-h-96"
            >
              {godotScriptText}
            </pre>
          )}
        </div>
      </section>
    </div>
  );
}

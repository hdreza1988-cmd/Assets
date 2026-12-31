import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Download, Grid2x2 } from 'lucide-react';
import {
  ANIMATIONS,
  ANIMATION_MAP,
  ExportDirectionMode,
  getExportDirections,
} from '../data/presets';
import { drawCharacterFrame } from '../engine/renderer';
import {
  downloadAnimationSheetPng,
  downloadMasterSheetPng,
  renderAnimationSheetCanvas,
  renderMasterSheetCanvas,
} from '../engine/spriteExport';
import { AnimationState, CellSize, CharacterConfig } from '../types/character';

interface SpriteSheetViewProps {
  config: CharacterConfig;
  cellSize: CellSize;
  dirMode: ExportDirectionMode;
  onDirModeChange: (mode: ExportDirectionMode) => void;
}

const SHEET_MODES: { id: ExportDirectionMode; label: string }[] = [
  { id: 16, label: '۱۶ جهت' },
  { id: 32, label: '۳۲ جهت' },
  { id: 8, label: '۸ جهت' },
  { id: 1, label: '۱ جهت (۳۶۰°)' },
];

export function SpriteSheetView({
  config,
  cellSize,
  dirMode,
  onDirModeChange,
}: SpriteSheetViewProps) {
  const [selected, setSelected] = useState<AnimationState | 'master'>('walk');
  const [showGrid, setShowGrid] = useState(true);
  const [hovered, setHovered] = useState<{
    anim: AnimationState;
    dir: number;
    frame: number;
  } | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const zoomCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const dirs = useMemo(() => getExportDirections(dirMode), [dirMode]);
  const dirCount = dirs.length;
  const isMaster = selected === 'master';
  const maxCols = useMemo(() => Math.max(...ANIMATIONS.map((a) => a.frameCount)), []);
  const cols = isMaster ? maxCols : ANIMATION_MAP[selected].frameCount;
  const rows = isMaster ? ANIMATIONS.length * dirCount : dirCount;

  const outW = cols * cellSize;
  const outH = rows * cellSize;
  const exceedsGodotLimit = outW > 16384 || outH > 16384;

  // Guard against overly huge preview canvases when inspecting 32-direction master sheets
  const previewMasterBlocked = isMaster && dirCount === 32;

  useEffect(() => {
    if (previewMasterBlocked) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const renderCell = isMaster
      ? dirCount === 16 ? 24 : 36
      : dirCount === 32 ? 32 : dirCount === 16 ? 40 : 52;
    const source = isMaster
      ? renderMasterSheetCanvas(config, renderCell as CellSize, { dirMode }).canvas
      : renderAnimationSheetCanvas(config, selected, renderCell as CellSize, { dirMode });

    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0);

    if (showGrid) {
      ctx.strokeStyle = 'rgba(24, 28, 38, 0.22)';
      ctx.lineWidth = 1;
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * renderCell + 0.5, 0);
        ctx.lineTo(c * renderCell + 0.5, canvas.height);
        ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        const heavy = isMaster && r % dirCount === 0;
        ctx.strokeStyle = heavy ? '#E85D2A' : 'rgba(24, 28, 38, 0.22)';
        ctx.lineWidth = heavy ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(0, r * renderCell + 0.5);
        ctx.lineTo(canvas.width, r * renderCell + 0.5);
        ctx.stroke();
      }

      ctx.font = `bold ${renderCell <= 26 ? 9 : 11}px JetBrains Mono, monospace`;
      for (let r = 0; r < rows; r++) {
        const dirIdx = r % dirCount;
        const d = dirs[dirIdx];
        const label =
          isMaster && dirIdx === 0
            ? `${ANIMATIONS[Math.floor(r / dirCount)].id.toUpperCase()} · ${d.code}`
            : d.code;
        const padW = isMaster && dirIdx === 0 ? 74 : Math.max(30, label.length * 7 + 8);
        ctx.fillStyle = 'rgba(24, 28, 38, 0.74)';
        ctx.fillRect(3, r * renderCell + 3, padW, renderCell <= 26 ? 13 : 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(label, 6, r * renderCell + (renderCell <= 26 ? 12 : 14.5));
      }
    }
  }, [config, selected, showGrid, isMaster, cols, rows, dirMode, dirCount, dirs, previewMasterBlocked]);

  useEffect(() => {
    if (!hovered) return;
    const canvas = zoomCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const safeDir = Math.max(0, Math.min(dirs.length - 1, hovered.dir));
    const sz = 148;
    canvas.width = sz;
    canvas.height = sz;
    ctx.clearRect(0, 0, sz, sz);
    drawCharacterFrame(
      ctx,
      sz / 2,
      sz / 2,
      132,
      config,
      hovered.anim,
      0,
      hovered.frame,
      dirs[safeDir].angleRad
    );
  }, [hovered, config, dirs]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    const c = Math.max(0, Math.min(cols - 1, Math.floor(xPct * cols)));
    const r = Math.max(0, Math.min(rows - 1, Math.floor(yPct * rows)));

    if (isMaster) {
      const animIdx = Math.floor(r / dirCount);
      const anim = ANIMATIONS[animIdx];
      const dir = r % dirCount;
      if (anim && c < anim.frameCount) {
        setHovered({ anim: anim.id, dir, frame: c });
      } else {
        setHovered(null);
      }
    } else {
      setHovered({ anim: selected, dir: r, frame: c });
    }
  };

  const safeHoveredDir = hovered ? Math.max(0, Math.min(dirs.length - 1, hovered.dir)) : 0;

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-5">
      {/* Selector & Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#DDE2EA] rounded-lg">
          {ANIMATIONS.map((anim) => {
            const active = selected === anim.id;
            return (
              <button
                key={anim.id}
                type="button"
                onClick={() => setSelected(anim.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#181C26] text-white'
                    : 'text-[#4A5264] hover:bg-[#F4F6F9] hover:text-[#181C26]'
                }`}
              >
                {anim.labelFa}
              </button>
            );
          })}
          <span className="w-px h-5 bg-[#E2E6EE] mx-1" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setSelected('master')}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
              isMaster
                ? 'bg-[#E85D2A] text-white'
                : 'text-[#E85D2A] hover:bg-[#E85D2A]/10'
            }`}
          >
            شیت جامع ({ANIMATIONS.length * dirCount} ردیف)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-white border border-[#DDE2EA] rounded-lg">
            {SHEET_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setHovered(null);
                  onDirModeChange(m.id);
                }}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                  dirMode === m.id
                    ? 'bg-[#E85D2A] text-white'
                    : 'text-[#4A5264] hover:bg-[#F4F6F9]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              showGrid
                ? 'border-[#181C26] bg-white text-[#181C26]'
                : 'border-[#DDE2EA] bg-white text-[#5A6275]'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
            <span>خطوط گرید</span>
          </button>

          <button
            type="button"
            disabled={exceedsGodotLimit}
            onClick={() =>
              isMaster
                ? downloadMasterSheetPng(config, cellSize, { dirMode })
                : downloadAnimationSheetPng(config, selected, cellSize, { dirMode })
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#181C26] hover:bg-[#2B3142] rounded-lg transition-colors whitespace-nowrap disabled:opacity-45"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              دانلود PNG ({outW}×{outH})
            </span>
          </button>
        </div>
      </div>

      {exceedsGodotLimit && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-[#FFF4E5] border border-[#F5C584] text-[#8A4B08] text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            ابعاد شیت ({outW}×{outH}px) از سقف بافت GPU گودوت (16384px) بیشتر است. یکی از انیمیشن‌های جداگانه را انتخاب و دانلود کنید (همه شیت‌های جداگانه ۳۲ جهته در گودوت پشتیبانی می‌شوند).
          </span>
        </div>
      )}

      {/* Main Sheet Preview + Hovered Cell Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-9 bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#ECEFF4] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#181C26]">
                {isMaster
                  ? `شیت کامل ۶ انیمیشن در ${dirCount} جهت`
                  : `شیت ${ANIMATION_MAP[selected].labelFa} در ${dirCount} جهت`}
              </span>
              <span className="text-[#B4BCCB]" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#5A6275]">
                {cols} ستون × {rows} ردیف
              </span>
              <span className="text-[#B4BCCB]" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#5A6275]">
                خروجی {outW}×{outH}px
              </span>
            </div>
            <span className="text-[#6D7688]">
              {dirCount === 1
                ? 'جهت: E (۰° — آماده چرخش ۳۶۰°)'
                : `گام زاویه: ${Math.round((360 / dirCount) * 100) / 100}°`}
            </span>
          </div>

          <div className="p-4 checker-bg overflow-auto max-h-[640px]">
            {previewMasterBlocked ? (
              <div className="py-16 px-6 text-center space-y-3 bg-white/90 rounded-lg border border-[#DDE2EA]">
                <p className="text-sm font-bold text-[#181C26]">
                  پیش‌نمایش هم‌زمان شیت جامع ۳۲ جهته (۱۹۲ ردیف) بسیار سنگین است
                </p>
                <p className="text-xs text-[#5A6275]">
                  برای بررسی فریم‌ها و دانلود تمیز برای گودوت، یکی از انیمیشن‌های بالا (ایستادن، حرکت، شلیک، ریلود، ضربه یا مرگ) را انتخاب کنید تا همه ۳۲ ردیف آن با جزئیات نمایش داده شوند.
                </p>
                <button
                  type="button"
                  onClick={() => setSelected('walk')}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#E85D2A] rounded-lg hover:bg-[#D14E1E]"
                >
                  مشاهده شیت حرکت (۳۲ ردیف)
                </button>
              </div>
            ) : (
              <canvas
                ref={previewCanvasRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setHovered(null)}
                className="max-w-full h-auto block mx-auto cursor-crosshair"
              />
            )}
          </div>
        </div>

        {/* Hovered Frame Zoom Inspector */}
        <aside className="xl:col-span-3 bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#ECEFF4]">
            <h3 className="text-xs font-bold text-[#181C26]">بازرسی سلول</h3>
          </div>

          <div className="p-4 space-y-4">
            <div className="aspect-square rounded-lg border border-[#DCE1EA] checker-bg flex items-center justify-center overflow-hidden">
              {hovered ? (
                <canvas ref={zoomCanvasRef} className="w-[148px] h-[148px]" />
              ) : (
                <p className="text-xs text-[#6D7688] text-center px-4">
                  ماوس را روی هر فریم از شیت ببرید تا نمای بزرگ آن نمایش داده شود.
                </p>
              )}
            </div>

            {hovered && (
              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-[#5A6275]">انیمیشن</dt>
                  <dd className="font-bold text-[#181C26]">
                    {ANIMATION_MAP[hovered.anim].labelFa}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#5A6275]">جهت</dt>
                  <dd className="font-bold text-[#181C26]">
                    {dirs[safeHoveredDir].labelFa}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#5A6275]">ردیف جهت</dt>
                  <dd className="font-mono tabular-nums font-bold text-[#E85D2A]">
                    {safeHoveredDir} ({dirs[safeHoveredDir].code})
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#5A6275]">شماره فریم</dt>
                  <dd className="font-mono tabular-nums font-bold text-[#181C26]">
                    {hovered.frame + 1} / {ANIMATION_MAP[hovered.anim].frameCount}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#5A6275]">مختصات در خروجی</dt>
                  <dd className="font-mono tabular-nums text-[#5A6275]">
                    {hovered.frame * cellSize},{' '}
                    {(isMaster
                      ? ANIMATIONS.findIndex((a) => a.id === hovered.anim) * dirCount + safeHoveredDir
                      : safeHoveredDir) * cellSize}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Download, Grid2x2 } from 'lucide-react';
import { ANIMATIONS, ANIMATION_MAP, DIRECTIONS } from '../data/presets';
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
}

export function SpriteSheetView({ config, cellSize }: SpriteSheetViewProps) {
  const [selected, setSelected] = useState<AnimationState | 'master'>('reload');
  const [showGrid, setShowGrid] = useState(true);
  const [hovered, setHovered] = useState<{
    anim: AnimationState;
    dir: number;
    frame: number;
  } | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const zoomCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isMaster = selected === 'master';
  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const cols = isMaster ? maxCols : ANIMATION_MAP[selected].frameCount;
  const rows = isMaster ? ANIMATIONS.length * DIRECTIONS.length : DIRECTIONS.length;

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const renderCell = isMaster ? 36 : 52;
    const source = isMaster
      ? renderMasterSheetCanvas(config, renderCell as CellSize).canvas
      : renderAnimationSheetCanvas(config, selected, renderCell as CellSize);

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
        const heavy = isMaster && r % 8 === 0;
        ctx.strokeStyle = heavy ? '#E85D2A' : 'rgba(24, 28, 38, 0.22)';
        ctx.lineWidth = heavy ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(0, r * renderCell + 0.5);
        ctx.lineTo(canvas.width, r * renderCell + 0.5);
        ctx.stroke();
      }

      // Row direction labels cleanly drawn at edge
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      for (let r = 0; r < rows; r++) {
        const dirIdx = r % 8;
        const d = DIRECTIONS[dirIdx];
        const label = isMaster && dirIdx === 0
          ? `${ANIMATIONS[Math.floor(r / 8)].id.toUpperCase()} · ${d.code}`
          : d.code;
        ctx.fillStyle = 'rgba(24, 28, 38, 0.72)';
        ctx.fillRect(4, r * renderCell + 4, isMaster && dirIdx === 0 ? 78 : 26, 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(label, 8, r * renderCell + 15.5);
      }
    }
  }, [config, selected, showGrid, isMaster, cols, rows]);

  useEffect(() => {
    if (!hovered) return;
    const canvas = zoomCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sz = 148;
    canvas.width = sz;
    canvas.height = sz;
    ctx.clearRect(0, 0, sz, sz);
    drawCharacterFrame(ctx, sz / 2, sz / 2, 132, config, hovered.anim, hovered.dir, hovered.frame);
  }, [hovered, config]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    const c = Math.max(0, Math.min(cols - 1, Math.floor(xPct * cols)));
    const r = Math.max(0, Math.min(rows - 1, Math.floor(yPct * rows)));

    if (isMaster) {
      const animIdx = Math.floor(r / 8);
      const anim = ANIMATIONS[animIdx];
      const dir = r % 8;
      if (c < anim.frameCount) {
        setHovered({ anim: anim.id, dir, frame: c });
      } else {
        setHovered(null);
      }
    } else {
      setHovered({ anim: selected, dir: r, frame: c });
    }
  };

  const outW = cols * cellSize;
  const outH = rows * cellSize;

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
            شیت جامع (همه ۴۸ ردیف)
          </button>
        </div>

        <div className="flex items-center gap-2">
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
            onClick={() =>
              isMaster
                ? downloadMasterSheetPng(config, cellSize)
                : downloadAnimationSheetPng(config, selected, cellSize)
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#181C26] hover:bg-[#2B3142] rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              دانلود PNG ({outW}×{outH})
            </span>
          </button>
        </div>
      </div>

      {/* Main Sheet Preview + Hovered Cell Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-9 bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#ECEFF4] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#181C26]">
                {isMaster
                  ? 'شیت کامل ۶ انیمیشن در ۸ جهت'
                  : `شیت ${ANIMATION_MAP[selected].labelFa} در ۸ جهت`}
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
            <span className="text-[#6D7688]">ترتیب ردیف‌ها: S, SE, E, NE, N, NW, W, SW</span>
          </div>

          <div className="p-4 checker-bg overflow-auto max-h-[640px]">
            <canvas
              ref={previewCanvasRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHovered(null)}
              className="max-w-full h-auto block mx-auto cursor-crosshair"
            />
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
                    {DIRECTIONS[hovered.dir].labelFa} ({DIRECTIONS[hovered.dir].code})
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
                      ? ANIMATIONS.findIndex((a) => a.id === hovered.anim) * 8 + hovered.dir
                      : hovered.dir) * cellSize}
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

import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileJson, FolderArchive, Image as ImageIcon } from 'lucide-react';
import {
  ANIMATIONS,
  ANIMATION_MAP,
  DIRECTIONS,
  TOTAL_ALL_FRAMES,
  TOTAL_FRAMES_PER_DIR,
} from '../data/presets';
import {
  downloadAnimationSheetPng,
  downloadCompleteZipBundle,
  downloadJsonAtlas,
  downloadMasterSheetPng,
  renderMasterSheetCanvas,
} from '../engine/spriteExport';
import { CellSize, CharacterConfig } from '../types/character';

interface ExportViewProps {
  config: CharacterConfig;
  cellSize: CellSize;
}

type EngineGuide = 'godot' | 'unity' | 'phaser' | 'canvas';

export function ExportView({ config, cellSize }: ExportViewProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [guide, setGuide] = useState<EngineGuide>('godot');
  const [copied, setCopied] = useState(false);

  const atlasSample = useMemo(() => {
    const { atlas } = renderMasterSheetCanvas(config, cellSize);
    return atlas;
  }, [config, cellSize]);

  const jsonPreviewText = useMemo(() => {
    const trimmed = {
      meta: atlasSample.meta,
      frames: atlasSample.frames.slice(0, 6),
    };
    return JSON.stringify(trimmed, null, 2) + '\n// ... سایر فریم‌ها در فایل دانلودشده قرار دارند';
  }, [atlasSample]);

  const maxCols = useMemo(() => Math.max(...ANIMATIONS.map((a) => a.frameCount)), []);
  const totalRows = ANIMATIONS.length * DIRECTIONS.length;
  const walkAnim = ANIMATION_MAP.walk;

  const guideSnippets: Record<EngineGuide, { label: string; code: string }> = {
    godot: {
      label: 'Godot 4',
      code: `# تنظیم Sprite2D یا AnimatedSprite2D
# شیت جامع: hframes = ${maxCols} , vframes = ${totalRows}
# اندازه هر سلول: ${cellSize}x${cellSize} px
const DIRS = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"]
const ROW_OFFSET = {
  "idle": 0,    # ${ANIMATION_MAP.idle.frameCount} فریم
  "walk": 8,    # ${ANIMATION_MAP.walk.frameCount} فریم
  "shoot": 16,  # ${ANIMATION_MAP.shoot.frameCount} فریم
  "reload": 24, # ${ANIMATION_MAP.reload.frameCount} فریم
  "hit": 32,    # ${ANIMATION_MAP.hit.frameCount} فریم
  "death": 40,  # ${ANIMATION_MAP.death.frameCount} فریم
}

func get_frame_index(anim: String, dir_index: int, frame_i: int) -> int:
  return (ROW_OFFSET[anim] + dir_index) * ${maxCols} + frame_i`,
    },
    unity: {
      label: 'Unity 2D',
      code: `// Sprite Mode: Multiple -> Slice Type: Grid By Cell Size
// Pixel Size: X = ${cellSize}, Y = ${cellSize}
// Pivot: Center (0.5, 0.5)
// ترتیب ردیف‌ها برای هر انیمیشن:
// S(0), SE(1), E(2), NE(3), N(4), NW(5), W(6), SW(7)
// پیشنهاد: از شیت‌های جداگانه داخل پوشه /sheets در فایل ZIP استفاده کنید.`,
    },
    phaser: {
      label: 'Phaser 3',
      code: `// preload()
this.load.spritesheet('${config.id}_walk', '${config.id}_walk_8dir_${cellSize}px.png', {
  frameWidth: ${cellSize},
  frameHeight: ${cellSize},
});

// create() — ساخت انیمیشن ۸ جهت برای walk
const dirs = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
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
});`,
    },
    canvas: {
      label: 'HTML5 Canvas',
      code: `// رسم یک فریم از شیت جامع (${maxCols} ستون × ${totalRows} ردیف)
const CELL = ${cellSize};
const ROW_START = { idle: 0, walk: 8, shoot: 16, reload: 24, hit: 32, death: 40 };

function drawSprite(ctx, img, anim, dirIdx, frameIdx, x, y, drawSize) {
  const sx = frameIdx * CELL;
  const sy = (ROW_START[anim] + dirIdx) * CELL;
  ctx.drawImage(img, sx, sy, CELL, CELL, x - drawSize/2, y - drawSize/2, drawSize, drawSize);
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
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-6 max-w-5xl">
      {/* Primary Complete Bundle Card */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-base font-extrabold text-[#181C26]">
            پکیج کامل کاراکتر «{config.name}»
          </h2>
          <p className="text-xs text-[#5A6275] leading-relaxed">
            شامل شیت جامع شفاف PNG، ۶ شیت جداگانه برای هر انیمیشن (هر کدام ۸ جهت)، فایل مختصات JSON و راهنمای متنی.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#4A5264] pt-1">
            <span>{DIRECTIONS.length} جهت</span>
            <span className="text-[#C5CCD8]" aria-hidden="true">·</span>
            <span>{TOTAL_FRAMES_PER_DIR} فریم در هر جهت</span>
            <span className="text-[#C5CCD8]" aria-hidden="true">·</span>
            <span>{TOTAL_ALL_FRAMES} فریم کل</span>
            <span className="text-[#C5CCD8]" aria-hidden="true">·</span>
            <span>{cellSize}×{cellSize}px</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => runAction('zip', () => downloadCompleteZipBundle(config, cellSize))}
          disabled={busyKey === 'zip'}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <FolderArchive className="w-4 h-4" />
          <span>{busyKey === 'zip' ? 'در حال آماده‌سازی…' : 'دانلود پکیج کامل ZIP'}</span>
        </button>
      </section>

      {/* Master Sheet + JSON Downloads */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#181C26]">شیت جامع (PNG شفاف)</h3>
            <p className="text-xs font-mono tabular-nums text-[#5A6275] mt-1">
              {maxCols}×{totalRows} سلول · {maxCols * cellSize}×{totalRows * cellSize}px
            </p>
          </div>
          <button
            type="button"
            onClick={() => runAction('master', () => downloadMasterSheetPng(config, cellSize))}
            disabled={busyKey === 'master'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#181C26] hover:bg-[#2B3142] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>دانلود PNG</span>
          </button>
        </section>

        <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#181C26]">فایل اطلس مختصات (JSON)</h3>
            <p className="text-xs font-mono tabular-nums text-[#5A6275] mt-1">
              {TOTAL_ALL_FRAMES} فریم با نقطه محور (0.5, 0.5)
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              runAction('json', () => downloadJsonAtlas(atlasSample, `${config.id}_atlas.json`))
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>دانلود JSON</span>
          </button>
        </section>
      </div>

      {/* Individual 8-Direction Sheets Table */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4]">
          <h3 className="text-sm font-bold text-[#181C26]">
            دانلود جداگانه هر انیمیشن (۸ ردیف برای ۸ جهت)
          </h3>
        </div>
        <div className="divide-y divide-[#ECEFF4]">
          {ANIMATIONS.map((anim) => {
            const w = anim.frameCount * cellSize;
            const h = DIRECTIONS.length * cellSize;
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
                    {anim.frameCount}×8 فریم · {w}×{h}px
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(anim.id, () => downloadAnimationSheetPng(config, anim.id, cellSize))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود PNG</span>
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

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-md transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#1F8A70]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'کپی شد' : 'کپی کد'}</span>
          </button>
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
    </div>
  );
}

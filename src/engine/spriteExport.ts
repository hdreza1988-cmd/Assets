import JSZip from 'jszip';
import {
  ANIMATIONS,
  ANIMATION_MAP,
  ExportDirectionMode,
  getExportDirections,
} from '../data/presets';
import { AnimationState, CellSize, CharacterConfig } from '../types/character';
import { drawCharacterFrame } from './renderer';

export interface SpriteExportOptions {
  dirMode?: ExportDirectionMode;
  hideShadow?: boolean;
}

export interface AtlasFrameEntry {
  filename: string;
  animation: AnimationState;
  direction: string;
  directionIndex: number;
  angleDeg: number;
  frameIndex: number;
  frame: { x: number; y: number; w: number; h: number };
  pivot: { x: number; y: number };
}

export interface SpriteSheetAtlas {
  meta: {
    app: string;
    characterName: string;
    camera: string;
    cellSize: number;
    directionMode: string;
    directionCount: number;
    angleStepDeg: number;
    directions: string[];
    shadowIncluded: boolean;
    godotRotationHint: string;
    animations: Record<
      string,
      {
        label: string;
        frameCount: number;
        fps: number;
        loop: boolean;
        rowStart?: number;
      }
    >;
    size: { w: number; h: number };
  };
  frames: AtlasFrameEntry[];
}

function resolveExportConfig(config: CharacterConfig, options?: SpriteExportOptions): CharacterConfig {
  if (options?.hideShadow) {
    return { ...config, showShadow: false };
  }
  return config;
}

export function getDirTag(mode: ExportDirectionMode): string {
  if (mode === 1) return '1dir_360';
  if (mode === 16) return '16dir';
  if (mode === 32) return '32dir';
  return '8dir';
}

function radToDegRounded(rad: number): number {
  return Math.round(((rad * 180) / Math.PI) * 100) / 100;
}

/** Generates a complete Godot 4 GDScript tailored to the selected direction mode and sheet sizes */
export function buildGodotControllerScript(
  config: CharacterConfig,
  cellSize: CellSize,
  mode: ExportDirectionMode
): string {
  const dirs = getExportDirections(mode);
  const tag = getDirTag(mode);
  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * dirs.length;
  const masterExceedsLimit = totalRows * cellSize > 16384 || maxCols * cellSize > 16384;
  const rowOffsets = ANIMATIONS.map((a, idx) => `  "${a.id}": ${idx * dirs.length}, # ${a.frameCount} فریم @ ${a.defaultFps} FPS`).join('\n');
  const frameCounts = ANIMATIONS.map((a) => `  "${a.id}": ${a.frameCount},`).join('\n');
  const animFps = ANIMATIONS.map((a) => `  "${a.id}": ${a.defaultFps}.0,`).join('\n');

  if (mode === 1) {
    return `extends CharacterBody2D
# حالت ۱ جهت (چرخش ۳۶۰° واقعی بدون هیچ فاصله یا پرش)
# روی Sprite2D تنظیم کنید: hframes = ${maxCols}, vframes = ${totalRows}
# اندازه هر سلول: ${cellSize}x${cellSize} px | جهت پیش‌فرض فریم: شرق (0 رادیان)

@onready var sprite: Sprite2D = $Sprite2D

const MAX_COLS := ${maxCols}
const SPEED := 240.0
const ROW_OFFSET := {
${rowOffsets}
}
const FRAME_COUNT := {
${frameCounts}
}
const ANIM_FPS := {
${animFps}
}

var current_anim := "idle"
var anim_time := 0.0

func _physics_process(delta: float) -> void:
\tvar input_dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
\tvelocity = input_dir * SPEED
\tmove_and_slide()

\t# چرخش کامل ۳۶۰ درجه بدون هیچ فاصله بین جهت‌ها
\tif input_dir != Vector2.ZERO:
\t\tsprite.rotation = input_dir.angle()
\t\tcurrent_anim = "walk"
\telse:
\t\tcurrent_anim = "idle"

\t# برای هدف‌گیری با موس:
\t# sprite.look_at(get_global_mouse_position())

\tanim_time += delta * ANIM_FPS[current_anim]
\tvar frame_i := int(anim_time) % FRAME_COUNT[current_anim]
\tsprite.frame = ROW_OFFSET[current_anim] * MAX_COLS + frame_i`;
  }

  const angleStep = Math.round((360 / dirs.length) * 100) / 100;

  if (masterExceedsLimit) {
    const texExports = ANIMATIONS.map(
      (a) => `@export var tex_${a.id}: Texture2D # sheets/${config.id}_${a.id}_${tag}_${cellSize}px.png (${a.frameCount}x${dirs.length})`
    ).join('\n');
    const sheetMap = ANIMATIONS.map((a) => `  "${a.id}": { "tex": tex_${a.id}, "cols": ${a.frameCount}, "fps": ${a.defaultFps}.0 },`).join('\n');

    return `extends CharacterBody2D
# حالت ${dirs.length} جهت پیشرفته (گام زاویه ${angleStep}° — پوشش کامل ۳۶۰° بدون فاصله)
# چون شیت جامع از سقف بافت GPU گودوت (16384px) بزرگ‌تر است، شیت‌های جداگانه پوشه /sheets بارگذاری می‌شوند.

@onready var sprite: Sprite2D = $Sprite2D

${texExports}

const DIR_COUNT := ${dirs.length}
const SPEED := 240.0
const DIRS := [${dirs.map((d) => `"${d.code}"`).join(', ')}]

var anim_data := {}
var current_anim := "idle"
var facing := Vector2.DOWN
var anim_time := 0.0

func _ready() -> void:
\tanim_data = {
${sheetMap}
\t}

# تبدیل پیوسته هر زاویه ۳۶۰ درجه به نزدیک‌ترین ردیف (صفر نقطه کور بین بالا و بالا-چپ!)
func angle_to_row(dir: Vector2) -> int:
\tvar step := TAU / float(DIR_COUNT)
\tvar idx := roundi((PI * 0.5 - dir.angle()) / step)
\treturn posmod(idx, DIR_COUNT)

func _physics_process(delta: float) -> void:
\tvar input_dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
\tvelocity = input_dir * SPEED
\tmove_and_slide()

\tif input_dir != Vector2.ZERO:
\t\tfacing = input_dir.normalized()
\t\tcurrent_anim = "walk"
\telse:
\t\tcurrent_anim = "idle"

\tvar meta: Dictionary = anim_data[current_anim]
\tvar tex: Texture2D = meta["tex"]
\tif tex == null:
\t\treturn
\tif sprite.texture != tex:
\t\tsprite.texture = tex
\t\tsprite.hframes = meta["cols"]
\t\tsprite.vframes = DIR_COUNT

\tvar row := angle_to_row(facing)
\tanim_time += delta * float(meta["fps"])
\tvar frame_i := int(anim_time) % int(meta["cols"])
\tsprite.frame = row * int(meta["cols"]) + frame_i`;
  }

  return `extends CharacterBody2D
# حالت ${dirs.length} جهت پیشرفته (گام زاویه ${angleStep}° — پوشش کامل ۳۶۰° بدون فاصله)
# روی Sprite2D تنظیم کنید: hframes = ${maxCols}, vframes = ${totalRows}
# اندازه هر سلول: ${cellSize}x${cellSize} px

@onready var sprite: Sprite2D = $Sprite2D

const DIR_COUNT := ${dirs.length}
const MAX_COLS := ${maxCols}
const SPEED := 240.0
const DIRS := [${dirs.map((d) => `"${d.code}"`).join(', ')}]
const ROW_OFFSET := {
${rowOffsets}
}
const FRAME_COUNT := {
${frameCounts}
}
const ANIM_FPS := {
${animFps}
}

var current_anim := "idle"
var facing := Vector2.DOWN
var anim_time := 0.0

# تبدیل پیوسته هر زاویه ۳۶۰ درجه به نزدیک‌ترین ردیف (صفر نقطه کور بین جهت‌ها)
func angle_to_row(dir: Vector2) -> int:
\tvar step := TAU / float(DIR_COUNT)
\tvar idx := roundi((PI * 0.5 - dir.angle()) / step)
\treturn posmod(idx, DIR_COUNT)

func _physics_process(delta: float) -> void:
\tvar input_dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
\tvelocity = input_dir * SPEED
\tmove_and_slide()

\tif input_dir != Vector2.ZERO:
\t\tfacing = input_dir.normalized()
\t\tcurrent_anim = "walk"
\telse:
\t\tcurrent_anim = "idle"

\tvar row := angle_to_row(facing)
\tanim_time += delta * ANIM_FPS[current_anim]
\tvar frame_i := int(anim_time) % FRAME_COUNT[current_anim]
\tsprite.frame = (ROW_OFFSET[current_anim] + row) * MAX_COLS + frame_i`;
}

/** Renders a single frame to an offscreen canvas with transparent background */
export function renderSingleFrameCanvas(
  config: CharacterConfig,
  state: AnimationState,
  dirIndex: number,
  frameIndex: number,
  cellSize: CellSize,
  options?: SpriteExportOptions
): HTMLCanvasElement {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const dir = dirs[Math.max(0, Math.min(dirs.length - 1, dirIndex))];
  const drawCfg = resolveExportConfig(config, options);
  const canvas = document.createElement('canvas');
  canvas.width = cellSize;
  canvas.height = cellSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawCharacterFrame(
      ctx,
      cellSize / 2,
      cellSize / 2,
      cellSize,
      drawCfg,
      state,
      0,
      frameIndex,
      dir.angleRad
    );
  }
  return canvas;
}

/** Renders one animation sprite sheet: 1, 8, 16, or 32 rows x N frame columns */
export function renderAnimationSheetCanvas(
  config: CharacterConfig,
  state: AnimationState,
  cellSize: CellSize,
  options?: SpriteExportOptions
): HTMLCanvasElement {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const drawCfg = resolveExportConfig(config, options);
  const anim = ANIMATION_MAP[state];
  const cols = anim.frameCount;
  const rows = dirs.length;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellSize;
  canvas.height = rows * cellSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let r = 0; r < rows; r++) {
      const dir = dirs[r];
      for (let c = 0; c < cols; c++) {
        drawCharacterFrame(
          ctx,
          c * cellSize + cellSize / 2,
          r * cellSize + cellSize / 2,
          cellSize,
          drawCfg,
          state,
          0,
          c,
          dir.angleRad
        );
      }
    }
  }
  return canvas;
}

/** Lightweight atlas builder (no canvas rendering) for instant UI preview & JSON export */
export function buildMasterAtlas(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions
): SpriteSheetAtlas {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * dirs.length;

  const frames: AtlasFrameEntry[] = [];
  const animMeta: SpriteSheetAtlas['meta']['animations'] = {};
  let currentRow = 0;

  for (const anim of ANIMATIONS) {
    animMeta[anim.id] = {
      label: anim.labelFa,
      frameCount: anim.frameCount,
      fps: anim.defaultFps,
      loop: anim.loop,
      rowStart: currentRow,
    };

    for (let d = 0; d < dirs.length; d++) {
      const dir = dirs[d];
      for (let f = 0; f < anim.frameCount; f++) {
        frames.push({
          filename: `${config.id}_${anim.id}_${dir.code}_${String(f).padStart(2, '0')}.png`,
          animation: anim.id,
          direction: dir.code,
          directionIndex: d,
          angleDeg: radToDegRounded(dir.angleRad),
          frameIndex: f,
          frame: { x: f * cellSize, y: (currentRow + d) * cellSize, w: cellSize, h: cellSize },
          pivot: { x: 0.5, y: 0.5 },
        });
      }
    }
    currentRow += dirs.length;
  }

  return {
    meta: {
      app: 'Top-Down Cartoon Character Studio',
      characterName: config.name,
      camera: 'top-down-90deg',
      cellSize,
      directionMode: mode === 1 ? '360deg-rotatable-east' : `${mode}-dir-fixed`,
      directionCount: dirs.length,
      angleStepDeg: mode === 1 ? 0 : Math.round((360 / dirs.length) * 100) / 100,
      directions: dirs.map((d) => d.code),
      shadowIncluded: !options?.hideShadow && config.showShadow,
      godotRotationHint:
        mode === 1
          ? 'Single row facing East (0 rad). Set sprite.rotation = move_dir.angle() for smooth 360-degree movement with zero gaps.'
          : `Use posmod(roundi((PI * 0.5 - dir.angle()) / (TAU / ${dirs.length})), ${dirs.length}) for gapless nearest-direction snapping.`,
      animations: animMeta,
      size: { w: maxCols * cellSize, h: totalRows * cellSize },
    },
    frames,
  };
}

/**
 * Renders the Master Combined Sprite Sheet:
 * (6 animations × dirCount rows stacked vertically) × maxFrames columns.
 */
export function renderMasterSheetCanvas(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions
): { canvas: HTMLCanvasElement; atlas: SpriteSheetAtlas } {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const drawCfg = resolveExportConfig(config, options);
  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * dirs.length;
  const canvas = document.createElement('canvas');
  canvas.width = maxCols * cellSize;
  canvas.height = totalRows * cellSize;
  const ctx = canvas.getContext('2d');

  let currentRow = 0;
  for (const anim of ANIMATIONS) {
    for (let d = 0; d < dirs.length; d++) {
      const dir = dirs[d];
      for (let f = 0; f < anim.frameCount; f++) {
        const x = f * cellSize;
        const y = (currentRow + d) * cellSize;
        if (ctx) {
          drawCharacterFrame(
            ctx,
            x + cellSize / 2,
            y + cellSize / 2,
            cellSize,
            drawCfg,
            anim.id,
            0,
            f,
            dir.angleRad
          );
        }
      }
    }
    currentRow += dirs.length;
  }

  return { canvas, atlas: buildMasterAtlas(config, cellSize, options) };
}

export function buildSingleAnimationAtlas(
  config: CharacterConfig,
  state: AnimationState,
  cellSize: CellSize,
  options?: SpriteExportOptions
): SpriteSheetAtlas {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const anim = ANIMATION_MAP[state];
  const frames: AtlasFrameEntry[] = [];
  for (let d = 0; d < dirs.length; d++) {
    const dir = dirs[d];
    for (let f = 0; f < anim.frameCount; f++) {
      frames.push({
        filename: `${config.id}_${anim.id}_${dir.code}_${String(f).padStart(2, '0')}.png`,
        animation: anim.id,
        direction: dir.code,
        directionIndex: d,
        angleDeg: radToDegRounded(dir.angleRad),
        frameIndex: f,
        frame: { x: f * cellSize, y: d * cellSize, w: cellSize, h: cellSize },
        pivot: { x: 0.5, y: 0.5 },
      });
    }
  }
  return {
    meta: {
      app: 'Top-Down Cartoon Character Studio',
      characterName: config.name,
      camera: 'top-down-90deg',
      cellSize,
      directionMode: mode === 1 ? '360deg-rotatable-east' : `${mode}-dir-fixed`,
      directionCount: dirs.length,
      angleStepDeg: mode === 1 ? 0 : Math.round((360 / dirs.length) * 100) / 100,
      directions: dirs.map((d) => d.code),
      shadowIncluded: !options?.hideShadow && config.showShadow,
      godotRotationHint:
        mode === 1
          ? 'Single row facing East (0 rad). Set sprite.rotation = move_dir.angle() for smooth 360-degree movement with zero gaps.'
          : `Use posmod(roundi((PI * 0.5 - dir.angle()) / (TAU / ${dirs.length})), ${dirs.length}) for gapless nearest-direction snapping.`,
      animations: {
        [anim.id]: {
          label: anim.labelFa,
          frameCount: anim.frameCount,
          fps: anim.defaultFps,
          loop: anim.loop,
          rowStart: 0,
        },
      },
      size: { w: anim.frameCount * cellSize, h: dirs.length * cellSize },
    },
    frames,
  };
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export PNG'));
    }, 'image/png');
  });
}

export async function downloadSingleFramePng(
  config: CharacterConfig,
  state: AnimationState,
  dirIndex: number,
  frameIndex: number,
  cellSize: CellSize,
  options?: SpriteExportOptions
) {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const dir = dirs[Math.max(0, Math.min(dirs.length - 1, dirIndex))];
  const canvas = renderSingleFrameCanvas(config, state, dirIndex, frameIndex, cellSize, options);
  const blob = await canvasToBlob(canvas);
  triggerBlobDownload(blob, `${config.id}_${state}_${dir.code}_${String(frameIndex).padStart(2, '0')}.png`);
}

export async function downloadAnimationSheetPng(
  config: CharacterConfig,
  state: AnimationState,
  cellSize: CellSize,
  options?: SpriteExportOptions
) {
  const mode = options?.dirMode ?? 8;
  const tag = getDirTag(mode);
  const canvas = renderAnimationSheetCanvas(config, state, cellSize, options);
  const blob = await canvasToBlob(canvas);
  triggerBlobDownload(blob, `${config.id}_${state}_${tag}_${cellSize}px.png`);
}

export async function downloadMasterSheetPng(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions
) {
  const mode = options?.dirMode ?? 8;
  const tag = getDirTag(mode);
  const { canvas } = renderMasterSheetCanvas(config, cellSize, options);
  const blob = await canvasToBlob(canvas);
  triggerBlobDownload(blob, `${config.id}_master_all_${tag}_${cellSize}px.png`);
}

export function downloadJsonAtlas(atlas: SpriteSheetAtlas, filename: string) {
  const blob = new Blob([JSON.stringify(atlas, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, filename);
}

export function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, filename);
}

export async function downloadCompleteZipBundle(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions
) {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const tag = getDirTag(mode);
  const zip = new JSZip();
  const sheetsFolder = zip.folder('sheets');

  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * dirs.length;
  const masterHeightPx = totalRows * cellSize;
  const masterWidthPx = maxCols * cellSize;
  const masterAtlas = buildMasterAtlas(config, cellSize, options);
  zip.file(`${config.id}_${tag}_atlas.json`, JSON.stringify(masterAtlas, null, 2));
  zip.file(`godot_player_${tag}.gd`, buildGodotControllerScript(config, cellSize, mode));

  // Skip oversized master sheet (>16384px exceeds Godot's GPU texture limit)
  const includeMasterPng = masterHeightPx <= 16384 && masterWidthPx <= 16384;
  if (includeMasterPng) {
    const { canvas: masterCanvas } = renderMasterSheetCanvas(config, cellSize, options);
    const masterBlob = await canvasToBlob(masterCanvas);
    zip.file(`${config.id}_master_all_${tag}_${cellSize}px.png`, masterBlob);
  }

  for (const anim of ANIMATIONS) {
    const animCanvas = renderAnimationSheetCanvas(config, anim.id, cellSize, options);
    const animBlob = await canvasToBlob(animCanvas);
    const animAtlas = buildSingleAnimationAtlas(config, anim.id, cellSize, options);
    sheetsFolder?.file(`${config.id}_${anim.id}_${tag}_${cellSize}px.png`, animBlob);
    sheetsFolder?.file(`${config.id}_${anim.id}_${tag}_atlas.json`, JSON.stringify(animAtlas, null, 2));
  }

  const angleStep = mode === 1 ? 0 : Math.round((360 / dirs.length) * 100) / 100;
  const readme = [
    `Top-Down Cartoon Character Pack (${mode === 1 ? '360° Godot Rotatable - 1 Row East' : `${mode} Directions (${angleStep}° step)`})`,
    `Character: ${config.name} (${config.id})`,
    `Camera: 90° Top-Down Overhead`,
    `Cell Size: ${cellSize}x${cellSize} px`,
    `Shadow Included: ${!options?.hideShadow && config.showShadow ? 'Yes' : 'No'}`,
    `Row Order (0..${dirs.length - 1}): ${dirs.map((d) => d.code).join(', ')}`,
    ``,
    mode === 1
      ? `Godot 4 360° Setup: See godot_player_${tag}.gd — rotates Sprite2D via sprite.rotation = move_dir.angle().`
      : `Godot 4 Gapless Direction Snapping: See godot_player_${tag}.gd — uses posmod(roundi((PI * 0.5 - dir.angle()) / (TAU / ${dirs.length})), ${dirs.length}).`,
    ``,
    `Included Animations:`,
    ...ANIMATIONS.map((a) => `- ${a.id} (${a.labelFa}): ${a.frameCount} frames @ ${a.defaultFps} FPS (loop: ${a.loop})`),
    ``,
    includeMasterPng
      ? `Master Sheet Layout: ${maxCols} columns × ${totalRows} rows (${ANIMATIONS.length} animations stacked, ${dirs.length} row(s) each).`
      : `Note: Master sheet skipped because ${masterWidthPx}x${masterHeightPx}px exceeds 16384px GPU texture limit. Use individual sheets inside /sheets/ with godot_player_${tag}.gd.`,
    `Individual Sheets: Inside /sheets/ folder with matching JSON atlas files.`,
  ].join('\n');
  zip.file('README.txt', readme);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `${config.id}_topdown_${tag}_pack_${cellSize}px.zip`);
}

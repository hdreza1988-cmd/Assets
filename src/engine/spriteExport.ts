import JSZip from 'jszip';
import { ANIMATIONS, ANIMATION_MAP, DIRECTIONS } from '../data/presets';
import { AnimationState, CellSize, CharacterConfig } from '../types/character';
import { drawCharacterFrame } from './renderer';

export interface AtlasFrameEntry {
  filename: string;
  animation: AnimationState;
  direction: string;
  directionIndex: number;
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
    directions: string[];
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

/** Renders a single frame to an offscreen canvas with transparent background */
export function renderSingleFrameCanvas(
  config: CharacterConfig,
  state: AnimationState,
  dirIndex: number,
  frameIndex: number,
  cellSize: CellSize
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = cellSize;
  canvas.height = cellSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawCharacterFrame(ctx, cellSize / 2, cellSize / 2, cellSize, config, state, dirIndex, frameIndex);
  }
  return canvas;
}

/** Renders one animation sprite sheet: 8 rows (S, SE, E, NE, N, NW, W, SW) x N frame columns */
export function renderAnimationSheetCanvas(
  config: CharacterConfig,
  state: AnimationState,
  cellSize: CellSize
): HTMLCanvasElement {
  const anim = ANIMATION_MAP[state];
  const cols = anim.frameCount;
  const rows = DIRECTIONS.length;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellSize;
  canvas.height = rows * cellSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        drawCharacterFrame(
          ctx,
          c * cellSize + cellSize / 2,
          r * cellSize + cellSize / 2,
          cellSize,
          config,
          state,
          r,
          c
        );
      }
    }
  }
  return canvas;
}

/**
 * Renders the Master Combined Sprite Sheet:
 * 48 rows (6 animations × 8 directions stacked vertically) × maxFrames columns (8 cols).
 */
export function renderMasterSheetCanvas(
  config: CharacterConfig,
  cellSize: CellSize
): { canvas: HTMLCanvasElement; atlas: SpriteSheetAtlas } {
  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * DIRECTIONS.length;
  const canvas = document.createElement('canvas');
  canvas.width = maxCols * cellSize;
  canvas.height = totalRows * cellSize;
  const ctx = canvas.getContext('2d');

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

    for (let d = 0; d < DIRECTIONS.length; d++) {
      const dir = DIRECTIONS[d];
      for (let f = 0; f < anim.frameCount; f++) {
        const x = f * cellSize;
        const y = (currentRow + d) * cellSize;
        if (ctx) {
          drawCharacterFrame(
            ctx,
            x + cellSize / 2,
            y + cellSize / 2,
            cellSize,
            config,
            anim.id,
            d,
            f
          );
        }
        frames.push({
          filename: `${config.id}_${anim.id}_${dir.code}_${String(f).padStart(2, '0')}.png`,
          animation: anim.id,
          direction: dir.code,
          directionIndex: d,
          frameIndex: f,
          frame: { x, y, w: cellSize, h: cellSize },
          pivot: { x: 0.5, y: 0.5 },
        });
      }
    }
    currentRow += DIRECTIONS.length;
  }

  const atlas: SpriteSheetAtlas = {
    meta: {
      app: 'Top-Down 8-Dir Cartoon Character Studio',
      characterName: config.name,
      camera: 'top-down-90deg',
      cellSize,
      directions: DIRECTIONS.map((d) => d.code),
      animations: animMeta,
      size: { w: canvas.width, h: canvas.height },
    },
    frames,
  };

  return { canvas, atlas };
}

export function buildSingleAnimationAtlas(
  config: CharacterConfig,
  state: AnimationState,
  cellSize: CellSize
): SpriteSheetAtlas {
  const anim = ANIMATION_MAP[state];
  const frames: AtlasFrameEntry[] = [];
  for (let d = 0; d < DIRECTIONS.length; d++) {
    const dir = DIRECTIONS[d];
    for (let f = 0; f < anim.frameCount; f++) {
      frames.push({
        filename: `${config.id}_${anim.id}_${dir.code}_${String(f).padStart(2, '0')}.png`,
        animation: anim.id,
        direction: dir.code,
        directionIndex: d,
        frameIndex: f,
        frame: { x: f * cellSize, y: d * cellSize, w: cellSize, h: cellSize },
        pivot: { x: 0.5, y: 0.5 },
      });
    }
  }
  return {
    meta: {
      app: 'Top-Down 8-Dir Cartoon Character Studio',
      characterName: config.name,
      camera: 'top-down-90deg',
      cellSize,
      directions: DIRECTIONS.map((d) => d.code),
      animations: {
        [anim.id]: {
          label: anim.labelFa,
          frameCount: anim.frameCount,
          fps: anim.defaultFps,
          loop: anim.loop,
          rowStart: 0,
        },
      },
      size: { w: anim.frameCount * cellSize, h: DIRECTIONS.length * cellSize },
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
  cellSize: CellSize
) {
  const dir = DIRECTIONS[dirIndex];
  const canvas = renderSingleFrameCanvas(config, state, dirIndex, frameIndex, cellSize);
  const blob = await canvasToBlob(canvas);
  triggerBlobDownload(blob, `${config.id}_${state}_${dir.code}_${String(frameIndex).padStart(2, '0')}.png`);
}

export async function downloadAnimationSheetPng(
  config: CharacterConfig,
  state: AnimationState,
  cellSize: CellSize
) {
  const canvas = renderAnimationSheetCanvas(config, state, cellSize);
  const blob = await canvasToBlob(canvas);
  triggerBlobDownload(blob, `${config.id}_${state}_8dir_${cellSize}px.png`);
}

export async function downloadMasterSheetPng(config: CharacterConfig, cellSize: CellSize) {
  const { canvas } = renderMasterSheetCanvas(config, cellSize);
  const blob = await canvasToBlob(canvas);
  triggerBlobDownload(blob, `${config.id}_master_all_8dir_${cellSize}px.png`);
}

export function downloadJsonAtlas(atlas: SpriteSheetAtlas, filename: string) {
  const blob = new Blob([JSON.stringify(atlas, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, filename);
}

export async function downloadCompleteZipBundle(config: CharacterConfig, cellSize: CellSize) {
  const zip = new JSZip();
  const sheetsFolder = zip.folder('sheets');
  const { canvas: masterCanvas, atlas: masterAtlas } = renderMasterSheetCanvas(config, cellSize);
  const masterBlob = await canvasToBlob(masterCanvas);
  zip.file(`${config.id}_master_all_8dir_${cellSize}px.png`, masterBlob);
  zip.file(`${config.id}_atlas.json`, JSON.stringify(masterAtlas, null, 2));

  for (const anim of ANIMATIONS) {
    const animCanvas = renderAnimationSheetCanvas(config, anim.id, cellSize);
    const animBlob = await canvasToBlob(animCanvas);
    const animAtlas = buildSingleAnimationAtlas(config, anim.id, cellSize);
    sheetsFolder?.file(`${config.id}_${anim.id}_8dir_${cellSize}px.png`, animBlob);
    sheetsFolder?.file(`${config.id}_${anim.id}_atlas.json`, JSON.stringify(animAtlas, null, 2));
  }

  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * DIRECTIONS.length;
  const readme = [
    `Top-Down 8-Direction Cartoon Character Pack`,
    `Character: ${config.name} (${config.id})`,
    `Camera: 90° Top-Down Overhead`,
    `Cell Size: ${cellSize}x${cellSize} px`,
    `Row Order (0..7): S, SE, E, NE, N, NW, W, SW`,
    ``,
    `Included Animations (every animation covers all 8 directions):`,
    ...ANIMATIONS.map((a) => `- ${a.id} (${a.labelFa}): ${a.frameCount} frames @ ${a.defaultFps} FPS (loop: ${a.loop})`),
    ``,
    `Master Sheet Layout: ${maxCols} columns × ${totalRows} rows (${ANIMATIONS.length} animations stacked, ${DIRECTIONS.length} rows each).`,
    `Individual Sheets: Inside /sheets/ folder with matching JSON atlas files.`,
  ].join('\n');
  zip.file('README.txt', readme);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `${config.id}_topdown_8dir_pack_${cellSize}px.zip`);
}

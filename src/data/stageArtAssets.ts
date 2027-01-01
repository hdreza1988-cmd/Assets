import cyberNexusUrl from '../assets/images/stage_cyber_nexus_1798838011819.jpg';
import desertOasisUrl from '../assets/images/stage_desert_oasis_1798838011709.jpg';
import forestIslandUrl from '../assets/images/stage_forest_island_1798838010036.jpg';
import frostPalaceUrl from '../assets/images/stage_frost_palace_1798838011053.jpg';
import sakuraShrineUrl from '../assets/images/stage_sakura_shrine_1798838011107.jpg';
import volcanoCitadelUrl from '../assets/images/stage_volcano_citadel_1798838011649.jpg';

export type StageArtKey =
  | 'forest_island'
  | 'sakura_shrine'
  | 'volcano_citadel'
  | 'frost_palace'
  | 'desert_oasis'
  | 'cyber_nexus';

export interface StageArtEntry {
  key: StageArtKey;
  labelFa: string;
  url: string;
  accentHex: string;
}

export const STAGE_ART_LIST: StageArtEntry[] = [
  {
    key: 'forest_island',
    labelFa: 'جزیره جنگل و آبشار',
    url: forestIslandUrl,
    accentHex: '#2EE6A6',
  },
  {
    key: 'desert_oasis',
    labelFa: 'واحه و معبد طلایی',
    url: desertOasisUrl,
    accentHex: '#F59E0B',
  },
  {
    key: 'sakura_shrine',
    labelFa: 'معبد شکوفه ساکورا',
    url: sakuraShrineUrl,
    accentHex: '#F472B6',
  },
  {
    key: 'frost_palace',
    labelFa: 'قصر یخبندان شفق',
    url: frostPalaceUrl,
    accentHex: '#38BDF8',
  },
  {
    key: 'volcano_citadel',
    labelFa: 'دژ آتشفشان و اژدها',
    url: volcanoCitadelUrl,
    accentHex: '#FF6B35',
  },
  {
    key: 'cyber_nexus',
    labelFa: 'ارگ کیهانی و نئون',
    url: cyberNexusUrl,
    accentHex: '#00F0FF',
  },
];

export const STAGE_ART_BY_KEY: Record<StageArtKey, StageArtEntry> = STAGE_ART_LIST.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<StageArtKey, StageArtEntry>
);

const STAGE_NUM_TO_ART_KEY: Record<number, StageArtKey> = {
  1: 'forest_island',
  2: 'desert_oasis',
  3: 'desert_oasis',
  4: 'forest_island',
  5: 'desert_oasis',
  6: 'sakura_shrine',
  7: 'frost_palace',
  8: 'volcano_citadel',
  9: 'forest_island',
  10: 'frost_palace',
  11: 'forest_island',
  12: 'cyber_nexus',
  13: 'cyber_nexus',
  14: 'desert_oasis',
  15: 'volcano_citadel',
};

export function getStageArtKey(stageNumber: number): StageArtKey {
  return STAGE_NUM_TO_ART_KEY[stageNumber] ?? 'forest_island';
}

export function getStageArt(stageNumber: number): StageArtEntry {
  return STAGE_ART_BY_KEY[getStageArtKey(stageNumber)];
}

/**
 * Crops the illustrated realm image slightly inward (1.18x zoom) to eliminate any rounded
 * edge border from source illustrations, producing a clean full-bleed square canvas for Godot export.
 */
export async function renderCroppedStageArtCanvas(
  url: string,
  size: number,
  circleMask = false
): Promise<HTMLCanvasElement> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Failed to load stage art: ${url}`));
    el.src = url;
  });

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  if (circleMask) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.48, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
  }

  const zoom = 1.18;
  const drawSize = size * zoom;
  const offset = (size - drawSize) / 2;
  ctx.drawImage(img, offset, offset, drawSize, drawSize);
  return canvas;
}

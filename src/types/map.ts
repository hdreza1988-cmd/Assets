export type MapBiome =
  | 'enchanted_forest'
  | 'sakura_sanctuary'
  | 'volcanic_ember'
  | 'frost_glacier'
  | 'desert_oasis'
  | 'haunted_ruins'
  | 'mushroom_swamp'
  | 'cyber_citadel'
  | 'sky_floating'
  | 'cosmic_crystal';

export type MapIslandShape =
  | 'four_quad_cross'
  | 'twin_halves'
  | 'three_step_chain'
  | 'central_citadel_ring'
  | 'five_archipelago'
  | 'hourglass_strait'
  | 'crescent_atoll'
  | 'diamond_islands'
  | 'forest_clearings_4'
  | 'six_stepping_stones'
  | 'split_trident'
  | 'dual_bastions_center'
  | 'seven_lagoon_isles'
  | 'serpent_bank_islands'
  | 'grand_sanctum_crossroads';

export type MapLayoutArchetype = MapIslandShape;

export type MapDividerKind = 'sea' | 'wide_river' | 'deep_canyon' | 'dense_forest';

export type MapTreeStyle =
  | 'lush'
  | 'pine'
  | 'sakura'
  | 'dead'
  | 'palm'
  | 'crystal'
  | 'mushroom'
  | 'autumn'
  | 'ember'
  | 'cyber';

export type MapWaterKind = 'water' | 'lava' | 'ice' | 'acid' | 'void' | 'sky' | 'none';

export type MapWeatherKind =
  | 'fireflies'
  | 'petals'
  | 'embers'
  | 'snow'
  | 'sand'
  | 'mist'
  | 'spores'
  | 'sparks'
  | 'clouds'
  | 'stars'
  | 'magic_rain'
  | 'leaves';

export interface MapStageMeta {
  stage: number; // 1..15
  id: string;
  labelFa: string;
  shortLabelFa: string;
  descFa: string;
  color: string;
  biome: MapBiome;
}

export interface MapPalette {
  groundBase: string;
  groundAlt: string;
  groundEdge: string;
  pathColor: string;
  waterColor: string;
  waterDeep: string;
  waterRim: string;
  foliageMain: string;
  foliageAlt: string;
  trunkColor: string;
  stoneColor: string;
  stoneLight: string;
  ruinColor: string;
  bridgeColor: string;
  glowColor: string;
  borderColor: string;
}

export interface MapFeatures {
  hasRiver: boolean;
  hasBridge: boolean;
  hasLake: boolean;
  hasDenseForest: boolean;
  hasDeadTrees: boolean;
  hasRuinedHouses: boolean;
  hasRuinedTowers: boolean;
  hasCliffs: boolean;
  hasCrystals: boolean;
  hasBraziers: boolean;
  hasPaths: boolean;
  treeDensity: number; // 0..1
  bushDensity: number; // 0..1
  rockDensity: number; // 0..1
  ruinCount: number; // 0..6
  towerCount: number; // 0..4
}

export interface ArenaMapDefinition {
  id: string;
  index: number; // 1..225
  stage: number; // 1..15
  stageMapIndex: number; // 1..15 within stage
  stageNameFa: string;
  seed: number;
  nameFa: string;
  biome: MapBiome;
  biomeFa: string;
  climateFa: string;
  layout: MapIslandShape;
  layoutFa: string;
  dividerKind: MapDividerKind;
  dividerFa: string;
  treeStyle: MapTreeStyle;
  waterKind: MapWaterKind;
  weather: MapWeatherKind;
  palette: MapPalette;
  features: MapFeatures;
  tagsFa: string[];
  loreFa: string;
}

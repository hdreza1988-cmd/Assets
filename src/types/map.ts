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

export type MapLayoutArchetype =
  | 'river_bridge'
  | 'twin_lakes'
  | 'ruined_village'
  | 'forest_glade'
  | 'citadel_courtyard'
  | 'crossroads'
  | 'canyon_pass'
  | 'sacred_ring'
  | 'archipelago'
  | 'fortress_plaza'
  | 'winding_creek'
  | 'crater_basin'
  | 'twin_towers'
  | 'meadow_brook'
  | 'abyssal_sanctum';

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
  index: number; // 1..150
  seed: number;
  nameFa: string;
  biome: MapBiome;
  biomeFa: string;
  layout: MapLayoutArchetype;
  layoutFa: string;
  treeStyle: MapTreeStyle;
  waterKind: MapWaterKind;
  weather: MapWeatherKind;
  palette: MapPalette;
  features: MapFeatures;
  tagsFa: string[];
  loreFa: string;
}

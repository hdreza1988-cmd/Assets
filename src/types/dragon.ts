import { EnemyDefinition } from './enemy';

export type DragonClan =
  | 'fire_solar'
  | 'frost_crystal'
  | 'nature_storm'
  | 'cyber_mecha'
  | 'cosmic_mythic';

export type DragonArchetype =
  | 'classic_winged'
  | 'wyvern_sleek'
  | 'eastern_lung'
  | 'tank_brute'
  | 'fairy_mystic';

export type DragonWingStyle =
  | 'bat'
  | 'feathered'
  | 'crystal'
  | 'holo_mech'
  | 'butterfly'
  | 'cloud'
  | 'blade'
  | 'nebula';

export type DragonHornStyle =
  | 'curved_royal'
  | 'antler_branch'
  | 'crystal_crown'
  | 'mech_fins'
  | 'crescent_moon'
  | 'halo_spikes'
  | 'lightning_zigzag'
  | 'double_ram';

export type DragonTailStyle =
  | 'spade'
  | 'flame_plume'
  | 'crystal_spike'
  | 'fan_blossom'
  | 'jet_thruster'
  | 'crescent_blade'
  | 'fluffy_cloud'
  | 'stinger_star';

export type DragonAuraExtra =
  | 'none'
  | 'solar_wheel'
  | 'snowflakes'
  | 'blossoms'
  | 'gears'
  | 'moons'
  | 'lightning_ring'
  | 'floating_crystals'
  | 'mini_drones'
  | 'double_astrolabe'
  | 'cloud_puffs';

export interface DragonVisualSpec {
  archetype: DragonArchetype;
  wingStyle: DragonWingStyle;
  hornStyle: DragonHornStyle;
  tailStyle: DragonTailStyle;
  auraExtra: DragonAuraExtra;
  primaryColor: string;
  secondaryColor: string; // belly plates, underwing membrane, stripes
  trimColor: string; // horns, crests, gold filigree
  glowColor: string; // eyes, chest gem, wing veins, breath
  wingSpan: number; // multiplier around 1.25..1.65
  crowned?: boolean;
  whiskers?: boolean;
  mane?: boolean;
  twinCannon?: boolean;
  fissureGlow?: boolean;
  fuelCells?: boolean;
  clawOrbs?: boolean;
  foreheadRune?: boolean;
  visorJaw?: boolean;
  spikedMaceTail?: boolean;
}

export interface DragonBossDefinition extends EnemyDefinition {
  clan: DragonClan;
  clanFa: string;
  titleFa: string;
  elementFa: string;
  dragonSpec: DragonVisualSpec;
}

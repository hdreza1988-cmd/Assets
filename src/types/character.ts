export type AnimationState = 'idle' | 'walk' | 'shoot' | 'reload' | 'hit' | 'death';

export type HeadStyle = 'visor' | 'hair' | 'cap' | 'wizard' | 'crown' | 'fox' | 'cat' | 'valkyrie';

export type WeaponStyle =
  | 'plasma'
  | 'railgun'
  | 'crystal'
  | 'prism'
  | 'phoenix'
  | 'dragon'
  | 'alchemist'
  | 'gatling'
  | 'sniper'
  | 'shotgun'
  | 'smg'
  | 'revolver'
  | 'twin_blaster'
  | 'frost_cannon'
  | 'star_rifle'
  | 'tesla_gun';

export type WeaponMod = 'none' | 'wings' | 'scope' | 'orb' | 'spikes' | 'halo';

export type ShotStyle =
  | 'single_bolt'
  | 'triple_fan'
  | 'twin_parallel'
  | 'star_nova'
  | 'flame_wave'
  | 'piercing_beam'
  | 'bubble_orb'
  | 'crescent_slash'
  | 'shuriken_spin'
  | 'homing_spark';

export type BackStyle = 'pack' | 'cape' | 'tanks' | 'jetpack' | 'wings' | 'halo' | 'tail' | 'runes';

export type SurfaceBg = 'checker' | 'grass' | 'stone' | 'dark' | 'light';

export type StudioTab = 'turntable' | 'inventory' | 'enemies' | 'bosses' | 'maps' | 'stages' | 'arena' | 'controls' | 'sheets' | 'export';

export type EquipmentSlot = 'hat' | 'shirt' | 'gloves' | 'pants' | 'shoes';

export type EquipmentRarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic';

export type CellSize = 64 | 96 | 128 | 192 | 256;

export interface DirectionInfo {
  index: number; // 0..(dirCount - 1)
  code: string;  // S, SE, E, ... (supports 1, 8, 16, 32 dirs)
  labelFa: string;
  angleRad: number; // Screen-space angle (0 = +X East, PI/2 = +Y South)
  shortFa: string;
}

export interface AnimationMeta {
  id: AnimationState;
  labelFa: string;
  descriptionFa: string;
  frameCount: number;
  defaultFps: number;
  loop: boolean;
}

export type WeaponSpecialEffect =
  | 'none'
  | 'piercing'
  | 'burn'
  | 'frost'
  | 'shock'
  | 'crit'
  | 'vampiric'
  | 'knockback';

export interface WeaponStats {
  damage: number;
  fireRate: number;
  reloadTime: number;
  magazineSize: number;
  bulletSpeed: number;
  critChance: number;
  rangeSec: number;
  pellets: number;
  pierceCount: number;
  special: WeaponSpecialEffect;
  specialLabelFa: string;
  powerRating: number;
}

export interface PresetWeapon {
  id: string;
  ownerId: string;
  index: number;
  nameFa: string;
  shape: WeaponStyle;
  mod: WeaponMod;
  shotStyle: ShotStyle;
  shotLabelFa: string;
  bodyColor: string;
  trimColor: string;
  energyColor: string;
  stats: WeaponStats;
}

export type EquipmentSpecialEffect =
  | 'none'
  | 'thorns'
  | 'shield_regen'
  | 'crit_boost'
  | 'swift_dodge'
  | 'ammo_saver'
  | 'blast_guard'
  | 'vampiric_aura';

export interface EquipmentStats {
  armor: number;
  maxHpBonus: number;
  moveSpeedPct: number;
  attackPowerPct: number;
  reloadSpeedPct: number;
  critBonusPct: number;
  special: EquipmentSpecialEffect;
  specialValue: number;
  specialLabelFa: string;
  powerRating: number;
}

export interface AggregatedEquipmentBonuses {
  totalArmor: number;
  totalMaxHpBonus: number;
  totalMoveSpeedPct: number;
  totalAttackPowerPct: number;
  totalReloadSpeedPct: number;
  totalCritBonusPct: number;
  dodgeChancePct: number;
  thornsDamage: number;
  regenPerSec: number;
  ammoSaveChancePct: number;
  blastReductionPct: number;
  killHeal: number;
  activeTraitsFa: string[];
  gearPowerRating: number;
}

export interface PresetEquipment {
  id: string;
  ownerId: string;
  slot: EquipmentSlot;
  index: number; // 1..6
  rarity: EquipmentRarity;
  nameFa: string;
  styleLabelFa: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  variant: number; // 0..5 visual detail pattern matching rarity tier
  stats: EquipmentStats;
}

export interface CharacterConfig {
  id: string;
  name: string;
  suitColor: string;
  trimColor: string;
  skinColor: string;
  headColor: string;      // hair / helmet / hat color
  visorColor: string;     // visor / eyes / hat band gem
  bootColor: string;
  packColor: string;
  weaponBodyColor: string;
  weaponTrimColor?: string;
  energyColor: string;    // glowing plasma / crystal / muzzle tint
  outlineColor: string;
  outlineWidth: number;   // 0.5 - 3.2 normalized
  headStyle: HeadStyle;
  weaponStyle: WeaponStyle;
  weaponMod?: WeaponMod;
  shotStyle?: ShotStyle;
  weaponOwnerId?: string;
  weaponId?: string;
  gloveColor?: string;
  pantsColor?: string;
  pantsTrimColor?: string;
  shoeTrimColor?: string;
  hatId?: string;
  shirtId?: string;
  glovesId?: string;
  pantsId?: string;
  shoesId?: string;
  hatVariant?: number;
  shirtVariant?: number;
  glovesVariant?: number;
  pantsVariant?: number;
  shoesVariant?: number;
  backStyle: BackStyle;
  showShadow: boolean;
  showCapeFlutter: boolean;
  showAura?: boolean;
  showCompanion?: boolean;
}

export interface CharacterPreset {
  id: string;
  name: string;
  roleFa: string;
  config: CharacterConfig;
}

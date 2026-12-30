export type EnemyCategory =
  | 'cyber_mech'
  | 'alien_swarm'
  | 'ancient_mystic'
  | 'plague_mutant'
  | 'shadow_syndicate';

export type EnemyArchetype =
  | 'minion'
  | 'fast'
  | 'ranged'
  | 'tank'
  | 'swarmer'
  | 'bomber'
  | 'stealth'
  | 'elite'
  | 'boss';

export type EnemyAttackType =
  | 'direct_laser'
  | 'twin_missiles'
  | 'suicide_blast'
  | 'charged_railgun'
  | 'shield_bash'
  | 'swarm_rush'
  | 'flamethrower'
  | 'chain_lightning'
  | 'mortar_bomb'
  | 'bullet_hell_360'
  | 'acid_glob'
  | 'poison_spines'
  | 'shadow_strike'
  | 'spawn_larva'
  | 'ramming_horn'
  | 'slowing_web'
  | 'tentacle_whip'
  | 'plasma_drain'
  | 'spore_burst'
  | 'hive_barrage'
  | 'earthquake_slam'
  | 'triple_fireball'
  | 'blade_whirl'
  | 'summon_spirits'
  | 'ice_shards'
  | 'toxic_flask'
  | 'dark_crescent'
  | 'sonic_shriek'
  | 'stone_dive'
  | 'blizzard_storm'
  | 'frenzied_slash'
  | 'corpse_explosion'
  | 'meat_hook'
  | 'vomit_stream'
  | 'ground_pound'
  | 'pounce_bite'
  | 'miasma_cloud'
  | 'bone_boulder'
  | 'twin_ooze'
  | 'rot_eruption'
  | 'teleport_slash'
  | 'laser_burst'
  | 'shock_mine'
  | 'mortar_rocket'
  | 'shadow_daggers'
  | 'deploy_turret'
  | 'astral_meteor'
  | 'dynamite_cluster'
  | 'gravity_vortex'
  | 'orbital_deathray';

export type EnemyShapeModel =
  | 'drone_tri'
  | 'spider_quad'
  | 'roller_orb'
  | 'sniper_mech'
  | 'shield_enforcer'
  | 'nanobot_swarm'
  | 'pyro_walker'
  | 'tesla_core'
  | 'siege_mortar'
  | 'cyber_behemoth'
  | 'acid_slug'
  | 'spine_crawler'
  | 'void_stalker'
  | 'hive_drone'
  | 'armored_scarab'
  | 'web_weaver'
  | 'tentacle_beast'
  | 'plasma_wasp'
  | 'pustule_sporer'
  | 'hive_sovereign'
  | 'stone_golem'
  | 'flame_warlock'
  | 'skeleton_swordsman'
  | 'necromancer'
  | 'frost_elemental'
  | 'toxic_alchemist'
  | 'dark_knight'
  | 'spectral_phantom'
  | 'stone_gargoyle'
  | 'lich_king'
  | 'feral_walker'
  | 'bloated_exploder'
  | 'chain_butcher'
  | 'slime_spitter'
  | 'ripper_claw'
  | 'zombie_hound'
  | 'plague_doctor'
  | 'flesh_titan'
  | 'two_headed_ghoul'
  | 'rot_sovereign'
  | 'shadow_shinobi'
  | 'plasma_trooper'
  | 'trapmaster'
  | 'syndicate_captain'
  | 'void_assassin'
  | 'combat_engineer'
  | 'astral_zealot'
  | 'demolitionist'
  | 'rift_hunter'
  | 'omega_void';

export interface EnemyDefinition {
  id: string;
  index: number; // 1..50
  nameFa: string;
  category: EnemyCategory;
  categoryFa: string;
  archetype: EnemyArchetype;
  archetypeFa: string;
  hp: number;
  maxHp: number;
  speed: number; // pixels / sec
  attackType: EnemyAttackType;
  attackNameFa: string;
  attackDescFa: string;
  attackRange: number; // pixels
  attackCooldown: number; // sec
  damage: number;
  shapeModel: EnemyShapeModel;
  bodyColor: string;
  accentColor: string;
  eyeColor: string;
  energyColor: string;
  size: number; // radius
  scoreValue: number;
  loreFa: string;
}

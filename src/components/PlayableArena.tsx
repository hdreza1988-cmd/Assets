import { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  Crosshair,
  Flame,
  Gamepad2,
  Hand,
  Heart,
  Keyboard,
  Map as MapIcon,
  Plus,
  RotateCw,
  Shield,
  ShieldAlert,
  Shuffle,
  Skull,
  Swords,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ARENA_MAPS_DATA, MAP_STAGES } from '../data/arenaMaps';
import { DRAGON_BOSSES_DATA, DRAGON_CLANS } from '../data/dragonBosses';
import { ENEMIES_DATA, ENEMY_CATEGORIES } from '../data/enemies';
import { getAggregatedEquipmentBonuses } from '../data/equipment';
import { ANIMATION_MAP, DIRECTIONS, angleToDirectionIndex } from '../data/presets';
import { getEffectiveWeaponStats } from '../data/weapons';
import {
  TelegraphedZone,
  buildTelegraphedZones,
  drawTelegraphedZone,
  isBossEnemy,
  isPointInTelegraphedZone,
} from '../engine/bossSpecials';
import { drawEnemyFrame } from '../engine/enemyRenderer';
import {
  WEATHER_PRESETS,
  WORLD_H,
  WORLD_W,
  WeatherIntensity,
  drawMapAnimatedOverlay,
  drawMapViewport,
  drawMapWaterAnimation,
  drawWorldMinimap,
  findSafeWorldPoint,
  getCachedMapThumbnail,
  getMapWorldData,
  resolveMapCollisions,
} from '../engine/mapRenderer';
import { drawCharacterFrame } from '../engine/renderer';
import {
  EnemySpellStyle,
  VfxParticle,
  drawStyledEnemyProjectile,
  drawVfxParticles,
  resolveEnemyProjectileStyle,
  spawnBossChannelingVfx,
  spawnBossImpactVfx,
  spawnEnemyCastVfx,
  spawnEnemyProjTrailVfx,
  spawnImpactVfx,
  spawnPlayerMuzzleVfx,
  spawnPlayerTrailVfx,
  updateVfxParticles,
} from '../engine/vfxSystem';
import { AnimationState, CharacterConfig, ShotStyle, WeaponSpecialEffect } from '../types/character';
import { EnemyDefinition } from '../types/enemy';
import { ArenaMapDefinition, MapWeatherKind } from '../types/map';
import {
  playBossImpactSfx,
  playDeathSfx,
  playHitSfx,
  playReloadEndSfx,
  playReloadStartSfx,
  playShootSfx,
  playTargetBreakSfx,
  playWarningSfx,
} from '../utils/audio';

interface PlayableArenaProps {
  config: CharacterConfig;
  spawnEnemyDef?: EnemyDefinition | null;
  onClearSpawnDef?: () => void;
  activeMap?: ArenaMapDefinition;
  onSelectMap?: (map: ArenaMapDefinition) => void;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  style: ShotStyle;
  age: number;
  trailTimer?: number;
  waveSign?: number;
  damage: number;
  critChance: number;
  pierceLeft: number;
  special: WeaponSpecialEffect;
  hitEnemyIds: Set<number>;
}

interface ShockArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Target {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  flash: number;
  respawnTimer: number;
}

interface Hazard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface ActiveEnemy {
  id: number;
  def: EnemyDefinition;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  dir: number; // 0..7
  hp: number;
  maxHp: number;
  state: 'idle' | 'walk' | 'attack' | 'hit' | 'death';
  stateTimer: number;
  attackCooldown: number;
  specialCooldown: number;
  castingTimer: number;
  castingLabelFa: string;
  flash: number;
  walkClock: number;
  burnTimer: number;
  burnDps: number;
  burnTick: number;
  slowTimer: number;
}

interface EnemyProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  life: number;
  damage: number;
  trailTimer?: number;
  style: EnemySpellStyle;
}

interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const ARENA_W = 860;
const ARENA_H = 480;
const MAX_HP = 100;

const buildGearKey = (cfg: CharacterConfig) =>
  `${cfg.hatId ?? ''}:${cfg.hatVariant ?? 0}|${cfg.shirtId ?? ''}:${cfg.shirtVariant ?? 0}|${cfg.glovesId ?? ''}:${cfg.glovesVariant ?? 0}|${cfg.pantsId ?? ''}:${cfg.pantsVariant ?? 0}|${cfg.shoesId ?? ''}:${cfg.shoesVariant ?? 0}`;

const getEffectiveCombatProfile = (cfg: CharacterConfig) => {
  const weaponInfo = getEffectiveWeaponStats(cfg);
  const eq = getAggregatedEquipmentBonuses(cfg);
  const w = weaponInfo.stats;
  const effectiveDamage = Math.max(8, Math.round(w.damage * (1 + eq.totalAttackPowerPct / 100)));
  const effectiveReloadTime = Math.max(
    0.45,
    Number((w.reloadTime / (1 + eq.totalReloadSpeedPct / 100)).toFixed(2))
  );
  const effectiveCritChance = Math.min(85, w.critChance + eq.totalCritBonusPct);
  const moveSpeedMult = 1 + eq.totalMoveSpeedPct / 100;
  const maxHp = MAX_HP + eq.totalMaxHpBonus;
  return {
    weaponInfo,
    eq,
    effectiveDamage,
    effectiveReloadTime,
    effectiveCritChance,
    moveSpeedMult,
    maxHp,
  };
};

let nextEnemyId = 1;
let nextProjId = 1;

export function PlayableArena({
  config,
  spawnEnemyDef,
  onClearSpawnDef,
  activeMap,
  onSelectMap,
}: PlayableArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const [localMap, setLocalMap] = useState<ArenaMapDefinition>(ARENA_MAPS_DATA[0]);
  const currentMap = activeMap ?? localMap;
  const currentMapRef = useRef(currentMap);
  currentMapRef.current = currentMap;

  const handleChooseMap = (map: ArenaMapDefinition) => {
    setLocalMap(map);
    onSelectMap?.(map);
  };

  const [weatherOverride, setWeatherOverride] = useState<MapWeatherKind | 'auto'>('auto');
  const [weatherIntensity, setWeatherIntensity] = useState<WeatherIntensity>('normal');
  const weatherRef = useRef<{ overrideKind: MapWeatherKind | 'auto'; intensity: WeatherIntensity }>({
    overrideKind: 'auto',
    intensity: 'normal',
  });
  weatherRef.current = { overrideKind: weatherOverride, intensity: weatherIntensity };

  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const [selectedSpawnId, setSelectedSpawnId] = useState<string>(ENEMIES_DATA[0].id);
  const [controlMode, setControlMode] = useState<'keyboard' | 'joystick' | 'touch_direct'>(() => {
    if (typeof window === 'undefined') return 'keyboard';
    return window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 900
      ? 'joystick'
      : 'keyboard';
  });
  const controlModeRef = useRef(controlMode);
  controlModeRef.current = controlMode;
  const showTouchControls = controlMode !== 'keyboard';
  const directPointerIdRef = useRef<number | null>(null);

  const moveKnobRef = useRef<HTMLDivElement | null>(null);
  const aimKnobRef = useRef<HTMLDivElement | null>(null);
  const movePointerIdRef = useRef<number | null>(null);
  const aimPointerIdRef = useRef<number | null>(null);
  const moveBaseCenterRef = useRef<{ x: number; y: number; r: number }>({ x: 0, y: 0, r: 44 });
  const aimBaseCenterRef = useRef<{ x: number; y: number; r: number }>({ x: 0, y: 0, r: 44 });
  const [touchUiActive, setTouchUiActive] = useState<{ move: boolean; aim: boolean }>({
    move: false,
    aim: false,
  });

  const initialProfile = getEffectiveCombatProfile(config);
  const initialWeaponInfo = initialProfile.weaponInfo;
  const initialWeaponKey = `${config.weaponId ?? ''}:${config.weaponStyle}:${config.weaponMod ?? 'none'}:${config.shotStyle ?? ''}`;
  const initialGearKey = buildGearKey(config);

  const [hud, setHud] = useState<{
    hp: number;
    maxHp: number;
    ammo: number;
    maxAmmo: number;
    state: AnimationState;
    dirCode: string;
    dirLabel: string;
    score: number;
    reloading: boolean;
    activeEnemiesCount: number;
    activeBossWarning: string | null;
    weaponName: string;
    weaponDamage: number;
    weaponPellets: number;
    weaponFireRate: number;
    weaponReloadTime: number;
    weaponSpecialFa: string;
    armor: number;
    moveSpeedPct: number;
    attackPowerPct: number;
    reloadSpeedPct: number;
    critBonusPct: number;
    activeTraitsFa: string[];
  }>({
    hp: initialProfile.maxHp,
    maxHp: initialProfile.maxHp,
    ammo: initialWeaponInfo.stats.magazineSize,
    maxAmmo: initialWeaponInfo.stats.magazineSize,
    state: 'idle',
    dirCode: 'E',
    dirLabel: 'شرق',
    score: 0,
    reloading: false,
    activeEnemiesCount: 0,
    activeBossWarning: null,
    weaponName: initialWeaponInfo.nameFa,
    weaponDamage: initialProfile.effectiveDamage,
    weaponPellets: initialWeaponInfo.stats.pellets,
    weaponFireRate: initialWeaponInfo.stats.fireRate,
    weaponReloadTime: initialProfile.effectiveReloadTime,
    weaponSpecialFa: initialWeaponInfo.stats.specialLabelFa,
    armor: initialProfile.eq.totalArmor,
    moveSpeedPct: initialProfile.eq.totalMoveSpeedPct,
    attackPowerPct: initialProfile.eq.totalAttackPowerPct,
    reloadSpeedPct: initialProfile.eq.totalReloadSpeedPct,
    critBonusPct: initialProfile.eq.totalCritBonusPct,
    activeTraitsFa: initialProfile.eq.activeTraitsFa,
  });

  const simRef = useRef<{
    px: number;
    py: number;
    vx: number;
    vy: number;
    camX: number;
    camY: number;
    mouseScreenX: number;
    mouseScreenY: number;
    aimX: number;
    aimY: number;
    dir: number;
    visualAngle: number;
    state: AnimationState;
    stateTimer: number;
    frame: number;
    hp: number;
    maxHp: number;
    regenPool: number;
    ammo: number;
    maxAmmo: number;
    reloadDuration: number;
    weaponKey: string;
    gearKey: string;
    score: number;
    reloading: boolean;
    shootCooldown: number;
    hitInvuln: number;
    shake: number;
    keys: Set<string>;
    mouseDown: boolean;
    touchMoveX: number;
    touchMoveY: number;
    touchAimActive: boolean;
    touchAimAngle: number;
    touchFiring: boolean;
    touchTargetActive: boolean;
    touchTargetX: number;
    touchTargetY: number;
    bullets: Bullet[];
    particles: VfxParticle[];
    shockArcs: ShockArc[];
    targets: Target[];
    hazards: Hazard[];
    enemies: ActiveEnemy[];
    enemyProjectiles: EnemyProjectile[];
    telegraphedZones: TelegraphedZone[];
    floatingTexts: FloatingText[];
    hudTick: number;
  }>({
    px: WORLD_W / 2,
    py: WORLD_H / 2,
    vx: 0,
    vy: 0,
    camX: WORLD_W / 2 - ARENA_W / 2,
    camY: WORLD_H / 2 - ARENA_H / 2,
    mouseScreenX: ARENA_W / 2 + 120,
    mouseScreenY: ARENA_H / 2,
    aimX: WORLD_W / 2 + 120,
    aimY: WORLD_H / 2,
    dir: 2,
    visualAngle: 0,
    state: 'idle',
    stateTimer: 0,
    frame: 0,
    hp: initialProfile.maxHp,
    maxHp: initialProfile.maxHp,
    regenPool: 0,
    ammo: initialWeaponInfo.stats.magazineSize,
    maxAmmo: initialWeaponInfo.stats.magazineSize,
    reloadDuration: initialProfile.effectiveReloadTime,
    weaponKey: initialWeaponKey,
    gearKey: initialGearKey,
    score: 0,
    reloading: false,
    shootCooldown: 0,
    hitInvuln: 0,
    shake: 0,
    keys: new Set(),
    mouseDown: false,
    touchMoveX: 0,
    touchMoveY: 0,
    touchAimActive: false,
    touchAimAngle: 0,
    touchFiring: false,
    touchTargetActive: false,
    touchTargetX: WORLD_W / 2,
    touchTargetY: WORLD_H / 2,
    bullets: [],
    particles: [],
    shockArcs: [],
    targets: [
      { id: 1, x: WORLD_W / 2 - 220, y: WORLD_H / 2 - 140, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
      { id: 2, x: WORLD_W / 2 + 220, y: WORLD_H / 2 - 140, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
      { id: 3, x: WORLD_W / 2 - 220, y: WORLD_H / 2 + 140, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
      { id: 4, x: WORLD_W / 2 + 220, y: WORLD_H / 2 + 140, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
    ],
    hazards: [
      { x: WORLD_W / 2 - 170, y: WORLD_H / 2, vx: 0, vy: 70, r: 15 },
      { x: WORLD_W / 2 + 170, y: WORLD_H / 2, vx: 0, vy: -70, r: 15 },
    ],
    enemies: [],
    enemyProjectiles: [],
    telegraphedZones: [],
    floatingTexts: [],
    hudTick: 0,
  });

  // Spawn enemy helper (always collision-free inside huge world, near player if unspecified)
  const addEnemyInstance = (def: EnemyDefinition, x?: number, y?: number) => {
    const s = simRef.current;
    const world = getMapWorldData(currentMapRef.current);
    const colR = Math.min(28, def.size * 0.72);
    let desiredX = x;
    let desiredY = y;
    if (desiredX === undefined || desiredY === undefined) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 260 + Math.random() * 170;
      desiredX = Math.max(100, Math.min(WORLD_W - 100, s.px + Math.cos(ang) * dist));
      desiredY = Math.max(100, Math.min(WORLD_H - 100, s.py + Math.sin(ang) * dist));
    }
    const safe = findSafeWorldPoint(world, desiredX, desiredY, colR);
    const spawnX = safe.x;
    const spawnY = safe.y;

    const newEnemy: ActiveEnemy = {
      id: nextEnemyId++,
      def,
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      angle: 0,
      dir: 2,
      hp: def.hp,
      maxHp: def.hp,
      state: 'idle',
      stateTimer: 0,
      attackCooldown: 1.0 + Math.random() * 0.8,
      specialCooldown: isBossEnemy(def) ? 2.6 + Math.random() * 1.1 : 999,
      castingTimer: 0,
      castingLabelFa: '',
      flash: 0,
      walkClock: Math.random() * 10,
      burnTimer: 0,
      burnDps: 0,
      burnTick: 0,
      slowTimer: 0,
    };

    s.enemies.push(newEnemy);

    // Summon ring + sparkling magic burst
    spawnImpactVfx(s.particles, spawnX, spawnY, def.energyColor, def.accentColor, false, true);
  };

  // Check incoming initial enemy prop
  useEffect(() => {
    if (spawnEnemyDef) {
      addEnemyInstance(spawnEnemyDef);
      onClearSpawnDef?.();
    }
  }, [spawnEnemyDef, onClearSpawnDef]);

  // Keep player, targets, hazards, and active enemies safely outside obstacles & on walkable islands whenever the map changes
  const relocateEntitiesSafely = (map: ArenaMapDefinition, resetToCenter = false) => {
    const s = simRef.current;
    const world = getMapWorldData(map);
    const baseCx = world.spawnCenter.x;
    const baseCy = world.spawnCenter.y;
    const pSafe = findSafeWorldPoint(
      world,
      resetToCenter ? baseCx : s.px,
      resetToCenter ? baseCy : s.py,
      18
    );
    s.px = pSafe.x;
    s.py = pSafe.y;
    s.camX = Math.max(0, Math.min(WORLD_W - ARENA_W, s.px - ARENA_W / 2));
    s.camY = Math.max(0, Math.min(WORLD_H - ARENA_H, s.py - ARENA_H / 2));
    s.aimX = s.camX + s.mouseScreenX;
    s.aimY = s.camY + s.mouseScreenY;

    const targetOffsets = [
      [-230, -140],
      [230, -140],
      [-230, 140],
      [230, 140],
    ];
    s.targets.forEach((t, idx) => {
      const [ox, oy] = targetOffsets[idx] ?? [0, 0];
      const safe = findSafeWorldPoint(world, baseCx + ox, baseCy + oy, 22);
      t.x = safe.x;
      t.y = safe.y;
    });

    const hazardOffsets = [
      [-180, -40],
      [180, 40],
    ];
    s.hazards.forEach((h, idx) => {
      const [ox, oy] = hazardOffsets[idx] ?? [0, 0];
      const safe = findSafeWorldPoint(world, baseCx + ox, baseCy + oy, h.r + 4);
      h.x = safe.x;
      h.y = safe.y;
    });

    for (const en of s.enemies) {
      const safe = findSafeWorldPoint(world, en.x, en.y, Math.min(28, en.def.size * 0.72));
      en.x = safe.x;
      en.y = safe.y;
    }
  };

  useEffect(() => {
    const firstMount = simRef.current.enemies.length === 0;
    relocateEntitiesSafely(currentMap, firstMount);
    if (firstMount) {
      const s = simRef.current;
      addEnemyInstance(ENEMIES_DATA[0], s.px - 240, s.py - 120); // Cyber Recon Drone
      addEnemyInstance(ENEMIES_DATA[10], s.px + 240, s.py + 120); // Acid Slug
    }
  }, [currentMap.id]);

  const handleSpawnSelected = () => {
    const found =
      ENEMIES_DATA.find((e) => e.id === selectedSpawnId) ??
      DRAGON_BOSSES_DATA.find((b) => b.id === selectedSpawnId);
    if (found) {
      addEnemyInstance(found);
    }
  };

  const handleSpawnRandomDragonBoss = () => {
    const rand = DRAGON_BOSSES_DATA[Math.floor(Math.random() * DRAGON_BOSSES_DATA.length)];
    addEnemyInstance(rand);
  };

  const handleSpawnRandom = () => {
    const rand = ENEMIES_DATA[Math.floor(Math.random() * ENEMIES_DATA.length)];
    addEnemyInstance(rand);
  };

  const handleSpawnWave = (count = 3) => {
    for (let i = 0; i < count; i++) {
      const rand = ENEMIES_DATA[Math.floor(Math.random() * ENEMIES_DATA.length)];
      addEnemyInstance(rand);
    }
  };

  const handleClearEnemies = () => {
    simRef.current.enemies = [];
    simRef.current.enemyProjectiles = [];
    simRef.current.telegraphedZones = [];
  };

  const handleEnemySlain = (en: ActiveEnemy) => {
    const s = simRef.current;
    en.hp = 0;
    en.state = 'death';
    en.stateTimer = 0.6;
    en.castingTimer = 0;
    en.burnTimer = 0;
    en.slowTimer = 0;
    s.score += en.def.scoreValue;
    s.telegraphedZones = s.telegraphedZones.filter(
      (z) => !(z.bossId === en.id && z.phase === 'warning')
    );
    s.floatingTexts.push({
      id: Math.random(),
      x: en.x,
      y: en.y - en.def.size - 20,
      text: `+${en.def.scoreValue}`,
      color: '#FFD166',
      life: 0.9,
      maxLife: 0.9,
    });
    spawnImpactVfx(s.particles, en.x, en.y, en.def.energyColor, '#FFD166', true, true);
    playTargetBreakSfx(mutedRef.current);

    const { eq } = getEffectiveCombatProfile(configRef.current);
    if (eq.killHeal > 0 && s.state !== 'death' && s.hp < s.maxHp) {
      s.hp = Math.min(s.maxHp, s.hp + eq.killHeal);
      s.floatingTexts.push({
        id: Math.random(),
        x: s.px,
        y: s.py - 34,
        text: `+${eq.killHeal} ♥`,
        color: '#4ADE80',
        life: 0.75,
        maxLife: 0.75,
      });
    }
  };

  const triggerReload = () => {
    const s = simRef.current;
    const profile = getEffectiveCombatProfile(configRef.current);
    const wStats = profile.weaponInfo.stats;
    s.maxAmmo = wStats.magazineSize;
    if (s.state === 'death' || s.reloading || s.ammo >= s.maxAmmo) return;
    s.reloadDuration = profile.effectiveReloadTime;
    s.reloading = true;
    s.state = 'reload';
    s.frame = 0;
    s.stateTimer = profile.effectiveReloadTime;
    playReloadStartSfx(mutedRef.current);
  };

  const triggerHit = (
    damage = 25,
    opts?: { isBlast?: boolean; attacker?: ActiveEnemy }
  ): number => {
    const s = simRef.current;
    if (s.state === 'death') return 0;
    const { eq } = getEffectiveCombatProfile(configRef.current);

    // Swift Dodge trait from agile footwear/gear
    if (eq.dodgeChancePct > 0 && Math.random() * 100 < eq.dodgeChancePct) {
      s.hitInvuln = 0.34;
      s.floatingTexts.push({
        id: Math.random(),
        x: s.px,
        y: s.py - 32,
        text: '💨 جاخالی!',
        color: '#38BDF8',
        life: 0.75,
        maxLife: 0.75,
      });
      return 0;
    }

    const armorMit = eq.totalArmor > 0 ? Math.min(0.62, eq.totalArmor / (eq.totalArmor + 60)) : 0;
    const blastMult =
      opts?.isBlast && eq.blastReductionPct > 0 ? 1 - eq.blastReductionPct / 100 : 1;
    const finalDamage = Math.max(1, Math.round(damage * (1 - armorMit) * blastMult));

    s.hp = Math.max(0, s.hp - finalDamage);
    s.hitInvuln = 0.65;
    s.shake = 7;

    // Thorns armor reflection against melee/contact attackers
    if (opts?.attacker && opts.attacker.state !== 'death' && eq.thornsDamage > 0) {
      const attacker = opts.attacker;
      attacker.hp -= eq.thornsDamage;
      attacker.flash = 0.9;
      spawnImpactVfx(s.particles, attacker.x, attacker.y, '#C084FC', '#FFFFFF', false, true);
      s.floatingTexts.push({
        id: Math.random(),
        x: attacker.x,
        y: attacker.y - attacker.def.size - 12,
        text: `🛡 -${eq.thornsDamage}`,
        color: '#C084FC',
        life: 0.75,
        maxLife: 0.75,
      });
      if (attacker.hp <= 0) {
        handleEnemySlain(attacker);
      }
    }

    if (s.hp <= 0) {
      s.state = 'death';
      s.reloading = false;
      s.frame = 0;
      playDeathSfx(mutedRef.current);
    } else {
      s.state = 'hit';
      s.reloading = false;
      s.frame = 0;
      s.stateTimer = ANIMATION_MAP.hit.frameCount / ANIMATION_MAP.hit.defaultFps;
      playHitSfx(mutedRef.current);
    }
    // Impact shockwave & hit sparks
    spawnImpactVfx(s.particles, s.px, s.py, '#FF5C72', '#FFE066', s.hp <= 0, false);
    return finalDamage;
  };

  const triggerDeath = () => {
    const s = simRef.current;
    if (s.state === 'death') return;
    s.hp = 0;
    s.state = 'death';
    s.reloading = false;
    s.frame = 0;
    s.shake = 9;
    playDeathSfx(mutedRef.current);
  };

  const resetArena = () => {
    const s = simRef.current;
    const cfg = configRef.current;
    const profile = getEffectiveCombatProfile(cfg);
    const wStats = profile.weaponInfo.stats;
    s.vx = 0;
    s.vy = 0;
    s.maxHp = profile.maxHp;
    s.hp = profile.maxHp;
    s.regenPool = 0;
    s.gearKey = buildGearKey(cfg);
    s.maxAmmo = wStats.magazineSize;
    s.ammo = wStats.magazineSize;
    s.reloadDuration = profile.effectiveReloadTime;
    s.state = 'idle';
    s.reloading = false;
    s.frame = 0;
    s.stateTimer = 0;
    s.hitInvuln = 0;
    s.bullets = [];
    s.particles = [];
    s.shockArcs = [];
    s.enemyProjectiles = [];
    s.telegraphedZones = [];
    s.floatingTexts = [];
    s.targets.forEach((t) => {
      t.hp = t.maxHp;
      t.respawnTimer = 0;
      t.flash = 0;
    });
    s.enemies = [];
    relocateEntitiesSafely(currentMapRef.current, true);
    // Re-seed 2 enemies safely near player
    addEnemyInstance(ENEMIES_DATA[0], s.px - 240, s.py - 120);
    addEnemyInstance(ENEMIES_DATA[10], s.px + 240, s.py + 120);
  };

  const fireShot = () => {
    const s = simRef.current;
    if (s.state === 'death' || s.reloading || s.shootCooldown > 0) return;
    const cfg = configRef.current;
    const profile = getEffectiveCombatProfile(cfg);
    const wStats = profile.weaponInfo.stats;
    s.maxAmmo = wStats.magazineSize;
    if (s.ammo <= 0) {
      triggerReload();
      return;
    }
    const shotStyle: ShotStyle = cfg.shotStyle ?? 'single_bolt';

    const ammoSaved =
      profile.eq.ammoSaveChancePct > 0 && Math.random() * 100 < profile.eq.ammoSaveChancePct;
    if (ammoSaved) {
      s.floatingTexts.push({
        id: Math.random(),
        x: s.px,
        y: s.py - 38,
        text: '✨ ذخیره تیر',
        color: '#38BDF8',
        life: 0.6,
        maxLife: 0.6,
      });
    } else {
      s.ammo -= 1;
    }

    s.shootCooldown = 1 / wStats.fireRate;
    s.state = 'shoot';
    s.frame = 2.8;
    s.stateTimer = Math.max(0.14, Math.min(0.42, s.shootCooldown * 1.1));
    s.shake = Math.min(5.5, Math.max(1.4, profile.effectiveDamage / 16));

    const angle = Math.atan2(s.aimY - s.py, s.aimX - s.px);
    s.dir = angleToDirectionIndex(angle);
    const muzzleDist = 36;
    const bx = s.px + Math.cos(angle) * muzzleDist;
    const by = s.py + Math.sin(angle) * muzzleDist;
    const col = cfg.energyColor;
    const perPelletDamage = Math.max(
      6,
      Math.round(profile.effectiveDamage / Math.max(1, wStats.pellets))
    );

    const pushBullet = (
      ang: number,
      spd = wStats.bulletSpeed,
      ox = 0,
      oy = 0,
      waveSign = 0,
      life = wStats.rangeSec
    ) => {
      s.bullets.push({
        x: bx + ox,
        y: by + oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: col,
        life,
        style: shotStyle,
        age: 0,
        waveSign,
        damage: perPelletDamage,
        critChance: profile.effectiveCritChance,
        pierceLeft: wStats.pierceCount,
        special: wStats.special,
        hitEnemyIds: new Set<number>(),
      });
    };

    if (shotStyle === 'triple_fan') {
      const count = Math.max(3, wStats.pellets);
      const halfSpan = count >= 5 ? 0.28 : 0.22;
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0 : -halfSpan + (i / (count - 1)) * (halfSpan * 2);
        pushBullet(angle + frac, wStats.bulletSpeed, 0, 0, 0, wStats.rangeSec);
      }
    } else if (shotStyle === 'twin_parallel') {
      const px = -Math.sin(angle) * 6.5;
      const py = Math.cos(angle) * 6.5;
      pushBullet(angle, wStats.bulletSpeed, px, py, 0, wStats.rangeSec);
      pushBullet(angle, wStats.bulletSpeed, -px, -py, 0, wStats.rangeSec);
    } else if (shotStyle === 'flame_wave') {
      [-0.08, 0.08].forEach((da) =>
        pushBullet(angle + da, wStats.bulletSpeed, 0, 0, 0, wStats.rangeSec)
      );
    } else if (shotStyle === 'homing_spark') {
      pushBullet(angle, wStats.bulletSpeed, 0, 0, 1, wStats.rangeSec);
      pushBullet(angle, wStats.bulletSpeed, 0, 0, -1, wStats.rangeSec);
    } else {
      pushBullet(angle, wStats.bulletSpeed, 0, 0, 0, wStats.rangeSec);
    }

    spawnPlayerMuzzleVfx(s.particles, bx, by, angle, shotStyle, col);
    playShootSfx(mutedRef.current, shotStyle);

    if (s.ammo === 0) {
      window.setTimeout(() => {
        if (simRef.current.ammo === 0 && simRef.current.state !== 'death') {
          triggerReload();
        }
      }, 220);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      simRef.current.keys.add(k);
      if (k === 'r') triggerReload();
      if (k === 'h') triggerHit(25);
      if (k === 'k') triggerDeath();
      if (k === ' ') fireShot();
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const resetTouchState = () => {
    const s = simRef.current;
    s.touchMoveX = 0;
    s.touchMoveY = 0;
    s.touchFiring = false;
    s.touchAimActive = false;
    s.touchTargetActive = false;
    movePointerIdRef.current = null;
    aimPointerIdRef.current = null;
    directPointerIdRef.current = null;
    if (moveKnobRef.current) moveKnobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    if (aimKnobRef.current) aimKnobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    setTouchUiActive({ move: false, aim: false });
  };

  useEffect(() => {
    resetTouchState();
  }, [controlMode]);

  const applyAutoAimToNearest = () => {
    const s = simRef.current;
    let bestDist = Infinity;
    let bestX = s.aimX;
    let bestY = s.aimY;
    let found = false;

    for (const en of s.enemies) {
      if (en.state === 'death') continue;
      const d = Math.hypot(en.x - s.px, en.y - s.py);
      if (d < bestDist && d < 620) {
        bestDist = d;
        bestX = en.x;
        bestY = en.y;
        found = true;
      }
    }
    if (!found) {
      for (const tg of s.targets) {
        if (tg.hp <= 0) continue;
        const d = Math.hypot(tg.x - s.px, tg.y - s.py);
        if (d < bestDist && d < 520) {
          bestDist = d;
          bestX = tg.x;
          bestY = tg.y;
          found = true;
        }
      }
    }
    if (found) {
      s.aimX = bestX;
      s.aimY = bestY;
      s.mouseScreenX = bestX - s.camX;
      s.mouseScreenY = bestY - s.camY;
      s.touchAimAngle = Math.atan2(bestY - s.py, bestX - s.px);
    }
  };

  const updateMoveStick = (clientX: number, clientY: number) => {
    const { x: cx, y: cy, r: maxR } = moveBaseCenterRef.current;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 0.001 ? dx / dist : 0;
    const ny = dist > 0.001 ? dy / dist : 0;
    const kx = nx * clamped;
    const ky = ny * clamped;

    if (moveKnobRef.current) {
      moveKnobRef.current.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0px)`;
    }

    const norm = dist / maxR;
    const deadzone = 0.12;
    if (norm < deadzone) {
      simRef.current.touchMoveX = 0;
      simRef.current.touchMoveY = 0;
    } else {
      const mag = Math.min(1, (norm - deadzone) / (1 - deadzone));
      simRef.current.touchMoveX = nx * mag;
      simRef.current.touchMoveY = ny * mag;
    }
  };

  const updateAimStick = (clientX: number, clientY: number) => {
    const { x: cx, y: cy, r: maxR } = aimBaseCenterRef.current;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 0.001 ? dx / dist : 0;
    const ny = dist > 0.001 ? dy / dist : 0;
    const kx = nx * clamped;
    const ky = ny * clamped;

    if (aimKnobRef.current) {
      aimKnobRef.current.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0px)`;
    }

    if (dist > 10) {
      simRef.current.touchAimActive = true;
      simRef.current.touchAimAngle = Math.atan2(ny, nx);
    } else {
      simRef.current.touchAimActive = false;
      applyAutoAimToNearest();
    }
  };

  const handleMovePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerIdRef.current !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    moveBaseCenterRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      r: Math.max(32, rect.width / 2 - 22),
    };
    movePointerIdRef.current = e.pointerId;
    setTouchUiActive((prev) => ({ ...prev, move: true }));
    updateMoveStick(e.clientX, e.clientY);
  };

  const handleMovePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateMoveStick(e.clientX, e.clientY);
  };

  const handleMovePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePointerIdRef.current !== e.pointerId) return;
    movePointerIdRef.current = null;
    simRef.current.touchMoveX = 0;
    simRef.current.touchMoveY = 0;
    if (moveKnobRef.current) {
      moveKnobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    setTouchUiActive((prev) => ({ ...prev, move: false }));
  };

  const handleAimPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (aimPointerIdRef.current !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    aimBaseCenterRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      r: Math.max(32, rect.width / 2 - 22),
    };
    aimPointerIdRef.current = e.pointerId;
    simRef.current.touchFiring = true;
    setTouchUiActive((prev) => ({ ...prev, aim: true }));
    updateAimStick(e.clientX, e.clientY);
    fireShot();
  };

  const handleAimPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (aimPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateAimStick(e.clientX, e.clientY);
  };

  const handleAimPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (aimPointerIdRef.current !== e.pointerId) return;
    aimPointerIdRef.current = null;
    simRef.current.touchFiring = false;
    simRef.current.touchAimActive = false;
    if (aimKnobRef.current) {
      aimKnobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    setTouchUiActive((prev) => ({ ...prev, aim: false }));
  };

  const updateTouchCanvasPos = (touch: React.Touch) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((touch.clientX - rect.left) / rect.width) * ARENA_W;
    const sy = ((touch.clientY - rect.top) / rect.height) * ARENA_H;
    simRef.current.mouseScreenX = Math.max(0, Math.min(ARENA_W, sx));
    simRef.current.mouseScreenY = Math.max(0, Math.min(ARENA_H, sy));
    simRef.current.aimX = simRef.current.camX + simRef.current.mouseScreenX;
    simRef.current.aimY = simRef.current.camY + simRef.current.mouseScreenY;
  };

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const s = simRef.current;
      const cfg = configRef.current;

      const activeArenaMap = currentMapRef.current;
      const world = getMapWorldData(activeArenaMap);

      // Smooth Movement with solid obstacle collisions (trees, water, rocks, walls, crates, etc.)
      let mx = 0;
      let my = 0;
      if (s.state !== 'death') {
        if (s.keys.has('w') || s.keys.has('arrowup')) my -= 1;
        if (s.keys.has('s') || s.keys.has('arrowdown')) my += 1;
        if (s.keys.has('a') || s.keys.has('arrowleft')) mx -= 1;
        if (s.keys.has('d') || s.keys.has('arrowright')) mx += 1;
        if (Math.hypot(mx, my) > 0.05) {
          s.touchTargetActive = false;
        } else if (controlModeRef.current === 'touch_direct' && s.touchTargetActive) {
          const dxT = s.touchTargetX - s.px;
          const dyT = s.touchTargetY - s.py;
          const distT = Math.hypot(dxT, dyT);
          if (distT > 14) {
            mx = dxT / distT;
            my = dyT / distT;
          } else {
            s.touchTargetActive = false;
          }
        } else {
          mx += s.touchMoveX;
          my += s.touchMoveY;
        }
      }
      const combatProfile = getEffectiveCombatProfile(cfg);
      const activeWeaponInfo = combatProfile.weaponInfo;
      const magRaw = Math.hypot(mx, my);
      const moving = magRaw > 0.01;
      const moveScale = Math.min(1, magRaw);
      const targetSpeed = (s.reloading ? 155 : 230) * combatProfile.moveSpeedMult * moveScale;
      const len = moving ? magRaw : 1;
      const targetVx = moving ? (mx / len) * targetSpeed : 0;
      const targetVy = moving ? (my / len) * targetSpeed : 0;
      const moveEase = 1 - Math.exp(-18 * dt);
      s.vx += (targetVx - s.vx) * moveEase;
      s.vy += (targetVy - s.vy) * moveEase;
      const resolvedPlayer = resolveMapCollisions(
        s.px + s.vx * dt,
        s.py + s.vy * dt,
        18,
        world
      );
      s.px = resolvedPlayer.x;
      s.py = resolvedPlayer.y;

      // Smooth camera follow clamped to the massive 9000x6000 world
      const targetCamX = Math.max(0, Math.min(WORLD_W - ARENA_W, s.px - ARENA_W / 2));
      const targetCamY = Math.max(0, Math.min(WORLD_H - ARENA_H, s.py - ARENA_H / 2));
      const camEase = 1 - Math.exp(-10 * dt);
      s.camX += (targetCamX - s.camX) * camEase;
      s.camY += (targetCamY - s.camY) * camEase;

      // Keep world-space aim synced with touch twin-stick or camera-relative mouse cursor
      if (s.touchAimActive && s.state !== 'death') {
        s.aimX = s.px + Math.cos(s.touchAimAngle) * 180;
        s.aimY = s.py + Math.sin(s.touchAimAngle) * 180;
        s.mouseScreenX = Math.max(0, Math.min(ARENA_W, s.aimX - s.camX));
        s.mouseScreenY = Math.max(0, Math.min(ARENA_H, s.aimY - s.camY));
      } else if (
        moving &&
        controlModeRef.current === 'touch_direct' &&
        s.touchTargetActive &&
        !s.mouseDown &&
        !s.touchFiring &&
        s.state !== 'death'
      ) {
        const moveAngle = Math.atan2(s.touchTargetY - s.py, s.touchTargetX - s.px);
        s.aimX = s.px + Math.cos(moveAngle) * 160;
        s.aimY = s.py + Math.sin(moveAngle) * 160;
        s.mouseScreenX = Math.max(0, Math.min(ARENA_W, s.aimX - s.camX));
        s.mouseScreenY = Math.max(0, Math.min(ARENA_H, s.aimY - s.camY));
      } else if (
        moving &&
        Math.hypot(s.touchMoveX, s.touchMoveY) > 0.15 &&
        !s.mouseDown &&
        !s.touchFiring &&
        s.state !== 'death'
      ) {
        // Single-thumb mobile play: smoothly face movement direction while walking with left stick
        const moveAngle = Math.atan2(s.touchMoveY, s.touchMoveX);
        s.aimX = s.px + Math.cos(moveAngle) * 160;
        s.aimY = s.py + Math.sin(moveAngle) * 160;
        s.mouseScreenX = Math.max(0, Math.min(ARENA_W, s.aimX - s.camX));
        s.mouseScreenY = Math.max(0, Math.min(ARENA_H, s.aimY - s.camY));
      } else if (controlModeRef.current !== 'touch_direct') {
        s.aimX = s.camX + s.mouseScreenX;
        s.aimY = s.camY + s.mouseScreenY;
      }

      // Smooth continuous 360-degree aim toward cursor/stick (covers all angles between the 8 sectors)
      if (s.state !== 'death') {
        const aimAngle = Math.atan2(s.aimY - s.py, s.aimX - s.px);
        s.dir = angleToDirectionIndex(aimAngle);
        const diff = Math.atan2(
          Math.sin(aimAngle - s.visualAngle),
          Math.cos(aimAngle - s.visualAngle)
        );
        s.visualAngle += diff * (1 - Math.exp(-26 * dt));
      }

      // Sync equipped gear max HP & reload duration when armor or accessories change
      const nextGearKey = buildGearKey(cfg);
      if (s.gearKey !== nextGearKey) {
        s.gearKey = nextGearKey;
        const prevMax = s.maxHp;
        s.maxHp = combatProfile.maxHp;
        if (s.state !== 'death') {
          if (s.maxHp > prevMax) {
            s.hp = Math.min(s.maxHp, s.hp + (s.maxHp - prevMax));
          } else {
            s.hp = Math.min(s.maxHp, s.hp);
          }
        }
        s.reloadDuration = combatProfile.effectiveReloadTime;
      }

      // Passive Shield Regen from armor traits
      if (s.state !== 'death' && combatProfile.eq.regenPerSec > 0 && s.hp < s.maxHp) {
        s.regenPool += combatProfile.eq.regenPerSec * dt;
        if (s.regenPool >= 1) {
          const heal = Math.floor(s.regenPool);
          s.regenPool -= heal;
          s.hp = Math.min(s.maxHp, s.hp + heal);
        }
      } else {
        s.regenPool = 0;
      }

      // Sync active weapon magazine & reload tuning when equipped weapon changes
      const nextWeaponKey = `${cfg.weaponId ?? ''}:${cfg.weaponStyle}:${cfg.weaponMod ?? 'none'}:${cfg.shotStyle ?? ''}`;
      if (s.weaponKey !== nextWeaponKey) {
        s.weaponKey = nextWeaponKey;
        s.maxAmmo = activeWeaponInfo.stats.magazineSize;
        s.ammo = activeWeaponInfo.stats.magazineSize;
        s.reloadDuration = combatProfile.effectiveReloadTime;
        s.reloading = false;
        if (s.state === 'reload') {
          s.state = 'idle';
          s.frame = 0;
        }
      }

      if (s.shootCooldown > 0) s.shootCooldown = Math.max(0, s.shootCooldown - dt);
      if (s.hitInvuln > 0) s.hitInvuln = Math.max(0, s.hitInvuln - dt);
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 28);

      if ((s.mouseDown || s.touchFiring) && s.state !== 'death') {
        fireShot();
      }

      // State transitions
      const currentSpeed = Math.hypot(s.vx, s.vy);
      const isMovingAnim = moving || currentSpeed > 28;
      if (s.state === 'reload') {
        s.stateTimer -= dt;
        if (s.stateTimer <= 0) {
          s.reloading = false;
          s.ammo = s.maxAmmo;
          s.state = isMovingAnim ? 'walk' : 'idle';
          s.frame = 0;
          playReloadEndSfx(mutedRef.current);
        }
      } else if (s.state === 'hit' || s.state === 'shoot') {
        s.stateTimer -= dt;
        if (s.stateTimer <= 0) {
          s.state = isMovingAnim ? 'walk' : 'idle';
          s.frame = 0;
        }
      } else if (s.state !== 'death') {
        const desired: AnimationState = isMovingAnim ? 'walk' : 'idle';
        if (s.state !== desired) {
          s.state = desired;
          s.frame = 0;
        }
      }

      // Animation frame clock (reload & shoot speed scale dynamically with weapon + gear stats)
      const meta = ANIMATION_MAP[s.state];
      const walkSpeedScale = Math.max(0.45, Math.min(1.28, currentSpeed / 215));
      const fps =
        s.state === 'reload'
          ? meta.frameCount / Math.max(0.45, s.reloadDuration)
          : s.state === 'shoot'
            ? Math.max(meta.defaultFps, meta.defaultFps * (activeWeaponInfo.stats.fireRate / 4.2))
            : s.state === 'walk'
              ? meta.defaultFps * walkSpeedScale
              : meta.defaultFps;
      if (s.state === 'death') {
        s.frame = Math.min(meta.frameCount - 1, s.frame + dt * fps);
      } else {
        s.frame = (s.frame + dt * fps) % meta.frameCount;
      }

      // Update patrol bumper hazards (stay around central plaza & bounce off solid obstacles)
      for (const hz of s.hazards) {
        const nextY = hz.y + hz.vy * dt;
        const resolvedHz = resolveMapCollisions(hz.x, nextY, hz.r, world);
        if (
          Math.abs(resolvedHz.y - nextY) > 1 ||
          nextY < WORLD_H / 2 - 210 ||
          nextY > WORLD_H / 2 + 210
        ) {
          hz.vy *= -1;
          hz.x = resolvedHz.x;
          hz.y = resolvedHz.y;
        } else {
          hz.x = resolvedHz.x;
          hz.y = resolvedHz.y;
        }
        if (s.state !== 'death' && s.hitInvuln <= 0) {
          if (Math.hypot(hz.x - s.px, hz.y - s.py) < hz.r + 22) {
            triggerHit(25, { isBlast: true });
          }
        }
      }

      // Update targets
      for (const tg of s.targets) {
        if (tg.flash > 0) tg.flash = Math.max(0, tg.flash - dt * 5);
        if (tg.respawnTimer > 0) {
          tg.respawnTimer -= dt;
          if (tg.respawnTimer <= 0) {
            tg.hp = tg.maxHp;
            tg.flash = 0.6;
          }
        }
      }

      // ---------------- AI LOOP: UPDATE 50 ENEMIES ----------------
      s.enemies = s.enemies.filter((en) => {
        if (en.state === 'death') {
          en.stateTimer -= dt;
          return en.stateTimer > 0;
        }

        // Elemental Status Ticks (Frost Slow + Burn DoT)
        if (en.slowTimer > 0) {
          en.slowTimer = Math.max(0, en.slowTimer - dt);
        }
        if (en.burnTimer > 0) {
          en.burnTimer = Math.max(0, en.burnTimer - dt);
          en.burnTick -= dt;
          if (en.burnTick <= 0) {
            en.burnTick = 0.45;
            const burnDmg = Math.max(4, Math.round(en.burnDps * 0.45));
            en.hp -= burnDmg;
            en.flash = Math.max(en.flash, 0.45);
            spawnImpactVfx(s.particles, en.x, en.y - en.def.size * 0.3, '#FF7833', '#FFE066', false, false);
            s.floatingTexts.push({
              id: Math.random(),
              x: en.x + (Math.random() - 0.5) * 14,
              y: en.y - en.def.size - 8,
              text: `-${burnDmg} 🔥`,
              color: '#FF9F43',
              life: 0.55,
              maxLife: 0.55,
            });
            if (en.hp <= 0) {
              handleEnemySlain(en);
              return true;
            }
          }
        }

        const slowFactor = en.slowTimer > 0 ? 0.58 : 1.0;

        // Distance and angle to player
        const dx = s.px - en.x;
        const dy = s.py - en.y;
        const dist = Math.hypot(dx, dy) || 1;
        const targetAngle = Math.atan2(dy, dx);

        en.angle = targetAngle;
        en.dir = angleToDirectionIndex(targetAngle);

        if (en.attackCooldown > 0) en.attackCooldown = Math.max(0, en.attackCooldown - dt * slowFactor);
        if (isBossEnemy(en.def) && en.specialCooldown > 0) {
          en.specialCooldown = Math.max(0, en.specialCooldown - dt * slowFactor);
        }
        if (en.castingTimer > 0) {
          en.castingTimer = Math.max(0, en.castingTimer - dt);
          if (en.castingTimer <= 0) {
            en.castingLabelFa = '';
          }
        }
        if (en.flash > 0) en.flash = Math.max(0, en.flash - dt * 4);

        if (en.stateTimer > 0) {
          en.stateTimer -= dt;
          if (en.stateTimer <= 0 && (en.state === 'attack' || en.state === 'hit')) {
            en.state = 'walk';
          }
        }

        const isCastingSpecial = en.castingTimer > 0;

        // Boss Heavy Special Attack Trigger (telegraphed warning zone)
        if (
          isBossEnemy(en.def) &&
          !isCastingSpecial &&
          en.specialCooldown <= 0 &&
          dist <= 450 &&
          s.state !== 'death'
        ) {
          const { meta, zones } = buildTelegraphedZones(
            en.id,
            en.def,
            en.x,
            en.y,
            s.px,
            s.py,
            WORLD_W,
            WORLD_H
          );
          s.telegraphedZones.push(...zones);
          en.castingTimer = meta.warningTime + meta.impactTime;
          en.castingLabelFa = meta.nameFa;
          en.specialCooldown = meta.cooldown;
          en.state = 'attack';
          en.stateTimer = meta.warningTime + meta.impactTime;
          en.attackCooldown = Math.max(en.attackCooldown, 1.4);
          playWarningSfx(mutedRef.current);

          s.floatingTexts.push({
            id: Math.random(),
            x: en.x,
            y: en.y - en.def.size - 28,
            text: `⚠ ${meta.nameFa}!`,
            color: meta.warningColor,
            life: 1.35,
            maxLife: 1.35,
          });
        }

        // Movement AI (boss pauses menacingly while telegraphing heavy attack)
        const isMelee = en.def.attackRange < 85;
        const stopDist = isMelee ? 34 : Math.min(en.def.attackRange * 0.75, 230);

        if (dist > stopDist && en.state !== 'attack' && en.state !== 'hit' && en.castingTimer <= 0) {
          const spd = en.def.speed * 0.95 * slowFactor;
          en.vx = Math.cos(targetAngle) * spd;
          en.vy = Math.sin(targetAngle) * spd;
          const enColR = Math.min(28, en.def.size * 0.72);
          const resolvedEn = resolveMapCollisions(
            en.x + en.vx * dt,
            en.y + en.vy * dt,
            enColR,
            world
          );
          en.x = resolvedEn.x;
          en.y = resolvedEn.y;
          en.walkClock += dt * (spd / 4);
          en.state = 'walk';
        } else if (en.state !== 'attack' && en.state !== 'hit' && en.castingTimer <= 0) {
          en.state = 'idle';
        }

        // Normal Enemy Attack Behavior (suppressed while casting heavy special)
        if (
          en.castingTimer <= 0 &&
          en.attackCooldown <= 0 &&
          dist <= en.def.attackRange + 30 &&
          s.state !== 'death'
        ) {
          en.state = 'attack';
          en.stateTimer = 0.5;
          en.attackCooldown = Math.max(1.0, en.def.attackCooldown);

          const spellStyle = resolveEnemyProjectileStyle(en.def.category, en.def.attackType);
          spawnEnemyCastVfx(s.particles, en.x, en.y, targetAngle, en.def, spellStyle, isMelee);

          if (isMelee) {
            // Melee swipe / dash
            if (dist < en.def.size + 32 && s.hitInvuln <= 0) {
              triggerHit(en.def.damage, { attacker: en });
            }
          } else {
            // Ranged projectile
            const projSpeed = spellStyle === 'laser' ? 390 : spellStyle === 'missile' ? 280 : 320;
            const isSpread =
              en.def.attackType.includes('triple') ||
              en.def.attackType.includes('barrage') ||
              en.def.attackType.includes('fan');
            const angleOffsets = isSpread ? [-0.22, 0, 0.22] : [0];

            for (const offset of angleOffsets) {
              const fireAngle = targetAngle + offset;
              s.enemyProjectiles.push({
                id: nextProjId++,
                x: en.x + Math.cos(fireAngle) * (en.def.size + 10),
                y: en.y + Math.sin(fireAngle) * (en.def.size + 10),
                vx: Math.cos(fireAngle) * projSpeed,
                vy: Math.sin(fireAngle) * projSpeed,
                color: en.def.energyColor,
                radius: en.def.attackType.includes('boulder') ? 8 : spellStyle === 'magic' ? 6.5 : 5.5,
                life: 2.2,
                damage: en.def.damage,
                trailTimer: 0,
                style: spellStyle,
              });
            }
          }
        }

        // Contact collision damage
        if (dist < en.def.size + 18 && s.state !== 'death' && s.hitInvuln <= 0) {
          triggerHit(Math.max(10, Math.round(en.def.damage * 0.4)), { attacker: en });
        }

        return true;
      });

      // Update Boss Telegraphed Heavy Special Zones
      const impactAudioFired = new Set<number>();
      s.telegraphedZones = s.telegraphedZones.filter((z) => {
        z.elapsed += dt;
        if (z.phase === 'warning') {
          const caster = s.enemies.find((e) => e.id === z.bossId);
          if (caster) {
            spawnBossChannelingVfx(s.particles, caster.x, caster.y, z);
          }
        }
        if (z.phase === 'warning' && z.elapsed >= z.warningTime) {
          z.phase = 'impact';
          s.shake = Math.max(s.shake, 9);
          if (!impactAudioFired.has(z.bossId)) {
            impactAudioFired.add(z.bossId);
            playBossImpactSfx(mutedRef.current);
          }
          // Heavy elemental impact shockwaves, stars, runes & embers
          spawnBossImpactVfx(s.particles, z);
        }

        // Exact pixel-matched heavy hit detection during impact window
        if (
          z.phase === 'impact' &&
          !z.hasHitPlayer &&
          s.state !== 'death' &&
          s.hitInvuln <= 0 &&
          isPointInTelegraphedZone(s.px, s.py, z, 12)
        ) {
          z.hasHitPlayer = true;
          const actualDmg = triggerHit(z.damage, { isBlast: true });
          if (actualDmg > 0) {
            s.floatingTexts.push({
              id: Math.random(),
              x: s.px,
              y: s.py - 34,
              text: `-${actualDmg} ضربه سنگین!`,
              color: z.warningColor,
              life: 1.0,
              maxLife: 1.0,
            });
          }
        }

        return z.elapsed < z.warningTime + z.impactTime;
      });

      // Update Enemy Projectiles
      s.enemyProjectiles = s.enemyProjectiles.filter((ep) => {
        ep.x += ep.vx * dt;
        ep.y += ep.vy * dt;
        ep.life -= dt;
        ep.trailTimer = (ep.trailTimer ?? 0) + dt;
        if (ep.trailTimer >= 0.032) {
          ep.trailTimer = 0;
          spawnEnemyProjTrailVfx(s.particles, ep.x, ep.y, ep.vx, ep.vy, ep.color, ep.style);
        }

        if (
          ep.life <= 0 ||
          ep.x < 16 ||
          ep.x > WORLD_W - 16 ||
          ep.y < 16 ||
          ep.y > WORLD_H - 16
        ) {
          return false;
        }

        // Hit player
        if (
          Math.hypot(ep.x - s.px, ep.y - s.py) < 22 &&
          s.state !== 'death' &&
          s.hitInvuln <= 0
        ) {
          spawnImpactVfx(s.particles, ep.x, ep.y, ep.color, '#FFFFFF', false, ep.style === 'magic');
          triggerHit(ep.damage, { isBlast: ep.style === 'missile' || ep.radius >= 7 });
          return false;
        }

        return true;
      });

      // ---------------- UPDATE PLAYER BULLETS ----------------
      s.bullets = s.bullets.filter((b) => {
        b.age += dt;
        if (b.style === 'homing_spark' && b.waveSign) {
          const perpX = -b.vy;
          const perpY = b.vx;
          const len = Math.hypot(perpX, perpY) || 1;
          const wobble = Math.cos(b.age * 16) * 210 * b.waveSign;
          b.x += (b.vx + (perpX / len) * wobble) * dt;
          b.y += (b.vy + (perpY / len) * wobble) * dt;
        } else {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
        b.life -= dt;
        b.trailTimer = (b.trailTimer ?? 0) + dt;
        if (b.trailTimer >= 0.025) {
          b.trailTimer = 0;
          spawnPlayerTrailVfx(s.particles, b.x, b.y, b.vx, b.vy, b.style, b.color);
        }
        if (
          b.life <= 0 ||
          b.x < 16 ||
          b.x > WORLD_W - 16 ||
          b.y < 16 ||
          b.y > WORLD_H - 16
        ) {
          return false;
        }
        const hitRadius =
          b.style === 'crescent_slash' || b.style === 'bubble_orb' ? 32 : 26;

        // Collision with 50 Enemies & 50 Dragon Bosses
        for (const en of s.enemies) {
          if (en.state === 'death' || b.hitEnemyIds.has(en.id)) continue;
          if (Math.hypot(b.x - en.x, b.y - en.y) < en.def.size + 14) {
            b.hitEnemyIds.add(en.id);
            const isCrit = Math.random() * 100 < b.critChance;
            const dmg = isCrit ? Math.round(b.damage * 1.75) : b.damage;
            en.hp -= dmg;
            en.flash = 1.0;
            en.state = 'hit';
            en.stateTimer = 0.2;

            // Magical impact burst
            const isMagicShot =
              b.style === 'star_nova' ||
              b.style === 'homing_spark' ||
              b.style === 'crescent_slash' ||
              b.style === 'piercing_beam';
            spawnImpactVfx(s.particles, b.x, b.y, b.color, en.def.energyColor, isCrit, isMagicShot);

            // Damage floating text
            s.floatingTexts.push({
              id: Math.random(),
              x: en.x + (Math.random() - 0.5) * 16,
              y: en.y - en.def.size - 10,
              text: isCrit ? `💥 -${dmg}` : `-${dmg}`,
              color: isCrit ? '#FFE066' : '#FFFFFF',
              life: isCrit ? 0.85 : 0.7,
              maxLife: isCrit ? 0.85 : 0.7,
            });

            // Weapon Special Effects
            if (b.special === 'burn') {
              en.burnTimer = 2.6;
              en.burnDps = Math.max(8, Math.round(b.damage * 0.34));
              en.burnTick = 0.45;
            } else if (b.special === 'frost') {
              en.slowTimer = 2.5;
            } else if (b.special === 'knockback') {
              const bLen = Math.hypot(b.vx, b.vy) || 1;
              const push = isBossEnemy(en.def) ? 14 : 28;
              const enColR = Math.min(28, en.def.size * 0.72);
              const pushed = resolveMapCollisions(
                en.x + (b.vx / bLen) * push,
                en.y + (b.vy / bLen) * push,
                enColR,
                world
              );
              en.x = pushed.x;
              en.y = pushed.y;
            } else if (b.special === 'shock') {
              let bestTarget: ActiveEnemy | null = null;
              let bestDist = 155;
              for (const other of s.enemies) {
                if (other.id === en.id || other.state === 'death') continue;
                const d = Math.hypot(other.x - en.x, other.y - en.y);
                if (d < bestDist) {
                  bestDist = d;
                  bestTarget = other;
                }
              }
              if (bestTarget) {
                const chainDmg = Math.max(6, Math.round(dmg * 0.55));
                bestTarget.hp -= chainDmg;
                bestTarget.flash = 0.9;
                s.shockArcs.push({
                  x1: en.x,
                  y1: en.y,
                  x2: bestTarget.x,
                  y2: bestTarget.y,
                  color: b.color,
                  life: 0.16,
                  maxLife: 0.16,
                });
                spawnImpactVfx(s.particles, bestTarget.x, bestTarget.y, b.color, '#FFFFFF', false, true);
                s.floatingTexts.push({
                  id: Math.random(),
                  x: bestTarget.x,
                  y: bestTarget.y - bestTarget.def.size - 8,
                  text: `⚡ -${chainDmg}`,
                  color: '#7DF9FF',
                  life: 0.65,
                  maxLife: 0.65,
                });
                if (bestTarget.hp <= 0) {
                  handleEnemySlain(bestTarget);
                }
              }
            } else if (b.special === 'vampiric' && s.state !== 'death' && s.hp < s.maxHp) {
              const heal = en.hp <= 0 ? 7 : 2;
              s.hp = Math.min(s.maxHp, s.hp + heal);
              if (en.hp <= 0 || Math.random() < 0.35) {
                s.floatingTexts.push({
                  id: Math.random(),
                  x: s.px,
                  y: s.py - 32,
                  text: `+${heal} ♥`,
                  color: '#4ADE80',
                  life: 0.65,
                  maxLife: 0.65,
                });
              }
            }

            playHitSfx(mutedRef.current);

            // Enemy Defeated
            if (en.hp <= 0) {
              handleEnemySlain(en);
            }

            if (b.pierceLeft > 0) {
              b.pierceLeft -= 1;
              continue;
            }
            return false;
          }
        }

        // Collision with targets
        for (const tg of s.targets) {
          if (tg.hp > 0 && Math.hypot(b.x - tg.x, b.y - tg.y) < hitRadius) {
            const targetStep = b.damage >= 48 ? 2 : 1;
            tg.hp = Math.max(0, tg.hp - targetStep);
            tg.flash = 1.0;
            spawnImpactVfx(
              s.particles,
              b.x,
              b.y,
              tg.hp === 0 ? '#FFD166' : b.color,
              '#FFFFFF',
              tg.hp === 0,
              true
            );
            if (tg.hp <= 0) {
              s.score += 100;
              tg.respawnTimer = 3.2;
              playTargetBreakSfx(mutedRef.current);
            }
            if (b.pierceLeft > 0) {
              b.pierceLeft -= 1;
              continue;
            }
            return false;
          }
        }
        return true;
      });

      // Update magical VFX particles
      s.particles = updateVfxParticles(s.particles, dt);

      // ---------------- RENDER SCENE ----------------
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          if (canvas.width !== ARENA_W * dpr || canvas.height !== ARENA_H * dpr) {
            canvas.width = ARENA_W * dpr;
            canvas.height = ARENA_H * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          ctx.fillStyle = '#141923';
          ctx.fillRect(0, 0, ARENA_W, ARENA_H);

          const sx = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 2 : 0;
          const sy = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 2 : 0;
          ctx.save();
          ctx.translate(sx, sy);

          // Render only visible 512x512 chunks of the massive 9000x6000 fantasy arena map
          drawMapViewport(ctx, activeArenaMap, s.camX, s.camY, ARENA_W, ARENA_H);

          // Shift into world coordinate space for all actors, obstacles, bullets & telegraphs
          ctx.translate(-s.camX, -s.camY);

          // Live animated river/lake waves, shoreline foam, pier wakes & crisp top-layered bridges
          drawMapWaterAnimation(ctx, world, s.camX, s.camY, ARENA_W, ARENA_H, now * 0.001, true);

          // Free 360-degree aim line indicator pointing directly at cursor
          if (s.state !== 'death') {
            const aimDx = s.aimX - s.px;
            const aimDy = s.aimY - s.py;
            const aimDist = Math.hypot(aimDx, aimDy);
            const ang = Math.atan2(aimDy, aimDx);
            const lineEnd = Math.min(130, Math.max(46, aimDist));
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.34)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 6]);
            ctx.beginPath();
            ctx.moveTo(s.px + Math.cos(ang) * 38, s.py + Math.sin(ang) * 38);
            ctx.lineTo(s.px + Math.cos(ang) * lineEnd, s.py + Math.sin(ang) * lineEnd);
            ctx.stroke();
            ctx.restore();
          }

          // Training targets
          for (const tg of s.targets) {
            if (tg.hp <= 0) {
              ctx.save();
              ctx.strokeStyle = 'rgba(255,255,255,0.2)';
              ctx.setLineDash([3, 3]);
              ctx.beginPath();
              ctx.arc(tg.x, tg.y, 18, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              continue;
            }
            ctx.save();
            ctx.fillStyle = 'rgba(15,20,28,0.26)';
            ctx.beginPath();
            ctx.ellipse(tg.x + 2, tg.y + 4, 21, 20, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = tg.flash > 0.3 ? '#FFFFFF' : '#D9534F';
            ctx.strokeStyle = '#181C26';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(tg.x, tg.y, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(tg.x, tg.y, 12.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#E85D2A';
            ctx.beginPath();
            ctx.arc(tg.x, tg.y, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Patrol bumper hazards
          for (const hz of s.hazards) {
            ctx.save();
            ctx.fillStyle = 'rgba(15,20,28,0.28)';
            ctx.beginPath();
            ctx.ellipse(hz.x + 2, hz.y + 4, hz.r + 2, hz.r, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#2B303E';
            ctx.strokeStyle = '#181C26';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#F6B93B';
            ctx.beginPath();
            ctx.arc(hz.x, hz.y, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Dynamic muzzle flash light cast onto arena floor
          if (s.state === 'shoot' && s.stateTimer > 0.16) {
            const flashAlpha = ((s.stateTimer - 0.16) / 0.18) * 0.28;
            const ang = s.visualAngle;
            const gx = s.px + Math.cos(ang) * 32;
            const gy = s.py + Math.sin(ang) * 32;
            const floorGlow = ctx.createRadialGradient(gx, gy, 2, gx, gy, 44);
            floorGlow.addColorStop(
              0,
              `${cfg.energyColor}${Math.round(flashAlpha * 255)
                .toString(16)
                .padStart(2, '0')}`
            );
            floorGlow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = floorGlow;
            ctx.beginPath();
            ctx.arc(gx, gy, 44, 0, Math.PI * 2);
            ctx.fill();
          }

          // ---------------- RENDER TELEGRAPHED BOSS WARNING ZONES (below actors) ----------------
          const nowSec = now * 0.001;
          for (const z of s.telegraphedZones) {
            drawTelegraphedZone(ctx, z, nowSec);
          }

          // ---------------- RENDER 50 ENEMIES & 50 DRAGON BOSSES ----------------
          for (const en of s.enemies) {
            drawEnemyFrame(
              ctx,
              en.x,
              en.y,
              en.def,
              en.dir,
              en.walkClock,
              en.angle,
              en.state,
              en.state === 'attack' ? 0.75 : 0
            );

            // Overhead Health Bar & Name Label
            if (en.state !== 'death') {
              const barW = Math.max(38, en.def.size * 1.8);
              const barH = 4;
              const bx = en.x - barW / 2;
              const by = en.y - en.def.size - 14;

              // Name in Persian
              ctx.save();
              ctx.font = 'bold 9px Vazirmatn, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
              ctx.shadowColor = '#000000';
              ctx.shadowBlur = 3;
              ctx.fillText(en.def.nameFa, en.x, by - 3);

              // HP background
              ctx.fillStyle = 'rgba(15, 20, 28, 0.75)';
              ctx.fillRect(bx, by, barW, barH);

              // HP fill
              const pct = Math.max(0, Math.min(1, en.hp / en.maxHp));
              ctx.fillStyle =
                pct > 0.5 ? '#2ECC71' : pct > 0.25 ? '#F39C12' : '#E74C3C';
              ctx.fillRect(bx, by, barW * pct, barH);

              // Border
              ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
              ctx.lineWidth = 1;
              ctx.strokeRect(bx, by, barW, barH);

              // Status aura ring on frozen/burning enemies
              if (en.slowTimer > 0 || en.burnTimer > 0) {
                ctx.save();
                ctx.strokeStyle = en.slowTimer > 0 ? 'rgba(99, 230, 255, 0.72)' : 'rgba(255, 138, 43, 0.72)';
                ctx.lineWidth = 2;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.arc(en.x, en.y, en.def.size + 4, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }

              // Special attack telegraph warning badge above charging boss
              if (en.castingTimer > 0 && en.castingLabelFa) {
                const pulse = 0.65 + 0.35 * Math.sin(nowSec * 18);
                ctx.globalAlpha = pulse;
                ctx.font = 'bold 11px Vazirmatn, sans-serif';
                ctx.fillStyle = '#FFE066';
                ctx.shadowColor = '#FF2E63';
                ctx.shadowBlur = 8;
                ctx.fillText(`⚠ ${en.castingLabelFa}`, en.x, by - 16);
              }
              ctx.restore();
            }
          }

          // Enemy Spells & Projectiles
          for (const ep of s.enemyProjectiles) {
            drawStyledEnemyProjectile(ctx, ep, nowSec);
          }

          // Character
          drawCharacterFrame(
            ctx,
            s.px,
            s.py,
            96,
            cfg,
            s.state,
            s.dir,
            s.frame,
            s.visualAngle
          );

          // Reload radial progress arc around character (synced to weapon's reloadTime)
          if (s.reloading) {
            const reloadDur = Math.max(0.2, s.reloadDuration);
            const pct = Math.max(0, Math.min(1, 1 - s.stateTimer / reloadDur));
            ctx.save();
            ctx.strokeStyle = 'rgba(24,28,38,0.45)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(s.px, s.py, 36, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = cfg.energyColor;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(s.px, s.py, 36, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Weapon-specific Projectiles (with luminous aura halo)
          for (const b of s.bullets) {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(Math.atan2(b.vy, b.vx));

            const aura = ctx.createRadialGradient(0, 0, 1, 0, 0, 18);
            aura.addColorStop(0, `${b.color}CC`);
            aura.addColorStop(0.5, `${b.color}44`);
            aura.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.fill();

            if (b.style === 'star_nova' || b.style === 'shuriken_spin') {
              ctx.rotate(b.age * 14);
              ctx.fillStyle = b.color;
              ctx.strokeStyle = '#181C26';
              ctx.lineWidth = 1.6;
              const pts = 4;
              const outer = b.style === 'shuriken_spin' ? 10 : 9;
              const inner = b.style === 'shuriken_spin' ? 3.2 : 4;
              ctx.beginPath();
              for (let i = 0; i < pts * 2; i++) {
                const rad = i % 2 === 0 ? outer : inner;
                const a = (i * Math.PI) / pts;
                if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath();
              ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
              ctx.fill();
            } else if (b.style === 'crescent_slash') {
              ctx.fillStyle = b.color;
              ctx.strokeStyle = '#181C26';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(-4, 0, 15, -1.05, 1.05);
              ctx.quadraticCurveTo(
                2,
                0,
                -4 + Math.cos(-1.05) * 15,
                Math.sin(-1.05) * 15
              );
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(-4, 0, 12, -0.75, 0.75);
              ctx.stroke();
            } else if (b.style === 'bubble_orb') {
              ctx.fillStyle = b.color;
              ctx.strokeStyle = '#181C26';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = 'rgba(255,255,255,0.85)';
              ctx.beginPath();
              ctx.arc(-2.6, -2.6, 2.8, 0, Math.PI * 2);
              ctx.fill();
            } else if (b.style === 'piercing_beam') {
              ctx.fillStyle = b.color;
              ctx.strokeStyle = '#181C26';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.roundRect(-16, -3, 32, 6, 3);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath();
              ctx.roundRect(-11, -1.4, 22, 2.8, 1.4);
              ctx.fill();
            } else if (b.style === 'flame_wave') {
              ctx.fillStyle = b.color;
              ctx.strokeStyle = '#181C26';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(11, 0);
              ctx.quadraticCurveTo(0, -7, -11, 0);
              ctx.quadraticCurveTo(0, 7, 11, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#FFF3B0';
              ctx.beginPath();
              ctx.ellipse(2, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillStyle = b.color;
              ctx.strokeStyle = '#181C26';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.roundRect(-10, -4, 18, 8, 4);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath();
              ctx.roundRect(-5, -2, 9, 4, 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // Electric Chain Lightning Arcs (from shock weapons)
          s.shockArcs = s.shockArcs.filter((arc) => {
            arc.life -= dt;
            if (arc.life <= 0) return false;
            ctx.save();
            ctx.globalAlpha = Math.max(0, arc.life / arc.maxLife);
            ctx.strokeStyle = arc.color;
            ctx.lineWidth = 2.8;
            ctx.shadowColor = arc.color;
            ctx.shadowBlur = 8;
            const midX = (arc.x1 + arc.x2) * 0.5 + (Math.random() - 0.5) * 18;
            const midY = (arc.y1 + arc.y2) * 0.5 + (Math.random() - 0.5) * 18;
            ctx.beginPath();
            ctx.moveTo(arc.x1, arc.y1);
            ctx.lineTo(midX, midY);
            ctx.lineTo(arc.x2, arc.y2);
            ctx.stroke();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
            return true;
          });

          // Magical Particles, Shockwaves, Runes & Sparks
          drawVfxParticles(ctx, s.particles);

          // Floating combat numbers
          s.floatingTexts = s.floatingTexts.filter((ft) => {
            ft.y -= dt * 28;
            ft.life -= dt;
            if (ft.life <= 0) return false;

            ctx.save();
            ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            ctx.font = 'bold 12px Vazirmatn, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = ft.color;
            ctx.shadowColor = '#000000';
            ctx.shadowBlur = 4;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();

            return true;
          });

          // Direct touch-to-move destination marker ring in world space
          if (controlModeRef.current === 'touch_direct' && s.touchTargetActive && s.state !== 'death') {
            const pulse = 1 + Math.sin(nowSec * 9) * 0.12;
            ctx.save();
            ctx.strokeStyle = 'rgba(232, 93, 42, 0.5)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(s.px, s.py);
            ctx.lineTo(s.touchTargetX, s.touchTargetY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = '#E85D2A';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(s.touchTargetX, s.touchTargetY, 18 * pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#E85D2A';
            ctx.beginPath();
            ctx.arc(s.touchTargetX, s.touchTargetY, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          ctx.restore(); // Exit world space + shake transform

          // Animated ambient weather/motes for current fantasy map (screen space)
          drawMapAnimatedOverlay(ctx, activeArenaMap, ARENA_W, ARENA_H, nowSec, weatherRef.current);

          // Corner radar minimap showing huge world, camera box, player, enemies & dragon bosses
          const minimapThumb = getCachedMapThumbnail(activeArenaMap, 336, 224);
          drawWorldMinimap(
            ctx,
            world,
            minimapThumb,
            16,
            ARENA_H - 128,
            168,
            112,
            s.camX,
            s.camY,
            ARENA_W,
            ARENA_H,
            s.px,
            s.py,
            s.enemies
              .filter((e) => e.state !== 'death')
              .map((e) => ({ x: e.x, y: e.y, isBoss: isBossEnemy(e.def) }))
          );

          // Crisp aim reticle at screen mouse position
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(s.mouseScreenX, s.mouseScreenY, 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(s.mouseScreenX - 13, s.mouseScreenY);
          ctx.lineTo(s.mouseScreenX - 5, s.mouseScreenY);
          ctx.moveTo(s.mouseScreenX + 5, s.mouseScreenY);
          ctx.lineTo(s.mouseScreenX + 13, s.mouseScreenY);
          ctx.moveTo(s.mouseScreenX, s.mouseScreenY - 13);
          ctx.lineTo(s.mouseScreenX, s.mouseScreenY - 5);
          ctx.moveTo(s.mouseScreenX, s.mouseScreenY + 5);
          ctx.lineTo(s.mouseScreenX, s.mouseScreenY + 13);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Throttled HUD sync
      s.hudTick += dt;
      if (s.hudTick >= 0.08) {
        s.hudTick = 0;
        const d = DIRECTIONS[s.dir];
        const warningZone = s.telegraphedZones.find((z) => z.phase === 'warning');
        setHud({
          hp: s.hp,
          maxHp: s.maxHp,
          ammo: s.ammo,
          maxAmmo: s.maxAmmo,
          state: s.state,
          dirCode: d.code,
          dirLabel: d.labelFa,
          score: s.score,
          reloading: s.reloading,
          activeEnemiesCount: s.enemies.filter((e) => e.state !== 'death').length,
          activeBossWarning: warningZone
            ? `${warningZone.bossNameFa}: ${warningZone.labelFa}`
            : null,
          weaponName: activeWeaponInfo.nameFa,
          weaponDamage: combatProfile.effectiveDamage,
          weaponPellets: activeWeaponInfo.stats.pellets,
          weaponFireRate: activeWeaponInfo.stats.fireRate,
          weaponReloadTime: combatProfile.effectiveReloadTime,
          weaponSpecialFa: activeWeaponInfo.stats.specialLabelFa,
          armor: combatProfile.eq.totalArmor,
          moveSpeedPct: combatProfile.eq.totalMoveSpeedPct,
          attackPowerPct: combatProfile.eq.totalAttackPowerPct,
          reloadSpeedPct: combatProfile.eq.totalReloadSpeedPct,
          critBonusPct: combatProfile.eq.totalCritBonusPct,
          activeTraitsFa: combatProfile.eq.activeTraitsFa,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updateMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    const sy = ((e.clientY - rect.top) / rect.height) * ARENA_H;
    simRef.current.mouseScreenX = sx;
    simRef.current.mouseScreenY = sy;
    simRef.current.aimX = simRef.current.camX + sx;
    simRef.current.aimY = simRef.current.camY + sy;
  };

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-4">
      {/* Top HUD: Player status */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div className="flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-[#D9534F]" />
            <span className="font-semibold text-[#5A6275]">سلامتی</span>
            <span className="font-mono tabular-nums font-bold text-[#181C26]">
              {hud.hp}/{hud.maxHp}
            </span>
          </div>

          <span className="text-[#CBD2DD]" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1.5">
            <Crosshair className="w-4 h-4 text-[#E85D2A]" />
            <span className="font-semibold text-[#5A6275]">مهمات</span>
            <span className="font-mono tabular-nums font-bold text-[#181C26]">
              {hud.reloading ? 'ریلود…' : `${hud.ammo}/${hud.maxAmmo}`}
            </span>
          </div>

          <span className="text-[#CBD2DD]" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[#5A6275]">حالت</span>
            <span className="font-bold text-[#181C26]">
              {ANIMATION_MAP[hud.state].labelFa}
            </span>
            <span className="text-[#818A9D]">
              ({hud.dirLabel} · {hud.dirCode})
            </span>
          </div>

          <span className="text-[#CBD2DD]" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[#5A6275]">امتیاز</span>
            <span className="font-mono tabular-nums font-bold text-[#181C26]">
              {hud.score}
            </span>
          </div>

          <span className="text-[#CBD2DD]" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-[#E85D2A]" />
            <span className="font-semibold text-[#5A6275]">دشمنان فعال</span>
            <span className="font-mono tabular-nums font-bold text-[#E85D2A]">
              {hud.activeEnemiesCount}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={triggerReload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#F4F6F9] text-[#181C26] hover:bg-[#E7EBF2] transition-colors whitespace-nowrap"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>ریلود (R)</span>
          </button>
          <button
            type="button"
            onClick={() => triggerHit(25)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#F4F6F9] text-[#B44118] hover:bg-[#FCECE6] transition-colors whitespace-nowrap"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>تست ضربه (H)</span>
          </button>
          <button
            type="button"
            onClick={triggerDeath}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#F4F6F9] text-[#8C2626] hover:bg-[#FAEAEA] transition-colors whitespace-nowrap"
          >
            <Skull className="w-3.5 h-3.5" />
            <span>تست مرگ (K)</span>
          </button>
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F4F6F9] border border-[#DDE2EA]">
            <button
              type="button"
              onClick={() => setControlMode('keyboard')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                controlMode === 'keyboard'
                  ? 'bg-white text-[#181C26] shadow-sm'
                  : 'text-[#5A6275] hover:text-[#181C26]'
              }`}
              title="حرکت با کیبورد و هدف‌گیری با ماوس"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>کیبورد</span>
            </button>
            <button
              type="button"
              onClick={() => setControlMode('joystick')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                controlMode === 'joystick'
                  ? 'bg-[#E85D2A] text-white shadow-sm'
                  : 'text-[#5A6275] hover:text-[#181C26]'
              }`}
              title="حرکت لمسی با جوی‌استیک + دکمه شلیک و ریلود"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>جوی‌استیک</span>
            </button>
            <button
              type="button"
              onClick={() => setControlMode('touch_direct')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                controlMode === 'touch_direct'
                  ? 'bg-[#1F8A70] text-white shadow-sm'
                  : 'text-[#5A6275] hover:text-[#181C26]'
              }`}
              title="لمس و کشیدن روی زمین بدون جوی‌استیک + دکمه شلیک و ریلود"
            >
              <Hand className="w-3.5 h-3.5" />
              <span>لمسی مستقیم</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'روشن کردن صدا' : 'قطع صدا'}
            className="p-1.5 rounded-md bg-[#F4F6F9] text-[#5A6275] hover:text-[#181C26] transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Active Weapon & Equipment Bonuses Bar */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl px-4 py-2 space-y-1.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#E85D2A]" />
              <span className="font-bold text-[#181C26]">{hud.weaponName}</span>
            </div>
            <span className="text-[#CBD2DD]" aria-hidden="true">·</span>
            <span className="text-[#5A6275] tabular-nums">
              قدرت شلیک:{' '}
              <strong className="font-mono text-[#181C26]">
                {hud.weaponDamage}
                {hud.weaponPellets > 1 ? ` (${Math.round(hud.weaponDamage / hud.weaponPellets)}×${hud.weaponPellets})` : ''}
              </strong>
            </span>
            <span className="text-[#CBD2DD]" aria-hidden="true">·</span>
            <span className="text-[#5A6275] tabular-nums">
              سرعت شلیک:{' '}
              <strong className="font-mono text-[#181C26]">{hud.weaponFireRate}/s</strong>
            </span>
            <span className="text-[#CBD2DD]" aria-hidden="true">·</span>
            <span className="text-[#5A6275] tabular-nums">
              زمان ریلود:{' '}
              <strong className="font-mono text-[#181C26]">{hud.weaponReloadTime}s</strong>
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#E85D2A] bg-[#E85D2A]/[0.08] px-2.5 py-0.5 rounded-md">
            {hud.weaponSpecialFa}
          </span>
        </div>

        <div className="pt-1.5 border-t border-[#EEF1F5] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2.5 text-[#5A6275] tabular-nums">
            <span className="inline-flex items-center gap-1 font-bold text-[#181C26]">
              <Shield className="w-3.5 h-3.5 text-[#2563EB]" />
              بونوس تجهیزات:
            </span>
            <span>
              زره <strong className="font-mono text-[#2563EB]">+{hud.armor}</strong>
            </span>
            <span className="text-[#CBD2DD]" aria-hidden="true">·</span>
            <span>
              حمله <strong className="font-mono text-[#B45309]">+{hud.attackPowerPct}%</strong>
            </span>
            <span className="text-[#CBD2DD]" aria-hidden="true">·</span>
            <span>
              سرعت حرکت <strong className="font-mono text-[#047857]">+{hud.moveSpeedPct}%</strong>
            </span>
            <span className="text-[#CBD2DD]" aria-hidden="true">·</span>
            <span>
              ریلود <strong className="font-mono text-[#7C3AED]">+{hud.reloadSpeedPct}%</strong>
            </span>
            {hud.critBonusPct > 0 && (
              <>
                <span className="text-[#CBD2DD]" aria-hidden="true">·</span>
                <span>
                  کریت <strong className="font-mono text-[#DC2626]">+{hud.critBonusPct}%</strong>
                </span>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {hud.activeTraitsFa.length > 0 ? (
              hud.activeTraitsFa.map((trait) => (
                <span
                  key={trait}
                  className="px-2 py-0.5 rounded bg-[#2563EB]/[0.08] text-[#1D4ED8] font-semibold"
                >
                  {trait}
                </span>
              ))
            ) : (
              <span className="px-2 py-0.5 rounded bg-[#F4F6F9] text-[#64748B] font-medium">
                تجهیزات پایه (بدون افکت ویژه)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Map Picker Toolbar (15 Stages · 225 Island Maps) */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-bold text-[#181C26] flex items-center gap-1.5 whitespace-nowrap">
            <MapIcon className="w-4 h-4 text-[#E85D2A]" />
            <span>زمین بازی (۱۵ استیج · ۲۲۵ نقشه):</span>
          </span>
          <select
            value={currentMap.id}
            onChange={(e) => {
              const found = ARENA_MAPS_DATA.find((m) => m.id === e.target.value);
              if (found) handleChooseMap(found);
            }}
            className="bg-[#F4F6F9] border border-[#DDE2EA] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#181C26] focus:outline-none focus:border-[#E85D2A] max-w-[310px] truncate"
          >
            {MAP_STAGES.map((st) => (
              <optgroup key={st.id} label={st.labelFa}>
                {ARENA_MAPS_DATA.filter((m) => m.stage === st.stage).map((m) => (
                  <option key={m.id} value={m.id}>
                    #{m.stage}-{m.stageMapIndex} {m.nameFa} · {m.climateFa} ({m.dividerFa})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <CloudRain className="w-3.5 h-3.5 text-[#E85D2A]" />
            <select
              value={weatherOverride}
              onChange={(e) => setWeatherOverride(e.target.value as MapWeatherKind | 'auto')}
              className="bg-[#F4F6F9] border border-[#DDE2EA] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#181C26] focus:outline-none focus:border-[#E85D2A]"
              aria-label="نوع آب‌وهوا"
            >
              {WEATHER_PRESETS.map((wp) => (
                <option key={wp.id} value={wp.id}>
                  {wp.labelFa}
                </option>
              ))}
            </select>
          </div>

          <select
            value={weatherIntensity}
            onChange={(e) => setWeatherIntensity(e.target.value as WeatherIntensity)}
            className="bg-[#F4F6F9] border border-[#DDE2EA] rounded-lg px-2 py-1.5 text-xs font-semibold text-[#181C26] focus:outline-none focus:border-[#E85D2A]"
            aria-label="شدت آب‌وهوا"
          >
            <option value="off">خاموش</option>
            <option value="gentle">ملایم</option>
            <option value="normal">متوسط</option>
            <option value="intense">شدید</option>
          </select>

          <button
            type="button"
            onClick={() => {
              const rand = ARENA_MAPS_DATA[Math.floor(Math.random() * ARENA_MAPS_DATA.length)];
              handleChooseMap(rand);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F6F9] text-[#181C26] font-semibold hover:bg-[#E8ECF2] transition-colors whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#E85D2A]" />
            <span>زمین تصادفی</span>
          </button>
        </div>
      </div>

      {/* Enemy Spawner Bar */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-bold text-[#181C26] flex items-center gap-1.5 whitespace-nowrap">
            <Flame className="w-4 h-4 text-[#E85D2A]" />
            <span>احضار دشمن یا باس اژدها:</span>
          </span>

          <select
            value={selectedSpawnId}
            onChange={(e) => setSelectedSpawnId(e.target.value)}
            className="bg-[#F4F6F9] border border-[#DDE2EA] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#181C26] focus:outline-none focus:border-[#E85D2A] max-w-[270px] truncate"
          >
            {DRAGON_CLANS.map((clan) => (
              <optgroup key={clan.id} label={`باس اژدها: ${clan.labelFa}`}>
                {DRAGON_BOSSES_DATA.filter((b) => b.clan === clan.id).map((boss) => (
                  <option key={boss.id} value={boss.id}>
                    باس #{boss.index} {boss.nameFa} ({boss.elementFa} - {boss.hp} HP)
                  </option>
                ))}
              </optgroup>
            ))}
            {ENEMY_CATEGORIES.map((cat) => (
              <optgroup key={cat.id} label={cat.labelFa}>
                {ENEMIES_DATA.filter((e) => e.category === cat.id).map((enemy) => (
                  <option key={enemy.id} value={enemy.id}>
                    #{enemy.index} {enemy.nameFa} ({enemy.attackNameFa} - {enemy.hp} HP)
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSpawnSelected}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E85D2A] text-white font-bold hover:bg-[#D14E1E] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>احضار</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSpawnRandomDragonBoss}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181C26] text-white font-bold hover:bg-[#2B303E] transition-colors whitespace-nowrap"
          >
            <Flame className="w-3.5 h-3.5 text-[#FFD166]" />
            <span>باس اژدها تصادفی</span>
          </button>
          <button
            type="button"
            onClick={handleSpawnRandom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F6F9] text-[#181C26] font-semibold hover:bg-[#E8ECF2] transition-colors whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 text-[#E85D2A]" />
            <span>دشمن تصادفی</span>
          </button>
          <button
            type="button"
            onClick={() => handleSpawnWave(3)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F6F9] text-[#181C26] font-semibold hover:bg-[#E8ECF2] transition-colors whitespace-nowrap"
          >
            <Swords className="w-3.5 h-3.5 text-[#00B4D8]" />
            <span>موج ۳تایی</span>
          </button>
          <button
            type="button"
            onClick={handleClearEnemies}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F6F9] text-[#8C2626] font-semibold hover:bg-[#FAEAEA] transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>پاکسازی دشمنان</span>
          </button>
        </div>
      </div>

      {/* Playable Canvas Frame */}
      <div className="relative bg-white border border-[#DDE2EA] rounded-xl overflow-hidden p-3">
        <canvas
          ref={canvasRef}
          onMouseMove={updateMousePos}
          onPointerDown={(e) => {
            if (controlModeRef.current === 'touch_direct') {
              const rect = e.currentTarget.getBoundingClientRect();
              const sx = ((e.clientX - rect.left) / rect.width) * ARENA_W;
              const sy = ((e.clientY - rect.top) / rect.height) * ARENA_H;
              directPointerIdRef.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              simRef.current.touchTargetX = Math.max(40, Math.min(WORLD_W - 40, simRef.current.camX + sx));
              simRef.current.touchTargetY = Math.max(40, Math.min(WORLD_H - 40, simRef.current.camY + sy));
              simRef.current.touchTargetActive = true;
            }
          }}
          onPointerMove={(e) => {
            if (controlModeRef.current === 'touch_direct' && directPointerIdRef.current === e.pointerId) {
              const rect = e.currentTarget.getBoundingClientRect();
              const sx = ((e.clientX - rect.left) / rect.width) * ARENA_W;
              const sy = ((e.clientY - rect.top) / rect.height) * ARENA_H;
              simRef.current.touchTargetX = Math.max(40, Math.min(WORLD_W - 40, simRef.current.camX + sx));
              simRef.current.touchTargetY = Math.max(40, Math.min(WORLD_H - 40, simRef.current.camY + sy));
              simRef.current.touchTargetActive = true;
            }
          }}
          onPointerUp={(e) => {
            if (directPointerIdRef.current === e.pointerId) {
              directPointerIdRef.current = null;
            }
          }}
          onPointerCancel={(e) => {
            if (directPointerIdRef.current === e.pointerId) {
              directPointerIdRef.current = null;
            }
          }}
          onMouseDown={(e) => {
            if (controlModeRef.current === 'touch_direct') return;
            updateMousePos(e);
            simRef.current.mouseDown = true;
            fireShot();
          }}
          onMouseUp={() => {
            simRef.current.mouseDown = false;
          }}
          onMouseLeave={() => {
            simRef.current.mouseDown = false;
          }}
          onTouchStart={(e) => {
            if (controlModeRef.current === 'touch_direct' || e.touches.length === 0) return;
            updateTouchCanvasPos(e.touches[0]);
            simRef.current.touchFiring = true;
            fireShot();
          }}
          onTouchMove={(e) => {
            if (controlModeRef.current === 'touch_direct' || e.touches.length === 0) return;
            updateTouchCanvasPos(e.touches[0]);
          }}
          onTouchEnd={() => {
            if (controlModeRef.current === 'touch_direct') return;
            simRef.current.touchFiring = false;
          }}
          onTouchCancel={() => {
            simRef.current.touchFiring = false;
          }}
          className="w-full h-auto rounded-lg cursor-crosshair block touch-none select-none"
          style={{ aspectRatio: `${ARENA_W} / ${ARENA_H}` }}
        />

        {hud.activeBossWarning && hud.state !== 'death' && (
          <div className="pointer-events-none absolute top-5 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[#B91C1C]/90 border border-[#FCA5A5] text-white text-xs font-extrabold shadow-lg animate-pulse flex items-center gap-2 whitespace-nowrap">
            <ShieldAlert className="w-4 h-4 text-[#FFE066]" />
            <span>اخطار حمله ویژه! از محدوده خارج شوید — {hud.activeBossWarning}</span>
          </div>
        )}

        {hud.state === 'death' && (
          <div className="absolute inset-3 rounded-lg bg-[#181C26]/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 text-white">
            <p className="text-lg font-extrabold">انیمیشن مرگ پخش شد</p>
            <p className="text-xs text-white/80">
              کاراکتر در جهت {hud.dirLabel} ({hud.dirCode}) سقوط کرد.
            </p>
            <button
              type="button"
              onClick={resetArena}
              className="px-5 py-2.5 text-sm font-bold bg-[#E85D2A] hover:bg-[#D14E1E] rounded-lg transition-colors"
            >
              شروع دوباره
            </button>
          </div>
        )}
      </div>

      {/* Dedicated Mobile / Touch Controller Deck (supports Joystick mode & Direct Touch mode + Fire/Reload buttons) */}
      {showTouchControls && (
        <div
          dir="ltr"
          className="bg-white border border-[#DDE2EA] rounded-xl px-4 py-4 flex flex-wrap items-center justify-between gap-4 select-none touch-none shadow-sm"
        >
          {/* Left Side: Virtual Joystick OR Direct Touch hint */}
          {controlMode === 'joystick' ? (
            <div className="flex flex-col items-center gap-1.5">
              <div
                onPointerDown={handleMovePointerDown}
                onPointerMove={handleMovePointerMove}
                onPointerUp={handleMovePointerUp}
                onPointerCancel={handleMovePointerUp}
                className={`relative w-[124px] h-[124px] rounded-full border-2 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing transition-colors ${
                  touchUiActive.move
                    ? 'bg-[#FFF3EE] border-[#E85D2A]'
                    : 'bg-[#F4F6F9] border-[#CFD6E2]'
                }`}
                aria-label="جوی‌استیک حرکت"
              >
                <div className="w-[82px] h-[82px] rounded-full border border-dashed border-[#B8C2D1] pointer-events-none" />
                <span className="pointer-events-none absolute top-1.5 text-[10px] font-bold text-[#8A94A6]">▲</span>
                <span className="pointer-events-none absolute bottom-1.5 text-[10px] font-bold text-[#8A94A6]">▼</span>
                <span className="pointer-events-none absolute left-2 text-[10px] font-bold text-[#8A94A6]">◀</span>
                <span className="pointer-events-none absolute right-2 text-[10px] font-bold text-[#8A94A6]">▶</span>
                <div
                  ref={moveKnobRef}
                  className={`pointer-events-none absolute w-12 h-12 rounded-full border-2 shadow-md flex items-center justify-center transition-colors ${
                    touchUiActive.move
                      ? 'bg-[#E85D2A] border-[#9E3510] text-white'
                      : 'bg-[#181C26] border-[#3B4254] text-white/90'
                  }`}
                >
                  <div className="w-4 h-4 rounded-full bg-white/25 border border-white/40" />
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#5A6275]">جوی‌استیک حرکت ۳۶۰°</span>
            </div>
          ) : (
            <div dir="rtl" className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#EDF8F5] border border-[#B5E2D6] text-xs text-[#135D4B] max-w-xs">
              <Hand className="w-6 h-6 shrink-0 text-[#1F8A70]" />
              <div className="space-y-0.5">
                <div className="font-extrabold">حالت لمسی بدون جوی‌استیک</div>
                <div className="text-[11px] text-[#1D6B58]">
                  روی هر نقطه از زمین بزنید یا انگشت را بکشید تا کاراکتر به سمت آن حرکت کند.
                </div>
              </div>
            </div>
          )}

          {/* Right Side: Reload Button + Fire Button */}
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={triggerReload}
                disabled={hud.reloading || hud.ammo >= hud.maxAmmo}
                className={`w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 shadow-sm touch-none transition-colors ${
                  hud.reloading
                    ? 'bg-[#1F8A70] border-[#135D4B] text-white'
                    : 'bg-[#F4F6F9] active:bg-[#1F8A70] active:text-white border-[#CFD6E2] active:border-[#135D4B] text-[#181C26]'
                }`}
                aria-label="ریلود"
              >
                <RotateCw className={`w-4 h-4 ${hud.reloading ? 'animate-spin' : ''}`} />
                <span className="text-[10px] font-bold">{hud.reloading ? 'در حال پر' : 'ریلود'}</span>
              </button>
              <span className="text-[11px] font-mono tabular-nums font-bold text-[#5A6275]">
                {hud.ammo}/{hud.maxAmmo}
              </span>
            </div>

            {controlMode === 'joystick' ? (
              <div className="flex flex-col items-center gap-1.5">
                <div
                  onPointerDown={handleAimPointerDown}
                  onPointerMove={handleAimPointerMove}
                  onPointerUp={handleAimPointerUp}
                  onPointerCancel={handleAimPointerUp}
                  className={`relative w-[124px] h-[124px] rounded-full border-2 flex items-center justify-center touch-none cursor-crosshair transition-colors ${
                    touchUiActive.aim
                      ? 'bg-[#FFF3EE] border-[#E85D2A]'
                      : 'bg-[#F4F6F9] border-[#CFD6E2]'
                  }`}
                  aria-label="دکمه شلیک و هدف‌گیری"
                >
                  <div className="w-[82px] h-[82px] rounded-full border border-dashed border-[#E85D2A]/45 pointer-events-none" />
                  <div
                    ref={aimKnobRef}
                    className={`pointer-events-none absolute w-16 h-16 rounded-full border-2 shadow-md flex flex-col items-center justify-center gap-0.5 transition-colors ${
                      touchUiActive.aim
                        ? 'bg-[#C93B1A] border-[#7E1F09] text-white'
                        : 'bg-[#E85D2A] border-[#B64116] text-white'
                    }`}
                  >
                    <Crosshair className="w-5 h-5" />
                    <span className="text-[10px] font-extrabold">شلیک</span>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#5A6275]">شلیک و هدف‌گیری</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    applyAutoAimToNearest();
                    simRef.current.touchFiring = true;
                    setTouchUiActive((prev) => ({ ...prev, aim: true }));
                    fireShot();
                  }}
                  onPointerUp={() => {
                    simRef.current.touchFiring = false;
                    setTouchUiActive((prev) => ({ ...prev, aim: false }));
                  }}
                  onPointerCancel={() => {
                    simRef.current.touchFiring = false;
                    setTouchUiActive((prev) => ({ ...prev, aim: false }));
                  }}
                  className={`w-24 h-24 rounded-full border-2 shadow-md flex flex-col items-center justify-center gap-1 touch-none transition-transform active:scale-95 ${
                    touchUiActive.aim
                      ? 'bg-[#C93B1A] border-[#7E1F09] text-white'
                      : 'bg-[#E85D2A] border-[#B64116] text-white hover:bg-[#D14E1E]'
                  }`}
                  aria-label="دکمه شلیک"
                >
                  <Crosshair className="w-6 h-6" />
                  <span className="text-xs font-extrabold">شلیک</span>
                </button>
                <span className="text-[11px] font-bold text-[#5A6275]">نگهداری = رگبار</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Control legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6275] px-1">
        <p>
          کنترل‌ها: حرکت در زمین بزرگ <strong className="font-mono text-[#181C26]">{WORLD_W}×{WORLD_H}</strong> با{' '}
          <strong className="font-mono text-[#181C26]">WASD</strong> / جهت‌نماها یا جوی‌استیک لمسی موبایل · دوربین دنبال‌کننده و رادار کوچک گوشه تصویر ·
          عبور از رودخانه فقط از روی پل‌ها (درخت، دریاچه، سنگ، دیوار و جعبه کاملاً جامد هستند) ·
          هدف‌گیری آزاد ۳۶۰ درجه با ماوس یا اهرم راست · شلیک با کلیک چپ، <strong className="font-mono text-[#181C26]">Space</strong> یا لمس · ریلود با{' '}
          <strong className="font-mono text-[#181C26]">R</strong>
        </p>
        <button
          type="button"
          onClick={resetArena}
          className="font-semibold text-[#181C26] underline underline-offset-4 hover:text-[#E85D2A]"
        >
          بازنشانی کامل زمین مبارزه
        </button>
      </div>
    </div>
  );
}

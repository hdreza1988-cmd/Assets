import { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  Crosshair,
  Flame,
  Gamepad2,
  Heart,
  Map as MapIcon,
  Plus,
  RotateCw,
  ShieldAlert,
  Shuffle,
  Skull,
  Swords,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ARENA_MAPS_DATA, MAP_BIOMES } from '../data/arenaMaps';
import { DRAGON_BOSSES_DATA, DRAGON_CLANS } from '../data/dragonBosses';
import { ENEMIES_DATA, ENEMY_CATEGORIES } from '../data/enemies';
import { ANIMATION_MAP, DIRECTIONS, angleToDirectionIndex } from '../data/presets';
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
import { AnimationState, CharacterConfig, ShotStyle } from '../types/character';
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
  waveSign?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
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
  style: 'bullet' | 'laser' | 'missile' | 'acid' | 'fire' | 'magic';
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
const MAX_AMMO = 12;
const MAX_HP = 100;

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
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 900;
  });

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

  const [hud, setHud] = useState<{
    hp: number;
    ammo: number;
    state: AnimationState;
    dirCode: string;
    dirLabel: string;
    score: number;
    reloading: boolean;
    activeEnemiesCount: number;
    activeBossWarning: string | null;
  }>({
    hp: MAX_HP,
    ammo: MAX_AMMO,
    state: 'idle',
    dirCode: 'E',
    dirLabel: 'شرق',
    score: 0,
    reloading: false,
    activeEnemiesCount: 0,
    activeBossWarning: null,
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
    ammo: number;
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
    bullets: Bullet[];
    particles: Particle[];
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
    hp: MAX_HP,
    ammo: MAX_AMMO,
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
    bullets: [],
    particles: [],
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
    };

    s.enemies.push(newEnemy);

    // Spawn puff
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 60;
      s.particles.push({
        x: spawnX,
        y: spawnY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 2,
        color: def.energyColor,
        life: 0.4,
        maxLife: 0.4,
      });
    }
  };

  // Check incoming initial enemy prop
  useEffect(() => {
    if (spawnEnemyDef) {
      addEnemyInstance(spawnEnemyDef);
      onClearSpawnDef?.();
    }
  }, [spawnEnemyDef, onClearSpawnDef]);

  // Keep player, targets, hazards, and active enemies safely outside obstacles whenever the map changes
  const relocateEntitiesSafely = (map: ArenaMapDefinition, resetToCenter = false) => {
    const s = simRef.current;
    const world = getMapWorldData(map);
    const pSafe = findSafeWorldPoint(
      world,
      resetToCenter ? WORLD_W / 2 : s.px,
      resetToCenter ? WORLD_H / 2 : s.py,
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
      const safe = findSafeWorldPoint(world, WORLD_W / 2 + ox, WORLD_H / 2 + oy, 22);
      t.x = safe.x;
      t.y = safe.y;
    });

    const hazardOffsets = [
      [-180, -40],
      [180, 40],
    ];
    s.hazards.forEach((h, idx) => {
      const [ox, oy] = hazardOffsets[idx] ?? [0, 0];
      const safe = findSafeWorldPoint(world, WORLD_W / 2 + ox, WORLD_H / 2 + oy, h.r + 4);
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

  const triggerReload = () => {
    const s = simRef.current;
    if (s.state === 'death' || s.reloading || s.ammo === MAX_AMMO) return;
    const reloadDur = ANIMATION_MAP.reload.frameCount / ANIMATION_MAP.reload.defaultFps;
    s.reloading = true;
    s.state = 'reload';
    s.frame = 0;
    s.stateTimer = reloadDur;
    playReloadStartSfx(mutedRef.current);
  };

  const triggerHit = (damage = 25) => {
    const s = simRef.current;
    if (s.state === 'death') return;
    s.hp = Math.max(0, s.hp - damage);
    s.hitInvuln = 0.65;
    s.shake = 7;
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
    // Red spark burst
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 110;
      s.particles.push({
        x: s.px,
        y: s.py,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 3,
        color: i % 2 === 0 ? '#FF6B6B' : '#FFE066',
        life: 0.35,
        maxLife: 0.35,
      });
    }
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
    s.vx = 0;
    s.vy = 0;
    s.hp = MAX_HP;
    s.ammo = MAX_AMMO;
    s.state = 'idle';
    s.reloading = false;
    s.frame = 0;
    s.stateTimer = 0;
    s.hitInvuln = 0;
    s.bullets = [];
    s.particles = [];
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
    if (s.ammo <= 0) {
      triggerReload();
      return;
    }
    const cfg = configRef.current;
    const shotStyle: ShotStyle = cfg.shotStyle ?? 'single_bolt';

    s.ammo -= 1;
    s.shootCooldown =
      shotStyle === 'triple_fan' ? 0.28 : shotStyle === 'piercing_beam' ? 0.26 : 0.2;
    s.state = 'shoot';
    s.frame = 2.8;
    s.stateTimer = 0.34;
    s.shake = shotStyle === 'piercing_beam' || shotStyle === 'triple_fan' ? 3.5 : 2.3;

    const angle = Math.atan2(s.aimY - s.py, s.aimX - s.px);
    s.dir = angleToDirectionIndex(angle);
    const muzzleDist = 36;
    const bx = s.px + Math.cos(angle) * muzzleDist;
    const by = s.py + Math.sin(angle) * muzzleDist;
    const col = cfg.energyColor;

    const pushBullet = (
      ang: number,
      spd: number,
      ox = 0,
      oy = 0,
      waveSign = 0,
      life = 1.4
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
      });
    };

    if (shotStyle === 'triple_fan') {
      [-0.22, 0, 0.22].forEach((da) => pushBullet(angle + da, 520, 0, 0, 0, 1.15));
    } else if (shotStyle === 'twin_parallel') {
      const px = -Math.sin(angle) * 6.5;
      const py = Math.cos(angle) * 6.5;
      pushBullet(angle, 600, px, py);
      pushBullet(angle, 600, -px, -py);
    } else if (shotStyle === 'flame_wave') {
      [-0.08, 0.08].forEach((da) => pushBullet(angle + da, 480, 0, 0, 0, 0.95));
    } else if (shotStyle === 'piercing_beam') {
      pushBullet(angle, 860, 0, 0, 0, 1.1);
    } else if (shotStyle === 'bubble_orb') {
      pushBullet(angle, 390, 0, 0, 0, 1.65);
    } else if (shotStyle === 'homing_spark') {
      pushBullet(angle, 510, 0, 0, 1, 1.4);
      pushBullet(angle, 510, 0, 0, -1, 1.4);
    } else if (shotStyle === 'crescent_slash') {
      pushBullet(angle, 560, 0, 0, 0, 1.05);
    } else if (shotStyle === 'shuriken_spin') {
      pushBullet(angle, 580, 0, 0, 0, 1.35);
    } else if (shotStyle === 'star_nova') {
      pushBullet(angle, 520, 0, 0, 0, 1.4);
    } else {
      pushBullet(angle, 580);
    }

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
    movePointerIdRef.current = null;
    aimPointerIdRef.current = null;
    if (moveKnobRef.current) moveKnobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    if (aimKnobRef.current) aimKnobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    setTouchUiActive({ move: false, aim: false });
  };

  useEffect(() => {
    if (!showTouchControls) resetTouchState();
  }, [showTouchControls]);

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
        mx += s.touchMoveX;
        my += s.touchMoveY;
      }
      const magRaw = Math.hypot(mx, my);
      const moving = magRaw > 0.01;
      const moveScale = Math.min(1, magRaw);
      const targetSpeed = (s.reloading ? 155 : 230) * moveScale;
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
      } else {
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
          s.ammo = MAX_AMMO;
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

      // Animation frame clock
      const meta = ANIMATION_MAP[s.state];
      const walkSpeedScale = Math.max(0.45, Math.min(1.12, currentSpeed / 215));
      const fps =
        s.state === 'shoot'
          ? meta.defaultFps * 1.12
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
            triggerHit(25);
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

        // Distance and angle to player
        const dx = s.px - en.x;
        const dy = s.py - en.y;
        const dist = Math.hypot(dx, dy) || 1;
        const targetAngle = Math.atan2(dy, dx);

        en.angle = targetAngle;
        en.dir = angleToDirectionIndex(targetAngle);

        if (en.attackCooldown > 0) en.attackCooldown = Math.max(0, en.attackCooldown - dt);
        if (isBossEnemy(en.def) && en.specialCooldown > 0) {
          en.specialCooldown = Math.max(0, en.specialCooldown - dt);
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
          const spd = en.def.speed * 0.95;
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

          if (isMelee) {
            // Melee swipe / dash
            if (dist < en.def.size + 32 && s.hitInvuln <= 0) {
              triggerHit(en.def.damage);
              playHitSfx(mutedRef.current);
            }
          } else {
            // Ranged projectile
            const projSpeed = 320;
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
                radius: en.def.attackType.includes('boulder') ? 8 : 5,
                life: 2.2,
                damage: en.def.damage,
                style:
                  en.def.category === 'plague_mutant'
                    ? 'acid'
                    : en.def.category === 'ancient_mystic'
                      ? 'magic'
                      : 'bullet',
              });
            }
          }
        }

        // Contact collision damage
        if (dist < en.def.size + 18 && s.state !== 'death' && s.hitInvuln <= 0) {
          triggerHit(Math.max(10, Math.round(en.def.damage * 0.4)));
        }

        return true;
      });

      // Update Boss Telegraphed Heavy Special Zones
      const impactAudioFired = new Set<number>();
      s.telegraphedZones = s.telegraphedZones.filter((z) => {
        z.elapsed += dt;
        if (z.phase === 'warning' && z.elapsed >= z.warningTime) {
          z.phase = 'impact';
          s.shake = Math.max(s.shake, 9);
          if (!impactAudioFired.has(z.bossId)) {
            impactAudioFired.add(z.bossId);
            playBossImpactSfx(mutedRef.current);
          }
          // Heavy elemental impact particles
          const count = z.shape === 'beam' ? 12 : 16;
          for (let i = 0; i < count; i++) {
            let px = z.x;
            let py = z.y;
            if (z.shape === 'beam') {
              const along = Math.random() * z.length;
              px = z.x + Math.cos(z.angle) * along;
              py = z.y + Math.sin(z.angle) * along;
            } else if (z.shape === 'cone') {
              const rr = Math.random() * z.radius;
              const aa = z.angle + (Math.random() - 0.5) * 2 * z.halfAngle;
              px = z.x + Math.cos(aa) * rr;
              py = z.y + Math.sin(aa) * rr;
            } else {
              const rr = Math.random() * z.radius;
              const aa = Math.random() * Math.PI * 2;
              px = z.x + Math.cos(aa) * rr;
              py = z.y + Math.sin(aa) * rr;
            }
            const a = Math.random() * Math.PI * 2;
            const spd = 70 + Math.random() * 140;
            s.particles.push({
              x: px,
              y: py,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              r: 3.5 + Math.random() * 3.5,
              color: i % 2 === 0 ? z.blastColor : z.warningColor,
              life: 0.48,
              maxLife: 0.48,
            });
          }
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
          triggerHit(z.damage);
          s.floatingTexts.push({
            id: Math.random(),
            x: s.px,
            y: s.py - 34,
            text: `-${z.damage} ضربه سنگین!`,
            color: z.warningColor,
            life: 1.0,
            maxLife: 1.0,
          });
        }

        return z.elapsed < z.warningTime + z.impactTime;
      });

      // Update Enemy Projectiles
      s.enemyProjectiles = s.enemyProjectiles.filter((ep) => {
        ep.x += ep.vx * dt;
        ep.y += ep.vy * dt;
        ep.life -= dt;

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
          triggerHit(ep.damage);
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

        // Collision with 50 Enemies
        for (const en of s.enemies) {
          if (en.state === 'death') continue;
          if (Math.hypot(b.x - en.x, b.y - en.y) < en.def.size + 14) {
            const dmg = 25;
            en.hp -= dmg;
            en.flash = 1.0;
            en.state = 'hit';
            en.stateTimer = 0.22;

            // Particles
            for (let i = 0; i < 6; i++) {
              const a = Math.random() * Math.PI * 2;
              const spd = 60 + Math.random() * 110;
              s.particles.push({
                x: b.x,
                y: b.y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                r: 2.5 + Math.random() * 2.5,
                color: en.def.energyColor,
                life: 0.35,
                maxLife: 0.35,
              });
            }

            // Damage floating text
            s.floatingTexts.push({
              id: Math.random(),
              x: en.x + (Math.random() - 0.5) * 16,
              y: en.y - en.def.size - 10,
              text: `-${dmg}`,
              color: '#FFFFFF',
              life: 0.7,
              maxLife: 0.7,
            });

            playHitSfx(mutedRef.current);

            // Enemy Defeated
            if (en.hp <= 0) {
              en.hp = 0;
              en.state = 'death';
              en.stateTimer = 0.6;
              en.castingTimer = 0;
              s.score += en.def.scoreValue;
              // Cancel any pending warning telegraphs from this slain boss
              s.telegraphedZones = s.telegraphedZones.filter(
                (z) => !(z.bossId === en.id && z.phase === 'warning')
              );

              // Score text
              s.floatingTexts.push({
                id: Math.random(),
                x: en.x,
                y: en.y - en.def.size - 20,
                text: `+${en.def.scoreValue}`,
                color: '#FFD166',
                life: 0.9,
                maxLife: 0.9,
              });

              // Death particles
              for (let i = 0; i < 14; i++) {
                const a = Math.random() * Math.PI * 2;
                const spd = 90 + Math.random() * 150;
                s.particles.push({
                  x: en.x,
                  y: en.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  r: 3 + Math.random() * 4,
                  color: i % 2 === 0 ? en.def.bodyColor : en.def.energyColor,
                  life: 0.5,
                  maxLife: 0.5,
                });
              }

              playTargetBreakSfx(mutedRef.current);
            }

            return false;
          }
        }

        // Collision with targets
        for (const tg of s.targets) {
          if (tg.hp > 0 && Math.hypot(b.x - tg.x, b.y - tg.y) < hitRadius) {
            tg.hp -= 1;
            tg.flash = 1.0;
            for (let i = 0; i < 6; i++) {
              const a = Math.random() * Math.PI * 2;
              const spd = 55 + Math.random() * 100;
              s.particles.push({
                x: b.x,
                y: b.y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                r: 2.5 + Math.random() * 2.5,
                color: tg.hp === 0 ? '#FFD166' : b.color,
                life: 0.3,
                maxLife: 0.3,
              });
            }
            if (tg.hp <= 0) {
              s.score += 100;
              tg.respawnTimer = 3.2;
              playTargetBreakSfx(mutedRef.current);
            }
            return false;
          }
        }
        return true;
      });

      // Update particles
      s.particles = s.particles.filter((pt) => {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
        pt.life -= dt;
        return pt.life > 0;
      });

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

          // Enemy Projectiles
          for (const ep of s.enemyProjectiles) {
            ctx.save();
            ctx.fillStyle = ep.color;
            ctx.shadowColor = ep.color;
            ctx.shadowBlur = 6;
            ctx.beginPath();
            ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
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

          // Reload radial progress arc around character
          if (s.reloading) {
            const reloadDur =
              ANIMATION_MAP.reload.frameCount / ANIMATION_MAP.reload.defaultFps;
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

          // Weapon-specific Projectiles
          for (const b of s.bullets) {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(Math.atan2(b.vy, b.vx));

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

          // Particles
          for (const pt of s.particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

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
          ammo: s.ammo,
          state: s.state,
          dirCode: d.code,
          dirLabel: d.labelFa,
          score: s.score,
          reloading: s.reloading,
          activeEnemiesCount: s.enemies.filter((e) => e.state !== 'death').length,
          activeBossWarning: warningZone
            ? `${warningZone.bossNameFa}: ${warningZone.labelFa}`
            : null,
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
              {hud.hp}/{MAX_HP}
            </span>
          </div>

          <span className="text-[#CBD2DD]" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1.5">
            <Crosshair className="w-4 h-4 text-[#E85D2A]" />
            <span className="font-semibold text-[#5A6275]">مهمات</span>
            <span className="font-mono tabular-nums font-bold text-[#181C26]">
              {hud.reloading ? 'ریلود…' : `${hud.ammo}/${MAX_AMMO}`}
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
          <button
            type="button"
            onClick={() => setShowTouchControls((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              showTouchControls
                ? 'bg-[#E85D2A] text-white hover:bg-[#D14E1E]'
                : 'bg-[#F4F6F9] text-[#181C26] hover:bg-[#E7EBF2]'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>کنترل لمسی</span>
          </button>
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

      {/* Map Picker Toolbar (150 Fantasy Maps) */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-bold text-[#181C26] flex items-center gap-1.5 whitespace-nowrap">
            <MapIcon className="w-4 h-4 text-[#E85D2A]" />
            <span>زمین بازی (۱۵۰ نقشه):</span>
          </span>
          <select
            value={currentMap.id}
            onChange={(e) => {
              const found = ARENA_MAPS_DATA.find((m) => m.id === e.target.value);
              if (found) handleChooseMap(found);
            }}
            className="bg-[#F4F6F9] border border-[#DDE2EA] rounded-lg px-3 py-1.5 text-xs font-semibold text-[#181C26] focus:outline-none focus:border-[#E85D2A] max-w-[290px] truncate"
          >
            {MAP_BIOMES.map((biome) => (
              <optgroup key={biome.id} label={biome.labelFa}>
                {ARENA_MAPS_DATA.filter((m) => m.biome === biome.id).map((m) => (
                  <option key={m.id} value={m.id}>
                    #{m.index} {m.nameFa} — {m.layoutFa}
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
          onMouseDown={(e) => {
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
            if (e.touches.length === 0) return;
            updateTouchCanvasPos(e.touches[0]);
            simRef.current.touchFiring = true;
            fireShot();
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 0) return;
            updateTouchCanvasPos(e.touches[0]);
          }}
          onTouchEnd={() => {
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

      {/* Dedicated Mobile / Touch Twin-Stick Controller Deck (keeps canvas & minimap unobstructed) */}
      {showTouchControls && (
        <div
          dir="ltr"
          className="bg-white border border-[#DDE2EA] rounded-xl px-4 py-4 flex items-center justify-between gap-4 select-none touch-none shadow-sm"
        >
          {/* Left Analog Movement Joystick */}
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
            <span className="text-[11px] font-bold text-[#5A6275]">حرکت ۳۶۰°</span>
          </div>

          {/* Center Quick Actions for Mobile */}
          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={triggerReload}
              className="w-14 h-14 rounded-full bg-[#F4F6F9] active:bg-[#E85D2A] active:text-white border-2 border-[#CFD6E2] active:border-[#B64116] text-[#181C26] flex flex-col items-center justify-center gap-0.5 shadow-sm touch-none transition-colors"
              aria-label="ریلود"
            >
              <RotateCw className="w-4 h-4" />
              <span className="text-[10px] font-bold">ریلود</span>
            </button>
            <span className="text-[10px] font-mono tabular-nums font-bold text-[#5A6275]">
              {hud.reloading ? 'در حال پر شدن…' : `${hud.ammo}/${MAX_AMMO}`}
            </span>
          </div>

          {/* Right Analog Aim & Fire Twin-Stick */}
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
              aria-label="جوی‌استیک هدف‌گیری و شلیک"
            >
              <div className="w-[82px] h-[82px] rounded-full border border-dashed border-[#E85D2A]/45 pointer-events-none" />
              <div
                ref={aimKnobRef}
                className={`pointer-events-none absolute w-14 h-14 rounded-full border-2 shadow-md flex items-center justify-center transition-colors ${
                  touchUiActive.aim
                    ? 'bg-[#C93B1A] border-[#7E1F09] text-white'
                    : 'bg-[#E85D2A] border-[#B64116] text-white'
                }`}
              >
                <Crosshair className="w-6 h-6" />
              </div>
            </div>
            <span className="text-[11px] font-bold text-[#5A6275]">هدف و شلیک</span>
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

import JSZip from 'jszip';
import { CharacterConfig } from '../types/character';
import { ArenaMapDefinition } from '../types/map';

// Raw live TypeScript source snapshots bundled directly from this project
const RAW_TYPES = import.meta.glob('/src/types/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const RAW_DATA = import.meta.glob('/src/data/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const RAW_ENGINE = import.meta.glob(
  [
    '/src/engine/*.ts',
    '/src/engine/enemies/*.ts',
    '!/src/engine/spriteExport.ts',
    '!/src/engine/assetExport.ts',
    '!/src/engine/sdkExport.ts',
  ],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  }
) as Record<string, string>;

const RAW_UTILS = import.meta.glob('/src/utils/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export type SdkModuleId = 'characters' | 'inventory' | 'enemies' | 'maps' | 'audio';

export interface SdkSelection {
  characters: boolean; // Always true (core dependency for inventory & enemies)
  inventory: boolean;
  enemies: boolean;
  maps: boolean;
  audio: boolean;
}

export const DEFAULT_SDK_SELECTION: SdkSelection = {
  characters: true,
  inventory: true,
  enemies: true,
  maps: true,
  audio: true,
};

interface ModuleFileEntry {
  targetPath: string; // relative inside game-assets/
  content: string;
}

function getRaw(map: Record<string, string>, absPath: string): string | undefined {
  return map[absPath];
}

function collectModuleFiles(
  selection: SdkSelection,
  config: CharacterConfig,
  activeMap?: ArenaMapDefinition
): ModuleFileEntry[] {
  const files: ModuleFileEntry[] = [];
  const push = (map: Record<string, string>, absPath: string) => {
    const content = getRaw(map, absPath);
    if (content === undefined) return;
    const rel = absPath.replace(/^\/src\//, '');
    files.push({ targetPath: rel, content });
  };

  // 1. Core & Characters (always included)
  push(RAW_TYPES, '/src/types/character.ts');
  push(RAW_DATA, '/src/data/presets.ts');
  push(RAW_ENGINE, '/src/engine/renderer.ts');

  files.push({
    targetPath: 'customCharacter.ts',
    content: buildCustomCharacterFile(config),
  });

  // 2. Inventory (Weapons, Equipment & Pure Canvas Icon Renderers)
  if (selection.inventory) {
    push(RAW_DATA, '/src/data/weapons.ts');
    push(RAW_DATA, '/src/data/equipment.ts');
    push(RAW_ENGINE, '/src/engine/equipmentIcons.ts');
  }

  // 3. Enemies (50), Dragon Bosses (50), VFX & Boss Specials
  if (selection.enemies) {
    push(RAW_TYPES, '/src/types/enemy.ts');
    push(RAW_TYPES, '/src/types/dragon.ts');
    push(RAW_DATA, '/src/data/enemies.ts');
    push(RAW_DATA, '/src/data/dragonBosses.ts');
    Object.keys(RAW_ENGINE)
      .filter((k) => k.startsWith('/src/engine/enemies/'))
      .sort()
      .forEach((k) => push(RAW_ENGINE, k));
    push(RAW_ENGINE, '/src/engine/enemyRenderer.ts');
    push(RAW_ENGINE, '/src/engine/dragonRenderer.ts');
    push(RAW_ENGINE, '/src/engine/bossSpecials.ts');
    push(RAW_ENGINE, '/src/engine/vfxSystem.ts');
  }

  // 4. Arena Maps (225) + Collisions + Rivers/Waterfalls
  if (selection.maps) {
    push(RAW_TYPES, '/src/types/map.ts');
    push(RAW_DATA, '/src/data/arenaMaps.ts');
    push(RAW_ENGINE, '/src/engine/mapRenderer.ts');
  }

  // 5. Synthesized Web Audio SFX
  if (selection.audio) {
    push(RAW_UTILS, '/src/utils/audio.ts');
  }

  // Generated entry point, manifest, docs & ready-to-paste AI Studio prompt
  files.push({
    targetPath: 'index.ts',
    content: buildBarrelIndex(selection, activeMap),
  });
  files.push({
    targetPath: 'manifest.json',
    content: buildManifestJson(selection, config, activeMap),
  });
  files.push({
    targetPath: 'README.md',
    content: buildReadmeMd(selection, config, activeMap),
  });
  files.push({
    targetPath: 'MOBILE_STARTER_PROMPT.txt',
    content: buildMobileStarterPrompt(selection, config, activeMap),
  });

  return files;
}

function buildCustomCharacterFile(config: CharacterConfig): string {
  return `import { CharacterConfig } from './types/character';

// پیکربندی سفارشی کاراکتر انتخاب‌شده در استودیو
export const CURRENT_CHARACTER: CharacterConfig = ${JSON.stringify(config, null, 2)};
`;
}

function buildBarrelIndex(selection: SdkSelection, activeMap?: ArenaMapDefinition): string {
  const lines: string[] = [
    '// Auto-generated zero-dependency entry point for Game Assets SDK',
    '// Drop this folder at src/game-assets/ inside any React + Vite + TypeScript project.',
    '',
    "export * from './types/character';",
    "export { CURRENT_CHARACTER } from './customCharacter';",
    'export {',
    '  CHARACTER_PRESETS,',
    '  ANIMATIONS,',
    '  ANIMATION_MAP,',
    '  DIRECTIONS,',
    '  DIRECTIONS_16,',
    '  DIRECTIONS_32,',
    '  getExportDirections,',
    '  angleToDirectionIndex,',
    '  angleToDirectionIndexForMode,',
    '  formatScreenAngleDeg,',
    '  type ExportDirectionMode,',
    "} from './data/presets';",
    "export { drawCharacterFrame, drawWeaponIcon, shadeColor, type WeaponIconParams } from './engine/renderer';",
  ];

  if (selection.inventory) {
    lines.push(
      '',
      '// Inventory: Weapons & Equipment',
      'export {',
      '  CHARACTER_WEAPONS,',
      '  SHOT_STYLE_LABELS,',
      '  getWeaponsForOwner,',
      '  findWeaponById,',
      '  getEffectiveWeaponStats,',
      "} from './data/weapons';",
      'export {',
      '  EQUIPMENT_SLOT_META,',
      '  RARITY_TIERS,',
      '  RARITY_MAP,',
      '  getEquipmentForOwner,',
      '  getEquipmentBySlotForOwner,',
      '  findEquipmentById,',
      '  getEquippedItemsForConfig,',
      '  getAggregatedEquipmentBonuses,',
      '  applyEquipmentToConfig,',
      "} from './data/equipment';",
      'export {',
      '  drawRarityCrestCanvas,',
      '  drawEquipmentIconCanvas,',
      '  renderWeaponIconCanvas,',
      '  renderEquipmentIconCanvas,',
      "} from './engine/equipmentIcons';"
    );
  }

  if (selection.enemies) {
    lines.push(
      '',
      '// Enemies (50), Dragon Bosses (50), VFX & Boss Specials',
      "export * from './types/enemy';",
      "export * from './types/dragon';",
      "export { ENEMY_CATEGORIES, ENEMIES_DATA } from './data/enemies';",
      "export { DRAGON_CLANS, DRAGON_BOSSES_DATA } from './data/dragonBosses';",
      "export { drawEnemyFrame } from './engine/enemyRenderer';",
      "export { drawDragonBossFrame } from './engine/dragonRenderer';",
      'export {',
      '  isBossEnemy,',
      '  getBossSpecialMeta,',
      '  buildTelegraphedZones,',
      '  isPointInTelegraphedZone,',
      '  drawTelegraphedZone,',
      '  type BossSpecialKind,',
      '  type BossSpecialMeta,',
      '  type TelegraphedZone,',
      "} from './engine/bossSpecials';",
      'export {',
      '  pushVfxParticle,',
      '  updateVfxParticles,',
      '  drawVfxParticles,',
      '  spawnPlayerMuzzleVfx,',
      '  spawnPlayerTrailVfx,',
      '  spawnImpactVfx,',
      '  resolveEnemyProjectileStyle,',
      '  spawnEnemyCastVfx,',
      '  spawnEnemyProjTrailVfx,',
      '  spawnBossChannelingVfx,',
      '  spawnBossImpactVfx,',
      '  drawStyledEnemyProjectile,',
      '  type VfxParticle,',
      '  type VfxParticleKind,',
      '  type EnemySpellStyle,',
      "} from './engine/vfxSystem';"
    );
  }

  if (selection.maps) {
    lines.push(
      '',
      '// Arena Maps (225) — Native World Size 9000x6000',
      "export * from './types/map';",
      'export {',
      '  MAP_BIOMES,',
      '  MAP_STAGES,',
      '  ISLAND_SHAPES,',
      '  DIVIDER_LABELS,',
      '  ARENA_MAPS_DATA,',
      "} from './data/arenaMaps';",
      'export {',
      '  WORLD_W,',
      '  WORLD_H,',
      '  CHUNK_SIZE,',
      '  WEATHER_PRESETS,',
      '  getMapWorldData,',
      '  resolveMapCollisions,',
      '  findSafeWorldPoint,',
      '  renderMapRegion,',
      '  renderArenaMapStatic,',
      '  drawMapAnimatedOverlay,',
      '  drawMapWaterAnimation,',
      '  drawMapViewport,',
      '  getCachedMapThumbnail,',
      '  drawWorldMinimap,',
      '  pruneMapCaches,',
      '  type MapWorldData,',
      '  type WeatherIntensity,',
      '  type WeatherOverlayOptions,',
      "} from './engine/mapRenderer';"
    );
    if (activeMap) {
      lines.push(
        '',
        `export const DEFAULT_ARENA_MAP_ID = '${activeMap.id}';`
      );
    }
  }

  if (selection.audio) {
    lines.push(
      '',
      '// Synthesized Web Audio SFX',
      'export {',
      '  playShootSfx,',
      '  playReloadStartSfx,',
      '  playReloadEndSfx,',
      '  playHitSfx,',
      '  playDeathSfx,',
      '  playTargetBreakSfx,',
      '  playWarningSfx,',
      '  playBossImpactSfx,',
      "} from './utils/audio';"
    );
  }

  lines.push('');
  return lines.join('\n');
}

function buildManifestJson(
  selection: SdkSelection,
  config: CharacterConfig,
  activeMap?: ArenaMapDefinition
): string {
  return JSON.stringify(
    {
      format: 'topdown-game-assets-sdk-v1',
      dependencies: [],
      runtime: 'Browser Canvas 2D + TypeScript (React/Vite/AI Studio ready)',
      modules: {
        characters: true,
        inventory: selection.inventory,
        enemies: selection.enemies,
        maps: selection.maps,
        audio: selection.audio,
      },
      counts: {
        characters: 8,
        enemies: selection.enemies ? 50 : 0,
        dragonBosses: selection.enemies ? 50 : 0,
        arenaMaps: selection.maps ? 225 : 0,
      },
      worldSize: selection.maps ? { width: 9000, height: 6000 } : null,
      currentCharacterId: config.id,
      currentCharacterName: config.name,
      defaultMapId: selection.maps && activeMap ? activeMap.id : null,
      entryPoint: './index.ts',
    },
    null,
    2
  );
}

function buildReadmeMd(
  selection: SdkSelection,
  config: CharacterConfig,
  activeMap?: ArenaMapDefinition
): string {
  const included: string[] = ['کاراکترها (۸ هیرو + کاراکتر سفارشی «' + config.name + '»)'];
  if (selection.inventory) included.push('اینونتوری، سلاح‌ها و تجهیزات + رسم آیکون روی Canvas');
  if (selection.enemies) included.push('۵۰ دشمن، ۵۰ باس اژدها، سیستم VFX و حملات ویژه باس');
  if (selection.maps) included.push('۲۲۵ زمین بازی (مقیاس اصلی 9000×6000) با برخورد، آب و رودخانه انیمیشنی');
  if (selection.audio) included.push('افکت‌های صوتی آماده (Web Audio)');

  return `# پکیج سورس دارایی‌های بازی (Game Assets SDK)

این پکیج شامل کدهای خالص TypeScript و Canvas 2D بدون هیچ کتابخانه اضافی است و می‌توانید مستقیماً آن را داخل پروژه موبایلی جدیدتان در **Google AI Studio** (یا هر پروژه React + Vite + TypeScript) قرار دهید و ` + '`import`' + ` کنید.

## ماژول‌های داخل این پکیج
${included.map((item) => `- ${item}`).join('\n')}

## روش استفاده در پروژه جدید (Google AI Studio)
1. فایل ZIP را از حالت فشرده خارج کنید.
2. پوشه ` + '`game-assets/`' + ` را داخل ` + '`src/game-assets/`' + ` پروژه جدیدتان قرار دهید (یا از طریق GitHub به پروژه جدید اضافه کنید).
3. از یک نقطه ورودی واحد ایمپورت کنید:

` + '```ts' + `
import {
  CURRENT_CHARACTER,
  drawCharacterFrame,
${selection.inventory ? '  getWeaponsForOwner,\n  getEquipmentForOwner,\n  applyEquipmentToConfig,\n' : ''}${selection.enemies ? '  ENEMIES_DATA,\n  DRAGON_BOSSES_DATA,\n  drawEnemyFrame,\n  drawDragonBossFrame,\n' : ''}${selection.maps ? '  ARENA_MAPS_DATA,\n  WORLD_W,\n  WORLD_H,\n  getMapWorldData,\n  resolveMapCollisions,\n  findSafeWorldPoint,\n  drawMapViewport,\n  drawMapWaterAnimation,\n' : ''}${selection.audio ? '  playShootSfx,\n  playHitSfx,\n' : ''}} from './game-assets';
` + '```' + `

4. متن آماده داخل فایل ` + '`MOBILE_STARTER_PROMPT.txt`' + ` را کپی کرده و داخل پروژه جدید به هوش مصنوعی بدهید تا بازی موبایلی‌تان را با کنترل لمسی و همین گرافیک‌ها بسازد.

## نکته مهم درباره زاویه ۳۶۰ درجه
در توابع ` + '`drawCharacterFrame`' + `، ` + '`drawEnemyFrame`' + ` و ` + '`drawDragonBossFrame`' + ` می‌توانید زاویه دقیق جوی‌استیک لمسی (` + '`Math.atan2(dy, dx)`' + `) را مستقیماً به‌عنوان ` + '`overrideAngleRad`' + ` ارسال کنید تا کاراکتر کاملاً پیوسته ۳۶۰ درجه بچرخد (بدون هیچ فاصله یا پرش بین جهت‌ها!).
${selection.maps && activeMap ? `\n## نقشه پیش‌فرض انتخاب‌شده\n\`${activeMap.id}\` — ${activeMap.nameFa}` : ''}
`;
}

export function buildMobileStarterPrompt(
  selection: SdkSelection,
  config: CharacterConfig,
  activeMap?: ArenaMapDefinition
): string {
  const imports: string[] = [
    'CURRENT_CHARACTER',
    'CHARACTER_PRESETS',
    'drawCharacterFrame',
  ];
  const featureLines: string[] = [
    `- کاراکتر اصلی بازیکن: CURRENT_CHARACTER («${config.name}») با امکان انتخاب از بین CHARACTER_PRESETS و رسم پیوسته ۳۶۰ درجه از طریق drawCharacterFrame با overrideAngleRad دقیق جوی‌استیک لمسی.`,
  ];

  if (selection.inventory) {
    imports.push('getWeaponsForOwner', 'getEquipmentForOwner', 'applyEquipmentToConfig', 'renderWeaponIconCanvas', 'renderEquipmentIconCanvas');
    featureLines.push('- سیستم اینونتوری و ارتقا: سلاح‌ها و تجهیزات اختصاصی هر کاراکتر با applyEquipmentToConfig و آیکون‌های آماده روی Canvas.');
  }
  if (selection.enemies) {
    imports.push('ENEMIES_DATA', 'DRAGON_BOSSES_DATA', 'drawEnemyFrame', 'drawDragonBossFrame', 'getBossSpecialMeta', 'updateVfxParticles', 'drawVfxParticles', 'spawnPlayerMuzzleVfx', 'spawnImpactVfx');
    featureLines.push('- امواج دشمنان و باس‌فایت: استفاده از ENEMIES_DATA (۵۰ دشمن) و DRAGON_BOSSES_DATA (۵۰ باس اژدها) با سیستم VFX و حملات ویژه تلگراف‌شده باس.');
  }
  if (selection.maps) {
    imports.push('ARENA_MAPS_DATA', 'WORLD_W', 'WORLD_H', 'getMapWorldData', 'resolveMapCollisions', 'findSafeWorldPoint', 'drawMapViewport', 'drawMapWaterAnimation', 'drawMapAnimatedOverlay');
    const mapHint = activeMap ? ` (شروع روی نقشه «${activeMap.id}»)` : '';
    featureLines.push(`- زمین بازی زنده${mapHint}: استفاده از ARENA_MAPS_DATA در مقیاس واقعی 9000×6000 با برخورد دقیق (resolveMapCollisions)، دوربین دنبال‌کننده بازیکن، انیمیشن آب و رودخانه (drawMapWaterAnimation) و افکت‌های اقلیم.`);
  }
  if (selection.audio) {
    imports.push('playShootSfx', 'playHitSfx', 'playDeathSfx', 'playWarningSfx', 'playBossImpactSfx');
    featureLines.push('- افکت‌های صوتی Web Audio آماده با دکمه قطع/وصل صدا.');
  }

  return `پوشه src/game-assets را که در پروژه قرار داده‌ام ایمپورت کن و یک بازی اکشن تاپ‌داون مخصوص موبایل (تمام‌صفحه، واکنش‌گرا و قابل نصب روی گوشی به‌صورت PWA) بساز.

از این ایمپورت‌های اصلی استفاده کن:
import { ${imports.join(', ')} } from './game-assets';

قابلیت‌های اصلی بازی:
${featureLines.join('\n')}
- کنترل کاملاً لمسی مخصوص موبایل: جوی‌استیک حرکت سمت چپ، جوی‌استیک/دکمه هدف‌گیری و شلیک سمت راست، دکمه داش/مهارت ویژه، و پشتیبانی هم‌زمان از کیبورد و ماوس برای تست روی دسکتاپ.
- عملکرد روان روی موبایل با مدیریت DPI و requestAnimationFrame با deltaTime محدودشده.`;
}

export function estimateSdkSelection(
  selection: SdkSelection,
  config: CharacterConfig,
  activeMap?: ArenaMapDefinition
): { fileCount: number; totalKb: number; files: string[] } {
  const entries = collectModuleFiles(selection, config, activeMap);
  let bytes = 0;
  for (const e of entries) {
    bytes += new Blob([e.content]).size;
  }
  return {
    fileCount: entries.length,
    totalKb: Math.max(1, Math.round(bytes / 1024)),
    files: entries.map((e) => e.targetPath),
  };
}

export async function downloadProjectSdkZip(
  selection: SdkSelection,
  config: CharacterConfig,
  activeMap?: ArenaMapDefinition
): Promise<{ fileCount: number; zipKb: number }> {
  const entries = collectModuleFiles(selection, config, activeMap);
  const zip = new JSZip();
  const root = zip.folder('game-assets')!;

  for (const entry of entries) {
    root.file(entry.targetPath, entry.content);
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const slug = config.id.replace(/[^a-zA-Z0-9_-]+/g, '_');
  const filename = `game-assets-sdk_${slug}.zip`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1800);

  return {
    fileCount: entries.length,
    zipKb: Math.max(1, Math.round(blob.size / 1024)),
  };
}

import JSZip from 'jszip';
import { getBossSpecialMeta } from './bossSpecials';
import { drawDragonBossFrame } from './dragonRenderer';
import { drawEnemyFrame } from './enemyRenderer';
import { drawRarityCrestCanvas, drawEquipmentIconCanvas, renderEquipmentIconCanvas, renderWeaponIconCanvas } from './equipmentIcons';
import {
  DEFAULT_IMAGE_FORMAT,
  DEFAULT_IMAGE_QUALITY,
  ExportImageFormat,
  buildGodotSpriteFramesTres,
  buildGodotWaterShader,
  canvasToEncodedBlob,
  getFormatExt,
} from './exportFormat';
import {
  getMapWorldData,
  getWobblyRadiusMul,
  pointInAnyIsland,
  pointInBridge,
  pointInIsland,
  renderArenaMapStatic,
  renderMapRegion,
} from './mapRenderer';
import { getDirTag } from './spriteExport';
import {
  CHARACTER_PRESETS,
  ExportDirectionMode,
  getExportDirections,
} from '../data/presets';
import { ARENA_MAPS_DATA, MAP_STAGES } from '../data/arenaMaps';
import { DRAGON_BOSSES_DATA } from '../data/dragonBosses';
import { ENEMIES_DATA } from '../data/enemies';
import { getEquipmentForOwner } from '../data/equipment';
import { getWeaponsForOwner } from '../data/weapons';
import { DragonBossDefinition, DragonClan } from '../types/dragon';
import { EnemyCategory, EnemyDefinition } from '../types/enemy';
import { ArenaMapDefinition } from '../types/map';

export { drawRarityCrestCanvas, drawEquipmentIconCanvas, renderEquipmentIconCanvas, renderWeaponIconCanvas };

export interface AssetFormatOptions {
  format?: ExportImageFormat;
  quality?: number;
}

function resolveFmt(opts?: AssetFormatOptions): { format: ExportImageFormat; quality: number; ext: 'webp' | 'png' } {
  const format = opts?.format ?? DEFAULT_IMAGE_FORMAT;
  const quality = opts?.quality ?? DEFAULT_IMAGE_QUALITY;
  return { format, quality, ext: getFormatExt(format) };
}

export type EntityAnimState = 'idle' | 'walk' | 'attack' | 'hit' | 'death';

export interface EntityAnimSpec {
  id: EntityAnimState;
  labelFa: string;
  frameCount: number;
  fps: number;
  loop: boolean;
}

export const ENTITY_ANIMATIONS: EntityAnimSpec[] = [
  { id: 'idle', labelFa: 'ایستادن', frameCount: 8, fps: 10, loop: true },
  { id: 'walk', labelFa: 'حرکت', frameCount: 8, fps: 12, loop: true },
  { id: 'attack', labelFa: 'حمله', frameCount: 8, fps: 14, loop: false },
  { id: 'hit', labelFa: 'ضربه', frameCount: 6, fps: 14, loop: false },
  { id: 'death', labelFa: 'مرگ', frameCount: 8, fps: 10, loop: false },
];

export const NATIVE_TILE_SIZE = 1500;
export const GPU_TILE_SIZE_1024 = 1024;
export const GPU_TILE_SIZE_512 = 512;

export type MapExportResolution =
  | 'tiled_1024_9000x6000'
  | 'tiled_512_9000x6000'
  | 'tiled_9000x6000'
  | '9000x6000'
  | '4500x3000'
  | '2400x1600'
  | '1800x1200';

export const MAP_EXPORT_RESOLUTIONS: {
  id: MapExportResolution;
  label: string;
  w: number;
  h: number;
  desc: string;
  isNative?: boolean;
  isTiled?: boolean;
  tileSize?: number;
}[] = [
  {
    id: 'tiled_1024_9000x6000',
    label: 'تایل ۱۰۲۴×۱۰۲۴',
    w: 9000,
    h: 6000,
    desc: 'اصلی ۱:۱ (۵۴ تایل GPU · پیشنهادی گودوت)',
    isNative: true,
    isTiled: true,
    tileSize: GPU_TILE_SIZE_1024,
  },
  {
    id: 'tiled_512_9000x6000',
    label: 'تایل ۵۱۲×۵۱۲',
    w: 9000,
    h: 6000,
    desc: 'اصلی ۱:۱ (۲۱۶ تایل · فوق‌سریع و بهینه موبایل)',
    isNative: true,
    isTiled: true,
    tileSize: GPU_TILE_SIZE_512,
  },
  {
    id: 'tiled_9000x6000',
    label: 'تایل ۱۵۰۰×۱۵۰۰',
    w: 9000,
    h: 6000,
    desc: 'اصلی ۱:۱ (۲۴ تایل بزرگ‌تر · تعداد فایل کمتر)',
    isNative: true,
    isTiled: true,
    tileSize: NATIVE_TILE_SIZE,
  },
  {
    id: '9000x6000',
    label: '9000×6000 تک‌فایل',
    w: 9000,
    h: 6000,
    desc: 'اصلی ۱:۱ (مناسب دسکتاپ/ویرایش)',
    isNative: true,
  },
  { id: '4500x3000', label: '4500×3000', w: 4500, h: 3000, desc: 'نصف مقیاس اصلی (۰.۵×)' },
  { id: '2400x1600', label: '2400×1600', w: 2400, h: 1600, desc: 'کم‌حجم (۰.۲۷×)' },
  { id: '1800x1200', label: '1800×1200', w: 1800, h: 1200, desc: 'پیش‌نمایش سبک (۰.۲×)' },
];

export interface TileExportSummary {
  totalTiles: number;
  uniqueFiles: number;
  dedupedCount: number;
  zipBytes: number;
  tileSize: number;
  ext: 'webp' | 'png';
  usedTiled: boolean;
}

export interface MapSavingsEstimate {
  tileSize: number;
  totalTiles: number;
  sampleCount: number;
  format: ExportImageFormat;
  ext: 'webp' | 'png';
  estimatedTotalBytes: number;
  estimatedPngBytes: number;
  savingsPct: number;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1800);
}

function safeSlug(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]+/g, '_');
}

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// ============================================================
// 1. INVENTORY EXPORT (Weapons & Equipment Icons + Atlas + GD)
// ============================================================

// Weapon & equipment Canvas icon helpers are re-exported from ./equipmentIcons

export function buildInventoryGodotScript(ownerLabel: string): string {
  return `extends Node
class_name InventoryDatabase
# دیتابیس خودکار آیتم‌های اینونتوری (${ownerLabel})
# فایل inventory_db.json را در پوشه res://assets/inventory/ قرار دهید.

const DB_PATH := "res://assets/inventory/inventory_db.json"

var weapons: Dictionary = {}
var equipment: Dictionary = {}

func _ready() -> void:
\tload_database()

func load_database() -> void:
\tif not FileAccess.file_exists(DB_PATH):
\t\tpush_warning("Inventory DB not found: " + DB_PATH)
\t\treturn
\tvar raw := FileAccess.get_file_as_string(DB_PATH)
\tvar parsed = JSON.parse_string(raw)
\tif typeof(parsed) != TYPE_DICTIONARY:
\t\treturn
\tfor w in parsed.get("weapons", []):
\t\tweapons[w["id"]] = w
\tfor eq in parsed.get("equipment", []):
\t\tequipment[eq["id"]] = eq

func get_weapon(id: String) -> Dictionary:
\treturn weapons.get(id, {})

func get_equipment(id: String) -> Dictionary:
\treturn equipment.get(id, {})`;
}

export function buildInventoryDatabaseJson(
  ownerIds: string[],
  iconSize: number,
  opts?: AssetFormatOptions
) {
  const { ext } = resolveFmt(opts);
  const weapons: Record<string, unknown>[] = [];
  const equipment: Record<string, unknown>[] = [];

  for (const ownerId of ownerIds) {
    const ws = getWeaponsForOwner(ownerId);
    for (const w of ws) {
      weapons.push({
        id: w.id,
        ownerId: w.ownerId,
        name: w.nameFa,
        shape: w.shape,
        mod: w.mod,
        shotStyle: w.shotStyle,
        shotLabel: w.shotLabelFa,
        colors: { body: w.bodyColor, trim: w.trimColor, energy: w.energyColor },
        icon: `weapons/${safeSlug(w.ownerId)}/${safeSlug(w.id)}.${ext}`,
        iconSize,
        stats: w.stats,
      });
    }
    const eqs = getEquipmentForOwner(ownerId);
    for (const eq of eqs) {
      equipment.push({
        id: eq.id,
        ownerId: eq.ownerId,
        slot: eq.slot,
        rarity: eq.rarity,
        name: eq.nameFa,
        styleLabel: eq.styleLabelFa,
        colors: { primary: eq.primaryColor, secondary: eq.secondaryColor, accent: eq.accentColor },
        icon: `equipment/${safeSlug(eq.ownerId)}/${safeSlug(eq.id)}.${ext}`,
        iconSize,
        stats: eq.stats,
      });
    }
  }

  return {
    meta: {
      app: 'Top-Down Cartoon Studio — Inventory Pack',
      iconSize,
      imageFormat: ext,
      owners: ownerIds,
      weaponCount: weapons.length,
      equipmentCount: equipment.length,
    },
    weapons,
    equipment,
  };
}

export async function downloadInventoryAtlasSheetPng(
  ownerId: string,
  iconSize = 128,
  opts?: AssetFormatOptions
) {
  const { format, quality } = resolveFmt(opts);
  const weapons = getWeaponsForOwner(ownerId);
  const equipment = getEquipmentForOwner(ownerId);
  const total = weapons.length + equipment.length;
  const cols = 10;
  const rows = Math.max(1, Math.ceil(total / cols));
  const canvas = document.createElement('canvas');
  canvas.width = cols * iconSize;
  canvas.height = rows * iconSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    let idx = 0;
    for (const w of weapons) {
      const c = renderWeaponIconCanvas(w, iconSize);
      ctx.drawImage(c, (idx % cols) * iconSize, Math.floor(idx / cols) * iconSize);
      idx++;
    }
    for (const eq of equipment) {
      const c = renderEquipmentIconCanvas(eq, iconSize);
      ctx.drawImage(c, (idx % cols) * iconSize, Math.floor(idx / cols) * iconSize);
      idx++;
    }
  }
  const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
  triggerBlobDownload(blob, `${safeSlug(ownerId)}_inventory_atlas_${iconSize}px.${ext}`);
}

export async function downloadInventoryZipBundle(
  ownerIds: string[],
  iconSize = 128,
  onProgress?: (done: number, total: number, label: string) => void,
  opts?: AssetFormatOptions
) {
  const { format, quality, ext } = resolveFmt(opts);
  const zip = new JSZip();
  const db = buildInventoryDatabaseJson(ownerIds, iconSize, opts);
  const totalItems = db.weapons.length + db.equipment.length;
  let done = 0;

  zip.file('inventory_db.json', JSON.stringify(db, null, 2));
  zip.file(
    'inventory_database.gd',
    buildInventoryGodotScript(ownerIds.length === 1 ? ownerIds[0] : `${ownerIds.length} characters`)
  );

  for (const ownerId of ownerIds) {
    const weapons = getWeaponsForOwner(ownerId);
    const equipment = getEquipmentForOwner(ownerId);
    const wFolder = zip.folder(`weapons/${safeSlug(ownerId)}`);
    const eFolder = zip.folder(`equipment/${safeSlug(ownerId)}`);

    const cols = 10;
    const rows = Math.max(1, Math.ceil((weapons.length + equipment.length) / cols));
    const atlas = document.createElement('canvas');
    atlas.width = cols * iconSize;
    atlas.height = rows * iconSize;
    const actx = atlas.getContext('2d');
    let idx = 0;

    for (const w of weapons) {
      const wc = renderWeaponIconCanvas(w, iconSize);
      const enc = await canvasToEncodedBlob(wc, format, quality);
      wFolder?.file(`${safeSlug(w.id)}.${enc.ext}`, enc.blob);
      if (actx) actx.drawImage(wc, (idx % cols) * iconSize, Math.floor(idx / cols) * iconSize);
      idx++;
      done++;
      if (done % 6 === 0) {
        onProgress?.(done, totalItems, w.nameFa);
        await yieldFrame();
      }
    }

    for (const eq of equipment) {
      const ec = renderEquipmentIconCanvas(eq, iconSize);
      const enc = await canvasToEncodedBlob(ec, format, quality);
      eFolder?.file(`${safeSlug(eq.id)}.${enc.ext}`, enc.blob);
      if (actx) actx.drawImage(ec, (idx % cols) * iconSize, Math.floor(idx / cols) * iconSize);
      idx++;
      done++;
      if (done % 6 === 0) {
        onProgress?.(done, totalItems, eq.nameFa);
        await yieldFrame();
      }
    }

    const atlasEnc = await canvasToEncodedBlob(atlas, format, quality);
    zip.file(`atlases/${safeSlug(ownerId)}_atlas_${iconSize}px.${atlasEnc.ext}`, atlasEnc.blob);
  }

  onProgress?.(totalItems, totalItems, 'در حال فشرده‌سازی ZIP...');
  const label = ownerIds.length === 1 ? safeSlug(ownerIds[0]) : 'all_characters';
  const readme = [
    `Inventory Asset Pack (${label})`,
    `Icon Resolution: ${iconSize}x${iconSize} px (${ext.toUpperCase()})`,
    `Total Weapons: ${db.weapons.length}`,
    `Total Equipment Pieces: ${db.equipment.length}`,
    ``,
    `Folders:`,
    `- /weapons/<owner>/<id>.${ext}`,
    `- /equipment/<owner>/<id>.${ext}`,
    `- /atlases/<owner>_atlas_${iconSize}px.${ext}`,
    `- inventory_db.json (full stats, colors, rarity, icon paths)`,
    `- inventory_database.gd (Godot 4 loader class)`,
  ].join('\n');
  zip.file('README.txt', readme);

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `inventory_${label}_${iconSize}px_${ext}.zip`);
}

// ============================================================
// 2. ENEMY & DRAGON BOSS EXPORTER (Sprite Sheets + Stats + GD)
// ============================================================

function computeEntityDrawScale(entity: EnemyDefinition, cellSize: number, isBoss: boolean): number {
  const footprint = isBoss ? entity.size * 3.6 : entity.size * 3.0;
  return (cellSize * 0.88) / Math.max(24, footprint);
}

function drawEntityIntoCell(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cellSize: number,
  entity: EnemyDefinition,
  angleRad: number,
  state: EntityAnimState,
  frameIdx: number,
  totalFrames: number,
  isBoss: boolean
) {
  const scale = computeEntityDrawScale(entity, cellSize, isBoss);
  const attackProgress = state === 'attack' ? Math.sin((frameIdx / Math.max(1, totalFrames - 1)) * Math.PI) : 0;
  const animFrame = frameIdx * 2.2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (isBoss) {
    drawDragonBossFrame(
      ctx,
      0,
      0,
      entity as DragonBossDefinition,
      0,
      animFrame,
      angleRad,
      state,
      attackProgress
    );
  } else {
    drawEnemyFrame(
      ctx,
      0,
      0,
      entity,
      0,
      animFrame,
      angleRad,
      state,
      attackProgress
    );
  }
  ctx.restore();
}

export function renderEntityAnimationSheetCanvas(
  entity: EnemyDefinition,
  state: EntityAnimState,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss = false
): HTMLCanvasElement {
  const dirs = getExportDirections(dirMode);
  const anim = ENTITY_ANIMATIONS.find((a) => a.id === state) ?? ENTITY_ANIMATIONS[0];
  const canvas = document.createElement('canvas');
  canvas.width = anim.frameCount * cellSize;
  canvas.height = dirs.length * cellSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let r = 0; r < dirs.length; r++) {
      const dir = dirs[r];
      for (let c = 0; c < anim.frameCount; c++) {
        drawEntityIntoCell(
          ctx,
          c * cellSize + cellSize / 2,
          r * cellSize + cellSize / 2,
          cellSize,
          entity,
          dir.angleRad,
          state,
          c,
          anim.frameCount,
          isBoss
        );
      }
    }
  }
  return canvas;
}

export function buildEntitySpriteFramesTres(
  entity: EnemyDefinition,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss: boolean,
  opts?: AssetFormatOptions
): string {
  const dirs = getExportDirections(dirMode);
  const tag = getDirTag(dirMode);
  const slug = safeSlug(entity.id);
  const { ext } = resolveFmt(opts);
  const baseFolder = isBoss ? 'bosses' : 'enemies';

  return buildGodotSpriteFramesTres({
    animations: ENTITY_ANIMATIONS.map((a) => ({
      id: a.id,
      frameCount: a.frameCount,
      fps: a.fps,
      loop: a.loop,
      resPath: `res://assets/${baseFolder}/${slug}/sheets/${slug}_${a.id}_${tag}_${cellSize}px.${ext}`,
    })),
    dirs,
    cellSize,
    singleDir: dirMode === 1,
  });
}

export function buildEntityGodotScript(
  entity: EnemyDefinition,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss: boolean,
  opts?: AssetFormatOptions
): string {
  const dirs = getExportDirections(dirMode);
  const tag = getDirTag(dirMode);
  const slug = safeSlug(entity.id);
  const { ext } = resolveFmt(opts);
  const speed = Math.round(entity.speed);
  const exportsList = ENTITY_ANIMATIONS.map(
    (a) => `@export var tex_${a.id}: Texture2D # sheets/${slug}_${a.id}_${tag}_${cellSize}px.${ext}`
  ).join('\n');
  const animMeta = ENTITY_ANIMATIONS.map(
    (a) => `  "${a.id}": { "tex": tex_${a.id}, "cols": ${a.frameCount}, "fps": ${a.fps}.0 },`
  ).join('\n');

  const rotateBlock =
    dirMode === 1
      ? `\tsprite.rotation = facing.angle()\n\tvar row := 0`
      : `\tvar step := TAU / float(DIR_COUNT)\n\tvar row := posmod(roundi((PI * 0.5 - facing.angle()) / step), DIR_COUNT)`;

  return `extends CharacterBody2D
# ${isBoss ? 'اسکریپت باس اژدها' : 'اسکریپت دشمن'}: ${entity.nameFa} (${entity.id})
# HP: ${entity.maxHp} | DMG: ${entity.damage} | Speed: ${speed} | Range: ${entity.attackRange}px
# حالت جهت: ${dirMode === 1 ? '۱ جهت (چرخش ۳۶۰°)' : `${dirs.length} جهت پیوسته`}
# فایل sprite_frames.tres داخل همین پکیج آماده استفاده روی AnimatedSprite2D است.

@onready var sprite: Sprite2D = $Sprite2D

${exportsList}

const DIR_COUNT := ${dirs.length}
const MAX_HP := ${entity.maxHp}
const DAMAGE := ${entity.damage}
const MOVE_SPEED := ${speed}.0
const ATTACK_RANGE := ${entity.attackRange}.0

var hp := MAX_HP
var facing := Vector2.RIGHT
var current_anim := "idle"
var anim_time := 0.0
var anim_data := {}

func _ready() -> void:
\tanim_data = {
${animMeta}
\t}

func play_state(state: String, dir: Vector2, delta: float) -> void:
\tcurrent_anim = state
\tif dir != Vector2.ZERO:
\t\tfacing = dir.normalized()
\tvar meta: Dictionary = anim_data[current_anim]
\tvar tex: Texture2D = meta["tex"]
\tif tex == null:
\t\treturn
\tif sprite.texture != tex:
\t\tsprite.texture = tex
\t\tsprite.hframes = meta["cols"]
\t\tsprite.vframes = DIR_COUNT
${rotateBlock}
\tanim_time += delta * float(meta["fps"])
\tvar frame_i := int(anim_time) % int(meta["cols"])
\tsprite.frame = row * int(meta["cols"]) + frame_i`;
}

export function buildEntityStatsJson(
  entity: EnemyDefinition,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss: boolean,
  opts?: AssetFormatOptions
) {
  const dirs = getExportDirections(dirMode);
  const tag = getDirTag(dirMode);
  const { ext } = resolveFmt(opts);
  const bossSpecial = isBoss ? getBossSpecialMeta(entity) : null;
  return {
    id: entity.id,
    name: entity.nameFa,
    kind: isBoss ? 'dragon_boss' : 'enemy',
    category: isBoss ? (entity as DragonBossDefinition).clan : entity.category,
    archetype: entity.archetype,
    scoreValue: entity.scoreValue,
    cellSize,
    imageFormat: ext,
    directionMode: dirMode === 1 ? '360deg-rotatable-east' : `${dirs.length}-dir`,
    directionCount: dirs.length,
    directions: dirs.map((d) => d.code),
    spriteFrames: 'sprite_frames.tres',
    stats: {
      maxHp: entity.maxHp,
      damage: entity.damage,
      speed: entity.speed,
      size: entity.size,
      attackType: entity.attackType,
      attackRange: entity.attackRange,
      attackCooldown: entity.attackCooldown,
      attackName: entity.attackNameFa,
      attackDesc: entity.attackDescFa,
      energyColor: entity.energyColor,
      special: bossSpecial,
    },
    animations: ENTITY_ANIMATIONS.map((a) => ({
      id: a.id,
      label: a.labelFa,
      frameCount: a.frameCount,
      fps: a.fps,
      loop: a.loop,
      file: `sheets/${safeSlug(entity.id)}_${a.id}_${tag}_${cellSize}px.${ext}`,
    })),
  };
}

export async function downloadEntitySheetPng(
  entity: EnemyDefinition,
  state: EntityAnimState,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss = false,
  opts?: AssetFormatOptions
) {
  const tag = getDirTag(dirMode);
  const { format, quality } = resolveFmt(opts);
  const canvas = renderEntityAnimationSheetCanvas(entity, state, cellSize, dirMode, isBoss);
  const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
  triggerBlobDownload(blob, `${safeSlug(entity.id)}_${state}_${tag}_${cellSize}px.${ext}`);
}

export async function downloadEntityZipBundle(
  entity: EnemyDefinition,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss = false,
  opts?: AssetFormatOptions
) {
  const { format, quality, ext } = resolveFmt(opts);
  const zip = new JSZip();
  const slug = safeSlug(entity.id);
  const tag = getDirTag(dirMode);
  const sheets = zip.folder('sheets');

  for (const anim of ENTITY_ANIMATIONS) {
    const c = renderEntityAnimationSheetCanvas(entity, anim.id, cellSize, dirMode, isBoss);
    const enc = await canvasToEncodedBlob(c, format, quality);
    sheets?.file(`${slug}_${anim.id}_${tag}_${cellSize}px.${enc.ext}`, enc.blob);
    await yieldFrame();
  }

  zip.file(`${slug}_stats.json`, JSON.stringify(buildEntityStatsJson(entity, cellSize, dirMode, isBoss, opts), null, 2));
  zip.file('sprite_frames.tres', buildEntitySpriteFramesTres(entity, cellSize, dirMode, isBoss, opts));
  zip.file(`godot_${slug}.gd`, buildEntityGodotScript(entity, cellSize, dirMode, isBoss, opts));

  const readme = [
    `${isBoss ? 'Dragon Boss' : 'Enemy'} Asset Pack: ${entity.nameFa} (${entity.id})`,
    `Cell Size: ${cellSize}x${cellSize} px | Format: ${ext.toUpperCase()}`,
    `Directions: ${dirMode === 1 ? '1 (360° rotatable East)' : dirMode}`,
    `HP: ${entity.maxHp} | DMG: ${entity.damage} | Speed: ${entity.speed}`,
    `Target Folder: res://assets/${isBoss ? 'bosses' : 'enemies'}/${slug}/`,
    ``,
    `Files: /sheets/*.${ext}, sprite_frames.tres, ${slug}_stats.json, godot_${slug}.gd`,
  ].join('\n');
  zip.file('README.txt', readme);

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${slug}_${tag}_${cellSize}px_${ext}.zip`);
}

export async function downloadEntityBatchZip(
  entities: EnemyDefinition[],
  bundleName: string,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss: boolean,
  onProgress?: (done: number, total: number, label: string) => void,
  opts?: AssetFormatOptions
) {
  const { format, quality, ext } = resolveFmt(opts);
  const zip = new JSZip();
  const tag = getDirTag(dirMode);
  const db: unknown[] = [];

  for (let i = 0; i < entities.length; i++) {
    const entity = entities[i];
    const slug = safeSlug(entity.id);
    onProgress?.(i, entities.length, entity.nameFa);
    await yieldFrame();

    const folder = zip.folder(slug);
    const sheets = folder?.folder('sheets');
    for (const anim of ENTITY_ANIMATIONS) {
      const c = renderEntityAnimationSheetCanvas(entity, anim.id, cellSize, dirMode, isBoss);
      const enc = await canvasToEncodedBlob(c, format, quality);
      sheets?.file(`${slug}_${anim.id}_${tag}_${cellSize}px.${enc.ext}`, enc.blob);
    }
    const stats = buildEntityStatsJson(entity, cellSize, dirMode, isBoss, opts);
    db.push(stats);
    folder?.file(`${slug}_stats.json`, JSON.stringify(stats, null, 2));
    folder?.file('sprite_frames.tres', buildEntitySpriteFramesTres(entity, cellSize, dirMode, isBoss, opts));
    folder?.file(`godot_${slug}.gd`, buildEntityGodotScript(entity, cellSize, dirMode, isBoss, opts));
  }

  zip.file(`${bundleName}_database.json`, JSON.stringify({
    meta: {
      app: isBoss ? 'Dragon Bosses Pack' : 'Enemies Pack',
      count: entities.length,
      cellSize,
      imageFormat: ext,
      directionMode: dirMode === 1 ? '360deg-rotatable-east' : `${dirMode}-dir`,
    },
    entries: db,
  }, null, 2));

  onProgress?.(entities.length, entities.length, 'در حال فشرده‌سازی ZIP...');
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${bundleName}_${tag}_${cellSize}px_${ext}.zip`);
}

export function getEnemiesByCategory(category: EnemyCategory | 'all'): EnemyDefinition[] {
  if (category === 'all') return ENEMIES_DATA;
  return ENEMIES_DATA.filter((e) => e.category === category);
}

export function getBossesByClan(clan: DragonClan | 'all'): DragonBossDefinition[] {
  if (clan === 'all') return DRAGON_BOSSES_DATA;
  return DRAGON_BOSSES_DATA.filter((b) => b.clan === clan);
}

// ============================================================
// 3. ARENA MAP EXPORTER (High-Res PNG + Collision JSON + GD)
// ============================================================

function getMapResMeta(resId: MapExportResolution) {
  return MAP_EXPORT_RESOLUTIONS.find((r) => r.id === resId) ?? MAP_EXPORT_RESOLUTIONS[0];
}

interface TileEntry {
  col: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  file: string;
}

interface TileGridMeta {
  cols: number;
  rows: number;
  tileSize: number;
  totalTiles: number;
  uniqueFiles: number;
  dedupedCount: number;
  tiles: TileEntry[];
}

function buildNativeTileList(
  worldW: number,
  worldH: number,
  tileSize = GPU_TILE_SIZE_1024,
  ext: 'webp' | 'png' = 'webp'
): TileGridMeta {
  const cols = Math.ceil(worldW / tileSize);
  const rows = Math.ceil(worldH / tileSize);
  const tiles: TileEntry[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * tileSize;
      const y = r * tileSize;
      const w = Math.min(tileSize, worldW - x);
      const h = Math.min(tileSize, worldH - y);
      tiles.push({
        col: c,
        row: r,
        x,
        y,
        w,
        h,
        file: `tiles/tile_r${String(r).padStart(2, '0')}_c${String(c).padStart(2, '0')}.${ext}`,
      });
    }
  }
  return {
    cols,
    rows,
    tileSize,
    totalTiles: tiles.length,
    uniqueFiles: tiles.length,
    dedupedCount: 0,
    tiles,
  };
}

/** Fast byte-exact hash for lossless tile deduplication (SHA-256 with FNV-1a fallback) */
async function hashBlobExact(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buf);
    const bytes = new Uint8Array(digest);
    let hex = `${buf.byteLength}_`;
    for (let i = 0; i < 16; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }
  const bytes = new Uint8Array(buf);
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619);
  }
  return `${bytes.length}_${(h >>> 0).toString(16)}`;
}

export function renderArenaMapExportCanvas(
  map: ArenaMapDefinition,
  resId: MapExportResolution = '9000x6000'
): HTMLCanvasElement {
  const res = getMapResMeta(resId);
  const world = getMapWorldData(map);
  const canvas = document.createElement('canvas');
  canvas.width = res.w;
  canvas.height = res.h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (res.w === world.w && res.h === world.h) {
      const { tiles } = buildNativeTileList(world.w, world.h);
      for (const t of tiles) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(t.x, t.y, t.w, t.h);
        ctx.clip();
        renderMapRegion(ctx, world, t.x, t.y, t.w, t.h, false);
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.scale(res.w / world.w, res.h / world.h);
      renderArenaMapStatic(ctx, world, false);
      ctx.restore();
    }
  }
  return canvas;
}

/** Async region-by-region renderer keeping UI responsive during true 1:1 9000x6000 exports */
export async function renderArenaMapExportCanvasAsync(
  map: ArenaMapDefinition,
  resId: MapExportResolution = '9000x6000',
  onProgress?: (done: number, total: number, label: string) => void
): Promise<HTMLCanvasElement> {
  const res = getMapResMeta(resId);
  const world = getMapWorldData(map);
  const canvas = document.createElement('canvas');
  canvas.width = res.w;
  canvas.height = res.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  if (res.w === world.w && res.h === world.h) {
    const { tiles } = buildNativeTileList(world.w, world.h);
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      onProgress?.(i, tiles.length, `رندر ۱:۱ تایل ${i + 1}/${tiles.length} (${t.x}, ${t.y})`);
      await yieldFrame();
      ctx.save();
      ctx.beginPath();
      ctx.rect(t.x, t.y, t.w, t.h);
      ctx.clip();
      renderMapRegion(ctx, world, t.x, t.y, t.w, t.h, false);
      ctx.restore();
    }
    onProgress?.(tiles.length, tiles.length, 'در حال ذخیره PNG کامل 9000×6000...');
  } else {
    onProgress?.(0, 1, `رندر نقشه ${res.w}×${res.h}...`);
    await yieldFrame();
    ctx.save();
    ctx.scale(res.w / world.w, res.h / world.h);
    renderArenaMapStatic(ctx, world, false);
    ctx.restore();
    onProgress?.(1, 1, 'در حال ذخیره PNG...');
  }
  return canvas;
}

async function renderNativeTilesToZip(
  zip: JSZip,
  world: ReturnType<typeof getMapWorldData>,
  tileSize: number,
  opts?: AssetFormatOptions,
  onProgress?: (done: number, total: number, label: string) => void
): Promise<TileGridMeta> {
  const { format, quality, ext } = resolveFmt(opts);
  const tileMeta = buildNativeTileList(world.w, world.h, tileSize, ext);
  const tileCanvas = document.createElement('canvas');
  const seenHashToPath = new Map<string, string>();
  let uniqueFiles = 0;
  let dedupedCount = 0;

  for (let i = 0; i < tileMeta.tiles.length; i++) {
    const t = tileMeta.tiles[i];
    onProgress?.(
      i,
      tileMeta.tiles.length,
      `تایل ۱:۱ شماره ${i + 1}/${tileMeta.tiles.length} (${ext.toUpperCase()}${dedupedCount > 0 ? ` · ${dedupedCount} تکراری ادغام شد` : ''})`
    );
    await yieldFrame();
    tileCanvas.width = t.w;
    tileCanvas.height = t.h;
    const tctx = tileCanvas.getContext('2d');
    if (tctx) {
      tctx.clearRect(0, 0, t.w, t.h);
      tctx.save();
      tctx.translate(-t.x, -t.y);
      renderMapRegion(tctx, world, t.x, t.y, t.w, t.h, false);
      tctx.restore();
    }
    const enc = await canvasToEncodedBlob(tileCanvas, format, quality);
    const hash = await hashBlobExact(enc.blob);
    const existingPath = seenHashToPath.get(hash);
    if (existingPath) {
      // Lossless dedup: reuse identical tile texture path (saves disk + Godot VRAM)
      t.file = existingPath;
      dedupedCount++;
    } else {
      const actualPath = `tiles/tile_r${String(t.row).padStart(2, '0')}_c${String(t.col).padStart(2, '0')}.${enc.ext}`;
      t.file = actualPath;
      seenHashToPath.set(hash, actualPath);
      zip.file(actualPath, enc.blob, { compression: enc.ext === 'webp' ? 'STORE' : 'DEFLATE' });
      uniqueFiles++;
    }
  }

  tileMeta.uniqueFiles = uniqueFiles;
  tileMeta.dedupedCount = dedupedCount;
  return tileMeta;
}

/** Fast 4-tile sample estimator comparing target WebP/PNG format against PNG baseline */
export async function estimateMapTileSavings(
  map: ArenaMapDefinition,
  resId: MapExportResolution = 'tiled_1024_9000x6000',
  opts?: AssetFormatOptions
): Promise<MapSavingsEstimate> {
  const res = getMapResMeta(resId);
  const world = getMapWorldData(map);
  const tileSize = res.tileSize ?? GPU_TILE_SIZE_1024;
  const { format, quality, ext } = resolveFmt(opts);
  const grid = buildNativeTileList(world.w, world.h, tileSize, ext);

  const pickIdx = [
    0,
    Math.floor(grid.cols * 0.5),
    Math.floor(grid.rows * 0.5) * grid.cols + Math.floor(grid.cols * 0.5),
    Math.max(0, grid.tiles.length - 1),
  ];
  const uniqueSamples = Array.from(new Set(pickIdx)).map((i) => grid.tiles[i]).filter(Boolean);

  const canvas = document.createElement('canvas');
  let targetBytes = 0;
  let pngBytes = 0;

  for (const t of uniqueSamples) {
    await yieldFrame();
    canvas.width = t.w;
    canvas.height = t.h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, t.w, t.h);
      ctx.save();
      ctx.translate(-t.x, -t.y);
      renderMapRegion(ctx, world, t.x, t.y, t.w, t.h, false);
      ctx.restore();
    }
    const encTarget = await canvasToEncodedBlob(canvas, format, quality);
    const encPng = format === 'png' ? encTarget : await canvasToEncodedBlob(canvas, 'png', 1.0);
    targetBytes += encTarget.blob.size;
    pngBytes += encPng.blob.size;
  }

  const ratio = uniqueSamples.length > 0 ? grid.totalTiles / uniqueSamples.length : 1;
  const estimatedTotalBytes = Math.round(targetBytes * ratio);
  const estimatedPngBytes = Math.round(pngBytes * ratio);
  const savingsPct =
    estimatedPngBytes > 0
      ? Math.max(0, Math.round(((estimatedPngBytes - estimatedTotalBytes) / estimatedPngBytes) * 100))
      : 0;

  return {
    tileSize,
    totalTiles: grid.totalTiles,
    sampleCount: uniqueSamples.length,
    format,
    ext,
    estimatedTotalBytes,
    estimatedPngBytes,
    savingsPct,
  };
}

interface BoundaryWallDef {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  kind: 'shore_wall' | 'bridge_rail' | 'world_bound';
}

function buildMapBoundaryWalls(
  world: ReturnType<typeof getMapWorldData>,
  sx: number,
  sy: number
): {
  walls: BoundaryWallDef[];
  wallCount: number;
  shoreWallCount: number;
  bridgeRailCount: number;
} {
  const sc = (sx + sy) * 0.5;
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const r3 = (n: number) => Math.round(n * 1000) / 1000;
  const walls: BoundaryWallDef[] = [];
  let shoreWallCount = 0;
  let bridgeRailCount = 0;

  // 1. Island shoreline walls (thickened outward so fast movement cannot tunnel into forbidden gaps)
  const shoreThickness = 32 * sc;
  for (let i = 0; i < world.islands.length; i++) {
    const isl = world.islands[i];
    const approxPerimeter = Math.PI * (isl.rx + isl.ry);
    const shoreSegs = Math.max(128, Math.ceil(approxPerimeter / 32));
    const cosR = Math.cos(isl.rot);
    const sinR = Math.sin(isl.rot);
    const pts: { x: number; y: number }[] = [];
    for (let s = 0; s < shoreSegs; s++) {
      const a = (s / shoreSegs) * Math.PI * 2;
      const m = getWobblyRadiusMul(isl.seed, a, 0.09);
      const lx = Math.cos(a) * Math.max(20, isl.rx * m);
      const ly = Math.sin(a) * Math.max(20, isl.ry * m);
      pts.push({
        x: isl.x + lx * cosR - ly * sinR,
        y: isl.y + lx * sinR + ly * cosR,
      });
    }

    for (let s = 0; s < shoreSegs; s++) {
      const p0 = pts[s];
      const p1 = pts[(s + 1) % shoreSegs];
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;

      // Skip edges tucked inside an overlapping neighbor island so merged islands stay seamlessly walkable
      let insideOther = false;
      for (let j = 0; j < world.islands.length; j++) {
        if (j !== i && pointInIsland(mx, my, world.islands[j], -3)) {
          insideOther = true;
          break;
        }
      }
      if (insideOther) continue;

      // Leave the full width of every bridge entrance completely open without corner leaks
      if (world.bridges.some((br) => pointInBridge(mx, my, br, 28, -2))) continue;

      const x0 = p0.x * sx;
      const y0 = p0.y * sy;
      const x1 = p1.x * sx;
      const y1 = p1.y * sy;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const segLen = Math.hypot(dx, dy);
      if (segLen < 1) continue;

      // Pick normal pointing strictly outward from island center
      let nx = -dy / segLen;
      let ny = dx / segLen;
      const toMidX = mx - isl.x;
      const toMidY = my - isl.y;
      if (nx * toMidX + ny * toMidY < 0) {
        nx = -nx;
        ny = -ny;
      }

      walls.push({
        x: r1((x0 + x1) * 0.5 + nx * shoreThickness * 0.5),
        y: r1((y0 + y1) * 0.5 + ny * shoreThickness * 0.5),
        w: r1(segLen + 8 * sc),
        h: r1(shoreThickness),
        angle: r3(Math.atan2(dy, dx)),
        kind: 'shore_wall',
      });
      shoreWallCount++;
    }
  }

  // 2. Solid bridge side railings (only outside islands, overlapping shore openings to seal corners)
  const railThickness = 24 * sc;
  const railStep = 16;
  for (const br of world.bridges) {
    const wc = Math.cos(br.angle);
    const ws = Math.sin(br.angle);
    const startScan = -br.halfLen - 20;
    const endScan = br.halfLen + 20;

    for (const side of [-1, 1] as const) {
      const checkLy = side * Math.max(12, br.halfWidth - 2);
      const railLy = side * (br.halfWidth + 11);
      let inRun = false;
      let runStart = startScan;
      let prevLx = startScan;

      const emitRun = (aLx: number, bLx: number) => {
        const paddedA = aLx - 10;
        const paddedB = bLx + 10;
        const midLx = (paddedA + paddedB) * 0.5;
        const runLen = Math.max(12, paddedB - paddedA);
        const wx = br.x + midLx * wc - railLy * ws;
        const wy = br.y + midLx * ws + railLy * wc;
        walls.push({
          x: r1(wx * sx),
          y: r1(wy * sy),
          w: r1(runLen * sc),
          h: r1(railThickness),
          angle: r3(br.angle),
          kind: 'bridge_rail',
        });
        bridgeRailCount++;
      };

      for (let lx = startScan; lx <= endScan; lx += railStep) {
        const wx = br.x + lx * wc - checkLy * ws;
        const wy = br.y + lx * ws + checkLy * wc;
        const outside = !pointInAnyIsland(wx, wy, world.islands, -18);
        if (outside && !inRun) {
          inRun = true;
          runStart = lx;
        } else if (!outside && inRun) {
          emitRun(runStart, prevLx);
          inRun = false;
        }
        prevLx = lx;
      }
      if (inRun) {
        emitRun(runStart, prevLx);
      }
    }
  }

  // 3. Outer map frame walls
  const ew = world.w * sx;
  const eh = world.h * sy;
  const bt = 48 * sc;
  const frameWalls: BoundaryWallDef[] = [
    { x: r1(ew * 0.5), y: r1(bt * 0.5), w: r1(ew), h: r1(bt), angle: 0, kind: 'world_bound' },
    { x: r1(ew * 0.5), y: r1(eh - bt * 0.5), w: r1(ew), h: r1(bt), angle: 0, kind: 'world_bound' },
    { x: r1(bt * 0.5), y: r1(eh * 0.5), w: r1(bt), h: r1(eh), angle: 0, kind: 'world_bound' },
    { x: r1(ew - bt * 0.5), y: r1(eh * 0.5), w: r1(bt), h: r1(eh), angle: 0, kind: 'world_bound' },
  ];
  walls.push(...frameWalls);

  return {
    walls,
    wallCount: walls.length,
    shoreWallCount,
    bridgeRailCount,
  };
}

function buildLakePolygon(
  lk: { x: number; y: number; rx: number; ry: number; rot: number; seed: number },
  sx: number,
  sy: number,
  segs = 32
): { x: number; y: number }[] {
  const c = Math.cos(lk.rot);
  const s = Math.sin(lk.rot);
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const m = getWobblyRadiusMul(lk.seed, a, 0.11);
    const lx = Math.cos(a) * lk.rx * m;
    const ly = Math.sin(a) * lk.ry * m;
    pts.push({
      x: r1((lk.x + lx * c - ly * s) * sx),
      y: r1((lk.y + lx * s + ly * c) * sy),
    });
  }
  return pts;
}

export function buildArenaMapDataJson(
  map: ArenaMapDefinition,
  resId: MapExportResolution = 'tiled_1024_9000x6000',
  forceTiled = false,
  opts?: AssetFormatOptions,
  precomputedGrid?: TileGridMeta
) {
  const res = getMapResMeta(resId);
  const world = getMapWorldData(map);
  const { format, quality, ext } = resolveFmt(opts);
  const sx = res.w / world.w;
  const sy = res.h / world.h;
  const sc = (sx + sy) * 0.5;
  const r2 = (n: number) => Math.round(n * 10) / 10;
  const isTiled = forceTiled || !!res.isTiled;
  const tileSize = precomputedGrid?.tileSize ?? res.tileSize ?? GPU_TILE_SIZE_1024;
  const boundaries = buildMapBoundaryWalls(world, sx, sy);

  return {
    meta: {
      app: 'Top-Down Arena Map Pack (Godot 4 Mobile)',
      id: map.id,
      name: map.nameFa,
      stage: map.stage,
      stageMapIndex: map.stageMapIndex,
      stageName: map.stageNameFa,
      biome: map.biome,
      climate: map.climateFa,
      layout: map.layoutFa,
      dividerKind: world.dividerKind,
      dividerLabel: map.dividerFa,
      weather: map.weather,
      sourceWorldSize: { w: world.w, h: world.h },
      exportImageSize: { w: res.w, h: res.h },
      scaleFactor: { sx: Math.round(sx * 10000) / 10000, sy: Math.round(sy * 10000) / 10000 },
      isNativeScale: res.w === world.w && res.h === world.h,
      imageFormat: ext,
      lossless: format === 'webp_lossless' || format === 'png',
      quality: format === 'webp' ? Math.round(quality * 100) : 100,
      mode: isTiled ? 'tiled_1to1_threaded_streaming' : `single_${ext}`,
      imageFile: isTiled ? null : `${safeSlug(map.id)}_${res.id}.${ext}`,
      waterShader: 'water_animated.gdshader',
      ...(isTiled ? { tileGrid: precomputedGrid ?? buildNativeTileList(world.w, world.h, tileSize, ext) } : {}),
    },
    spawnCenter: { x: r2(world.spawnCenter.x * sx), y: r2(world.spawnCenter.y * sy) },
    islands: world.islands.map((isl) => ({
      x: r2(isl.x * sx),
      y: r2(isl.y * sy),
      rx: r2(isl.rx * sx),
      ry: r2(isl.ry * sy),
      rot: Math.round(isl.rot * 1000) / 1000,
      seed: isl.seed,
    })),
    bridges: world.bridges.map((br) => ({
      x: r2(br.x * sx),
      y: r2(br.y * sy),
      angle: Math.round(br.angle * 1000) / 1000,
      length: r2(br.halfLen * 2 * sc),
      width: r2(br.halfWidth * 2 * sc),
    })),
    water: {
      hasRiver: !!world.river,
      lakes: world.lakes.map((l) => ({
        x: r2(l.x * sx),
        y: r2(l.y * sy),
        rx: r2(l.rx * sx),
        ry: r2(l.ry * sy),
        rot: Math.round(l.rot * 1000) / 1000,
        seed: l.seed,
        polygon: buildLakePolygon(l, sx, sy, 32),
      })),
      streamCount: world.streams.length,
      waterfallCount: world.waterfalls.length,
    },
    boundaries,
    collisions: {
      circles: world.circles.map((c) => ({
        x: r2(c.x * sx),
        y: r2(c.y * sy),
        r: r2(c.r * sc),
        kind: c.kind,
      })),
      boxes: world.boxes.map((b) => ({
        x: r2(b.x * sx),
        y: r2(b.y * sy),
        w: r2(b.halfW * 2 * sx),
        h: r2(b.halfH * 2 * sy),
        angle: Math.round(b.angle * 1000) / 1000,
        kind: b.kind,
      })),
    },
  };
}

function buildGodotMapCollisionBody(): string {
  return `var _islands: Array = []
var _bridges: Array = []
var _lakes: Array = []

func _build_collisions(parsed: Dictionary) -> void:
\tvar sp: Dictionary = parsed.get("spawnCenter", {})
\tspawn_point = Vector2(float(sp.get("x", 0)), float(sp.get("y", 0)))
\t_islands = parsed.get("islands", [])
\t_bridges = parsed.get("bridges", [])
\t_lakes = parsed.get("water", {}).get("lakes", [])

\t# ۱) موانع داخلی نقشه (درخت، سنگ، تنه، دیوار خرابه، صندوق، کریستال، برج و ...)
\tvar obstacles := StaticBody2D.new()
\tobstacles.name = "MapObstacles"
\tobstacles.collision_layer = 1
\tobstacles.collision_mask = 0
\tadd_child(obstacles)

\tvar col: Dictionary = parsed.get("collisions", {})
\tfor c in col.get("circles", []):
\t\tvar cs := CollisionShape2D.new()
\t\tvar shape := CircleShape2D.new()
\t\tshape.radius = max(1.0, float(c["r"]))
\t\tcs.shape = shape
\t\tcs.position = Vector2(float(c["x"]), float(c["y"]))
\t\tobstacles.add_child(cs)

\tfor b in col.get("boxes", []):
\t\tvar cs := CollisionShape2D.new()
\t\tvar shape := RectangleShape2D.new()
\t\tshape.size = Vector2(max(2.0, float(b["w"])), max(2.0, float(b["h"])))
\t\tcs.shape = shape
\t\tcs.position = Vector2(float(b["x"]), float(b["y"]))
\t\tcs.rotation = float(b.get("angle", 0.0))
\t\tobstacles.add_child(cs)

\t# ۲) دیوارهای مرزی جزیره‌ها، نرده‌های کنار پل‌ها، دریاچه‌ها و کادر بیرونی نقشه
\tvar bounds := StaticBody2D.new()
\tbounds.name = "MapBoundaries"
\tbounds.collision_layer = 1
\tbounds.collision_mask = 0
\tadd_child(bounds)

\tvar bwalls: Array = parsed.get("boundaries", {}).get("walls", [])
\tfor w in bwalls:
\t\tvar cs := CollisionShape2D.new()
\t\tvar shape := RectangleShape2D.new()
\t\tshape.size = Vector2(max(2.0, float(w["w"])), max(2.0, float(w["h"])))
\t\tcs.shape = shape
\t\tcs.position = Vector2(float(w["x"]), float(w["y"]))
\t\tcs.rotation = float(w.get("angle", 0.0))
\t\tbounds.add_child(cs)

\tfor lk in _lakes:
\t\tvar poly_arr: Array = lk.get("polygon", [])
\t\tif poly_arr.size() >= 3:
\t\t\tvar cp := CollisionPolygon2D.new()
\t\t\tvar pts := PackedVector2Array()
\t\t\tfor p in poly_arr:
\t\t\t\tpts.append(Vector2(float(p["x"]), float(p["y"])))
\t\t\tcp.polygon = pts
\t\t\tbounds.add_child(cp)

\tif bwalls.is_empty() and _islands.size() > 0:
\t\tpush_warning("Map JSON has no boundaries.walls — please re-export the map ZIP to get shoreline & bridge-rail colliders.")

func _wobbly_mul(seed_val: float, angle: float, amp := 0.09) -> float:
\tvar s1 := fmod(seed_val, 97.0) * 0.13
\tvar s2 := fmod(seed_val * 7.0, 101.0) * 0.19
\tvar s3 := fmod(seed_val * 13.0, 89.0) * 0.23
\treturn 1.0 + sin(angle * 3.0 + s1) * amp * 0.58 + cos(angle * 5.0 + s2) * amp * 0.34 + sin(angle * 7.0 + s3) * amp * 0.18

func _point_in_island(pos: Vector2, isl: Dictionary, pad := 0.0) -> bool:
\tvar d := pos - Vector2(float(isl["x"]), float(isl["y"]))
\tvar rot := float(isl.get("rot", 0.0))
\tvar l := d.rotated(-rot)
\tvar rx0 := maxf(1.0, float(isl["rx"]))
\tvar ry0 := maxf(1.0, float(isl["ry"]))
\tvar ang := atan2(l.y / ry0, l.x / rx0)
\tvar wob := _wobbly_mul(float(isl.get("seed", 0.0)), ang, 0.09) if isl.has("seed") else 1.0
\tvar rx := maxf(16.0, rx0 * wob + pad)
\tvar ry := maxf(16.0, ry0 * wob + pad)
\treturn (l.x * l.x) / (rx * rx) + (l.y * l.y) / (ry * ry) <= 1.0

func _point_in_bridge(pos: Vector2, br: Dictionary, pad := 0.0, width_pad := -6.0) -> bool:
\tvar d := pos - Vector2(float(br["x"]), float(br["y"]))
\tvar l := d.rotated(-float(br.get("angle", 0.0)))
\tvar hl := float(br["length"]) * 0.5 + pad
\tvar hw := maxf(12.0, float(br["width"]) * 0.5 + width_pad)
\treturn absf(l.x) <= hl and absf(l.y) <= hw

func is_walkable(pos: Vector2, entity_radius := 20.0) -> bool:
\tvar shore_pad := entity_radius * 0.65
\tfor br in _bridges:
\t\tif _point_in_bridge(pos, br, 16.0, -shore_pad):
\t\t\treturn true
\tfor isl in _islands:
\t\tif _point_in_island(pos, isl, -shore_pad):
\t\t\treturn true
\treturn _islands.is_empty()

func resolve_position(pos: Vector2, entity_radius := 20.0) -> Vector2:
\tif is_walkable(pos, entity_radius):
\t\treturn pos
\tvar shore_pad := entity_radius * 0.65
\tvar best := spawn_point
\tvar best_d := INF
\tfor isl in _islands:
\t\tvar center := Vector2(float(isl["x"]), float(isl["y"]))
\t\tvar rot := float(isl.get("rot", 0.0))
\t\tvar l := (pos - center).rotated(-rot)
\t\tvar rx0 := maxf(1.0, float(isl["rx"]))
\t\tvar ry0 := maxf(1.0, float(isl["ry"]))
\t\tvar ang := atan2(l.y / ry0, l.x / rx0)
\t\tvar wob := _wobbly_mul(float(isl.get("seed", 0.0)), ang, 0.09) if isl.has("seed") else 1.0
\t\tvar irx := maxf(20.0, rx0 * wob - shore_pad)
\t\tvar iry := maxf(20.0, ry0 * wob - shore_pad)
\t\tvar norm := sqrt((l.x * l.x) / (irx * irx) + (l.y * l.y) / (iry * iry))
\t\tif norm <= 0.0001:
\t\t\tnorm = 1.0
\t\tvar cand := center + (l / norm).rotated(rot)
\t\tvar dist := pos.distance_to(cand)
\t\tif dist < best_d:
\t\t\tbest_d = dist
\t\t\tbest = cand
\tfor br in _bridges:
\t\tvar center := Vector2(float(br["x"]), float(br["y"]))
\t\tvar ang := float(br.get("angle", 0.0))
\t\tvar l := (pos - center).rotated(-ang)
\t\tvar max_lx := float(br["length"]) * 0.5 + 14.0
\t\tvar max_ly := maxf(12.0, float(br["width"]) * 0.5 - shore_pad)
\t\tvar cl := Vector2(clampf(l.x, -max_lx, max_lx), clampf(l.y, -max_ly, max_ly))
\t\tvar cand := center + cl.rotated(ang)
\t\tvar dist := pos.distance_to(cand)
\t\tif dist < best_d:
\t\t\tbest_d = dist
\t\t\tbest = cand
\treturn best`;
}

export function buildArenaMapGodotScript(
  map: ArenaMapDefinition,
  resId: MapExportResolution = 'tiled_1024_9000x6000',
  forceTiled = false,
  opts?: AssetFormatOptions
): string {
  const slug = safeSlug(map.id);
  const res = getMapResMeta(resId);
  const { ext } = resolveFmt(opts);
  const isTiled = forceTiled || !!res.isTiled;
  const tileSize = res.tileSize ?? GPU_TILE_SIZE_1024;
  const collisionBody = buildGodotMapCollisionBody();

  if (isTiled) {
    return `extends Node2D
# لودر پیشرفته نقشه اصلی ۱:۱ (9000×6000) با بارگذاری پس‌زمینه (Threaded) مخصوص Godot 4 موبایل
# تایل‌های GPU-بهینه ${tileSize}×${tileSize} با فرمت ${ext.toUpperCase()} + برخورد کامل ساحل جزیره‌ها، نرده پل‌ها و دریاچه‌ها!
# پوشه tiles، فایل JSON و شیدر water_animated.gdshader را در res://assets/maps/${slug}/ قرار دهید.

@export var map_folder := "res://assets/maps/${slug}"
@export var map_data_path := "res://assets/maps/${slug}/${slug}_${resId}_data.json"
@export var target_camera: Camera2D
@export var stream_margin := 700.0
@export var prefetch_margin := 1400.0
@export var unload_far_tiles := true

var spawn_point := Vector2.ZERO
var _tile_entries: Array = []
var _tex_cache: Dictionary = {} # اشتراک‌گذاری یک بافت واحد بین تایل‌های تکراری (کاهش شدید VRAM)
var _pending_paths: Dictionary = {}
var _tiles_root: Node2D

func _ready() -> void:
\tif not FileAccess.file_exists(map_data_path):
\t\tpush_warning("Map JSON not found: " + map_data_path)
\t\treturn
\tvar parsed = JSON.parse_string(FileAccess.get_file_as_string(map_data_path))
\tif typeof(parsed) != TYPE_DICTIONARY:
\t\treturn

\t_tiles_root = Node2D.new()
\t_tiles_root.name = "MapTiles"
\t_tiles_root.z_index = -10
\tadd_child(_tiles_root)

\tvar grid: Dictionary = parsed.get("meta", {}).get("tileGrid", {})
\tfor t in grid.get("tiles", []):
\t\t_tile_entries.append({
\t\t\t"rect": Rect2(float(t["x"]), float(t["y"]), float(t["w"]), float(t["h"])),
\t\t\t"path": map_folder + "/" + str(t["file"]),
\t\t\t"sprite": null,
\t\t})

\t_build_collisions(parsed)
\t_update_visible_tiles(true)

func _process(_delta: float) -> void:
\t_update_visible_tiles(false)

func _get_view_rect(margin: float) -> Rect2:
\tvar cam := target_camera if target_camera != null else get_viewport().get_camera_2d()
\tif cam == null:
\t\treturn Rect2(spawn_point - Vector2(1200, 900), Vector2(2400, 1800)).grow(margin)
\tvar vp_size := get_viewport_rect().size / cam.zoom
\tvar center := cam.get_screen_center_position()
\treturn Rect2(center - vp_size * 0.5, vp_size).grow(margin)

func _spawn_tile_sprite(entry: Dictionary, tex: Texture2D) -> void:
\tvar spr := Sprite2D.new()
\tspr.centered = false
\tspr.texture = tex
\tspr.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
\tspr.position = entry["rect"].position.round()
\t_tiles_root.add_child(spr)
\tentry["sprite"] = spr

func _update_visible_tiles(sync_initial: bool) -> void:
\tvar active_rect := _get_view_rect(stream_margin)
\tvar prefetch_rect := _get_view_rect(prefetch_margin)
\tvar in_use_paths: Dictionary = {}

\tfor entry in _tile_entries:
\t\tvar tile_rect: Rect2 = entry["rect"]
\t\tvar path: String = entry["path"]
\t\tvar spr: Sprite2D = entry["sprite"]

\t\tif active_rect.intersects(tile_rect):
\t\t\tin_use_paths[path] = true
\t\t\tif spr != null:
\t\t\t\tspr.visible = true
\t\t\telif _tex_cache.has(path):
\t\t\t\t_spawn_tile_sprite(entry, _tex_cache[path])
\t\t\telif sync_initial:
\t\t\t\tvar tex_now: Texture2D = load(path)
\t\t\t\tif tex_now != null:
\t\t\t\t\t_tex_cache[path] = tex_now
\t\t\t\t\t_spawn_tile_sprite(entry, tex_now)
\t\t\telse:
\t\t\t\t_ensure_threaded_load(path)
\t\t\t\tvar status := ResourceLoader.load_threaded_get_status(path)
\t\t\t\tif status == ResourceLoader.THREAD_LOAD_LOADED:
\t\t\t\t\tvar tex_async: Texture2D = ResourceLoader.load_threaded_get(path)
\t\t\t\t\t_pending_paths.erase(path)
\t\t\t\t\tif tex_async != null:
\t\t\t\t\t\t_tex_cache[path] = tex_async
\t\t\t\t\t\t_spawn_tile_sprite(entry, tex_async)
\t\telif prefetch_rect.intersects(tile_rect):
\t\t\tin_use_paths[path] = true
\t\t\tif not _tex_cache.has(path):
\t\t\t\t_ensure_threaded_load(path)
\t\telif spr != null:
\t\t\tif unload_far_tiles:
\t\t\t\tspr.queue_free()
\t\t\t\tentry["sprite"] = null
\t\t\telse:
\t\t\t\tspr.visible = false

\tif unload_far_tiles:
\t\tfor cached_path in _tex_cache.keys():
\t\t\tif not in_use_paths.has(cached_path):
\t\t\t\t_tex_cache.erase(cached_path)

func _ensure_threaded_load(path: String) -> void:
\tif not _pending_paths.has(path):
\t\tvar err := ResourceLoader.load_threaded_request(path, "Texture2D")
\t\tif err == OK:
\t\t\t_pending_paths[path] = true

${collisionBody}`;
  }

  return `extends Node2D
# لودر خودکار نقشه گودوت ۴ برای: ${map.nameFa} (${map.id}) — ابعاد ${res.w}×${res.h} (${ext.toUpperCase()})
# شامل برخورد کامل موانع، ساحل جزیره‌ها، نرده‌های پل‌ها و دریاچه‌ها!
# فایل نقشه و JSON برخوردها را در res://assets/maps/ قرار دهید.

@export var map_texture: Texture2D # ${slug}_${resId}.${ext}
@export var map_data_path := "res://assets/maps/${slug}_${resId}_data.json"

var spawn_point := Vector2.ZERO

func _ready() -> void:
\tvar sprite := Sprite2D.new()
\tsprite.centered = false
\tsprite.texture = map_texture
\tsprite.z_index = -10
\tadd_child(sprite)
\tif not FileAccess.file_exists(map_data_path):
\t\tpush_warning("Map JSON not found: " + map_data_path)
\t\treturn
\tvar parsed = JSON.parse_string(FileAccess.get_file_as_string(map_data_path))
\tif typeof(parsed) != TYPE_DICTIONARY:
\t\treturn
\t_build_collisions(parsed)

${collisionBody}`;
}

export async function downloadArenaMapPng(
  map: ArenaMapDefinition,
  resId: MapExportResolution = 'tiled_1024_9000x6000',
  onProgress?: (done: number, total: number, label: string) => void,
  opts?: AssetFormatOptions
) {
  const res = getMapResMeta(resId);
  const { format, quality } = resolveFmt(opts);
  if (res.isTiled) {
    await downloadArenaMapZipBundle(map, resId, onProgress, opts);
    return;
  }
  const canvas = await renderArenaMapExportCanvasAsync(map, resId, onProgress);
  const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
  triggerBlobDownload(blob, `${safeSlug(map.id)}_${resId}.${ext}`);
}

export function downloadArenaMapDataJson(
  map: ArenaMapDefinition,
  resId: MapExportResolution = 'tiled_9000x6000',
  opts?: AssetFormatOptions
) {
  const data = buildArenaMapDataJson(map, resId, false, opts);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `${safeSlug(map.id)}_${resId}_data.json`);
}

export async function downloadArenaMapZipBundle(
  map: ArenaMapDefinition,
  resId: MapExportResolution = 'tiled_1024_9000x6000',
  onProgress?: (done: number, total: number, label: string) => void,
  opts?: AssetFormatOptions
): Promise<TileExportSummary> {
  const zip = new JSZip();
  const slug = safeSlug(map.id);
  const res = getMapResMeta(resId);
  const world = getMapWorldData(map);
  const { format, quality, ext } = resolveFmt(opts);
  let usedTiled = !!res.isTiled;
  let tileSize = res.tileSize ?? GPU_TILE_SIZE_1024;
  let tileMeta: TileGridMeta | undefined;

  if (usedTiled) {
    tileMeta = await renderNativeTilesToZip(zip, world, tileSize, opts, onProgress);
  } else {
    try {
      const canvas = await renderArenaMapExportCanvasAsync(map, resId, onProgress);
      const enc = await canvasToEncodedBlob(canvas, format, quality);
      if (!enc.blob || enc.blob.size < 2048) {
        throw new Error('Oversized canvas encoding returned empty blob');
      }
      zip.file(`${slug}_${resId}.${enc.ext}`, enc.blob, {
        compression: enc.ext === 'webp' ? 'STORE' : 'DEFLATE',
      });
    } catch {
      // Seamless 1:1 fallback: export GPU-aligned lossless WebP tiles so quality stays 9000x6000!
      usedTiled = true;
      tileSize = GPU_TILE_SIZE_1024;
      tileMeta = await renderNativeTilesToZip(zip, world, tileSize, opts, onProgress);
    }
  }

  onProgress?.(1, 1, 'در حال بسته‌بندی فایل ZIP...');
  zip.file(
    `${slug}_${resId}_data.json`,
    JSON.stringify(buildArenaMapDataJson(map, resId, usedTiled, opts, tileMeta), null, 2),
    { compression: 'DEFLATE' }
  );
  zip.file(`godot_${slug}.gd`, buildArenaMapGodotScript(map, resId, usedTiled, opts), {
    compression: 'DEFLATE',
  });
  zip.file('water_animated.gdshader', buildGodotWaterShader(), { compression: 'DEFLATE' });
  zip.file(
    'README.txt',
    [
      `Arena Map Pack (Godot 4 Mobile — Optimized): ${map.nameFa} (${map.id})`,
      `Stage: ${map.stage} — ${map.stageNameFa}`,
      `Climate: ${map.climateFa} | Layout: ${map.layoutFa}`,
      `Native World Size: ${world.w}x${world.h} px`,
      `Format: ${ext.toUpperCase()}${format === 'webp' ? ` (${Math.round(quality * 100)}%)` : format === 'webp_lossless' ? ' (Lossless)' : ''}`,
      usedTiled && tileMeta
        ? `Tile Grid: ${tileMeta.cols}x${tileMeta.rows} (${tileMeta.tileSize}px) | Unique Files: ${tileMeta.uniqueFiles}/${tileMeta.totalTiles} (${tileMeta.dedupedCount} duplicates merged losslessly)`
        : `Export Mode: single ${res.w}x${res.h}`,
      `Target Folder: res://assets/maps/${slug}/`,
      ``,
      `Godot 4 Import Tip:`,
      `- Select all files inside /tiles/ -> Import Dock -> Compress Mode: VRAM Compressed or Lossless (WebP), Mipmaps: Off -> Reimport.`,
      `- Attach godot_${slug}.gd to a Node2D and assign target_camera for threaded background streaming!`,
      `- Apply water_animated.gdshader to water overlays for animated rivers with zero extra texture weight.`,
    ].join('\n'),
    { compression: 'DEFLATE' }
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  const modeTag = usedTiled ? `tiled_${tileSize}_${ext}` : `${resId}_${ext}`;
  triggerBlobDownload(blob, `map_${slug}_${modeTag}.zip`);

  return {
    totalTiles: tileMeta?.totalTiles ?? 1,
    uniqueFiles: tileMeta?.uniqueFiles ?? 1,
    dedupedCount: tileMeta?.dedupedCount ?? 0,
    zipBytes: blob.size,
    tileSize,
    ext,
    usedTiled,
  };
}

export async function downloadStageMapsZipBundle(
  stageNumber: number,
  resId: MapExportResolution = 'tiled_1024_9000x6000',
  onProgress?: (done: number, total: number, label: string) => void,
  opts?: AssetFormatOptions
) {
  const maps = ARENA_MAPS_DATA.filter((m) => m.stage === stageNumber);
  const stageMeta = MAP_STAGES.find((s) => s.stage === stageNumber);
  const res = getMapResMeta(resId);
  const { format, quality, ext } = resolveFmt(opts);
  const tileSize = res.tileSize ?? GPU_TILE_SIZE_1024;
  const zip = new JSZip();

  zip.file('water_animated.gdshader', buildGodotWaterShader(), { compression: 'DEFLATE' });

  for (let i = 0; i < maps.length; i++) {
    const map = maps[i];
    const slug = safeSlug(map.id);
    onProgress?.(i, maps.length, `${map.nameFa} (${res.w}×${res.h} ${ext.toUpperCase()})`);
    await yieldFrame();

    const folder = zip.folder(slug);
    let usedTiled = !!res.isTiled;
    let tileMeta: TileGridMeta | undefined;

    if (usedTiled && folder) {
      tileMeta = await renderNativeTilesToZip(folder, getMapWorldData(map), tileSize, opts);
    } else if (folder) {
      try {
        const canvas = await renderArenaMapExportCanvasAsync(map, resId);
        const enc = await canvasToEncodedBlob(canvas, format, quality);
        if (!enc.blob || enc.blob.size < 2048) throw new Error('Empty blob');
        folder.file(`${slug}_${resId}.${enc.ext}`, enc.blob, {
          compression: enc.ext === 'webp' ? 'STORE' : 'DEFLATE',
        });
      } catch {
        usedTiled = true;
        tileMeta = await renderNativeTilesToZip(folder, getMapWorldData(map), GPU_TILE_SIZE_1024, opts);
      }
    }

    folder?.file(
      `${slug}_${resId}_data.json`,
      JSON.stringify(buildArenaMapDataJson(map, resId, usedTiled, opts, tileMeta), null, 2),
      { compression: 'DEFLATE' }
    );
    folder?.file(`godot_${slug}.gd`, buildArenaMapGodotScript(map, resId, usedTiled, opts), {
      compression: 'DEFLATE',
    });
  }

  onProgress?.(maps.length, maps.length, 'در حال فشرده‌سازی ZIP...');
  zip.file(
    'stage_manifest.json',
    JSON.stringify(
      {
        stage: stageNumber,
        title: stageMeta?.labelFa ?? `Stage ${stageNumber}`,
        resolution: resId,
        imageFormat: ext,
        actualSize: { w: res.w, h: res.h },
        mapCount: maps.length,
        maps: maps.map((m) => ({ id: m.id, name: m.nameFa, climate: m.climateFa, layout: m.layoutFa })),
      },
      null,
      2
    ),
    { compression: 'DEFLATE' }
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `stage_${String(stageNumber).padStart(2, '0')}_${maps.length}maps_${resId}_${ext}.zip`);
}

export function getStageMaps(stageNumber: number): ArenaMapDefinition[] {
  return ARENA_MAPS_DATA.filter((m) => m.stage === stageNumber);
}

export function getAllOwnerIds(): string[] {
  return CHARACTER_PRESETS.map((p) => p.id);
}

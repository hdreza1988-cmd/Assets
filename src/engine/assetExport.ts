import JSZip from 'jszip';
import { getBossSpecialMeta } from './bossSpecials';
import { drawDragonBossFrame } from './dragonRenderer';
import { drawEnemyFrame } from './enemyRenderer';
import { getMapWorldData, renderArenaMapStatic, renderMapRegion } from './mapRenderer';
import { drawWeaponIcon } from './renderer';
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
import {
  EquipmentRarity,
  PresetEquipment,
  PresetWeapon,
} from '../types/character';
import { DragonBossDefinition, DragonClan } from '../types/dragon';
import { EnemyCategory, EnemyDefinition } from '../types/enemy';
import { ArenaMapDefinition } from '../types/map';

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

export type MapExportResolution =
  | '9000x6000'
  | 'tiled_9000x6000'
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
}[] = [
  {
    id: '9000x6000',
    label: '9000×6000',
    w: 9000,
    h: 6000,
    desc: 'مقیاس اصلی ۱:۱ (تک‌فایل PNG)',
    isNative: true,
  },
  {
    id: 'tiled_9000x6000',
    label: '9000×6000 تایل',
    w: 9000,
    h: 6000,
    desc: 'مقیاس اصلی ۱:۱ (۲۴ تایل بدون افت گودوت)',
    isNative: true,
    isTiled: true,
  },
  { id: '4500x3000', label: '4500×3000', w: 4500, h: 3000, desc: 'نصف مقیاس اصلی (۰.۵×)' },
  { id: '2400x1600', label: '2400×1600', w: 2400, h: 1600, desc: 'کم‌حجم (حدود ۰.۲۷×)' },
  { id: '1800x1200', label: '1800×1200', w: 1800, h: 1200, desc: 'پیش‌نمایش سبک (۰.۲×)' },
];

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

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export PNG'));
    }, 'image/png');
  });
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

function drawRarityCrestCanvas(ctx: CanvasRenderingContext2D, rarity: EquipmentRarity) {
  ctx.save();
  if (rarity === 'common') {
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(20, 20, 17, 0, Math.PI * 2);
    ctx.stroke();
  } else if (rarity === 'uncommon') {
    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(5, 12); ctx.quadraticCurveTo(5, 5, 12, 5);
    ctx.moveTo(28, 5); ctx.quadraticCurveTo(35, 5, 35, 12);
    ctx.moveTo(5, 28); ctx.quadraticCurveTo(5, 35, 12, 35);
    ctx.moveTo(28, 35); ctx.quadraticCurveTo(35, 35, 35, 28);
    ctx.stroke();
  } else if (rarity === 'rare') {
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    ctx.moveTo(20, 2); ctx.lineTo(38, 20); ctx.lineTo(20, 38); ctx.lineTo(2, 20);
    ctx.closePath();
    ctx.stroke();
  } else if (rarity === 'epic') {
    ctx.strokeStyle = '#9333EA';
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.arc(20, 20, 17.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(20, 20, 14.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (rarity === 'legendary') {
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.3;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    const pts = [[12, 3], [28, 3], [37, 12], [37, 28], [28, 37], [12, 37], [3, 28], [3, 12]];
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath(); ctx.arc(20, 3, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, 37, 1.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.88;
    ctx.beginPath(); ctx.arc(20, 20, 17.5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 0.9;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.arc(20, 20, 14.5, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#E11D48';
    const drawRay = (pts: number[][]) => {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
    };
    drawRay([[20, 1], [21.6, 5.4], [20, 4.3], [18.4, 5.4]]);
    drawRay([[20, 39], [21.6, 34.6], [20, 35.7], [18.4, 34.6]]);
    drawRay([[1, 20], [5.4, 18.4], [4.3, 20], [5.4, 21.6]]);
    drawRay([[39, 20], [34.6, 18.4], [35.7, 20], [34.6, 21.6]]);
  }
  ctx.restore();
}

function drawEquipmentIconCanvas(
  ctx: CanvasRenderingContext2D,
  size: number,
  item: PresetEquipment
) {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const scale = size / 40;
  ctx.scale(scale, scale);

  drawRarityCrestCanvas(ctx, item.rarity);
  const p = item.primaryColor;
  const s = item.secondaryColor;
  const a = item.accentColor;

  ctx.strokeStyle = '#1E2233';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (item.slot === 'hat') {
    ctx.fillStyle = p;
    ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.arc(20, 21, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = s;
    ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.moveTo(11.5, 18); ctx.quadraticCurveTo(20, 11, 28.5, 18); ctx.stroke();
    ctx.fillStyle = a;
    ctx.strokeStyle = '#1E2233';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(20, 14.5, 3.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (item.slot === 'shirt') {
    ctx.fillStyle = p;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(12.5, 10.5); ctx.lineTo(8.5, 16); ctx.lineTo(12, 18.5);
    ctx.lineTo(13.5, 16.8); ctx.lineTo(13.5, 30); ctx.lineTo(26.5, 30);
    ctx.lineTo(26.5, 16.8); ctx.lineTo(28, 18.5); ctx.lineTo(31.5, 16);
    ctx.lineTo(27.5, 10.5); ctx.lineTo(23, 12.2);
    ctx.quadraticCurveTo(20, 14, 17, 12.2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = s;
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(16, 12.2); ctx.lineTo(20, 20); ctx.lineTo(24, 12.2); ctx.stroke();
    ctx.fillStyle = a;
    ctx.beginPath(); ctx.arc(20, 21, 2.1, 0, Math.PI * 2); ctx.fill();
  } else if (item.slot === 'gloves') {
    const drawRRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
      ctx.stroke();
    };
    ctx.fillStyle = p;
    ctx.lineWidth = 1.5;
    drawRRect(9.5, 13, 8.5, 13.5, 3.8);
    drawRRect(22, 13, 8.5, 13.5, 3.8);
    ctx.fillStyle = s;
    ctx.lineWidth = 1.1;
    drawRRect(9, 21.5, 9.5, 4.8, 2);
    drawRRect(21.5, 21.5, 9.5, 4.8, 2);
    ctx.fillStyle = a;
    ctx.beginPath(); ctx.arc(13.8, 17.2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26.2, 17.2, 1.5, 0, Math.PI * 2); ctx.fill();
  } else if (item.slot === 'pants') {
    ctx.fillStyle = p;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(12.5, 10.5); ctx.lineTo(27.5, 10.5); ctx.lineTo(29.5, 30);
    ctx.lineTo(21.8, 30); ctx.lineTo(20, 19); ctx.lineTo(18.2, 30); ctx.lineTo(10.5, 30);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = s;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.roundRect(12, 9.5, 16, 3.8, 1.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = a;
    ctx.beginPath(); ctx.arc(20, 11.4, 1.4, 0, Math.PI * 2); ctx.fill();
  } else if (item.slot === 'shoes') {
    ctx.fillStyle = p;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(9.5, 14); ctx.lineTo(17, 14); ctx.lineTo(18, 22);
    ctx.lineTo(27.5, 23.8); ctx.quadraticCurveTo(31, 24.8, 31, 27.5);
    ctx.lineTo(9.5, 27.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = s;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.roundRect(9, 13, 8.5, 3.8, 1.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = a;
    ctx.beginPath(); ctx.arc(13.2, 24.2, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function renderWeaponIconCanvas(weapon: PresetWeapon, iconSize = 128): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = iconSize;
  canvas.height = iconSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawWeaponIcon(ctx, iconSize, iconSize, {
      weaponStyle: weapon.shape,
      weaponMod: weapon.mod,
      bodyColor: weapon.bodyColor,
      trimColor: weapon.trimColor,
      energyColor: weapon.energyColor,
    });
  }
  return canvas;
}

export function renderEquipmentIconCanvas(item: PresetEquipment, iconSize = 128): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = iconSize;
  canvas.height = iconSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawEquipmentIconCanvas(ctx, iconSize, item);
  }
  return canvas;
}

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

export function buildInventoryDatabaseJson(ownerIds: string[], iconSize: number) {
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
        icon: `weapons/${safeSlug(w.ownerId)}/${safeSlug(w.id)}.png`,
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
        icon: `equipment/${safeSlug(eq.ownerId)}/${safeSlug(eq.id)}.png`,
        iconSize,
        stats: eq.stats,
      });
    }
  }

  return {
    meta: {
      app: 'Top-Down Cartoon Studio — Inventory Pack',
      iconSize,
      owners: ownerIds,
      weaponCount: weapons.length,
      equipmentCount: equipment.length,
    },
    weapons,
    equipment,
  };
}

export async function downloadInventoryAtlasSheetPng(ownerId: string, iconSize = 128) {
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
  const blob = await canvasToBlob(canvas);
  triggerBlobDownload(blob, `${safeSlug(ownerId)}_inventory_atlas_${iconSize}px.png`);
}

export async function downloadInventoryZipBundle(
  ownerIds: string[],
  iconSize = 128,
  onProgress?: (done: number, total: number, label: string) => void
) {
  const zip = new JSZip();
  const db = buildInventoryDatabaseJson(ownerIds, iconSize);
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

    // Also include per-owner atlas sheet PNG
    const cols = 10;
    const rows = Math.max(1, Math.ceil((weapons.length + equipment.length) / cols));
    const atlas = document.createElement('canvas');
    atlas.width = cols * iconSize;
    atlas.height = rows * iconSize;
    const actx = atlas.getContext('2d');
    let idx = 0;

    for (const w of weapons) {
      const wc = renderWeaponIconCanvas(w, iconSize);
      wFolder?.file(`${safeSlug(w.id)}.png`, await canvasToBlob(wc));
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
      eFolder?.file(`${safeSlug(eq.id)}.png`, await canvasToBlob(ec));
      if (actx) actx.drawImage(ec, (idx % cols) * iconSize, Math.floor(idx / cols) * iconSize);
      idx++;
      done++;
      if (done % 6 === 0) {
        onProgress?.(done, totalItems, eq.nameFa);
        await yieldFrame();
      }
    }

    zip.file(`atlases/${safeSlug(ownerId)}_atlas_${iconSize}px.png`, await canvasToBlob(atlas));
  }

  onProgress?.(totalItems, totalItems, 'در حال فشرده‌سازی ZIP...');
  const label = ownerIds.length === 1 ? safeSlug(ownerIds[0]) : 'all_characters';
  const readme = [
    `Inventory Asset Pack (${label})`,
    `Icon Resolution: ${iconSize}x${iconSize} px (transparent PNG)`,
    `Total Weapons: ${db.weapons.length}`,
    `Total Equipment Pieces: ${db.equipment.length}`,
    ``,
    `Folders:`,
    `- /weapons/<owner>/<id>.png`,
    `- /equipment/<owner>/<id>.png`,
    `- /atlases/<owner>_atlas_${iconSize}px.png`,
    `- inventory_db.json (full stats, colors, rarity, icon paths)`,
    `- inventory_database.gd (Godot 4 loader class)`,
  ].join('\n');
  zip.file('README.txt', readme);

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `inventory_${label}_${iconSize}px.zip`);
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

export function buildEntityGodotScript(
  entity: EnemyDefinition,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss: boolean
): string {
  const dirs = getExportDirections(dirMode);
  const tag = getDirTag(dirMode);
  const slug = safeSlug(entity.id);
  const speed = Math.round(entity.speed);
  const exportsList = ENTITY_ANIMATIONS.map(
    (a) => `@export var tex_${a.id}: Texture2D # sheets/${slug}_${a.id}_${tag}_${cellSize}px.png`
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
  isBoss: boolean
) {
  const dirs = getExportDirections(dirMode);
  const tag = getDirTag(dirMode);
  const bossSpecial = isBoss ? getBossSpecialMeta(entity) : null;
  return {
    id: entity.id,
    name: entity.nameFa,
    kind: isBoss ? 'dragon_boss' : 'enemy',
    category: isBoss ? (entity as DragonBossDefinition).clan : entity.category,
    archetype: entity.archetype,
    scoreValue: entity.scoreValue,
    cellSize,
    directionMode: dirMode === 1 ? '360deg-rotatable-east' : `${dirs.length}-dir`,
    directionCount: dirs.length,
    directions: dirs.map((d) => d.code),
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
      file: `sheets/${safeSlug(entity.id)}_${a.id}_${tag}_${cellSize}px.png`,
    })),
  };
}

export async function downloadEntitySheetPng(
  entity: EnemyDefinition,
  state: EntityAnimState,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss = false
) {
  const tag = getDirTag(dirMode);
  const canvas = renderEntityAnimationSheetCanvas(entity, state, cellSize, dirMode, isBoss);
  const blob = await canvasToBlob(canvas);
  triggerBlobDownload(blob, `${safeSlug(entity.id)}_${state}_${tag}_${cellSize}px.png`);
}

export async function downloadEntityZipBundle(
  entity: EnemyDefinition,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss = false
) {
  const zip = new JSZip();
  const slug = safeSlug(entity.id);
  const tag = getDirTag(dirMode);
  const sheets = zip.folder('sheets');

  for (const anim of ENTITY_ANIMATIONS) {
    const c = renderEntityAnimationSheetCanvas(entity, anim.id, cellSize, dirMode, isBoss);
    sheets?.file(`${slug}_${anim.id}_${tag}_${cellSize}px.png`, await canvasToBlob(c));
    await yieldFrame();
  }

  zip.file(`${slug}_stats.json`, JSON.stringify(buildEntityStatsJson(entity, cellSize, dirMode, isBoss), null, 2));
  zip.file(`godot_${slug}.gd`, buildEntityGodotScript(entity, cellSize, dirMode, isBoss));

  const readme = [
    `${isBoss ? 'Dragon Boss' : 'Enemy'} Asset Pack: ${entity.nameFa} (${entity.id})`,
    `Cell Size: ${cellSize}x${cellSize} px`,
    `Directions: ${dirMode === 1 ? '1 (360° rotatable East)' : dirMode}`,
    `HP: ${entity.maxHp} | DMG: ${entity.damage} | Speed: ${entity.speed}`,
    ``,
    `Files: /sheets/*.png, ${slug}_stats.json, godot_${slug}.gd`,
  ].join('\n');
  zip.file('README.txt', readme);

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${slug}_${tag}_${cellSize}px.zip`);
}

export async function downloadEntityBatchZip(
  entities: EnemyDefinition[],
  bundleName: string,
  cellSize: number,
  dirMode: ExportDirectionMode,
  isBoss: boolean,
  onProgress?: (done: number, total: number, label: string) => void
) {
  const zip = new JSZip();
  const tag = getDirTag(dirMode);
  const db: unknown[] = [];

  for (let i = 0; i < entities.length; i++) {
    const entity = entities[i];
    const slug = safeSlug(entity.id);
    onProgress?.(i, entities.length, entity.nameFa);
    await yieldFrame();

    const folder = zip.folder(slug);
    for (const anim of ENTITY_ANIMATIONS) {
      const c = renderEntityAnimationSheetCanvas(entity, anim.id, cellSize, dirMode, isBoss);
      folder?.file(`${slug}_${anim.id}_${tag}_${cellSize}px.png`, await canvasToBlob(c));
    }
    const stats = buildEntityStatsJson(entity, cellSize, dirMode, isBoss);
    db.push(stats);
    folder?.file(`${slug}_stats.json`, JSON.stringify(stats, null, 2));
    folder?.file(`godot_${slug}.gd`, buildEntityGodotScript(entity, cellSize, dirMode, isBoss));
  }

  zip.file(`${bundleName}_database.json`, JSON.stringify({
    meta: {
      app: isBoss ? 'Dragon Bosses Pack' : 'Enemies Pack',
      count: entities.length,
      cellSize,
      directionMode: dirMode === 1 ? '360deg-rotatable-east' : `${dirMode}-dir`,
    },
    entries: db,
  }, null, 2));

  onProgress?.(entities.length, entities.length, 'در حال فشرده‌سازی ZIP...');
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${bundleName}_${tag}_${cellSize}px.zip`);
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

function buildNativeTileList(worldW: number, worldH: number, tileSize = NATIVE_TILE_SIZE) {
  const cols = Math.ceil(worldW / tileSize);
  const rows = Math.ceil(worldH / tileSize);
  const tiles: { col: number; row: number; x: number; y: number; w: number; h: number; file: string }[] = [];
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
        file: `tiles/tile_r${String(r).padStart(2, '0')}_c${String(c).padStart(2, '0')}.png`,
      });
    }
  }
  return { cols, rows, tileSize, tiles };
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
  onProgress?: (done: number, total: number, label: string) => void
) {
  const tileMeta = buildNativeTileList(world.w, world.h);
  const tileCanvas = document.createElement('canvas');
  for (let i = 0; i < tileMeta.tiles.length; i++) {
    const t = tileMeta.tiles[i];
    onProgress?.(i, tileMeta.tiles.length, `تایل ۱:۱ شماره ${i + 1}/${tileMeta.tiles.length}`);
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
    zip.file(t.file, await canvasToBlob(tileCanvas));
  }
  return tileMeta;
}

export function buildArenaMapDataJson(
  map: ArenaMapDefinition,
  resId: MapExportResolution = '9000x6000',
  forceTiled = false
) {
  const res = getMapResMeta(resId);
  const world = getMapWorldData(map);
  const sx = res.w / world.w;
  const sy = res.h / world.h;
  const sc = (sx + sy) * 0.5;
  const r2 = (n: number) => Math.round(n * 10) / 10;
  const isTiled = forceTiled || !!res.isTiled;

  return {
    meta: {
      app: 'Top-Down Arena Map Pack',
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
      mode: isTiled ? 'tiled_1to1' : 'single_png',
      imageFile: isTiled ? null : `${safeSlug(map.id)}_${res.id}.png`,
      ...(isTiled ? { tileGrid: buildNativeTileList(world.w, world.h) } : {}),
    },
    spawnCenter: { x: r2(world.spawnCenter.x * sx), y: r2(world.spawnCenter.y * sy) },
    islands: world.islands.map((isl) => ({
      x: r2(isl.x * sx),
      y: r2(isl.y * sy),
      rx: r2(isl.rx * sx),
      ry: r2(isl.ry * sy),
      rot: Math.round(isl.rot * 1000) / 1000,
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
      })),
      streamCount: world.streams.length,
      waterfallCount: world.waterfalls.length,
    },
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

export function buildArenaMapGodotScript(
  map: ArenaMapDefinition,
  resId: MapExportResolution = '9000x6000',
  forceTiled = false
): string {
  const slug = safeSlug(map.id);
  const res = getMapResMeta(resId);
  const isTiled = forceTiled || !!res.isTiled;

  if (isTiled) {
    return `extends Node2D
# لودر خودکار نقشه اصلی ۱:۱ (9000×6000 در قالب ۲۴ تایل ۱۵۰۰×۱۵۰۰ بدون افت کیفیت)
# پوشه tiles و فایل JSON را در res://assets/maps/${slug}/ قرار دهید.

@export var map_folder := "res://assets/maps/${slug}"
@export var map_data_path := "res://assets/maps/${slug}/${slug}_${resId}_data.json"

var spawn_point := Vector2.ZERO

func _ready() -> void:
\tif not FileAccess.file_exists(map_data_path):
\t\tpush_warning("Map JSON not found: " + map_data_path)
\t\treturn
\tvar parsed = JSON.parse_string(FileAccess.get_file_as_string(map_data_path))
\tif typeof(parsed) != TYPE_DICTIONARY:
\t\treturn
\tvar grid: Dictionary = parsed.get("meta", {}).get("tileGrid", {})
\tvar tiles_root := Node2D.new()
\ttiles_root.name = "MapTiles"
\ttiles_root.z_index = -10
\tadd_child(tiles_root)
\tfor t in grid.get("tiles", []):
\t\tvar tex_path := map_folder + "/" + str(t["file"])
\t\tvar tex: Texture2D = load(tex_path)
\t\tif tex == null:
\t\t\tcontinue
\t\tvar spr := Sprite2D.new()
\t\tspr.centered = false
\t\tspr.texture = tex
\t\tspr.position = Vector2(float(t["x"]), float(t["y"]))
\t\ttiles_root.add_child(spr)
\t_build_collisions(parsed)

func _build_collisions(parsed: Dictionary) -> void:
\tvar sp: Dictionary = parsed.get("spawnCenter", {})
\tspawn_point = Vector2(float(sp.get("x", 0)), float(sp.get("y", 0)))

\tvar body := StaticBody2D.new()
\tbody.name = "MapObstacles"
\tadd_child(body)

\tvar col: Dictionary = parsed.get("collisions", {})
\tfor c in col.get("circles", []):
\t\tvar cs := CollisionShape2D.new()
\t\tvar shape := CircleShape2D.new()
\t\tshape.radius = max(1.0, float(c["r"]))
\t\tcs.shape = shape
\t\tcs.position = Vector2(float(c["x"]), float(c["y"]))
\t\tbody.add_child(cs)

\tfor b in col.get("boxes", []):
\t\tvar cs := CollisionShape2D.new()
\t\tvar shape := RectangleShape2D.new()
\t\tshape.size = Vector2(max(2.0, float(b["w"])), max(2.0, float(b["h"])))
\t\tcs.shape = shape
\t\tcs.position = Vector2(float(b["x"]), float(b["y"]))
\t\tcs.rotation = float(b.get("angle", 0.0))
\t\tbody.add_child(cs)`;
  }

  return `extends Node2D
# لودر خودکار نقشه گودوت ۴ برای: ${map.nameFa} (${map.id}) — ابعاد ${res.w}×${res.h}
# فایل PNG نقشه و JSON برخوردها را در res://assets/maps/ قرار دهید.

@export var map_texture: Texture2D # ${slug}_${resId}.png
@export var map_data_path := "res://assets/maps/${slug}_${resId}_data.json"

var spawn_point := Vector2.ZERO

func _ready() -> void:
\tvar sprite := Sprite2D.new()
\tsprite.centered = false
\tsprite.texture = map_texture
\tsprite.z_index = -10
\tadd_child(sprite)
\t_build_collisions()

func _build_collisions() -> void:
\tif not FileAccess.file_exists(map_data_path):
\t\tpush_warning("Map JSON not found: " + map_data_path)
\t\treturn
\tvar parsed = JSON.parse_string(FileAccess.get_file_as_string(map_data_path))
\tif typeof(parsed) != TYPE_DICTIONARY:
\t\treturn

\tvar sp: Dictionary = parsed.get("spawnCenter", {})
\tspawn_point = Vector2(float(sp.get("x", 0)), float(sp.get("y", 0)))

\tvar body := StaticBody2D.new()
\tbody.name = "MapObstacles"
\tadd_child(body)

\tvar col: Dictionary = parsed.get("collisions", {})
\tfor c in col.get("circles", []):
\t\tvar cs := CollisionShape2D.new()
\t\tvar shape := CircleShape2D.new()
\t\tshape.radius = max(1.0, float(c["r"]))
\t\tcs.shape = shape
\t\tcs.position = Vector2(float(c["x"]), float(c["y"]))
\t\tbody.add_child(cs)

\tfor b in col.get("boxes", []):
\t\tvar cs := CollisionShape2D.new()
\t\tvar shape := RectangleShape2D.new()
\t\tshape.size = Vector2(max(2.0, float(b["w"])), max(2.0, float(b["h"])))
\t\tcs.shape = shape
\t\tcs.position = Vector2(float(b["x"]), float(b["y"]))
\t\tcs.rotation = float(b.get("angle", 0.0))
\t\tbody.add_child(cs)`;
}

export async function downloadArenaMapPng(
  map: ArenaMapDefinition,
  resId: MapExportResolution = '9000x6000',
  onProgress?: (done: number, total: number, label: string) => void
) {
  const res = getMapResMeta(resId);
  if (res.isTiled) {
    await downloadArenaMapZipBundle(map, 'tiled_9000x6000', onProgress);
    return;
  }
  const canvas = await renderArenaMapExportCanvasAsync(map, resId, onProgress);
  const blob = await canvasToBlob(canvas);
  triggerBlobDownload(blob, `${safeSlug(map.id)}_${resId}.png`);
}

export function downloadArenaMapDataJson(
  map: ArenaMapDefinition,
  resId: MapExportResolution = '9000x6000'
) {
  const data = buildArenaMapDataJson(map, resId);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `${safeSlug(map.id)}_${resId}_data.json`);
}

export async function downloadArenaMapZipBundle(
  map: ArenaMapDefinition,
  resId: MapExportResolution = '9000x6000',
  onProgress?: (done: number, total: number, label: string) => void
) {
  const zip = new JSZip();
  const slug = safeSlug(map.id);
  const res = getMapResMeta(resId);
  const world = getMapWorldData(map);
  let usedTiled = !!res.isTiled;

  if (usedTiled) {
    await renderNativeTilesToZip(zip, world, onProgress);
  } else {
    try {
      const canvas = await renderArenaMapExportCanvasAsync(map, resId, onProgress);
      const blob = await canvasToBlob(canvas);
      // Verify the browser didn't silently produce an empty canvas for 9000x6000
      if (!blob || blob.size < 2048) {
        throw new Error('Oversized canvas encoding returned empty blob');
      }
      zip.file(`${slug}_${resId}.png`, blob);
    } catch {
      // Seamless lossless 1:1 fallback: export all 24 exact 1500x1500 tiles so quality stays 9000x6000!
      usedTiled = true;
      await renderNativeTilesToZip(zip, world, onProgress);
    }
  }

  onProgress?.(1, 1, 'در حال بسته‌بندی فایل ZIP...');
  zip.file(`${slug}_${resId}_data.json`, JSON.stringify(buildArenaMapDataJson(map, resId, usedTiled), null, 2));
  zip.file(`godot_${slug}.gd`, buildArenaMapGodotScript(map, resId, usedTiled));
  zip.file(
    'README.txt',
    [
      `Arena Map Pack: ${map.nameFa} (${map.id})`,
      `Stage: ${map.stage} — ${map.stageNameFa}`,
      `Climate: ${map.climateFa} | Layout: ${map.layoutFa}`,
      `Native World Size: ${world.w}x${world.h} px`,
      `Export Resolution: ${res.w}x${res.h} px (${usedTiled ? '24 lossless 1500x1500 tiles at 1:1 scale' : 'single PNG'})`,
      ``,
      `Files:`,
      usedTiled
        ? `- /tiles/tile_r00_c00.png .. tile_r03_c05.png (exact 1:1 ${world.w}x${world.h})`
        : `- ${slug}_${resId}.png (full overhead illustrated map)`,
      `- ${slug}_${resId}_data.json (exact spawn point, islands, bridges, water, circle & box obstacles)`,
      `- godot_${slug}.gd (Godot 4 auto-loader building map + StaticBody2D colliders)`,
    ].join('\n')
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `map_${slug}_${usedTiled ? 'tiled_9000x6000' : resId}.zip`);
}

export async function downloadStageMapsZipBundle(
  stageNumber: number,
  resId: MapExportResolution = '9000x6000',
  onProgress?: (done: number, total: number, label: string) => void
) {
  const maps = ARENA_MAPS_DATA.filter((m) => m.stage === stageNumber);
  const stageMeta = MAP_STAGES.find((s) => s.stage === stageNumber);
  const res = getMapResMeta(resId);
  const zip = new JSZip();

  for (let i = 0; i < maps.length; i++) {
    const map = maps[i];
    const slug = safeSlug(map.id);
    onProgress?.(i, maps.length, `${map.nameFa} (${res.w}×${res.h})`);
    await yieldFrame();

    const folder = zip.folder(slug);
    let usedTiled = !!res.isTiled;

    if (usedTiled && folder) {
      await renderNativeTilesToZip(folder, getMapWorldData(map));
    } else if (folder) {
      try {
        const canvas = await renderArenaMapExportCanvasAsync(map, resId);
        const blob = await canvasToBlob(canvas);
        if (!blob || blob.size < 2048) throw new Error('Empty blob');
        folder.file(`${slug}_${resId}.png`, blob);
      } catch {
        usedTiled = true;
        await renderNativeTilesToZip(folder, getMapWorldData(map));
      }
    }

    folder?.file(`${slug}_${resId}_data.json`, JSON.stringify(buildArenaMapDataJson(map, resId, usedTiled), null, 2));
    folder?.file(`godot_${slug}.gd`, buildArenaMapGodotScript(map, resId, usedTiled));
  }

  onProgress?.(maps.length, maps.length, 'در حال فشرده‌سازی ZIP...');
  zip.file(
    'stage_manifest.json',
    JSON.stringify(
      {
        stage: stageNumber,
        title: stageMeta?.labelFa ?? `Stage ${stageNumber}`,
        resolution: resId,
        actualSize: { w: res.w, h: res.h },
        mapCount: maps.length,
        maps: maps.map((m) => ({ id: m.id, name: m.nameFa, climate: m.climateFa, layout: m.layoutFa })),
      },
      null,
      2
    )
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `stage_${String(stageNumber).padStart(2, '0')}_${maps.length}maps_${resId}.zip`);
}

export function getStageMaps(stageNumber: number): ArenaMapDefinition[] {
  return ARENA_MAPS_DATA.filter((m) => m.stage === stageNumber);
}

export function getAllOwnerIds(): string[] {
  return CHARACTER_PRESETS.map((p) => p.id);
}

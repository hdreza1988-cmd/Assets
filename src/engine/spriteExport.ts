import JSZip from 'jszip';
import { getEquipmentForOwner } from '../data/equipment';
import {
  ANIMATIONS,
  ANIMATION_MAP,
  CHARACTER_PRESETS,
  ExportDirectionMode,
  getExportDirections,
} from '../data/presets';
import { getWeaponsForOwner } from '../data/weapons';
import { AnimationState, CellSize, CharacterConfig } from '../types/character';
import { renderEquipmentIconCanvas, renderWeaponIconCanvas } from './equipmentIcons';
import {
  DEFAULT_IMAGE_FORMAT,
  DEFAULT_IMAGE_QUALITY,
  ExportImageFormat,
  buildGodotSpriteFramesTres,
  buildResAssetsGuideTxt,
  canvasToEncodedBlob,
  getFormatExt,
} from './exportFormat';
import { drawCharacterFrame } from './renderer';

export type GodotControlMode = 'auto' | 'keyboard' | 'joystick' | 'touch_direct';

export interface SpriteExportOptions {
  dirMode?: ExportDirectionMode;
  hideShadow?: boolean;
  format?: ExportImageFormat;
  quality?: number;
  iconSize?: 128 | 256;
  includeLoadout?: boolean;
  defaultControlMode?: GodotControlMode;
}

export interface AtlasFrameEntry {
  filename: string;
  animation: AnimationState;
  direction: string;
  directionIndex: number;
  angleDeg: number;
  frameIndex: number;
  frame: { x: number; y: number; w: number; h: number };
  pivot: { x: number; y: number };
}

export interface SpriteSheetAtlas {
  meta: {
    app: string;
    characterName: string;
    camera: string;
    cellSize: number;
    directionMode: string;
    directionCount: number;
    angleStepDeg: number;
    directions: string[];
    shadowIncluded: boolean;
    godotRotationHint: string;
    animations: Record<
      string,
      {
        label: string;
        frameCount: number;
        fps: number;
        loop: boolean;
        rowStart?: number;
      }
    >;
    size: { w: number; h: number };
  };
  frames: AtlasFrameEntry[];
}

function resolveExportConfig(config: CharacterConfig, options?: SpriteExportOptions): CharacterConfig {
  if (options?.hideShadow) {
    return { ...config, showShadow: false };
  }
  return config;
}

export function getDirTag(mode: ExportDirectionMode): string {
  if (mode === 1) return '1dir_360';
  if (mode === 16) return '16dir';
  if (mode === 32) return '32dir';
  return '8dir';
}

function radToDegRounded(rad: number): number {
  return Math.round(((rad * 180) / Math.PI) * 100) / 100;
}

function resolveExportFormat(options?: SpriteExportOptions): {
  format: ExportImageFormat;
  quality: number;
  ext: 'webp' | 'png';
} {
  const format = options?.format ?? DEFAULT_IMAGE_FORMAT;
  const quality = options?.quality ?? DEFAULT_IMAGE_QUALITY;
  return { format, quality, ext: getFormatExt(format) };
}

function safeSlug(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]+/g, '_');
}

function yieldFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/** Builds a ready-to-drop Godot 4 SpriteFrames (.tres) resource for a character */
export function buildCharacterSpriteFramesTres(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions
): string {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const tag = getDirTag(mode);
  const { ext } = resolveExportFormat(options);
  const slug = safeSlug(config.id);

  return buildGodotSpriteFramesTres({
    animations: ANIMATIONS.map((a) => ({
      id: a.id,
      frameCount: a.frameCount,
      fps: a.defaultFps,
      loop: a.loop,
      resPath: `res://assets/characters/${slug}/sheets/${slug}_${a.id}_${tag}_${cellSize}px.${ext}`,
    })),
    dirs,
    cellSize,
    singleDir: mode === 1,
  });
}

/** Builds a unified JSON containing character metadata plus THAT hero's exclusive weapons & equipment */
export function buildCharacterLoadoutJson(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions
) {
  const mode = options?.dirMode ?? 8;
  const tag = getDirTag(mode);
  const { ext } = resolveExportFormat(options);
  const iconSize = options?.iconSize ?? 128;
  const slug = safeSlug(config.id);
  const weapons = getWeaponsForOwner(config.id);
  const equipment = getEquipmentForOwner(config.id);

  return {
    meta: {
      app: 'Top-Down Cartoon Studio — Character Godot Bundle',
      id: config.id,
      name: config.name,
      cellSize,
      directionMode: mode === 1 ? '360deg-rotatable-east' : `${mode}-dir`,
      imageFormat: ext,
      spriteFramesRes: `res://assets/characters/${slug}/sprite_frames.tres`,
      weaponCount: weapons.length,
      equipmentCount: equipment.length,
      iconSize,
    },
    character: {
      id: config.id,
      name: config.name,
      weaponStyle: config.weaponStyle,
      headStyle: config.headStyle,
      backStyle: config.backStyle,
      colors: {
        suit: config.suitColor,
        trim: config.trimColor,
        skin: config.skinColor,
        weaponBody: config.weaponBodyColor,
        weaponTrim: config.weaponTrimColor,
        energy: config.energyColor,
      },
      sheets: ANIMATIONS.map((a) => ({
        id: a.id,
        file: `sheets/${slug}_${a.id}_${tag}_${cellSize}px.${ext}`,
        frameCount: a.frameCount,
        fps: a.defaultFps,
        loop: a.loop,
      })),
    },
    weapons: weapons.map((w) => ({
      id: w.id,
      name: w.nameFa,
      shape: w.shape,
      mod: w.mod,
      shotStyle: w.shotStyle,
      shotLabel: w.shotLabelFa,
      colors: { body: w.bodyColor, trim: w.trimColor, energy: w.energyColor },
      icon: `weapons/${safeSlug(w.id)}.${ext}`,
      stats: w.stats,
    })),
    equipment: equipment.map((eq) => ({
      id: eq.id,
      slot: eq.slot,
      rarity: eq.rarity,
      name: eq.nameFa,
      styleLabel: eq.styleLabelFa,
      colors: { primary: eq.primaryColor, secondary: eq.secondaryColor, accent: eq.accentColor },
      icon: `equipment/${safeSlug(eq.id)}.${ext}`,
      stats: eq.stats,
    })),
  };
}

function getGodotControlModeEnumName(mode: GodotControlMode): string {
  if (mode === 'keyboard') return 'ControlMode.KEYBOARD';
  if (mode === 'joystick') return 'ControlMode.TOUCH_JOYSTICK';
  if (mode === 'touch_direct') return 'ControlMode.TOUCH_DIRECT';
  return 'ControlMode.AUTO';
}

function buildGodotMobileControlBlock(defaultControlMode: GodotControlMode): string {
  const enumDefault = getGodotControlModeEnumName(defaultControlMode);
  return `enum ControlMode { KEYBOARD, TOUCH_JOYSTICK, TOUCH_DIRECT, AUTO }

signal fired(aim_dir: Vector2)
signal reload_started(duration: float)
signal ammo_changed(current: int, max_val: int)

@export var control_mode: ControlMode = ${enumDefault}
@export var move_speed := 240.0
@export var max_ammo := 12
@export var fire_cooldown := 0.22
@export var reload_duration := 1.1
@export var auto_build_mobile_hud := true
@export var joystick_radius := 58.0

var ammo := 12
var is_reloading := false
var fire_held := false
var _shoot_cd := 0.0
var _reload_timer := 0.0
var _shoot_anim_timer := 0.0
var _joystick_vec := Vector2.ZERO
var _touch_target := Vector2.ZERO
var _has_touch_target := false
var _joy_touch_id := -1
var _move_touch_id := -1

var _hud_layer: CanvasLayer
var _joy_base: Panel
var _joy_knob: Panel
var _fire_btn: Button
var _reload_btn: Button

func _init_mobile_controls() -> void:
\tammo = max_ammo
\tif auto_build_mobile_hud:
\t\t_build_mobile_hud()
\t_sync_mobile_hud_visibility()

func set_control_mode(mode: ControlMode) -> void:
\tcontrol_mode = mode
\t_joystick_vec = Vector2.ZERO
\t_has_touch_target = false
\t_joy_touch_id = -1
\t_move_touch_id = -1
\t_sync_mobile_hud_visibility()

func set_joystick_vector(vec: Vector2) -> void:
\t_joystick_vec = vec.limit_length(1.0)

func press_fire() -> void:
\tfire_held = true
\t_try_fire()

func release_fire() -> void:
\tfire_held = false

func trigger_reload() -> void:
\tif is_reloading or ammo >= max_ammo:
\t\treturn
\tis_reloading = true
\t_reload_timer = reload_duration
\treload_started.emit(reload_duration)
\t_update_reload_label()

func _uses_joystick() -> bool:
\treturn control_mode == ControlMode.TOUCH_JOYSTICK or (control_mode == ControlMode.AUTO and DisplayServer.is_touchscreen_available())

func _uses_touch_direct() -> bool:
\treturn control_mode == ControlMode.TOUCH_DIRECT

func _sync_mobile_hud_visibility() -> void:
\tif _hud_layer == null:
\t\treturn
\tvar show_touch := _uses_joystick() or _uses_touch_direct()
\t_hud_layer.visible = show_touch
\tif _joy_base != null:
\t\t_joy_base.visible = _uses_joystick()

func _make_circle_style(bg: Color, border: Color, radius: int, bw := 3) -> StyleBoxFlat:
\tvar sb := StyleBoxFlat.new()
\tsb.bg_color = bg
\tsb.border_color = border
\tsb.set_corner_radius_all(radius)
\tsb.set_border_width_all(bw)
\treturn sb

func _build_mobile_hud() -> void:
\t_hud_layer = CanvasLayer.new()
\t_hud_layer.layer = 10
\tadd_child(_hud_layer)

\t# جوی‌استیک حرکت سمت چپ
\t_joy_base = Panel.new()
\t_joy_base.size = Vector2(joystick_radius * 2.0, joystick_radius * 2.0)
\t_joy_base.anchor_left = 0.0
\t_joy_base.anchor_top = 1.0
\t_joy_base.anchor_right = 0.0
\t_joy_base.anchor_bottom = 1.0
\t_joy_base.offset_left = 28.0
\t_joy_base.offset_top = -(joystick_radius * 2.0 + 28.0)
\t_joy_base.mouse_filter = Control.MOUSE_FILTER_STOP
\t_joy_base.add_theme_stylebox_override("panel", _make_circle_style(Color(0.09, 0.11, 0.15, 0.45), Color(1, 1, 1, 0.55), int(joystick_radius)))
\t_hud_layer.add_child(_joy_base)

\t_joy_knob = Panel.new()
\t_joy_knob.size = Vector2(52.0, 52.0)
\t_joy_knob.position = _joy_base.size * 0.5 - _joy_knob.size * 0.5
\t_joy_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
\t_joy_knob.add_theme_stylebox_override("panel", _make_circle_style(Color(0.91, 0.36, 0.16, 0.9), Color(1, 1, 1, 0.85), 26, 2))
\t_joy_base.add_child(_joy_knob)

\t# دکمه شلیک سمت راست
\t_fire_btn = Button.new()
\t_fire_btn.text = "شلیک"
\t_fire_btn.size = Vector2(96.0, 96.0)
\t_fire_btn.anchor_left = 1.0
\t_fire_btn.anchor_top = 1.0
\t_fire_btn.anchor_right = 1.0
\t_fire_btn.anchor_bottom = 1.0
\t_fire_btn.offset_left = -124.0
\t_fire_btn.offset_top = -124.0
\t_fire_btn.focus_mode = Control.FOCUS_NONE
\t_fire_btn.add_theme_stylebox_override("normal", _make_circle_style(Color(0.91, 0.36, 0.16, 0.88), Color(1, 1, 1, 0.85), 48))
\t_fire_btn.add_theme_stylebox_override("pressed", _make_circle_style(Color(0.76, 0.23, 0.10, 0.98), Color(1, 0.9, 0.7, 1.0), 48))
\t_fire_btn.button_down.connect(press_fire)
\t_fire_btn.button_up.connect(release_fire)
\t_hud_layer.add_child(_fire_btn)

\t# دکمه ریلود کنار دکمه شلیک
\t_reload_btn = Button.new()
\t_reload_btn.size = Vector2(74.0, 74.0)
\t_reload_btn.anchor_left = 1.0
\t_reload_btn.anchor_top = 1.0
\t_reload_btn.anchor_right = 1.0
\t_reload_btn.anchor_bottom = 1.0
\t_reload_btn.offset_left = -212.0
\t_reload_btn.offset_top = -102.0
\t_reload_btn.focus_mode = Control.FOCUS_NONE
\t_reload_btn.add_theme_stylebox_override("normal", _make_circle_style(Color(0.10, 0.12, 0.18, 0.82), Color(1, 1, 1, 0.65), 37))
\t_reload_btn.add_theme_stylebox_override("pressed", _make_circle_style(Color(0.20, 0.54, 0.44, 0.95), Color(1, 1, 1, 0.9), 37))
\t_reload_btn.pressed.connect(trigger_reload)
\t_hud_layer.add_child(_reload_btn)
\t_update_reload_label()

func _update_reload_label() -> void:
\tif _reload_btn == null:
\t\treturn
\tif is_reloading:
\t\t_reload_btn.text = "..."
\telse:
\t\t_reload_btn.text = "ریلود\\n%d/%d" % [ammo, max_ammo]

func _is_over_hud_control(screen_pos: Vector2) -> bool:
\tif _fire_btn != null and _fire_btn.visible and _fire_btn.get_global_rect().has_point(screen_pos):
\t\treturn true
\tif _reload_btn != null and _reload_btn.visible and _reload_btn.get_global_rect().has_point(screen_pos):
\t\treturn true
\tif _joy_base != null and _joy_base.visible and _joy_base.get_global_rect().has_point(screen_pos):
\t\treturn true
\treturn false

func _update_joy_knob(screen_pos: Vector2) -> void:
\tif _joy_base == null or _joy_knob == null:
\t\treturn
\tvar center := _joy_base.global_position + _joy_base.size * 0.5
\tvar offset := (screen_pos - center).limit_length(joystick_radius)
\t_joy_knob.position = _joy_base.size * 0.5 + offset - _joy_knob.size * 0.5
\tvar norm := offset / maxf(1.0, joystick_radius)
\t_joystick_vec = Vector2.ZERO if norm.length() < 0.14 else norm

func _reset_joy_knob() -> void:
\t_joystick_vec = Vector2.ZERO
\tif _joy_base != null and _joy_knob != null:
\t\t_joy_knob.position = _joy_base.size * 0.5 - _joy_knob.size * 0.5

func _input(event: InputEvent) -> void:
\tif event is InputEventScreenTouch:
\t\tvar te := event as InputEventScreenTouch
\t\tif _uses_joystick() and _joy_base != null:
\t\t\tif te.pressed and _joy_touch_id == -1 and _joy_base.get_global_rect().grow(18.0).has_point(te.position):
\t\t\t\t_joy_touch_id = te.index
\t\t\t\t_update_joy_knob(te.position)
\t\t\telif not te.pressed and te.index == _joy_touch_id:
\t\t\t\t_joy_touch_id = -1
\t\t\t\t_reset_joy_knob()
\t\telif _uses_touch_direct():
\t\t\tif te.pressed and _move_touch_id == -1 and not _is_over_hud_control(te.position):
\t\t\t\t_move_touch_id = te.index
\t\t\t\t_touch_target = get_canvas_transform().affine_inverse() * te.position
\t\t\t\t_has_touch_target = true
\t\t\telif not te.pressed and te.index == _move_touch_id:
\t\t\t\t_move_touch_id = -1
\telif event is InputEventScreenDrag:
\t\tvar de := event as InputEventScreenDrag
\t\tif de.index == _joy_touch_id:
\t\t\t_update_joy_knob(de.position)
\t\telif de.index == _move_touch_id and _uses_touch_direct():
\t\t\t_touch_target = get_canvas_transform().affine_inverse() * de.position
\t\t\t_has_touch_target = true
\telif event is InputEventMouseButton and _uses_touch_direct():
\t\tvar mb := event as InputEventMouseButton
\t\tif mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed and not _is_over_hud_control(mb.position):
\t\t\t_touch_target = get_canvas_transform().affine_inverse() * mb.position
\t\t\t_has_touch_target = true
\telif event is InputEventKey and event.pressed and not event.echo:
\t\tvar ke := event as InputEventKey
\t\tif ke.keycode == KEY_R:
\t\t\ttrigger_reload()
\t\telif ke.keycode == KEY_SPACE:
\t\t\t_try_fire()

func _get_move_input() -> Vector2:
\tif _uses_touch_direct():
\t\tif _has_touch_target:
\t\t\tvar to_target := _touch_target - global_position
\t\t\tif to_target.length() <= 14.0:
\t\t\t\t_has_touch_target = false
\t\t\t\treturn Vector2.ZERO
\t\t\treturn to_target.normalized()
\t\treturn Vector2.ZERO
\tif _uses_joystick():
\t\tvar kb := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
\t\treturn _joystick_vec if _joystick_vec.length() > 0.05 else kb
\treturn Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")

func _try_fire() -> void:
\tif is_reloading or _shoot_cd > 0.0:
\t\treturn
\tif ammo <= 0:
\t\ttrigger_reload()
\t\treturn
\tammo -= 1
\t_shoot_cd = fire_cooldown
\t_shoot_anim_timer = 0.18
\tammo_changed.emit(ammo, max_ammo)
\tfired.emit(facing)
\t_update_reload_label()

func _step_combat_timers(delta: float) -> void:
\tif _shoot_cd > 0.0:
\t\t_shoot_cd = maxf(0.0, _shoot_cd - delta)
\tif _shoot_anim_timer > 0.0:
\t\t_shoot_anim_timer = maxf(0.0, _shoot_anim_timer - delta)
\tif is_reloading:
\t\t_reload_timer -= delta
\t\tif _reload_timer <= 0.0:
\t\t\tis_reloading = false
\t\t\tammo = max_ammo
\t\t\tammo_changed.emit(ammo, max_ammo)
\t\t\t_update_reload_label()
\tif fire_held:
\t\t_try_fire()`;
}

/** Generates a complete Godot 4 GDScript with multi-mode mobile controls (Keyboard, Touch Joystick, Touch Direct, Fire & Reload) */
export function buildGodotControllerScript(
  config: CharacterConfig,
  cellSize: CellSize,
  mode: ExportDirectionMode,
  format: ExportImageFormat = DEFAULT_IMAGE_FORMAT,
  defaultControlMode: GodotControlMode = 'auto'
): string {
  const ext = getFormatExt(format);
  const slug = safeSlug(config.id);
  const dirs = getExportDirections(mode);
  const tag = getDirTag(mode);
  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * dirs.length;
  const masterExceedsLimit = totalRows * cellSize > 16384 || maxCols * cellSize > 16384;
  const rowOffsets = ANIMATIONS.map((a, idx) => `  "${a.id}": ${idx * dirs.length}, # ${a.frameCount} فریم @ ${a.defaultFps} FPS`).join('\n');
  const frameCounts = ANIMATIONS.map((a) => `  "${a.id}": ${a.frameCount},`).join('\n');
  const animFps = ANIMATIONS.map((a) => `  "${a.id}": ${a.defaultFps}.0,`).join('\n');
  const mobileBlock = buildGodotMobileControlBlock(defaultControlMode);

  if (mode === 1) {
    return `extends CharacterBody2D
# حالت ۱ جهت (چرخش ۳۶۰° واقعی) + کنترل چندحالته موبایل (کیبورد / جوی‌استیک لمسی / لمسی مستقیم / شلیک / ریلود)
# روی Sprite2D تنظیم کنید: hframes = ${maxCols}, vframes = ${totalRows}
# اندازه هر سلول: ${cellSize}x${cellSize} px | جهت پیش‌فرض فریم: شرق (0 رادیان)

@onready var sprite: Sprite2D = $Sprite2D

const MAX_COLS := ${maxCols}
const ROW_OFFSET := {
${rowOffsets}
}
const FRAME_COUNT := {
${frameCounts}
}
const ANIM_FPS := {
${animFps}
}

var current_anim := "idle"
var facing := Vector2.RIGHT
var anim_time := 0.0

${mobileBlock}

func _ready() -> void:
\t_init_mobile_controls()

func _physics_process(delta: float) -> void:
\t_step_combat_timers(delta)
\tvar input_dir := _get_move_input()
\tvelocity = input_dir * move_speed
\tmove_and_slide()

\tif input_dir != Vector2.ZERO:
\t\tfacing = input_dir.normalized()
\t\tsprite.rotation = facing.angle()

\tif is_reloading:
\t\tcurrent_anim = "reload"
\telif _shoot_anim_timer > 0.0:
\t\tcurrent_anim = "shoot"
\telif input_dir != Vector2.ZERO:
\t\tcurrent_anim = "walk"
\telse:
\t\tcurrent_anim = "idle"

\tanim_time += delta * ANIM_FPS[current_anim]
\tvar frame_i := int(anim_time) % FRAME_COUNT[current_anim]
\tsprite.frame = ROW_OFFSET[current_anim] * MAX_COLS + frame_i`;
  }

  const angleStep = Math.round((360 / dirs.length) * 100) / 100;

  if (masterExceedsLimit) {
    const texExports = ANIMATIONS.map(
      (a) => `@export var tex_${a.id}: Texture2D # sheets/${slug}_${a.id}_${tag}_${cellSize}px.${ext} (${a.frameCount}x${dirs.length})`
    ).join('\n');
    const sheetMap = ANIMATIONS.map((a) => `  "${a.id}": { "tex": tex_${a.id}, "cols": ${a.frameCount}, "fps": ${a.defaultFps}.0 },`).join('\n');

    return `extends CharacterBody2D
# حالت ${dirs.length} جهت پیشرفته (گام زاویه ${angleStep}°) + کنترل چندحالته موبایل (کیبورد / جوی‌استیک / لمسی مستقیم / شلیک / ریلود)
# پوشه را در res://assets/characters/${slug}/ قرار دهید.

@onready var sprite: Sprite2D = $Sprite2D

@export var loadout_path := "res://assets/characters/${slug}/loadout.json"
${texExports}

const DIR_COUNT := ${dirs.length}
const DIRS := [${dirs.map((d) => `"${d.code}"`).join(', ')}]

var anim_data := {}
var weapons: Array = []
var equipment: Array = []
var current_anim := "idle"
var facing := Vector2.DOWN
var anim_time := 0.0

${mobileBlock}

func _ready() -> void:
\tanim_data = {
${sheetMap}
\t}
\t_load_loadout()
\t_init_mobile_controls()

func _load_loadout() -> void:
\tif not FileAccess.file_exists(loadout_path):
\t\treturn
\tvar parsed = JSON.parse_string(FileAccess.get_file_as_string(loadout_path))
\tif typeof(parsed) == TYPE_DICTIONARY:
\t\tweapons = parsed.get("weapons", [])
\t\tequipment = parsed.get("equipment", [])

func angle_to_row(dir: Vector2) -> int:
\tvar step := TAU / float(DIR_COUNT)
\tvar idx := roundi((PI * 0.5 - dir.angle()) / step)
\treturn posmod(idx, DIR_COUNT)

func _physics_process(delta: float) -> void:
\t_step_combat_timers(delta)
\tvar input_dir := _get_move_input()
\tvelocity = input_dir * move_speed
\tmove_and_slide()

\tif input_dir != Vector2.ZERO:
\t\tfacing = input_dir.normalized()

\tif is_reloading:
\t\tcurrent_anim = "reload"
\telif _shoot_anim_timer > 0.0:
\t\tcurrent_anim = "shoot"
\telif input_dir != Vector2.ZERO:
\t\tcurrent_anim = "walk"
\telse:
\t\tcurrent_anim = "idle"

\tvar meta: Dictionary = anim_data[current_anim]
\tvar tex: Texture2D = meta["tex"]
\tif tex == null:
\t\treturn
\tif sprite.texture != tex:
\t\tsprite.texture = tex
\t\tsprite.hframes = meta["cols"]
\t\tsprite.vframes = DIR_COUNT

\tvar row := angle_to_row(facing)
\tanim_time += delta * float(meta["fps"])
\tvar frame_i := int(anim_time) % int(meta["cols"])
\tsprite.frame = row * int(meta["cols"]) + frame_i`;
  }

  return `extends CharacterBody2D
# حالت ${dirs.length} جهت پیشرفته (گام زاویه ${angleStep}°) + کنترل چندحالته موبایل (کیبورد / جوی‌استیک / لمسی مستقیم / شلیک / ریلود)
# پوشه را در res://assets/characters/${slug}/ قرار دهید.

@onready var sprite: Sprite2D = $Sprite2D

@export var loadout_path := "res://assets/characters/${slug}/loadout.json"

const DIR_COUNT := ${dirs.length}
const MAX_COLS := ${maxCols}
const DIRS := [${dirs.map((d) => `"${d.code}"`).join(', ')}]
const ROW_OFFSET := {
${rowOffsets}
}
const FRAME_COUNT := {
${frameCounts}
}
const ANIM_FPS := {
${animFps}
}

var weapons: Array = []
var equipment: Array = []
var current_anim := "idle"
var facing := Vector2.DOWN
var anim_time := 0.0

${mobileBlock}

func _ready() -> void:
\tif FileAccess.file_exists(loadout_path):
\t\tvar parsed = JSON.parse_string(FileAccess.get_file_as_string(loadout_path))
\t\tif typeof(parsed) == TYPE_DICTIONARY:
\t\t\tweapons = parsed.get("weapons", [])
\t\t\tequipment = parsed.get("equipment", [])
\t_init_mobile_controls()

func angle_to_row(dir: Vector2) -> int:
\tvar step := TAU / float(DIR_COUNT)
\tvar idx := roundi((PI * 0.5 - dir.angle()) / step)
\treturn posmod(idx, DIR_COUNT)

func _physics_process(delta: float) -> void:
\t_step_combat_timers(delta)
\tvar input_dir := _get_move_input()
\tvelocity = input_dir * move_speed
\tmove_and_slide()

\tif input_dir != Vector2.ZERO:
\t\tfacing = input_dir.normalized()

\tif is_reloading:
\t\tcurrent_anim = "reload"
\telif _shoot_anim_timer > 0.0:
\t\tcurrent_anim = "shoot"
\telif input_dir != Vector2.ZERO:
\t\tcurrent_anim = "walk"
\telse:
\t\tcurrent_anim = "idle"

\tvar row := angle_to_row(facing)
\tanim_time += delta * ANIM_FPS[current_anim]
\tvar frame_i := int(anim_time) % FRAME_COUNT[current_anim]
\tsprite.frame = (ROW_OFFSET[current_anim] + row) * MAX_COLS + frame_i`;
}

/** Renders a single frame to an offscreen canvas with transparent background */
export function renderSingleFrameCanvas(
  config: CharacterConfig,
  state: AnimationState,
  dirIndex: number,
  frameIndex: number,
  cellSize: CellSize,
  options?: SpriteExportOptions
): HTMLCanvasElement {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const dir = dirs[Math.max(0, Math.min(dirs.length - 1, dirIndex))];
  const drawCfg = resolveExportConfig(config, options);
  const canvas = document.createElement('canvas');
  canvas.width = cellSize;
  canvas.height = cellSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawCharacterFrame(
      ctx,
      cellSize / 2,
      cellSize / 2,
      cellSize,
      drawCfg,
      state,
      0,
      frameIndex,
      dir.angleRad
    );
  }
  return canvas;
}

/** Renders one animation sprite sheet: 1, 8, 16, or 32 rows x N frame columns */
export function renderAnimationSheetCanvas(
  config: CharacterConfig,
  state: AnimationState,
  cellSize: CellSize,
  options?: SpriteExportOptions
): HTMLCanvasElement {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const drawCfg = resolveExportConfig(config, options);
  const anim = ANIMATION_MAP[state];
  const cols = anim.frameCount;
  const rows = dirs.length;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellSize;
  canvas.height = rows * cellSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let r = 0; r < rows; r++) {
      const dir = dirs[r];
      for (let c = 0; c < cols; c++) {
        drawCharacterFrame(
          ctx,
          c * cellSize + cellSize / 2,
          r * cellSize + cellSize / 2,
          cellSize,
          drawCfg,
          state,
          0,
          c,
          dir.angleRad
        );
      }
    }
  }
  return canvas;
}

/** Lightweight atlas builder (no canvas rendering) for instant UI preview & JSON export */
export function buildMasterAtlas(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions
): SpriteSheetAtlas {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * dirs.length;

  const frames: AtlasFrameEntry[] = [];
  const animMeta: SpriteSheetAtlas['meta']['animations'] = {};
  let currentRow = 0;

  for (const anim of ANIMATIONS) {
    animMeta[anim.id] = {
      label: anim.labelFa,
      frameCount: anim.frameCount,
      fps: anim.defaultFps,
      loop: anim.loop,
      rowStart: currentRow,
    };

    for (let d = 0; d < dirs.length; d++) {
      const dir = dirs[d];
      for (let f = 0; f < anim.frameCount; f++) {
        frames.push({
          filename: `${config.id}_${anim.id}_${dir.code}_${String(f).padStart(2, '0')}.png`,
          animation: anim.id,
          direction: dir.code,
          directionIndex: d,
          angleDeg: radToDegRounded(dir.angleRad),
          frameIndex: f,
          frame: { x: f * cellSize, y: (currentRow + d) * cellSize, w: cellSize, h: cellSize },
          pivot: { x: 0.5, y: 0.5 },
        });
      }
    }
    currentRow += dirs.length;
  }

  return {
    meta: {
      app: 'Top-Down Cartoon Character Studio',
      characterName: config.name,
      camera: 'top-down-90deg',
      cellSize,
      directionMode: mode === 1 ? '360deg-rotatable-east' : `${mode}-dir-fixed`,
      directionCount: dirs.length,
      angleStepDeg: mode === 1 ? 0 : Math.round((360 / dirs.length) * 100) / 100,
      directions: dirs.map((d) => d.code),
      shadowIncluded: !options?.hideShadow && config.showShadow,
      godotRotationHint:
        mode === 1
          ? 'Single row facing East (0 rad). Set sprite.rotation = move_dir.angle() for smooth 360-degree movement with zero gaps.'
          : `Use posmod(roundi((PI * 0.5 - dir.angle()) / (TAU / ${dirs.length})), ${dirs.length}) for gapless nearest-direction snapping.`,
      animations: animMeta,
      size: { w: maxCols * cellSize, h: totalRows * cellSize },
    },
    frames,
  };
}

/**
 * Renders the Master Combined Sprite Sheet:
 * (6 animations × dirCount rows stacked vertically) × maxFrames columns.
 */
export function renderMasterSheetCanvas(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions
): { canvas: HTMLCanvasElement; atlas: SpriteSheetAtlas } {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const drawCfg = resolveExportConfig(config, options);
  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * dirs.length;
  const canvas = document.createElement('canvas');
  canvas.width = maxCols * cellSize;
  canvas.height = totalRows * cellSize;
  const ctx = canvas.getContext('2d');

  let currentRow = 0;
  for (const anim of ANIMATIONS) {
    for (let d = 0; d < dirs.length; d++) {
      const dir = dirs[d];
      for (let f = 0; f < anim.frameCount; f++) {
        const x = f * cellSize;
        const y = (currentRow + d) * cellSize;
        if (ctx) {
          drawCharacterFrame(
            ctx,
            x + cellSize / 2,
            y + cellSize / 2,
            cellSize,
            drawCfg,
            anim.id,
            0,
            f,
            dir.angleRad
          );
        }
      }
    }
    currentRow += dirs.length;
  }

  return { canvas, atlas: buildMasterAtlas(config, cellSize, options) };
}

export function buildSingleAnimationAtlas(
  config: CharacterConfig,
  state: AnimationState,
  cellSize: CellSize,
  options?: SpriteExportOptions
): SpriteSheetAtlas {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const anim = ANIMATION_MAP[state];
  const frames: AtlasFrameEntry[] = [];
  for (let d = 0; d < dirs.length; d++) {
    const dir = dirs[d];
    for (let f = 0; f < anim.frameCount; f++) {
      frames.push({
        filename: `${config.id}_${anim.id}_${dir.code}_${String(f).padStart(2, '0')}.png`,
        animation: anim.id,
        direction: dir.code,
        directionIndex: d,
        angleDeg: radToDegRounded(dir.angleRad),
        frameIndex: f,
        frame: { x: f * cellSize, y: d * cellSize, w: cellSize, h: cellSize },
        pivot: { x: 0.5, y: 0.5 },
      });
    }
  }
  return {
    meta: {
      app: 'Top-Down Cartoon Character Studio',
      characterName: config.name,
      camera: 'top-down-90deg',
      cellSize,
      directionMode: mode === 1 ? '360deg-rotatable-east' : `${mode}-dir-fixed`,
      directionCount: dirs.length,
      angleStepDeg: mode === 1 ? 0 : Math.round((360 / dirs.length) * 100) / 100,
      directions: dirs.map((d) => d.code),
      shadowIncluded: !options?.hideShadow && config.showShadow,
      godotRotationHint:
        mode === 1
          ? 'Single row facing East (0 rad). Set sprite.rotation = move_dir.angle() for smooth 360-degree movement with zero gaps.'
          : `Use posmod(roundi((PI * 0.5 - dir.angle()) / (TAU / ${dirs.length})), ${dirs.length}) for gapless nearest-direction snapping.`,
      animations: {
        [anim.id]: {
          label: anim.labelFa,
          frameCount: anim.frameCount,
          fps: anim.defaultFps,
          loop: anim.loop,
          rowStart: 0,
        },
      },
      size: { w: anim.frameCount * cellSize, h: dirs.length * cellSize },
    },
    frames,
  };
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to export PNG'));
    }, 'image/png');
  });
}

export async function downloadSingleFramePng(
  config: CharacterConfig,
  state: AnimationState,
  dirIndex: number,
  frameIndex: number,
  cellSize: CellSize,
  options?: SpriteExportOptions
) {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const dir = dirs[Math.max(0, Math.min(dirs.length - 1, dirIndex))];
  const { format, quality } = resolveExportFormat(options);
  const canvas = renderSingleFrameCanvas(config, state, dirIndex, frameIndex, cellSize, options);
  const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
  triggerBlobDownload(blob, `${config.id}_${state}_${dir.code}_${String(frameIndex).padStart(2, '0')}.${ext}`);
}

export async function downloadAnimationSheetPng(
  config: CharacterConfig,
  state: AnimationState,
  cellSize: CellSize,
  options?: SpriteExportOptions
) {
  const mode = options?.dirMode ?? 8;
  const tag = getDirTag(mode);
  const { format, quality } = resolveExportFormat(options);
  const canvas = renderAnimationSheetCanvas(config, state, cellSize, options);
  const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
  triggerBlobDownload(blob, `${config.id}_${state}_${tag}_${cellSize}px.${ext}`);
}

export async function downloadMasterSheetPng(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions
) {
  const mode = options?.dirMode ?? 8;
  const tag = getDirTag(mode);
  const { format, quality } = resolveExportFormat(options);
  const { canvas } = renderMasterSheetCanvas(config, cellSize, options);
  const { blob, ext } = await canvasToEncodedBlob(canvas, format, quality);
  triggerBlobDownload(blob, `${config.id}_master_all_${tag}_${cellSize}px.${ext}`);
}

export function downloadJsonAtlas(atlas: SpriteSheetAtlas, filename: string) {
  const blob = new Blob([JSON.stringify(atlas, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, filename);
}

export function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, filename);
}

/** Populates one character's complete Godot 4 folder (sprites + exclusive weapons + exclusive equipment + .tres + .gd) */
async function populateCharacterFolder(
  folder: JSZip,
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions,
  onStep?: (label: string) => void
) {
  const mode = options?.dirMode ?? 8;
  const dirs = getExportDirections(mode);
  const tag = getDirTag(mode);
  const slug = safeSlug(config.id);
  const { format, quality, ext } = resolveExportFormat(options);
  const includeLoadout = options?.includeLoadout !== false;
  const iconSize = options?.iconSize ?? 128;

  const sheetsFolder = folder.folder('sheets');
  const maxCols = Math.max(...ANIMATIONS.map((a) => a.frameCount));
  const totalRows = ANIMATIONS.length * dirs.length;
  const masterHeightPx = totalRows * cellSize;
  const masterWidthPx = maxCols * cellSize;
  const masterAtlas = buildMasterAtlas(config, cellSize, options);

  folder.file(`${slug}_${tag}_atlas.json`, JSON.stringify(masterAtlas, null, 2));
  folder.file(
    `godot_player_${tag}.gd`,
    buildGodotControllerScript(config, cellSize, mode, format, options?.defaultControlMode ?? 'auto')
  );
  folder.file('sprite_frames.tres', buildCharacterSpriteFramesTres(config, cellSize, { ...options, format, quality }));

  const includeMasterPng = masterHeightPx <= 16384 && masterWidthPx <= 16384;
  if (includeMasterPng) {
    onStep?.(`${config.name}: شیت جامع`);
    await yieldFrame();
    const { canvas: masterCanvas } = renderMasterSheetCanvas(config, cellSize, options);
    const encodedMaster = await canvasToEncodedBlob(masterCanvas, format, quality);
    folder.file(`${slug}_master_all_${tag}_${cellSize}px.${encodedMaster.ext}`, encodedMaster.blob);
  }

  for (const anim of ANIMATIONS) {
    onStep?.(`${config.name}: ${anim.labelFa}`);
    await yieldFrame();
    const animCanvas = renderAnimationSheetCanvas(config, anim.id, cellSize, options);
    const encodedAnim = await canvasToEncodedBlob(animCanvas, format, quality);
    const animAtlas = buildSingleAnimationAtlas(config, anim.id, cellSize, options);
    sheetsFolder?.file(`${slug}_${anim.id}_${tag}_${cellSize}px.${encodedAnim.ext}`, encodedAnim.blob);
    sheetsFolder?.file(`${slug}_${anim.id}_${tag}_atlas.json`, JSON.stringify(animAtlas, null, 2));
  }

  const weapons = includeLoadout ? getWeaponsForOwner(config.id) : [];
  const equipment = includeLoadout ? getEquipmentForOwner(config.id) : [];

  if (includeLoadout) {
    const wFolder = folder.folder('weapons');
    const eFolder = folder.folder('equipment');
    for (const w of weapons) {
      const wc = renderWeaponIconCanvas(w, iconSize);
      const enc = await canvasToEncodedBlob(wc, format, quality);
      wFolder?.file(`${safeSlug(w.id)}.${enc.ext}`, enc.blob);
    }
    for (const eq of equipment) {
      const ec = renderEquipmentIconCanvas(eq, iconSize);
      const enc = await canvasToEncodedBlob(ec, format, quality);
      eFolder?.file(`${safeSlug(eq.id)}.${enc.ext}`, enc.blob);
    }
    folder.file('loadout.json', JSON.stringify(buildCharacterLoadoutJson(config, cellSize, options), null, 2));
  }

  const angleStep = mode === 1 ? 0 : Math.round((360 / dirs.length) * 100) / 100;
  const readme = [
    `Godot 4 Character Bundle (${mode === 1 ? '360° Rotatable - 1 Row East' : `${mode} Directions (${angleStep}° step)`})`,
    `Character: ${config.name} (${config.id})`,
    `Format: ${ext.toUpperCase()}${format === 'webp' ? ` (${Math.round(quality * 100)}%)` : format === 'webp_lossless' ? ' (Lossless)' : ''}`,
    `Cell Size: ${cellSize}x${cellSize} px`,
    `Exclusive Weapons: ${weapons.length} | Exclusive Equipment: ${equipment.length}`,
    `Target Folder in Godot: res://assets/characters/${slug}/`,
    ``,
    `Files:`,
    `- sprite_frames.tres (drag directly onto AnimatedSprite2D -> Sprite Frames)`,
    `- godot_player_${tag}.gd (gapless controller + auto loadout.json reader)`,
    `- sheets/*.${ext} (6 animations)`,
    includeLoadout ? `- weapons/*.${ext} & equipment/*.${ext} + loadout.json` : '',
    includeMasterPng ? `- ${slug}_master_all_${tag}_${cellSize}px.${ext}` : `- (Master skipped: exceeds 16384px limit; /sheets/ used automatically)`,
    ``,
    buildResAssetsGuideTxt(),
  ]
    .filter(Boolean)
    .join('\n');
  folder.file('README_GODOT.txt', readme);
}

export async function downloadCompleteZipBundle(
  config: CharacterConfig,
  cellSize: CellSize,
  options?: SpriteExportOptions,
  onProgress?: (done: number, total: number, label: string) => void
) {
  const mode = options?.dirMode ?? 8;
  const tag = getDirTag(mode);
  const { ext } = resolveExportFormat(options);
  const zip = new JSZip();
  let step = 0;
  const estTotal = ANIMATIONS.length + 2;

  await populateCharacterFolder(zip, config, cellSize, options, (label) => {
    step++;
    onProgress?.(Math.min(step, estTotal), estTotal, label);
  });

  onProgress?.(estTotal, estTotal, 'در حال بسته‌بندی ZIP…');
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const suffix = options?.includeLoadout !== false ? 'full_bundle' : 'pack';
  triggerBlobDownload(zipBlob, `${safeSlug(config.id)}_godot_${tag}_${suffix}_${cellSize}px_${ext}.zip`);
}

export async function downloadAllCharactersGodotZip(
  cellSize: CellSize,
  options?: SpriteExportOptions,
  onProgress?: (done: number, total: number, label: string) => void
) {
  const mode = options?.dirMode ?? 8;
  const tag = getDirTag(mode);
  const { ext } = resolveExportFormat(options);
  const zip = new JSZip();
  const root = zip.folder('characters');

  for (let i = 0; i < CHARACTER_PRESETS.length; i++) {
    const preset = CHARACTER_PRESETS[i];
    const heroFolder = root?.folder(safeSlug(preset.id));
    if (!heroFolder) continue;
    onProgress?.(i, CHARACTER_PRESETS.length, `کاراکتر ${preset.name} (${i + 1}/${CHARACTER_PRESETS.length})`);
    await yieldFrame();
    await populateCharacterFolder(heroFolder, preset.config, cellSize, {
      ...options,
      includeLoadout: true,
    });
  }

  zip.file('README_RES_ASSETS.txt', buildResAssetsGuideTxt());
  onProgress?.(CHARACTER_PRESETS.length, CHARACTER_PRESETS.length, 'در حال فشرده‌سازی ZIP…');
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `all_8_characters_godot_${tag}_${cellSize}px_${ext}.zip`);
}

import { DirectionInfo } from '../types/character';

export type ExportImageFormat = 'webp' | 'webp_lossless' | 'png';

export const DEFAULT_IMAGE_FORMAT: ExportImageFormat = 'webp';
export const DEFAULT_IMAGE_QUALITY = 0.92;

export function getFormatExt(format: ExportImageFormat = DEFAULT_IMAGE_FORMAT): 'webp' | 'png' {
  return format === 'png' ? 'png' : 'webp';
}

export function getFormatLabelFa(
  format: ExportImageFormat = DEFAULT_IMAGE_FORMAT,
  quality: number = DEFAULT_IMAGE_QUALITY
): string {
  if (format === 'png') return 'PNG اصلی (بدون افت)';
  if (format === 'webp_lossless') return 'WebP بدون افت';
  return `WebP باکیفیت (${Math.round(quality * 100)}%)`;
}

function encodeRaw(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mime, quality);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Encodes a canvas into WebP (high quality or max quality) or PNG.
 * Falls back safely to PNG if the browser does not support WebP encoding or returns an empty blob.
 */
export async function canvasToEncodedBlob(
  canvas: HTMLCanvasElement,
  format: ExportImageFormat = DEFAULT_IMAGE_FORMAT,
  quality: number = DEFAULT_IMAGE_QUALITY
): Promise<{ blob: Blob; ext: 'webp' | 'png' }> {
  if (format === 'webp' || format === 'webp_lossless') {
    const q = format === 'webp_lossless' ? 1.0 : Math.min(1, Math.max(0.5, quality));
    const webp = await encodeRaw(canvas, 'image/webp', q);
    if (webp && webp.size > 0 && webp.type === 'image/webp') {
      return { blob: webp, ext: 'webp' };
    }
  }
  const png = await encodeRaw(canvas, 'image/png');
  if (png && png.size > 0) {
    return { blob: png, ext: 'png' };
  }
  throw new Error('Failed to encode canvas image');
}

export interface SpriteFramesAnimInput {
  id: string;
  frameCount: number;
  fps: number;
  loop: boolean;
  /** Relative path from Godot project root, e.g. res://assets/characters/hero/sheets/hero_walk_16dir_128px.webp */
  resPath: string;
}

/**
 * Builds a valid Godot 4 SpriteFrames (.tres) resource referencing per-animation sprite sheets
 * via AtlasTexture sub-resources so users can drop it straight onto an AnimatedSprite2D node.
 */
export function buildGodotSpriteFramesTres(params: {
  animations: SpriteFramesAnimInput[];
  dirs: DirectionInfo[];
  cellSize: number;
  singleDir?: boolean;
}): string {
  const { animations, dirs, cellSize, singleDir = false } = params;
  const extResources: string[] = [];
  const subResources: string[] = [];
  const animBlocks: string[] = [];

  let subIdx = 1;
  animations.forEach((anim, aIdx) => {
    const extId = `${aIdx + 1}_${anim.id}`;
    extResources.push(`[ext_resource type="Texture2D" path="${anim.resPath}" id="${extId}"]`);

    dirs.forEach((dir, dIdx) => {
      const animName = singleDir ? anim.id : `${anim.id}_${dir.code}`;
      const frameEntries: string[] = [];

      for (let f = 0; f < anim.frameCount; f++) {
        const subId = `AtlasTexture_${subIdx++}`;
        const x = f * cellSize;
        const y = dIdx * cellSize;
        subResources.push(
          [
            `[sub_resource type="AtlasTexture" id="${subId}"]`,
            `atlas = ExtResource("${extId}")`,
            `region = Rect2(${x}, ${y}, ${cellSize}, ${cellSize})`,
          ].join('\n')
        );
        frameEntries.push(`{\n"duration": 1.0,\n"texture": SubResource("${subId}")\n}`);
      }

      animBlocks.push(
        [
          `{`,
          `"frames": [${frameEntries.join(', ')}],`,
          `"loop": ${anim.loop ? 'true' : 'false'},`,
          `"name": &"${animName}",`,
          `"speed": ${anim.fps.toFixed(1)}`,
          `}`,
        ].join('\n')
      );
    });
  });

  const loadSteps = 1 + extResources.length + subResources.length;

  return [
    `[gd_resource type="SpriteFrames" load_steps=${loadSteps} format=3]`,
    '',
    ...extResources,
    '',
    ...subResources,
    '',
    '[resource]',
    `animations = [${animBlocks.join(', ')}]`,
    '',
  ].join('\n');
}

/**
 * Lightweight Godot 4 canvas_item water shimmer shader (.gdshader) for keeping
 * rivers and lakes visually alive with zero extra texture weight.
 */
export function buildGodotWaterShader(): string {
  return `shader_type canvas_item;
// شیدر سبک موج و درخشش سطح آب برای Godot 4 موبایل (سازگار با Compatibility Renderer)

uniform float speed : hint_range(0.1, 4.0) = 1.15;
uniform float amplitude : hint_range(0.0, 0.02) = 0.004;
uniform float frequency : hint_range(2.0, 40.0) = 18.0;
uniform float shimmer_strength : hint_range(0.0, 0.35) = 0.12;
uniform vec4 tint : source_color = vec4(0.88, 0.96, 1.0, 1.0);

void fragment() {
\tvec2 uv = UV;
\tfloat wave_x = sin(uv.y * frequency + TIME * speed * 1.4) * amplitude;
\tfloat wave_y = cos(uv.x * frequency * 0.8 - TIME * speed) * amplitude * 0.7;
\tvec4 tex = texture(TEXTURE, uv + vec2(wave_x, wave_y));
\tfloat shimmer = smoothstep(0.65, 1.0, sin((uv.x + uv.y) * frequency * 0.9 + TIME * speed * 2.0) * 0.5 + 0.5);
\ttex.rgb = mix(tex.rgb, tex.rgb * tint.rgb + vec3(0.22, 0.32, 0.38), shimmer * shimmer_strength);
\tCOLOR = tex;
}
`;
}

export function buildResAssetsGuideTxt(): string {
  return `Godot 4 Mobile Recommended Structure (res://assets/)
====================================================

res://assets/
  characters/<hero_id>/
    sheets/            -> Per-animation sprite sheets (.webp or .png)
    weapons/           -> Exclusive weapons of THIS hero
    equipment/         -> Exclusive equipment icons (with rarity crests)
    atlas.json         -> Frame coordinates & direction angles
    loadout.json       -> Hero stats + exclusive weapons + equipment stats
    sprite_frames.tres -> Ready-to-drop Godot 4 SpriteFrames resource
    godot_player_*.gd  -> Gapless 360° / 16-dir / 32-dir controller script
  inventory/           -> Unified all-character inventory DB & atlas
  enemies/<enemy_id>/  -> Sheets + stats.json + sprite_frames.tres + .gd
  bosses/<boss_id>/    -> Sheets + stats.json + sprite_frames.tres + .gd
  maps/<map_id>/
    tiles/             -> Native 1:1 9000x6000 seamless tiles (WebP/PNG)
    *_data.json        -> Spawn, islands, bridges, water & colliders
    godot_<map_id>.gd  -> Camera-distance streaming loader + StaticBody2D
    water_animated.gdshader -> Lightweight ripple shader for Compatibility mode

Godot 4 Mobile Tips:
1. Set Project Settings -> Rendering -> Renderer -> "Compatibility" for widest Android/iOS support.
2. In Import tab for sprite sheets, keep Filter = Linear (or Nearest for crisp pixel style) and Mipmaps = Off.
3. For tiled maps, attach godot_<map_id>.gd to a Node2D and assign your Camera2D so far tiles auto-hide/unload.
`;
}

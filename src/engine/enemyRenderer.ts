import { DIRECTIONS } from '../data/presets';
import { DragonBossDefinition } from '../types/dragon';
import { EnemyDefinition } from '../types/enemy';
import { drawDragonBossFrame } from './dragonRenderer';
import { drawAlienSwarm } from './enemies/alienSwarm';
import { drawAncientMystic } from './enemies/ancientMystics';
import { drawCyberMech } from './enemies/cyberMechs';
import { drawPlagueMutant } from './enemies/plagueMutants';
import { drawShadowSyndicate } from './enemies/shadowSyndicate';
import {
  drawDizzyStars,
  drawGlowBloom,
  drawGroundSigil,
  drawHitBurst,
  drawSparkle,
  drawStarPath,
  ENEMY_OUTLINE_WIDTH,
  EnemyDrawCtx,
  EnemyEyeMood,
  getLocalLight,
  HERO_OUTLINE,
  liftCartoonTone,
  makeTintedOutline,
  shadeColor,
} from './enemies/shared';

export { shadeColor };

const HOVER_SHAPES = new Set([
  'drone_tri',
  'nanobot_swarm',
  'tesla_core',
  'hive_drone',
  'plasma_wasp',
  'frost_elemental',
  'spectral_phantom',
  'stone_gargoyle',
  'omega_void',
  'astral_zealot',
]);

function defaultMoodForEnemy(enemy: EnemyDefinition): EnemyEyeMood {
  if (enemy.archetype === 'boss') return 'angry';
  if (enemy.archetype === 'bomber') return 'crazy';
  if (enemy.archetype === 'fast' || enemy.archetype === 'stealth') return 'focused';
  if (enemy.archetype === 'swarmer') return 'happy';
  return 'angry';
}

function sigilStyleForCategory(category: EnemyDefinition['category']): 'arcane' | 'tech' | 'cosmic' | 'bio' {
  if (category === 'cyber_mech') return 'tech';
  if (category === 'alien_swarm' || category === 'plague_mutant') return 'bio';
  if (category === 'shadow_syndicate') return 'cosmic';
  return 'arcane';
}

/** Delicate swirling category-themed fantasy ambient motes around each enemy */
function drawAmbientFantasyMotes(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyDefinition,
  rad: number,
  t: number
) {
  const isBoss = enemy.archetype === 'boss';
  const isElite = enemy.archetype === 'elite';
  const count = isBoss ? 6 : isElite ? 4 : 3;
  const baseR = rad * (isBoss ? 1.52 : 1.28);

  for (let i = 0; i < count; i++) {
    const a = t * (0.85 + (i % 2) * 0.4) + (i * Math.PI * 2) / count;
    const wobble = Math.sin(t * 2.3 + i * 1.7) * rad * 0.16;
    const mx = Math.cos(a) * (baseR + wobble);
    const my = Math.sin(a) * (baseR + wobble) * 0.92;
    const pulse = 0.55 + Math.sin(t * 4.8 + i * 2.1) * 0.45;
    const r = (isBoss ? 4.6 : isElite ? 3.5 : 2.5) * (0.72 + pulse * 0.42);
    const col = i % 2 === 0 ? '#FFFFFF' : enemy.energyColor;

    if (enemy.category === 'alien_swarm' || enemy.category === 'plague_mutant') {
      // Soft glowing fairy pollen / bioluminescent dew orb
      drawGlowBloom(ctx, mx, my, r * 2.4, enemy.energyColor, 0.34 * pulse);
      ctx.save();
      ctx.globalAlpha = 0.5 + pulse * 0.42;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(mx, my, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (enemy.category === 'cyber_mech') {
      // Crisp floating diamond spark
      drawSparkle(ctx, mx, my, r * 1.05, i % 2 === 0 ? '#FEF08A' : enemy.energyColor, Math.PI / 4 + a * 0.5, 0.42 + pulse * 0.48);
    } else {
      // Radiant arcane/astral four-point star sparkle
      drawSparkle(ctx, mx, my, r * 1.12, col, a * 1.4, 0.38 + pulse * 0.55);
    }
  }
}

/**
 * Procedural 90° Top-Down Cartoon Fantasy/Sci-Fi Enemy Renderer.
 * Strictly uses 0.5px delicate tinted ink outlines matching the main heroes,
 * with warm cel shading, fantasy sigils, sparkles, and expressive jewel eyes.
 */
export function drawEnemyFrame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  enemy: EnemyDefinition,
  dirIndex = 2,
  frame = 0,
  overrideAngleRad?: number,
  state: 'idle' | 'walk' | 'attack' | 'hit' | 'death' = 'idle',
  attackProgress = 0
) {
  if ('dragonSpec' in enemy && (enemy as DragonBossDefinition).dragonSpec) {
    drawDragonBossFrame(
      ctx,
      cx,
      cy,
      enemy as DragonBossDefinition,
      dirIndex,
      frame,
      overrideAngleRad,
      state,
      attackProgress
    );
    return;
  }

  const dir = DIRECTIONS[dirIndex % 8];
  const angleRad = overrideAngleRad ?? dir.angleRad;
  const { lx, ly } = getLocalLight(angleRad);
  const rad = enemy.size;
  const t = frame * 0.14;
  const isDead = state === 'death';
  const isHit = state === 'hit';
  const isAttack = state === 'attack' || attackProgress > 0.05;
  const isWalk = state === 'walk';

  const isHover = HOVER_SHAPES.has(enemy.shapeModel);
  const hoverY = isDead ? 0 : isHover ? Math.sin(t * 2.8) * 3.0 : 0;
  const walkBob = isWalk && !isHover ? Math.abs(Math.sin(t * 5.2)) * 2.0 : 0;

  let scaleX = 1.0;
  let scaleY = 1.0;
  if (isHit) {
    scaleX = 0.88;
    scaleY = 1.14;
  } else if (isAttack) {
    const p = attackProgress > 0 ? attackProgress : 0.6;
    scaleX = 1.0 + p * 0.12;
    scaleY = 1.0 - p * 0.07;
  } else if (!isDead) {
    const breathe = Math.sin(t * 2.3) * 0.032;
    scaleX = 1.0 + breathe;
    scaleY = 1.0 - breathe * 0.65;
  }

  ctx.save();
  ctx.translate(cx, cy + hoverY - walkBob);

  // 1. SOFT PLUM-NAVY DUAL-LAYER CONTACT SHADOW
  ctx.save();
  const shadowOffY = isHover ? 7.5 - hoverY * 0.5 : 4.2 + walkBob * 0.5;
  const shadowSpread = isHover ? 0.92 : 1.02;
  const shadowAlpha = isDead ? 0.16 : isHover ? 0.2 : 0.3;

  ctx.translate(2.5, shadowOffY);
  ctx.fillStyle = `rgba(30, 22, 54, ${shadowAlpha * 0.55})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rad * shadowSpread * 1.12, rad * shadowSpread * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(24, 18, 46, ${shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rad * shadowSpread * 0.86, rad * shadowSpread * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 1B. FANTASY GROUND SIGIL FOR ELITES, BOSSES & MAGIC/COSMIC UNITS
  if (!isDead) {
    if (enemy.archetype === 'boss') {
      drawGlowBloom(ctx, 0, 0, rad * 1.65, enemy.energyColor, 0.28);
      drawGroundSigil(ctx, rad * 1.06, t, enemy.energyColor, sigilStyleForCategory(enemy.category), 0.68);
    } else if (enemy.archetype === 'elite' || enemy.shapeModel === 'astral_zealot' || enemy.shapeModel === 'tesla_core') {
      drawGroundSigil(ctx, rad * 0.92, t, enemy.energyColor, sigilStyleForCategory(enemy.category), 0.42);
    }
  }

  // 2. FACING ROTATION & BOUNCY SCALE
  ctx.save();
  ctx.rotate(angleRad);
  ctx.scale(scaleX, scaleY);

  if (isAttack) {
    const lunge = (attackProgress > 0 ? attackProgress : Math.max(0, Math.sin(t * 6))) * 4.2;
    ctx.translate(lunge, 0);
  } else if (isHit) {
    ctx.translate(-3.0, 0);
  }

  if (isDead) {
    ctx.globalAlpha = 0.68;
  }

  // Vibrant lifted cartoon hues & STRICT 0.5px hero-matching outline
  const liftedBody = liftCartoonTone(enemy.bodyColor, 0.34);
  const liftedAccent = liftCartoonTone(enemy.accentColor, 0.46);
  const ow = ENEMY_OUTLINE_WIDTH; // 0.5 exact hero ink thickness
  const outline = makeTintedOutline(liftedBody) || HERO_OUTLINE;

  const drawCtx: EnemyDrawCtx = {
    ctx,
    rad,
    t,
    lx,
    ly,
    ow,
    outline,
    body: liftedBody,
    accent: liftedAccent,
    eye: enemy.eyeColor,
    energy: enemy.energyColor,
    state,
    isAttack,
    isHit,
    isDead,
    isWalk,
    attackProgress,
    mood: defaultMoodForEnemy(enemy),
  };

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (isHit) {
    ctx.filter = 'brightness(1.55) contrast(1.08)';
  }

  // 3. DISPATCH TO ALL 50 BESPOKE CARTOON FANTASY MODELS
  switch (enemy.category) {
    case 'cyber_mech':
      drawCyberMech(ctx, enemy.shapeModel, drawCtx);
      break;
    case 'alien_swarm':
      drawAlienSwarm(ctx, enemy.shapeModel, drawCtx);
      break;
    case 'ancient_mystic':
      drawAncientMystic(ctx, enemy.shapeModel, drawCtx);
      break;
    case 'plague_mutant':
      drawPlagueMutant(ctx, enemy.shapeModel, drawCtx);
      break;
    case 'shadow_syndicate':
    default:
      drawShadowSyndicate(ctx, enemy.shapeModel, drawCtx);
      break;
  }

  ctx.filter = 'none';

  // 4. ATTACK MUZZLE STARBURST (delicate 0.5px rim)
  if (isAttack && !isDead) {
    const prog = attackProgress > 0 ? attackProgress : 0.65;
    const fx = rad * 1.18;
    const starR = rad * (0.34 + prog * 0.28);
    drawGlowBloom(ctx, fx, 0, starR * 2.3, enemy.energyColor, 0.78);
    ctx.save();
    ctx.translate(fx, 0);
    ctx.fillStyle = '#FFFDF0';
    ctx.strokeStyle = enemy.energyColor;
    ctx.lineWidth = ow * 1.6;
    drawStarPath(ctx, 0, 0, 6, starR, starR * 0.4, t * 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5. COMIC HIT STARBURST
  if (isHit && !isDead) {
    drawHitBurst(ctx, rad, outline);
  }

  ctx.restore(); // end rotation/scale

  // 6. TWINKLING FANTASY AMBIENT SPARKLES (world-upright)
  if (!isDead) {
    drawAmbientFantasyMotes(ctx, enemy, rad, t);
  } else {
    drawDizzyStars(ctx, rad, t, HERO_OUTLINE);
  }

  ctx.restore(); // end center translate
}

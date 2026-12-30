import { useEffect, useRef, useState } from 'react';
import { Crosshair, Heart, RotateCw, ShieldAlert, Skull, Volume2, VolumeX } from 'lucide-react';
import { ANIMATION_MAP, DIRECTIONS, angleToDirectionIndex } from '../data/presets';
import { drawCharacterFrame } from '../engine/renderer';
import { AnimationState, CharacterConfig, ShotStyle } from '../types/character';
import {
  playDeathSfx,
  playHitSfx,
  playReloadEndSfx,
  playReloadStartSfx,
  playShootSfx,
  playTargetBreakSfx,
} from '../utils/audio';

interface PlayableArenaProps {
  config: CharacterConfig;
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

const ARENA_W = 860;
const ARENA_H = 480;
const MAX_AMMO = 12;
const MAX_HP = 100;

export function PlayableArena({ config }: PlayableArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const [hud, setHud] = useState<{
    hp: number;
    ammo: number;
    state: AnimationState;
    dirCode: string;
    dirLabel: string;
    score: number;
    reloading: boolean;
  }>({
    hp: MAX_HP,
    ammo: MAX_AMMO,
    state: 'idle',
    dirCode: 'E',
    dirLabel: 'شرق',
    score: 0,
    reloading: false,
  });

  const simRef = useRef<{
    px: number;
    py: number;
    vx: number;
    vy: number;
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
    bullets: Bullet[];
    particles: Particle[];
    targets: Target[];
    hazards: Hazard[];
    hudTick: number;
  }>({
    px: ARENA_W / 2,
    py: ARENA_H / 2,
    vx: 0,
    vy: 0,
    aimX: ARENA_W / 2 + 120,
    aimY: ARENA_H / 2,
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
    bullets: [],
    particles: [],
    targets: [
      { id: 1, x: 150, y: 120, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
      { id: 2, x: ARENA_W - 150, y: 120, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
      { id: 3, x: 150, y: ARENA_H - 120, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
      { id: 4, x: ARENA_W - 150, y: ARENA_H - 120, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
      { id: 5, x: ARENA_W / 2, y: 80, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
      { id: 6, x: ARENA_W / 2, y: ARENA_H - 80, hp: 3, maxHp: 3, flash: 0, respawnTimer: 0 },
    ],
    hazards: [
      { x: 250, y: 240, vx: 0, vy: 76, r: 16 },
      { x: ARENA_W - 250, y: 240, vx: 0, vy: -76, r: 16 },
    ],
    hudTick: 0,
  });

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
    s.px = ARENA_W / 2;
    s.py = ARENA_H / 2;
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
    s.targets.forEach((t) => {
      t.hp = t.maxHp;
      t.respawnTimer = 0;
      t.flash = 0;
    });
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
    s.shootCooldown = shotStyle === 'triple_fan' ? 0.28 : shotStyle === 'piercing_beam' ? 0.26 : 0.2;
    s.state = 'shoot';
    s.frame = 2.8; // Crisp muzzle flash peak synced to 32-frame shoot track
    s.stateTimer = 0.34;
    s.shake = shotStyle === 'piercing_beam' || shotStyle === 'triple_fan' ? 3.5 : 2.3;

    const dirInfo = DIRECTIONS[s.dir];
    const angle = dirInfo.angleRad;
    const muzzleDist = 36;
    const bx = s.px + Math.cos(angle) * muzzleDist;
    const by = s.py + Math.sin(angle) * muzzleDist;
    const col = cfg.energyColor;

    const pushBullet = (ang: number, spd: number, ox = 0, oy = 0, waveSign = 0, life = 1.4) => {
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

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const s = simRef.current;
      const cfg = configRef.current;

      // Smooth Movement with gentle acceleration & deceleration
      let mx = 0;
      let my = 0;
      if (s.state !== 'death') {
        if (s.keys.has('w') || s.keys.has('arrowup')) my -= 1;
        if (s.keys.has('s') || s.keys.has('arrowdown')) my += 1;
        if (s.keys.has('a') || s.keys.has('arrowleft')) mx -= 1;
        if (s.keys.has('d') || s.keys.has('arrowright')) mx += 1;
      }
      const moving = mx !== 0 || my !== 0;
      const targetSpeed = s.reloading ? 150 : 215;
      const len = moving ? Math.hypot(mx, my) : 1;
      const targetVx = moving ? (mx / len) * targetSpeed : 0;
      const targetVy = moving ? (my / len) * targetSpeed : 0;
      const moveEase = 1 - Math.exp(-18 * dt);
      s.vx += (targetVx - s.vx) * moveEase;
      s.vy += (targetVy - s.vy) * moveEase;
      s.px = Math.max(44, Math.min(ARENA_W - 44, s.px + s.vx * dt));
      s.py = Math.max(44, Math.min(ARENA_H - 44, s.py + s.vy * dt));

      // 8-way aim toward mouse cursor with silky visual angle easing
      if (s.state !== 'death') {
        const aimAngle = Math.atan2(s.aimY - s.py, s.aimX - s.px);
        s.dir = angleToDirectionIndex(aimAngle);
        const targetVisualAngle = DIRECTIONS[s.dir].angleRad;
        const diff = Math.atan2(
          Math.sin(targetVisualAngle - s.visualAngle),
          Math.cos(targetVisualAngle - s.visualAngle)
        );
        s.visualAngle += diff * (1 - Math.exp(-24 * dt));
      }

      if (s.shootCooldown > 0) s.shootCooldown = Math.max(0, s.shootCooldown - dt);
      if (s.hitInvuln > 0) s.hitInvuln = Math.max(0, s.hitInvuln - dt);
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 28);

      if (s.mouseDown && s.state !== 'death') {
        fireShot();
      }

      // State transitions with momentum settle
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

      // Continuous 60fps sub-frame animation clock scaled smoothly by movement velocity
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

      // Update hazards
      for (const hz of s.hazards) {
        hz.y += hz.vy * dt;
        if (hz.y < 76 || hz.y > ARENA_H - 76) hz.vy *= -1;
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

      // Update bullets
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
        if (b.life <= 0 || b.x < 16 || b.x > ARENA_W - 16 || b.y < 16 || b.y > ARENA_H - 16) {
          return false;
        }
        const hitRadius = b.style === 'crescent_slash' || b.style === 'bubble_orb' ? 32 : 26;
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

      // Draw scene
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

          const sx = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 2 : 0;
          const sy = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 2 : 0;
          ctx.translate(sx, sy);

          // Top-down tactical courtyard tiles
          ctx.fillStyle = '#3B6F48';
          ctx.fillRect(0, 0, ARENA_W, ARENA_H);

          // Subtle tiled grass/stone bands
          ctx.fillStyle = 'rgba(255,255,255,0.035)';
          for (let gx = 0; gx < ARENA_W; gx += 64) {
            for (let gy = 0; gy < ARENA_H; gy += 64) {
              if ((gx / 64 + gy / 64) % 2 === 0) {
                ctx.fillRect(gx, gy, 64, 64);
              }
            }
          }

          // Arena stone perimeter border
          ctx.strokeStyle = '#253D2C';
          ctx.lineWidth = 18;
          ctx.strokeRect(9, 9, ARENA_W - 18, ARENA_H - 18);
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 2;
          ctx.strokeRect(20, 20, ARENA_W - 40, ARENA_H - 40);

          // 8-way aim line indicator
          if (s.state !== 'death') {
            const ang = DIRECTIONS[s.dir].angleRad;
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.28)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 6]);
            ctx.beginPath();
            ctx.moveTo(s.px + Math.cos(ang) * 38, s.py + Math.sin(ang) * 38);
            ctx.lineTo(s.px + Math.cos(ang) * 108, s.py + Math.sin(ang) * 108);
            ctx.stroke();
            ctx.restore();
          }

          // Training targets (top-down wooden/bull's-eye crates)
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
            floorGlow.addColorStop(0, `${cfg.energyColor}${Math.round(flashAlpha * 255).toString(16).padStart(2, '0')}`);
            floorGlow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = floorGlow;
            ctx.beginPath();
            ctx.arc(gx, gy, 44, 0, Math.PI * 2);
            ctx.fill();
          }

          // Character (with smooth 60fps sub-frame pose & interpolated angle)
          drawCharacterFrame(ctx, s.px, s.py, 96, cfg, s.state, s.dir, s.frame, s.visualAngle);

          // Reload radial progress arc around character
          if (s.reloading) {
            const reloadDur = ANIMATION_MAP.reload.frameCount / ANIMATION_MAP.reload.defaultFps;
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
              ctx.quadraticCurveTo(2, 0, -4 + Math.cos(-1.05) * 15, Math.sin(-1.05) * 15);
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

          // Subtle aim reticle at mouse position
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(s.aimX, s.aimY, 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(s.aimX - 13, s.aimY);
          ctx.lineTo(s.aimX - 5, s.aimY);
          ctx.moveTo(s.aimX + 5, s.aimY);
          ctx.lineTo(s.aimX + 13, s.aimY);
          ctx.moveTo(s.aimX, s.aimY - 13);
          ctx.lineTo(s.aimX, s.aimY - 5);
          ctx.moveTo(s.aimX, s.aimY + 5);
          ctx.lineTo(s.aimX, s.aimY + 13);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Throttled HUD sync
      s.hudTick += dt;
      if (s.hudTick >= 0.08) {
        s.hudTick = 0;
        const d = DIRECTIONS[s.dir];
        setHud({
          hp: s.hp,
          ammo: s.ammo,
          state: s.state,
          dirCode: d.code,
          dirLabel: d.labelFa,
          score: s.score,
          reloading: s.reloading,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updateMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.aimX = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    simRef.current.aimY = ((e.clientY - rect.top) / rect.height) * ARENA_H;
  };

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-4">
      {/* Unobtrusive Top HUD Strip */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div className="flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-[#D9534F]" />
            <span className="font-semibold text-[#5A6275]">سلامتی</span>
            <span className="font-mono tabular-nums font-bold text-[#181C26]">
              {hud.hp}/{MAX_HP}
            </span>
          </div>

          <span className="text-[#CBD2DD]" aria-hidden="true">·</span>

          <div className="flex items-center gap-1.5">
            <Crosshair className="w-4 h-4 text-[#E85D2A]" />
            <span className="font-semibold text-[#5A6275]">مهمات</span>
            <span className="font-mono tabular-nums font-bold text-[#181C26]">
              {hud.reloading ? 'ریلود…' : `${hud.ammo}/${MAX_AMMO}`}
            </span>
          </div>

          <span className="text-[#CBD2DD]" aria-hidden="true">·</span>

          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[#5A6275]">حالت</span>
            <span className="font-bold text-[#181C26]">
              {ANIMATION_MAP[hud.state].labelFa}
            </span>
            <span className="text-[#818A9D]">({hud.dirLabel} · {hud.dirCode})</span>
          </div>

          <span className="text-[#CBD2DD]" aria-hidden="true">·</span>

          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[#5A6275]">امتیاز</span>
            <span className="font-mono tabular-nums font-bold text-[#181C26]">
              {hud.score}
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
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'روشن کردن صدا' : 'قطع صدا'}
            className="p-1.5 rounded-md bg-[#F4F6F9] text-[#5A6275] hover:text-[#181C26] transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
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
          className="w-full h-auto rounded-lg cursor-crosshair block"
          style={{ aspectRatio: `${ARENA_W} / ${ARENA_H}` }}
        />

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

      {/* Plain control legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6275] px-1">
        <p>
          کنترل‌ها: حرکت در ۸ جهت با کلیدهای <strong className="font-mono text-[#181C26]">WASD</strong> یا جهت‌نماها · هدف‌گیری با ماوس · شلیک با کلیک چپ یا <strong className="font-mono text-[#181C26]">Space</strong> · ریلود با <strong className="font-mono text-[#181C26]">R</strong>
        </p>
        <button
          type="button"
          onClick={resetArena}
          className="font-semibold text-[#181C26] underline underline-offset-4 hover:text-[#E85D2A]"
        >
          بازنشانی زمین تست
        </button>
      </div>
    </div>
  );
}

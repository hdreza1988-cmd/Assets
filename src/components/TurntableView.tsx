import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Grid2x2,
  Layers,
  Pause,
  Play,
  RotateCw,
} from 'lucide-react';
import {
  ANIMATIONS,
  ANIMATION_MAP,
  COMPASS_GRID_LAYOUT,
  ExportDirectionMode,
  angleToDirectionIndexForMode,
  formatScreenAngleDeg,
  getExportDirections,
} from '../data/presets';
import { drawCharacterFrame } from '../engine/renderer';
import { downloadSingleFramePng } from '../engine/spriteExport';
import {
  AnimationState,
  CellSize,
  CharacterConfig,
  SurfaceBg,
} from '../types/character';

interface TurntableViewProps {
  config: CharacterConfig;
  cellSize: CellSize;
  activeAnim: AnimationState;
  onAnimChange: (anim: AnimationState) => void;
  activeDir: number;
  onDirChange: (dir: number) => void;
  dirMode: ExportDirectionMode;
  onDirModeChange: (mode: ExportDirectionMode) => void;
  surfaceBg: SurfaceBg;
  onSurfaceBgChange: (bg: SurfaceBg) => void;
}

const SURFACE_OPTIONS: { id: SurfaceBg; label: string; cls: string }[] = [
  { id: 'checker', label: 'شفاف', cls: 'checker-bg' },
  { id: 'grass', label: 'چمن', cls: 'grass-bg' },
  { id: 'stone', label: 'سنگ', cls: 'stone-bg' },
  { id: 'dark', label: 'تیره', cls: 'checker-bg-dark' },
  { id: 'light', label: 'روشن', cls: 'bg-white' },
];

const VIEW_DIR_MODES: { id: ExportDirectionMode; label: string; step: string }[] = [
  { id: 8, label: '۸ جهت', step: '۴۵°' },
  { id: 16, label: '۱۶ جهت', step: '۲۲.۵°' },
  { id: 32, label: '۳۲ جهت', step: '۱۱.۲۵°' },
];

export function TurntableView({
  config,
  cellSize,
  activeAnim,
  onAnimChange,
  activeDir,
  onDirChange,
  dirMode,
  onDirModeChange,
  surfaceBg,
  onSurfaceBgChange,
}: TurntableViewProps) {
  const animMeta = ANIMATION_MAP[activeAnim];
  const effectiveDirMode: ExportDirectionMode = dirMode === 1 ? 16 : dirMode;
  const dirs = useMemo(() => getExportDirections(effectiveDirMode), [effectiveDirMode]);
  const safeDir = Math.max(0, Math.min(dirs.length - 1, activeDir));
  const dirInfo = dirs[safeDir];
  const angleStepDeg = Math.round((360 / dirs.length) * 100) / 100;

  const [playing, setPlaying] = useState(true);
  const [autoSpin, setAutoSpin] = useState(false);
  const [fps, setFps] = useState(animMeta.defaultFps);
  const [frameIndex, setFrameIndex] = useState(0);
  const [showOnion, setShowOnion] = useState(false);
  const [showGrid, setShowGrid] = useState(true);

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const miniRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const stripRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const phaseRef = useRef<number>(0);
  const deathHoldRef = useRef<number>(0);
  const lastIntFrameRef = useRef<number>(0);
  const draggingHeroRef = useRef<boolean>(false);
  const autoSpinAngleRef = useRef<number>(dirInfo.angleRad);
  const lastSpinDirRef = useRef<number>(safeDir);

  useEffect(() => {
    autoSpinAngleRef.current = dirInfo.angleRad;
    lastSpinDirRef.current = safeDir;
  }, [safeDir, dirInfo.angleRad]);

  // Reset frame & fps when animation changes
  useEffect(() => {
    setFps(ANIMATION_MAP[activeAnim].defaultFps);
    setFrameIndex(0);
    phaseRef.current = 0;
    deathHoldRef.current = 0;
    lastIntFrameRef.current = 0;
    setPlaying(true);
  }, [activeAnim]);

  // Unified painter for hero + all direction mini canvases at any continuous phase
  const renderLiveCanvases = (phase: number, overrideDirIdx = safeDir) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const activeInfo = dirs[Math.max(0, Math.min(dirs.length - 1, overrideDirIdx))];

    const hero = heroCanvasRef.current;
    if (hero) {
      const ctx = hero.getContext('2d');
      if (ctx) {
        const size = 340;
        if (hero.width !== size * dpr || hero.height !== size * dpr) {
          hero.width = size * dpr;
          hero.height = size * dpr;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, size, size);

        if (showGrid) {
          const cx = size / 2;
          const cy = size / 2;
          const darkLine = surfaceBg === 'dark' || surfaceBg === 'grass' || surfaceBg === 'stone';
          ctx.strokeStyle = darkLine ? 'rgba(255,255,255,0.16)' : 'rgba(24,28,38,0.09)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(cx, 16);
          ctx.lineTo(cx, size - 16);
          ctx.moveTo(16, cy);
          ctx.lineTo(size - 16, cy);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = darkLine ? 'rgba(255,255,255,0.22)' : 'rgba(24,28,38,0.12)';
          ctx.beginPath();
          ctx.arc(cx, cy, 118, 0, Math.PI * 2);
          ctx.stroke();

          // Radial ticks for EVERY direction in the active mode (8, 16, or 32)
          for (let i = 0; i < dirs.length; i++) {
            const d = dirs[i];
            const isMajor = i % (dirs.length / 4) === 0;
            const isSelected = i === overrideDirIdx;
            const rInner = isSelected ? 100 : isMajor ? 109 : 112.5;
            const rOuter = isSelected ? 128 : isMajor ? 124 : 121.5;
            ctx.strokeStyle = isSelected
              ? '#E85D2A'
              : darkLine
                ? isMajor ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.22)'
                : isMajor ? 'rgba(24,28,38,0.34)' : 'rgba(24,28,38,0.16)';
            ctx.lineWidth = isSelected ? 2.6 : isMajor ? 1.5 : 1;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(d.angleRad) * rInner, cy + Math.sin(d.angleRad) * rInner);
            ctx.lineTo(cx + Math.cos(d.angleRad) * rOuter, cy + Math.sin(d.angleRad) * rOuter);
            ctx.stroke();
          }

          // Subtle degree labels for N, E, S, W
          ctx.font = 'bold 10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = darkLine ? 'rgba(255,255,255,0.58)' : 'rgba(24,28,38,0.48)';
          ctx.fillText('N', cx, cy - 140);
          ctx.fillText('S', cx, cy + 140);
          ctx.fillText('E', cx + 140, cy);
          ctx.fillText('W', cx - 140, cy);
        }

        if (showOnion) {
          const prevPhase = animMeta.loop
            ? (phase - 0.85 + animMeta.frameCount) % animMeta.frameCount
            : Math.max(0, phase - 0.85);
          ctx.save();
          ctx.globalAlpha = 0.24;
          drawCharacterFrame(
            ctx,
            size / 2,
            size / 2,
            252,
            config,
            activeAnim,
            0,
            prevPhase,
            activeInfo.angleRad
          );
          ctx.restore();
        }

        drawCharacterFrame(
          ctx,
          size / 2,
          size / 2,
          252,
          config,
          activeAnim,
          0,
          phase,
          activeInfo.angleRad
        );
      }
    }

    const sz = dirs.length === 32 ? 60 : dirs.length === 16 ? 76 : 92;
    const drawSz = dirs.length === 32 ? 52 : dirs.length === 16 ? 64 : 78;
    for (let d = 0; d < dirs.length; d++) {
      const canvas = miniRefs.current[d];
      if (!canvas) continue;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      if (canvas.width !== sz * dpr || canvas.height !== sz * dpr) {
        canvas.width = sz * dpr;
        canvas.height = sz * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, sz, sz);
      drawCharacterFrame(
        ctx,
        sz / 2,
        sz / 2,
        drawSz,
        config,
        activeAnim,
        0,
        phase,
        dirs[d].angleRad
      );
    }
  };

  // Static exact-frame render when paused and not auto-spinning
  useEffect(() => {
    if (playing || autoSpin) return;
    phaseRef.current = frameIndex;
    lastIntFrameRef.current = frameIndex;
    renderLiveCanvases(frameIndex, safeDir);
  }, [playing, autoSpin, frameIndex, config, activeAnim, safeDir, dirs, showOnion, showGrid, surfaceBg]);

  // 60fps continuous sub-frame playback + optional 360° auto-spin
  useEffect(() => {
    if (!playing && !autoSpin) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (playing) {
        if (animMeta.loop) {
          phaseRef.current = (phaseRef.current + dt * fps) % animMeta.frameCount;
        } else {
          const lastFrame = animMeta.frameCount - 1;
          if (phaseRef.current < lastFrame) {
            phaseRef.current = Math.min(lastFrame, phaseRef.current + dt * fps);
            deathHoldRef.current = 0;
          } else {
            deathHoldRef.current += dt;
            if (deathHoldRef.current >= 0.65) {
              phaseRef.current = 0;
              deathHoldRef.current = 0;
            }
          }
        }
      }

      let curDir = safeDir;
      if (autoSpin) {
        autoSpinAngleRef.current -= dt * 1.15; // counter-clockwise smooth 360° sweep
        curDir = angleToDirectionIndexForMode(autoSpinAngleRef.current, effectiveDirMode);
        if (curDir !== lastSpinDirRef.current) {
          lastSpinDirRef.current = curDir;
          onDirChange(curDir);
        }
      }

      renderLiveCanvases(phaseRef.current, curDir);

      if (playing) {
        const intFrame = Math.min(animMeta.frameCount - 1, Math.floor(phaseRef.current));
        if (intFrame !== lastIntFrameRef.current) {
          lastIntFrameRef.current = intFrame;
          setFrameIndex(intFrame);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    playing,
    autoSpin,
    fps,
    config,
    activeAnim,
    safeDir,
    dirs,
    effectiveDirMode,
    showOnion,
    showGrid,
    surfaceBg,
    animMeta.frameCount,
    animMeta.loop,
  ]);

  // Render frame filmstrip for current direction & animation
  useEffect(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sz = 76;
    for (let f = 0; f < animMeta.frameCount; f++) {
      const canvas = stripRefs.current[f];
      if (!canvas) continue;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      if (canvas.width !== sz * dpr || canvas.height !== sz * dpr) {
        canvas.width = sz * dpr;
        canvas.height = sz * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, sz, sz);
      drawCharacterFrame(ctx, sz / 2, sz / 2, 66, config, activeAnim, 0, f, dirInfo.angleRad);
    }
  }, [config, activeAnim, dirInfo.angleRad, animMeta.frameCount]);

  // Direct pointer scrubbing on the Hero canvas to aim smoothly across all 16/32 directions
  const updateDirFromPointer = (clientX: number, clientY: number) => {
    const el = heroCanvasRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    if (dx * dx + dy * dy < 36) return;
    const angle = Math.atan2(dy, dx);
    const nextIdx = angleToDirectionIndexForMode(angle, effectiveDirMode);
    if (autoSpin) setAutoSpin(false);
    if (nextIdx !== safeDir) onDirChange(nextIdx);
  };

  const bgClass = SURFACE_OPTIONS.find((s) => s.id === surfaceBg)?.cls ?? 'checker-bg';

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-5">
      {/* Animation State + Direction Density Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#DDE2EA] rounded-lg"
          role="tablist"
          aria-label="حالت انیمیشن"
        >
          {ANIMATIONS.map((anim) => {
            const active = activeAnim === anim.id;
            return (
              <button
                key={anim.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onAnimChange(anim.id)}
                className={`px-3.5 py-2 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#E85D2A] text-white'
                    : 'text-[#4A5264] hover:text-[#181C26] hover:bg-[#F4F6F9]'
                }`}
              >
                {anim.labelFa}
                <span
                  className={`mr-1.5 font-mono tabular-nums text-[11px] font-medium ${
                    active ? 'text-white/85' : 'text-[#818A9D]'
                  }`}
                >
                  {anim.frameCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-white border border-[#DDE2EA] rounded-lg">
            {VIEW_DIR_MODES.map((m) => {
              const active = effectiveDirMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onDirModeChange(m.id)}
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#181C26] text-white'
                      : 'text-[#4A5264] hover:text-[#181C26] hover:bg-[#F4F6F9]'
                  }`}
                  title={`گام زاویه ${m.step}`}
                >
                  {m.label}
                  <span
                    className={`mr-1 font-mono text-[10px] ${
                      active ? 'text-white/75' : 'text-[#818A9D]'
                    }`}
                  >
                    {m.step}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap ${
              autoSpin
                ? 'border-[#E85D2A] bg-[#E85D2A]/10 text-[#E85D2A]'
                : 'border-[#DDE2EA] bg-white text-[#3D4556] hover:border-[#9CA6B8]'
            }`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${autoSpin ? 'animate-spin' : ''}`} />
            <span>چرخش ۳۶۰°</span>
          </button>
        </div>
      </div>

      {/* Main Split: Hero Stage + Live Synchronized Compass Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Hero Interactive Viewport */}
        <section className="xl:col-span-6 bg-white border border-[#DDE2EA] rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#ECEFF4] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-[#181C26]">جهت {dirInfo.labelFa}</span>
              <span className="text-[#B4BCCB]" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#E85D2A] font-semibold">
                {dirInfo.code} ({formatScreenAngleDeg(dirInfo.angleRad)})
              </span>
              <span className="text-[#B4BCCB]" aria-hidden="true">·</span>
              <span className="text-[#5A6275]">گام {angleStepDeg}°</span>
            </div>

            <div className="flex items-center gap-1">
              {SURFACE_OPTIONS.map((opt) => {
                const active = surfaceBg === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSurfaceBgChange(opt.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#181C26] text-white'
                        : 'text-[#5A6275] hover:bg-[#F4F6F9] hover:text-[#181C26]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`relative flex-1 min-h-[360px] flex flex-col items-center justify-center p-4 ${bgClass}`}
          >
            <canvas
              ref={heroCanvasRef}
              onPointerDown={(e) => {
                draggingHeroRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateDirFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!draggingHeroRef.current) return;
                updateDirFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                draggingHeroRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              className="w-[340px] h-[340px] max-w-full aspect-square select-none cursor-crosshair touch-none"
              aria-label={`پیش‌نمایش ${config.name} در جهت ${dirInfo.labelFa} حالت ${animMeta.labelFa}`}
            />
            <span className="mt-1 text-[11px] text-[#5A6275] bg-white/80 px-2.5 py-0.5 rounded-md border border-[#DDE2EA]/80">
              برای چرخش نرم میان {dirs.length} جهت، دور کاراکتر کلیک یا درگ کنید
            </span>
          </div>

          {/* Direction Scrubber */}
          <div className="px-4 py-2.5 border-t border-[#ECEFF4] bg-[#F9FAFC] flex items-center gap-3">
            <span className="text-[11px] font-bold text-[#4A5264] whitespace-nowrap">
              اسکرابر جهت ({safeDir + 1}/{dirs.length})
            </span>
            <input
              type="range"
              min={0}
              max={dirs.length - 1}
              value={safeDir}
              onChange={(e) => {
                if (autoSpin) setAutoSpin(false);
                onDirChange(Number(e.target.value));
              }}
              className="flex-1 accent-[#E85D2A]"
            />
            <span className="font-mono tabular-nums text-[11px] font-bold text-[#181C26] w-14 text-left">
              {dirInfo.code}
            </span>
          </div>

          {/* Playback Controls Bar */}
          <div className="px-4 py-3 border-t border-[#ECEFF4] bg-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setFrameIndex((p) => (p - 1 + animMeta.frameCount) % animMeta.frameCount);
                }}
                aria-label="فریم قبلی"
                className="p-2 rounded-md text-[#3D4556] bg-[#F4F6F9] hover:bg-[#E7EBF2] transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#181C26] text-white hover:bg-[#2B3142] transition-colors whitespace-nowrap"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'توقف' : 'پخش'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setFrameIndex((p) => (p + 1) % animMeta.frameCount);
                }}
                aria-label="فریم بعدی"
                className="p-2 rounded-md text-[#3D4556] bg-[#F4F6F9] hover:bg-[#E7EBF2] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="mr-2 text-xs font-mono tabular-nums text-[#5A6275]">
                {frameIndex + 1}/{animMeta.frameCount}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-[#5A6275]">
                <span>سرعت</span>
                <input
                  type="range"
                  min={6}
                  max={64}
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value))}
                  className="w-20"
                />
                <span className="font-mono tabular-nums text-[#181C26] w-11 text-left">
                  {fps} FPS
                </span>
              </label>

              <button
                type="button"
                onClick={() => setShowOnion((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                  showOnion
                    ? 'border-[#E85D2A] bg-[#E85D2A]/[0.08] text-[#E85D2A]'
                    : 'border-[#E2E6EE] text-[#5A6275] hover:text-[#181C26]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>سایه</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGrid((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                  showGrid
                    ? 'border-[#181C26] bg-[#181C26]/[0.06] text-[#181C26]'
                    : 'border-[#E2E6EE] text-[#5A6275] hover:text-[#181C26]'
                }`}
              >
                <Grid2x2 className="w-3.5 h-3.5" />
                <span>راهنما</span>
              </button>
            </div>
          </div>
        </section>

        {/* Live Synchronized Compass Matrix (3x3 for 8-dir, 4x4 for 16-dir, 4x8 for 32-dir) */}
        <section className="xl:col-span-6 bg-white border border-[#DDE2EA] rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#ECEFF4] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#E85D2A]" />
              <h2 className="text-xs font-bold text-[#181C26]">
                همه {dirs.length} جهت هم‌زمان (گام {angleStepDeg}°)
              </h2>
            </div>
            <span className="text-[11px] text-[#6D7688]">برای انتخاب جهت کلیک کنید</span>
          </div>

          <div className="flex-1 p-3.5 flex items-center justify-center bg-[#F9FAFC] overflow-auto max-h-[520px]">
            {dirs.length === 8 ? (
              <div className="grid grid-cols-3 gap-2.5 w-full max-w-[380px]">
                {COMPASS_GRID_LAYOUT.flatMap((row, rIdx) =>
                  row.map((dirIdx, cIdx) => {
                    if (dirIdx === null) {
                      return (
                        <div
                          key={`center-${rIdx}-${cIdx}`}
                          className="aspect-square rounded-lg border border-dashed border-[#D1D8E3] bg-[#F2F4F8] flex flex-col items-center justify-center p-2 text-center"
                        >
                          <span className="text-[11px] font-bold text-[#5A6275]">
                            {animMeta.labelFa}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-[#818A9D] mt-0.5">
                            8 × {animMeta.frameCount}
                          </span>
                        </div>
                      );
                    }
                    const d = dirs[dirIdx];
                    const selected = safeDir === dirIdx;
                    return (
                      <button
                        key={d.code}
                        type="button"
                        onClick={() => {
                          if (autoSpin) setAutoSpin(false);
                          onDirChange(dirIdx);
                        }}
                        className={`group relative aspect-square rounded-lg border overflow-hidden transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D2A] ${
                          selected
                            ? 'border-[#E85D2A] ring-2 ring-[#E85D2A]/20'
                            : 'border-[#DCE1EA] hover:border-[#9CA6B8]'
                        } ${bgClass}`}
                        title={`انتخاب جهت ${d.labelFa} (${d.code})`}
                      >
                        <canvas
                          ref={(el) => {
                            miniRefs.current[dirIdx] = el;
                          }}
                          className="w-full h-full block"
                        />
                        <span
                          className={`absolute bottom-1 inset-x-1 flex items-center justify-between px-1.5 py-0.5 text-[10px] font-semibold rounded ${
                            selected
                              ? 'bg-[#E85D2A] text-white'
                              : 'bg-[#181C26]/75 text-white/95'
                          }`}
                        >
                          <span>{d.shortFa}</span>
                          <span className="font-mono">{d.code}</span>
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            ) : (
              <div
                className={`grid gap-1.5 w-full ${
                  dirs.length === 32 ? 'grid-cols-4 sm:grid-cols-8' : 'grid-cols-4'
                }`}
              >
                {dirs.map((d, dirIdx) => {
                  const selected = safeDir === dirIdx;
                  return (
                    <button
                      key={d.code}
                      type="button"
                      onClick={() => {
                        if (autoSpin) setAutoSpin(false);
                        onDirChange(dirIdx);
                      }}
                      className={`relative aspect-square rounded-lg border overflow-hidden transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D2A] ${
                        selected
                          ? 'border-[#E85D2A] ring-2 ring-[#E85D2A]/25'
                          : 'border-[#DCE1EA] hover:border-[#9CA6B8]'
                      } ${bgClass}`}
                      title={`انتخاب جهت ${d.labelFa} (${d.code})`}
                    >
                      <canvas
                        ref={(el) => {
                          miniRefs.current[dirIdx] = el;
                        }}
                        className="w-full h-full block"
                      />
                      <span
                        className={`absolute bottom-0.5 inset-x-0.5 px-1 py-[1px] text-[9px] font-mono font-bold text-center rounded truncate ${
                          selected
                            ? 'bg-[#E85D2A] text-white'
                            : 'bg-[#181C26]/75 text-white/95'
                        }`}
                      >
                        {d.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Interactive Frame-by-Frame Filmstrip */}
      <section className="bg-white border border-[#DDE2EA] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#ECEFF4] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <h3 className="font-bold text-[#181C26]">
              نوار فریم‌های {animMeta.labelFa} ({dirInfo.labelFa})
            </h3>
            <span className="text-[#B4BCCB]" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#5A6275]">
              {animMeta.frameCount} فریم
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              downloadSingleFramePng(config, activeAnim, safeDir, frameIndex, cellSize, {
                dirMode: effectiveDirMode,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#181C26] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-md transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود فریم {frameIndex + 1} ({cellSize}px)</span>
          </button>
        </div>

        <div className="p-4 overflow-x-auto">
          <div className="flex items-center gap-2.5 min-w-max">
            {Array.from({ length: animMeta.frameCount }).map((_, idx) => {
              const isCurrent = idx === frameIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setFrameIndex(idx);
                  }}
                  className={`flex flex-col items-center rounded-lg border overflow-hidden transition-all shrink-0 ${
                    isCurrent
                      ? 'border-[#E85D2A] ring-2 ring-[#E85D2A]/20'
                      : 'border-[#DDE2EA] hover:border-[#9CA6B8]'
                  }`}
                >
                  <div className={`w-[76px] h-[76px] ${bgClass}`}>
                    <canvas
                      ref={(el) => {
                        stripRefs.current[idx] = el;
                      }}
                      className="w-full h-full block"
                    />
                  </div>
                  <span
                    className={`w-full py-1 text-[11px] font-mono tabular-nums font-semibold text-center ${
                      isCurrent
                        ? 'bg-[#E85D2A] text-white'
                        : 'bg-[#F6F8FB] text-[#5A6275]'
                    }`}
                  >
                    #{String(idx + 1).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

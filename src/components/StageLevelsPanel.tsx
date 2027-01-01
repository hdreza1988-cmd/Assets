import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Crown,
  GalleryHorizontalEnd,
  Lock,
  Play,
  Star,
} from 'lucide-react';
import { StageArtEntry } from '../data/stageArtAssets';
import { useSwipeGesture } from '../hooks/useSwipeGesture';
import { StageThemeConfig } from '../engine/stageDisplayRenderer';
import { ArenaMapDefinition, MapStageMeta } from '../types/map';

const LEVELS_PROGRESS_KEY = 'topdown_stage_levels_progress_v1';

interface LevelProgressEntry {
  unlocked: boolean;
  stars: number; // 0..3
}

type ProgressMap = Record<string, LevelProgressEntry>;

function toFaDigits(val: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(val).replace(/\d/g, (d) => digits[Number(d)]);
}

function loadLevelProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(LEVELS_PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProgressMap;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function getDefaultLevelState(stage: number, idx: number): LevelProgressEntry {
  if (stage <= 4) {
    return { unlocked: true, stars: idx <= 12 ? (idx % 3 === 0 ? 2 : 3) : 0 };
  }
  if (idx <= 4) return { unlocked: true, stars: 3 };
  if (idx <= 6) return { unlocked: true, stars: idx === 5 ? 2 : 0 };
  return { unlocked: false, stars: 0 };
}

interface LevelEmblemShapeProps {
  uid: string;
  levelNumber: number;
  accent: string;
  isBoss: boolean;
  isLocked: boolean;
  isCompleted: boolean;
  isSelected: boolean;
  size?: number;
}

/**
 * Stylized Fantasy-Cyber Faceted Crystal / Royal Crest node shape (zero photo/map needed).
 */
function LevelEmblemShape({
  uid,
  levelNumber,
  accent,
  isBoss,
  isLocked,
  isCompleted,
  isSelected,
  size = 86,
}: LevelEmblemShapeProps) {
  const safeId = uid.replace(/[^a-zA-Z0-9_-]/g, '_');
  const rimId = `lvl-rim-${safeId}`;
  const coreId = `lvl-core-${safeId}`;
  const glassId = `lvl-glass-${safeId}`;

  const outerFill = isLocked ? '#334155' : accent;
  const darkTint = isLocked ? '#0F172A' : isBoss ? '#22092C' : '#0B132B';
  const midTint = isLocked ? '#1E293B' : isBoss ? '#3B0F46' : '#162447';

  return (
    <div
      className="relative flex items-center justify-center select-none transition-transform duration-300 group-hover:scale-105"
      style={{
        width: size,
        height: size,
        filter: isLocked
          ? 'drop-shadow(0 6px 10px rgba(0,0,0,0.45))'
          : isSelected
            ? `drop-shadow(0 0 16px ${accent}95) drop-shadow(0 8px 14px rgba(0,0,0,0.55))`
            : `drop-shadow(0 0 8px ${accent}45) drop-shadow(0 6px 10px rgba(0,0,0,0.45))`,
      }}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className="overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isLocked ? 0.3 : 0.95} />
            <stop offset="45%" stopColor={outerFill} stopOpacity={1} />
            <stop offset="100%" stopColor={darkTint} stopOpacity={1} />
          </linearGradient>
          <radialGradient id={coreId} cx="45%" cy="32%" r="68%">
            <stop offset="0%" stopColor={isLocked ? '#334155' : outerFill} stopOpacity={isLocked ? 0.45 : 0.48} />
            <stop offset="48%" stopColor={midTint} stopOpacity={0.96} />
            <stop offset="100%" stopColor={darkTint} stopOpacity={1} />
          </radialGradient>
          <linearGradient id={glassId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isLocked ? 0.14 : 0.48} />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity={0.04} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
          </linearGradient>
        </defs>

        {isBoss ? (
          <>
            {/* Boss Side Wing Spurs */}
            <polygon
              points="4,50 18,40 18,60"
              fill={isLocked ? '#475569' : '#FFE600'}
              fillOpacity={isLocked ? 0.5 : 0.9}
              stroke="#090D1B"
              strokeWidth="2"
            />
            <polygon
              points="96,50 82,40 82,60"
              fill={isLocked ? '#475569' : '#FFE600'}
              fillOpacity={isLocked ? 0.5 : 0.9}
              stroke="#090D1B"
              strokeWidth="2"
            />
            {/* Royal Octagon-Diamond Outer Frame */}
            <polygon
              points="50,5 81,18 93,50 81,82 50,95 19,82 7,50 19,18"
              fill={`url(#${rimId})`}
              stroke="#070B16"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Inner Bevel */}
            <polygon
              points="50,12 76,23 86,50 76,77 50,88 24,77 14,50 24,23"
              fill={`url(#${coreId})`}
              stroke={isLocked ? 'rgba(255,255,255,0.18)' : '#FFE600'}
              strokeOpacity={isLocked ? 0.4 : 0.72}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Top Specular Glass Facet */}
            <polygon
              points="50,13 75,23 83,46 17,46 25,23"
              fill={`url(#${glassId})`}
            />
          </>
        ) : (
          <>
            {/* Sleek Cyber-Hexagon Shield Outer Frame */}
            <polygon
              points="50,6 88,26 88,74 50,94 12,74 12,26"
              fill={`url(#${rimId})`}
              stroke="#070B16"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Inner Faceted Crystal Core */}
            <polygon
              points="50,13 81,30 81,70 50,87 19,70 19,30"
              fill={`url(#${coreId})`}
              stroke="#FFFFFF"
              strokeOpacity={isLocked ? 0.16 : 0.36}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Subtle Inner Geometric Orbit Ring */}
            <circle
              cx="50"
              cy="50"
              r="24"
              fill="none"
              stroke={isLocked ? '#64748B' : accent}
              strokeOpacity={isLocked ? 0.25 : 0.55}
              strokeWidth="1.3"
              strokeDasharray={isSelected ? '7 4' : '4 5'}
            />
            {/* Specular Glass Highlight */}
            <polygon
              points="50,14 79,30 79,48 21,48 21,30"
              fill={`url(#${glassId})`}
            />
          </>
        )}

        {/* Corner Tech Ticks */}
        {!isLocked && (
          <>
            <circle cx="50" cy="11" r="2.2" fill="#FFFFFF" fillOpacity="0.9" />
            <circle cx="50" cy="89" r="2.2" fill={accent} />
          </>
        )}
      </svg>

      {/* Center Number or Lock Glyph */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        {isLocked ? (
          <Lock className="w-6 h-6 text-slate-300 drop-shadow" />
        ) : (
          <>
            {isBoss && (
              <Crown
                className="w-3.5 h-3.5 -mb-0.5 drop-shadow"
                fill="#FFE600"
                stroke="#FFF7C2"
              />
            )}
            <span
              className="font-black leading-none text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
              style={{ fontSize: size * 0.31 }}
            >
              {toFaDigits(levelNumber)}
            </span>
          </>
        )}
      </div>

      {/* Top-Left Completed Gem Badge */}
      {isCompleted && !isLocked && (
        <span
          className="absolute -top-0.5 -left-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#090D1B] shadow-md"
          style={{ backgroundColor: accent }}
        >
          <Check className="w-2.5 h-2.5 text-white stroke-[3.5]" />
        </span>
      )}
    </div>
  );
}

interface StageLevelsPanelProps {
  stageMeta: MapStageMeta;
  stageArt: StageArtEntry;
  maps: ArenaMapDefinition[];
  theme: StageThemeConfig;
  onPlayMap?: (map: ArenaMapDefinition) => void;
}

export function StageLevelsPanel({
  stageMeta,
  stageArt,
  maps,
  theme,
  onPlayMap,
}: StageLevelsPanelProps) {
  const [viewMode, setViewMode] = useState<'slider' | 'paged'>('slider');
  const [progress, setProgress] = useState<ProgressMap>(loadLevelProgress);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [pageIdx, setPageIdx] = useState<number>(0);

  useEffect(() => {
    setActiveIndex(0);
    setPageIdx(0);
  }, [stageMeta.stage]);

  useEffect(() => {
    try {
      localStorage.setItem(LEVELS_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  const getEntry = (map: ArenaMapDefinition): LevelProgressEntry => {
    return progress[map.id] ?? getDefaultLevelState(map.stage, map.stageMapIndex);
  };

  const toggleStars = (map: ArenaMapDefinition, starVal: number) => {
    setProgress((prev) => {
      const curr = prev[map.id] ?? getDefaultLevelState(map.stage, map.stageMapIndex);
      const nextStars = curr.stars === starVal ? 0 : starVal;
      return {
        ...prev,
        [map.id]: { unlocked: true, stars: nextStars },
      };
    });
  };

  const toggleLock = (map: ArenaMapDefinition) => {
    setProgress((prev) => {
      const curr = prev[map.id] ?? getDefaultLevelState(map.stage, map.stageMapIndex);
      return {
        ...prev,
        [map.id]: {
          unlocked: !curr.unlocked,
          stars: !curr.unlocked ? curr.stars : 0,
        },
      };
    });
  };

  const summary = useMemo(() => {
    let completed = 0;
    let totalStars = 0;
    for (const m of maps) {
      const entry = progress[m.id] ?? getDefaultLevelState(m.stage, m.stageMapIndex);
      if (entry.unlocked && entry.stars > 0) completed++;
      totalStars += entry.unlocked ? entry.stars : 0;
    }
    return { completed, totalStars, maxStars: maps.length * 3 };
  }, [maps, progress]);

  const totalMaps = maps.length;
  const stepLevel = useCallback(
    (delta: number) => {
      if (totalMaps === 0) return;
      setActiveIndex((prev) => (prev + delta + totalMaps) % totalMaps);
    },
    [totalMaps]
  );

  const perPage = 5;
  const totalPages = Math.max(1, Math.ceil(totalMaps / perPage));
  const pagedMaps = maps.slice(pageIdx * perPage, pageIdx * perPage + perPage);

  const levelSwipe = useSwipeGesture({
    onSwipeLeft: useCallback(() => stepLevel(1), [stepLevel]),
    onSwipeRight: useCallback(() => stepLevel(-1), [stepLevel]),
  });

  const pagedSwipe = useSwipeGesture({
    onSwipeLeft: useCallback(
      () => setPageIdx((p) => (p - 1 + totalPages) % totalPages),
      [totalPages]
    ),
    onSwipeRight: useCallback(() => setPageIdx((p) => (p + 1) % totalPages), [totalPages]),
  });

  return (
    <div
      key={`stage-levels-${stageMeta.stage}`}
      className="stage-view-enter relative overflow-hidden rounded-2xl border border-[#243049] bg-[#090D1B] text-white shadow-sm shrink-0"
    >
      {/* Subtle cyberpunk neon glow */}
      <div
        className="pointer-events-none absolute -top-12 right-12 w-64 h-36 rounded-full blur-3xl opacity-25"
        style={{ backgroundColor: stageArt.accentHex }}
      />
      <div
        className="pointer-events-none absolute -bottom-12 left-12 w-56 h-36 rounded-full blur-3xl opacity-20"
        style={{ backgroundColor: theme.bossAccent }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-80"
        style={{
          background: `linear-gradient(90deg, transparent, ${theme.currentAccent}, ${theme.bossAccent}, transparent)`,
        }}
      />

      {/* Compact Panel Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xs sm:text-sm font-black text-white">
            مراحل داخلی {stageMeta.labelFa}
          </h2>
          <div className="flex items-center gap-2 text-[11px] text-white/70">
            <span>
              تکمیل: <strong className="text-white">{toFaDigits(summary.completed)}</strong>/
              {toFaDigits(totalMaps)}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Star className="w-3 h-3" fill={theme.starColor} stroke={theme.starColor} />
              <strong className="text-white">{toFaDigits(summary.totalStars)}</strong>/
              {toFaDigits(summary.maxStars)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === 'paged' && (
            <div className="flex items-center gap-1 p-0.5 bg-white/10 border border-white/15 rounded-lg">
              {Array.from({ length: totalPages }, (_, p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPageIdx(p)}
                  className={`px-2 py-1 text-[10.5px] font-bold rounded-md transition-colors ${
                    pageIdx === p
                      ? 'bg-white text-[#181C26]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {toFaDigits(p * perPage + 1)}–{toFaDigits(Math.min(totalMaps, (p + 1) * perPage))}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 p-0.5 bg-white/10 backdrop-blur-md border border-white/15 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('slider')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
                viewMode === 'slider'
                  ? 'bg-white text-[#181C26] shadow-xs'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <GalleryHorizontalEnd className="w-3.5 h-3.5" />
              <span>اسلایدری</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('paged')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors ${
                viewMode === 'paged'
                  ? 'bg-white text-[#181C26] shadow-xs'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>۵ تایی</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode 1: Zero-Scroll 3D Coverflow Slider of Stylized Level Shapes */}
      {viewMode === 'slider' && totalMaps > 0 && (
        <div
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') stepLevel(1);
            else if (e.key === 'ArrowRight') stepLevel(-1);
          }}
          className="relative z-10 px-4 py-2 select-none focus:outline-none"
        >
          <div className="relative flex items-center justify-center">
            {/* Previous Level Button */}
            <button
              type="button"
              aria-label="مرحله قبلی"
              onClick={() => stepLevel(-1)}
              className="absolute right-1 sm:right-3 z-30 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-slate-950/70 hover:bg-slate-900 border border-white/25 text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
              style={{ boxShadow: `0 0 14px ${theme.currentAccent}40` }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* 3D Coverflow Track (Touch & Pointer Swipeable) */}
            <div
              {...levelSwipe.swipeHandlers}
              className="cyber-stage-coverflow relative w-full max-w-[780px] h-[168px] flex items-center justify-center touch-pan-y cursor-grab active:cursor-grabbing"
              dir="ltr"
            >
              {maps.map((map, idx) => {
                let offset = idx - activeIndex;
                if (offset > totalMaps / 2) offset -= totalMaps;
                if (offset < -totalMaps / 2) offset += totalMaps;
                const absOff = Math.abs(offset);
                if (absOff > 2) return null;

                const entry = getEntry(map);
                const isBoss = map.stageMapIndex % 5 === 0;
                const isLocked = !entry.unlocked;
                const isDone = entry.unlocked && entry.stars > 0;
                const accent = isLocked
                  ? '#64748B'
                  : isBoss
                    ? theme.bossAccent
                    : isDone
                      ? theme.completedAccent
                      : theme.currentAccent;

                const translateX = offset * 156 + levelSwipe.dragX;
                const rotateY = -offset * 22;
                const scale = absOff === 0 ? 1.02 : absOff === 1 ? 0.8 : 0.62;
                const opacity = absOff === 0 ? 1 : absOff === 1 ? 0.78 : 0.42;
                const zIndex = 30 - absOff * 10;

                return (
                  <div
                    key={map.id}
                    dir="rtl"
                    onClick={() => {
                      if (!levelSwipe.isClickSuppressed()) {
                        setActiveIndex(idx);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveIndex(idx);
                      }
                    }}
                    className={`group absolute w-[192px] flex flex-col items-center gap-1.5 cursor-pointer ${
                      levelSwipe.isDragging
                        ? 'transition-none'
                        : 'transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    }`}
                    style={{
                      transform: `perspective(1100px) translateX(${translateX}px) rotateY(${rotateY}deg) scale(${scale})`,
                      opacity,
                      zIndex,
                    }}
                  >
                    {/* Stylized Game Shape Medallion */}
                    <LevelEmblemShape
                      uid={`slider-${map.id}`}
                      levelNumber={map.stageMapIndex}
                      accent={accent}
                      isBoss={isBoss}
                      isLocked={isLocked}
                      isCompleted={isDone}
                      isSelected={absOff === 0}
                      size={84}
                    />

                    {/* Compact Frosted Nameplate + Stars + Play Action */}
                    <div
                      className="w-full rounded-xl px-2.5 py-1.5 backdrop-blur-md border transition-colors bg-[#111830]/92"
                      style={{
                        borderColor: absOff === 0 ? `${accent}cc` : 'rgba(255,255,255,0.14)',
                        boxShadow:
                          absOff === 0
                            ? `0 0 18px ${accent}38, 0 8px 18px rgba(0,0,0,0.45)`
                            : '0 6px 14px rgba(0,0,0,0.35)',
                      }}
                    >
                      <h3 className="text-[11.5px] font-extrabold text-white text-center truncate">
                        {map.nameFa}
                      </h3>

                      <div className="mt-1 flex items-center justify-between gap-1 pt-1 border-t border-white/10">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3].map((n) => (
                            <button
                              key={n}
                              type="button"
                              data-no-swipe="true"
                              aria-label={`${n} ستاره`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleStars(map, n);
                              }}
                              className="p-0.5 transition-transform hover:scale-120 active:scale-90"
                            >
                              <Star
                                className="w-3.5 h-3.5"
                                fill={!isLocked && n <= entry.stars ? theme.starColor : 'transparent'}
                                stroke={
                                  !isLocked && n <= entry.stars
                                    ? '#FFF5B8'
                                    : 'rgba(255,255,255,0.4)'
                                }
                              />
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            data-no-swipe="true"
                            title={isLocked ? 'باز کردن مرحله' : 'قفل کردن مرحله'}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLock(map);
                            }}
                            className="p-1 rounded-md text-white/65 hover:text-white hover:bg-white/10 transition-colors"
                          >
                            <Lock className="w-3 h-3" />
                          </button>
                          {onPlayMap && !isLocked && (
                            <button
                              type="button"
                              data-no-swipe="true"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPlayMap(map);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold text-[#090D1B] transition-transform hover:scale-105 active:scale-95"
                              style={{ backgroundColor: accent }}
                            >
                              <Play className="w-2.5 h-2.5 fill-current" />
                              <span>اجرا</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Next Level Button */}
            <button
              type="button"
              aria-label="مرحله بعدی"
              onClick={() => stepLevel(1)}
              className="absolute left-1 sm:left-3 z-30 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-slate-950/70 hover:bg-slate-900 border border-white/25 text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
              style={{ boxShadow: `0 0 14px ${theme.bossAccent}40` }}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Quick 1..15 Level Stepper Strip (Zero Scroll) */}
          <div className="mt-1.5 flex items-center justify-center gap-1 flex-wrap">
            {maps.map((map, idx) => {
              const entry = getEntry(map);
              const isSelected = idx === activeIndex;
              const isBoss = map.stageMapIndex % 5 === 0;
              const isLocked = !entry.unlocked;
              const color = isLocked
                ? 'rgba(255,255,255,0.18)'
                : isBoss
                  ? theme.bossAccent
                  : entry.stars > 0
                    ? theme.completedAccent
                    : theme.currentAccent;
              return (
                <button
                  key={map.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`h-6 min-w-[26px] px-1.5 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'text-[#090D1B] scale-110 shadow-md'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                  style={{
                    backgroundColor: isSelected ? color : 'rgba(255,255,255,0.06)',
                    border: `1px solid ${isSelected ? '#FFFFFF' : isBoss ? `${theme.bossAccent}66` : 'rgba(255,255,255,0.12)'}`,
                  }}
                >
                  {toFaDigits(map.stageMapIndex)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode 2: Single-Row 5-Shape Paged View (Touch Swipeable across pages) */}
      {viewMode === 'paged' && (
        <div
          {...pagedSwipe.swipeHandlers}
          className="relative z-10 p-3 grid grid-cols-2 sm:grid-cols-5 gap-3 touch-pan-y select-none"
        >
          {pagedMaps.map((map) => {
            const entry = getEntry(map);
            const isBoss = map.stageMapIndex % 5 === 0;
            const isLocked = !entry.unlocked;
            const isDone = entry.unlocked && entry.stars > 0;
            const accent = isLocked
              ? '#64748B'
              : isBoss
                ? theme.bossAccent
                : isDone
                  ? theme.completedAccent
                  : theme.currentAccent;
            const mapIdx = maps.findIndex((m) => m.id === map.id);
            const isSelected = mapIdx === activeIndex;

            return (
              <div
                key={map.id}
                onClick={() => {
                  if (!pagedSwipe.isClickSuppressed()) {
                    setActiveIndex(mapIdx);
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveIndex(mapIdx);
                  }
                }}
                className="group relative rounded-xl p-2.5 flex flex-col items-center gap-2 backdrop-blur-md transition-all duration-200 cursor-pointer border bg-white/[0.04] hover:bg-white/[0.08]"
                style={{
                  borderColor: isSelected ? accent : 'rgba(255,255,255,0.14)',
                  boxShadow: isSelected ? `0 0 18px ${accent}40` : undefined,
                }}
              >
                <LevelEmblemShape
                  uid={`paged-${map.id}`}
                  levelNumber={map.stageMapIndex}
                  accent={accent}
                  isBoss={isBoss}
                  isLocked={isLocked}
                  isCompleted={isDone}
                  isSelected={isSelected}
                  size={74}
                />

                <div className="w-full space-y-1.5">
                  <h3 className="text-[11px] font-extrabold text-white text-center truncate">
                    {map.nameFa}
                  </h3>
                  <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/10">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          data-no-swipe="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStars(map, n);
                          }}
                          className="p-0.5"
                        >
                          <Star
                            className="w-3 h-3"
                            fill={!isLocked && n <= entry.stars ? theme.starColor : 'transparent'}
                            stroke={
                              !isLocked && n <= entry.stars
                                ? '#FFF5B8'
                                : 'rgba(255,255,255,0.4)'
                            }
                          />
                        </button>
                      ))}
                    </div>
                    {onPlayMap && !isLocked && (
                      <button
                        type="button"
                        data-no-swipe="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlayMap(map);
                        }}
                        className="px-2 py-0.5 rounded text-[10px] font-bold text-[#090D1B]"
                        style={{ backgroundColor: accent }}
                      >
                        اجرا
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Compass,
  Download,
  Droplets,
  Layers,
  Map as MapIcon,
  Mountain,
  Move,
  Play,
  Search,
  Shuffle,
  Sparkles,
  Trees,
  ZoomIn,
} from 'lucide-react';
import { ARENA_MAPS_DATA, ISLAND_SHAPES, MAP_STAGES } from '../data/arenaMaps';
import { downloadArenaMapZipBundle } from '../engine/assetExport';
import {
  WEATHER_PRESETS,
  WORLD_H,
  WORLD_W,
  WeatherIntensity,
  drawMapAnimatedOverlay,
  drawMapViewport,
  drawMapWaterAnimation,
  getCachedMapThumbnail,
  getMapWorldData,
  pruneMapCaches,
} from '../engine/mapRenderer';
import { ArenaMapDefinition, MapDividerKind, MapIslandShape, MapWeatherKind } from '../types/map';

interface MapStudioViewProps {
  activeMapId?: string;
  onSelectForArena: (map: ArenaMapDefinition) => void;
}

type DividerFilter = 'all' | MapDividerKind;
type StageCategoryId = 'all' | 'nature' | 'earth_sea' | 'cities' | 'fantasy';

const STAGE_CATEGORIES: { id: StageCategoryId; labelFa: string; stages: number[] }[] = [
  { id: 'all', labelFa: 'همه استیج‌ها (۱۵)', stages: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  { id: 'nature', labelFa: 'طبیعت و جنگل‌ها', stages: [1, 6, 9, 14] },
  { id: 'earth_sea', labelFa: 'کویر، دریا و کوهستان', stages: [2, 4, 5, 7] },
  { id: 'cities', labelFa: 'شهرها و ویرانه‌ها', stages: [3, 10, 12] },
  { id: 'fantasy', labelFa: 'قلمروهای فانتزی', stages: [8, 11, 13, 15] },
];

const DIVIDER_FILTERS: { id: DividerFilter; labelFa: string }[] = [
  { id: 'all', labelFa: 'همه مدل‌ها' },
  { id: 'sea', labelFa: 'دریا و مجمع‌الجزایر' },
  { id: 'wide_river', labelFa: 'رودخانه‌های پهن' },
  { id: 'deep_canyon', labelFa: 'دره‌های عمیق' },
  { id: 'dense_forest', labelFa: 'جنگل‌های انبوه' },
];

const MAPS_PER_PAGE = 6;
const PREVIEW_W = 560;
const PREVIEW_H = Math.round((PREVIEW_W * WORLD_H) / WORLD_W);

// Global 1-per-frame staggered thumbnail queue so opening/switching stages never freezes the UI
type ThumbJob = { run: () => void; cancelled: boolean };
const thumbQueue: ThumbJob[] = [];
let thumbQueueRaf = 0;

function scheduleThumbJob(run: () => void): () => void {
  const entry: ThumbJob = { run, cancelled: false };
  thumbQueue.push(entry);

  if (!thumbQueueRaf) {
    const flush = () => {
      thumbQueueRaf = 0;
      while (thumbQueue.length > 0) {
        const next = thumbQueue.shift();
        if (next && !next.cancelled) {
          next.run();
          break;
        }
      }
      if (thumbQueue.length > 0) {
        thumbQueueRaf = requestAnimationFrame(flush);
      }
    };
    thumbQueueRaf = requestAnimationFrame(flush);
  }

  return () => {
    entry.cancelled = true;
  };
}

export function MapStudioView({ activeMapId, onSelectForArena }: MapStudioViewProps) {
  const initialMap = useMemo(
    () => ARENA_MAPS_DATA.find((m) => m.id === activeMapId) ?? ARENA_MAPS_DATA[0],
    [activeMapId]
  );

  // Default to the active map's Stage Category & Stage instead of dumping all 225 maps at once
  const initialCategory: StageCategoryId =
    STAGE_CATEGORIES.find((c) => c.id !== 'all' && c.stages.includes(initialMap.stage))?.id ?? 'all';
  const [stageCategory, setStageCategory] = useState<StageCategoryId>(initialCategory);
  const [selectedStage, setSelectedStage] = useState<number | 'all'>(initialMap.stage);
  const [dividerFilter, setDividerFilter] = useState<DividerFilter>('all');
  const [layoutFilter, setLayoutFilter] = useState<'all' | MapIslandShape>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedMap, setSelectedMap] = useState<ArenaMapDefinition>(initialMap);
  const [exportingMap, setExportingMap] = useState(false);
  const [exportProgressText, setExportProgressText] = useState('');
  const [weatherOverride, setWeatherOverride] = useState<MapWeatherKind | 'auto'>('auto');
  const [weatherIntensity, setWeatherIntensity] = useState<WeatherIntensity>('normal');
  const [inspectorZoom, setInspectorZoom] = useState<1 | 2.6 | 4.8>(1);

  const handleExportMap = async () => {
    try {
      setExportingMap(true);
      setExportProgressText('در حال آماده‌سازی تایل ۱۰۲۴ WebP بی‌افت...');
      await downloadArenaMapZipBundle(
        selectedMap,
        'tiled_1024_9000x6000',
        (done, total) => {
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;
          setExportProgressText(`تایل‌های ۱:۱ WebP (${done}/${total} · ${pct}%)`);
        },
        { format: 'webp_lossless', quality: 1.0 }
      );
    } finally {
      setExportingMap(false);
      setExportProgressText('');
    }
  };

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const panRef = useRef<{ x: number; y: number }>({
    x: WORLD_W * 0.5,
    y: WORLD_H * 0.5,
  });
  const dragStateRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const visibleStages = useMemo(() => {
    const cat = STAGE_CATEGORIES.find((c) => c.id === stageCategory);
    if (!cat || cat.id === 'all') return MAP_STAGES;
    return MAP_STAGES.filter((st) => cat.stages.includes(st.stage));
  }, [stageCategory]);

  const stageMaps = useMemo(() => {
    if (selectedStage === 'all') return ARENA_MAPS_DATA;
    return ARENA_MAPS_DATA.filter((m) => m.stage === selectedStage);
  }, [selectedStage]);

  const filteredMaps = useMemo(() => {
    const q = searchQuery.trim();
    return stageMaps.filter((m) => {
      if (dividerFilter !== 'all' && m.dividerKind !== dividerFilter) return false;
      if (layoutFilter !== 'all' && m.layout !== layoutFilter) return false;
      if (q === '') return true;
      return (
        m.nameFa.includes(q) ||
        m.stageNameFa.includes(q) ||
        m.climateFa.includes(q) ||
        m.dividerFa.includes(q) ||
        m.layoutFa.includes(q) ||
        m.tagsFa.some((t) => t.includes(q)) ||
        String(m.index) === q ||
        String(m.stage) === q
      );
    });
  }, [stageMaps, searchQuery, dividerFilter, layoutFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMaps.length / MAPS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedMaps = useMemo(() => {
    const start = (safePage - 1) * MAPS_PER_PAGE;
    return filteredMaps.slice(start, start + MAPS_PER_PAGE);
  }, [filteredMaps, safePage]);

  const handleSelectStage = (stage: number | 'all') => {
    setSelectedStage(stage);
    setPage(1);
    const firstInStage =
      stage === 'all' ? ARENA_MAPS_DATA[0] : ARENA_MAPS_DATA.find((m) => m.stage === stage);
    if (firstInStage && selectedStage !== stage) {
      setSelectedMap(firstInStage);
      pruneMapCaches(firstInStage.id);
    }
    if (typeof stage === 'number') {
      const catMatch = STAGE_CATEGORIES.find((c) => c.id !== 'all' && c.stages.includes(stage));
      if (catMatch && stageCategory !== 'all' && stageCategory !== catMatch.id) {
        setStageCategory(catMatch.id);
      }
    }
  };

  const handleSelectCategory = (catId: StageCategoryId) => {
    setStageCategory(catId);
    if (catId === 'all') return;
    const cat = STAGE_CATEGORIES.find((c) => c.id === catId);
    if (!cat) return;
    if (selectedStage === 'all' || !cat.stages.includes(selectedStage)) {
      handleSelectStage(cat.stages[0]);
    }
  };

  const handleSelectDivider = (filter: DividerFilter) => {
    setDividerFilter(filter);
    setPage(1);
  };

  const handleSelectLayout = (layout: 'all' | MapIslandShape) => {
    setLayoutFilter(layout);
    setPage(1);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setPage(1);
  };

  const handleFocusTerrainFeature = () => {
    const world = getMapWorldData(selectedMap);
    const targetPuddle = world.puddles[0];
    const targetHill = world.terraces.find((t) => t.variant === 0);
    if (targetPuddle) {
      panRef.current = { x: targetPuddle.x, y: targetPuddle.y };
    } else if (targetHill) {
      panRef.current = { x: targetHill.x, y: targetHill.y };
    } else {
      panRef.current = { x: world.spawnCenter.x, y: world.spawnCenter.y };
    }
    setInspectorZoom(4.8);
  };

  // Reset pan center to the selected map's primary island spawn center on map change
  useEffect(() => {
    const world = getMapWorldData(selectedMap);
    panRef.current = { x: world.spawnCenter.x, y: world.spawnCenter.y };
  }, [selectedMap]);

  // Live animated inspector loop with 1x overview OR high-resolution 3D chunk close-up + waves & weather
  useEffect(() => {
    let rafId = 0;
    const cachedStatic = inspectorZoom === 1 ? getCachedMapThumbnail(selectedMap, PREVIEW_W, PREVIEW_H) : null;
    const world = getMapWorldData(selectedMap);

    const loop = (now: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas && !document.hidden) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const cw = PREVIEW_W;
          const ch = PREVIEW_H;
          if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
            canvas.width = cw * dpr;
            canvas.height = ch * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          if (inspectorZoom === 1 && cachedStatic) {
            ctx.drawImage(cachedStatic, 0, 0, cw, ch);

            ctx.save();
            ctx.scale(cw / WORLD_W, ch / WORLD_H);
            drawMapWaterAnimation(ctx, world, 0, 0, WORLD_W, WORLD_H, now * 0.001, true);
            ctx.restore();
          } else {
            const viewWorldW = WORLD_W / inspectorZoom;
            const viewWorldH = WORLD_H / inspectorZoom;
            const curPan = panRef.current;
            const camX = Math.max(0, Math.min(WORLD_W - viewWorldW, curPan.x - viewWorldW * 0.5));
            const camY = Math.max(0, Math.min(WORLD_H - viewWorldH, curPan.y - viewWorldH * 0.5));

            ctx.save();
            ctx.scale(cw / viewWorldW, ch / viewWorldH);
            drawMapViewport(ctx, selectedMap, camX, camY, viewWorldW, viewWorldH);
            ctx.translate(-camX, -camY);
            drawMapWaterAnimation(ctx, world, camX, camY, viewWorldW, viewWorldH, now * 0.001, true);
            ctx.restore();
          }

          drawMapAnimatedOverlay(ctx, selectedMap, cw, ch, now * 0.001, {
            intensity: weatherIntensity,
            overrideKind: weatherOverride,
          });
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [selectedMap, weatherIntensity, weatherOverride, inspectorZoom]);

  const handleRandomMap = () => {
    const pool = filteredMaps.length > 0 ? filteredMaps : ARENA_MAPS_DATA;
    const next = pool[Math.floor(Math.random() * pool.length)];
    setSelectedMap(next);
    const idxInFiltered = filteredMaps.findIndex((m) => m.id === next.id);
    if (idxInFiltered >= 0) {
      setPage(Math.floor(idxInFiltered / MAPS_PER_PAGE) + 1);
    }
  };

  const activeStageMeta = MAP_STAGES.find((st) => st.stage === selectedMap.stage);
  const currentStageMeta =
    selectedStage === 'all' ? null : MAP_STAGES.find((st) => st.stage === selectedStage) ?? null;

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-5">
      {/* 15 Stage Submenus & Search Header */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#181C26] flex items-center gap-2">
              <MapIcon className="w-5 h-5 text-[#E85D2A]" />
              <span>زمین‌های بازی (۱۵ استیج · ۲۲۵ نقشه متمایز)</span>
            </h2>
            <p className="text-xs text-[#5A6275] mt-0.5">
              {currentStageMeta
                ? `${currentStageMeta.labelFa}: ${currentStageMeta.descFa}`
                : 'نمایش دسته‌بندی‌شده همه ۲۲۵ زمین در ۱۵ استیج با جزایر مجزا، پل‌های چوبی و اقلیم‌های گوناگون'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-[230px]">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#818A9D]" />
              <input
                type="text"
                placeholder="جستجو (نام، اقلیم، شکل، استیج…)"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-xs bg-[#F4F6F9] border border-[#DDE2EA] rounded-lg focus:outline-none focus:border-[#E85D2A]"
              />
            </div>

            <button
              type="button"
              onClick={handleRandomMap}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-[#F4F6F9] text-[#181C26] hover:bg-[#E8ECF2] transition-colors whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#E85D2A]" />
              <span>تصادفی</span>
            </button>
          </div>
        </div>

        {/* Step 1: Realm Categories + Grouped Stage Submenus */}
        <div className="space-y-2.5 pt-2 border-t border-[#F0F2F6]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#5A6275]">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#E85D2A]" />
              <span>۱. دسته‌بندی قلمرو و انتخاب استیج (۱۵ استیج · هر استیج ۱۵ نقشه):</span>
            </span>

            {typeof selectedStage === 'number' && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={selectedStage <= 1}
                  onClick={() => handleSelectStage(Math.max(1, selectedStage - 1))}
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-[#F4F6F9] text-[#181C26] hover:bg-[#E8ECF2] disabled:opacity-40 disabled:pointer-events-none"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>استیج قبلی</span>
                </button>
                <button
                  type="button"
                  disabled={selectedStage >= 15}
                  onClick={() => handleSelectStage(Math.min(15, selectedStage + 1))}
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-[#F4F6F9] text-[#181C26] hover:bg-[#E8ECF2] disabled:opacity-40 disabled:pointer-events-none"
                >
                  <span>استیج بعدی</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {STAGE_CATEGORIES.map((cat) => {
              const active = stageCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition-colors ${
                    active
                      ? 'bg-[#181C26] text-white'
                      : 'bg-[#FAFBFD] border border-[#DDE2EA] text-[#5A6275] hover:bg-[#F0F2F6] hover:text-[#181C26]'
                  }`}
                >
                  {cat.labelFa}
                </button>
              );
            })}
          </div>

          {/* Filtered Stages inside selected Category */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5">
            {visibleStages.map((st) => {
              const active = selectedStage === st.stage;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleSelectStage(st.stage)}
                  className={`px-2.5 py-2 text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1.5 text-right ${
                    active
                      ? 'bg-[#E85D2A] text-white shadow-sm'
                      : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: active ? '#FFFFFF' : st.color }}
                  />
                  <span className="truncate flex-1">{st.shortLabelFa}</span>
                  <span
                    className={`text-[10px] font-mono shrink-0 ${
                      active ? 'text-white/85' : 'text-[#818A9D]'
                    }`}
                  >
                    ۱۵
                  </span>
                </button>
              );
            })}

            {stageCategory === 'all' && (
              <button
                type="button"
                onClick={() => handleSelectStage('all')}
                className={`px-2.5 py-2 text-[11px] font-semibold rounded-lg transition-colors text-center ${
                  selectedStage === 'all'
                    ? 'bg-[#181C26] text-white'
                    : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26]'
                }`}
              >
                نمایش همه ({ARENA_MAPS_DATA.length})
              </button>
            )}
          </div>
        </div>

        {/* Step 2: Filter by Divider Space & Island Layout Shape */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0F2F6]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-[#5A6275] ml-1">۲. فضای میان جزایر:</span>
            {DIVIDER_FILTERS.map((df) => {
              const subCount = stageMaps.filter((m) =>
                df.id === 'all' ? true : m.dividerKind === df.id
              ).length;
              const active = dividerFilter === df.id;
              return (
                <button
                  key={df.id}
                  type="button"
                  onClick={() => handleSelectDivider(df.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                    active
                      ? 'bg-[#181C26] text-white'
                      : 'bg-[#FAFBFD] border border-[#DDE2EA] text-[#5A6275] hover:bg-[#F0F2F6] hover:text-[#181C26]'
                  }`}
                >
                  {df.labelFa} ({subCount})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-[#5A6275]">شکل جزایر:</span>
            <select
              value={layoutFilter}
              onChange={(e) => handleSelectLayout(e.target.value as 'all' | MapIslandShape)}
              className="bg-[#FAFBFD] border border-[#DDE2EA] rounded-md px-2.5 py-1 text-[11px] font-semibold text-[#181C26] focus:outline-none focus:border-[#E85D2A]"
            >
              <option value="all">همه شکل‌ها</option>
              {ISLAND_SHAPES.map((sh) => (
                <option key={sh.id} value={sh.id}>
                  {sh.labelFa}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Split: Lightweight Paginated Grid + Live Animated Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Clean Paginated Grid (6 cards per page + 1..15 direct map jump) */}
        <div className="lg:col-span-6 xl:col-span-7 bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0F2F6] text-xs text-[#5A6275]">
            <span>
              نمایش {paginatedMaps.length} از {filteredMaps.length} نقشه · صفحه {safePage} از {totalPages}
            </span>

            {/* Quick 1..15 direct jump strip inside a single stage */}
            {typeof selectedStage === 'number' && stageMaps.length === 15 && (
              <div className="flex flex-wrap items-center gap-1">
                {stageMaps.map((m) => {
                  const isSel = selectedMap.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      title={m.nameFa}
                      onClick={() => {
                        setSelectedMap(m);
                        const idxInFiltered = filteredMaps.findIndex((fm) => fm.id === m.id);
                        if (idxInFiltered >= 0) {
                          setPage(Math.floor(idxInFiltered / MAPS_PER_PAGE) + 1);
                        } else {
                          setDividerFilter('all');
                          setLayoutFilter('all');
                          setSearchQuery('');
                          setPage(Math.floor((m.stageMapIndex - 1) / MAPS_PER_PAGE) + 1);
                        }
                      }}
                      className={`w-6 h-6 rounded text-[10px] font-mono font-bold transition-colors ${
                        isSel
                          ? 'bg-[#E85D2A] text-white'
                          : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26]'
                      }`}
                    >
                      {m.stageMapIndex}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {paginatedMaps.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-bold text-[#181C26]">زمینی با این مشخصات پیدا نشد</p>
              <button
                type="button"
                onClick={() => {
                  setDividerFilter('all');
                  setLayoutFilter('all');
                  setSearchQuery('');
                  setPage(1);
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#F4F6F9] text-[#E85D2A] hover:bg-[#E8ECF2]"
              >
                نمایش همه زمین‌های این استیج
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {paginatedMaps.map((m) => {
                const isSelected = selectedMap.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMap(m)}
                    className={`text-right p-2 rounded-xl border transition-all flex flex-col gap-2 ${
                      isSelected
                        ? 'border-[#E85D2A] bg-[#FFF8F5] shadow-sm'
                        : 'border-[#E2E6EE] bg-white hover:border-[#CBD2DD] hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <div
                      className="w-full rounded-lg overflow-hidden aspect-[3/2] relative"
                      style={{
                        background: `radial-gradient(circle at 50% 45%, ${m.palette.waterColor}, ${m.palette.waterDeep})`,
                      }}
                    >
                      <MiniMapCanvas map={m} />
                    </div>
                    <div className="w-full">
                      <div className="flex items-center justify-between text-[10px] text-[#818A9D]">
                        <span className="font-mono">
                          S{m.stage}·{m.stageMapIndex}
                        </span>
                        <span className="truncate max-w-[115px]">{m.climateFa}</span>
                      </div>
                      <h3 className="text-xs font-bold text-[#181C26] truncate mt-0.5">
                        {m.nameFa}
                      </h3>
                      <p className="text-[10px] text-[#5A6275] truncate">
                        {m.layoutFa} · {m.dividerFa}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 border-t border-[#F0F2F6] text-xs">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold bg-[#F4F6F9] text-[#181C26] hover:bg-[#E8ECF2] disabled:opacity-40 disabled:pointer-events-none"
              >
                <ChevronRight className="w-4 h-4" />
                <span>صفحه قبل</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  let pageNum = i + 1;
                  if (totalPages > 7) {
                    const start = Math.max(1, Math.min(safePage - 3, totalPages - 6));
                    pageNum = start + i;
                  }
                  const active = pageNum === safePage;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setPage(pageNum)}
                      className={`w-7 h-7 rounded-md font-mono text-[11px] font-bold transition-colors ${
                        active
                          ? 'bg-[#E85D2A] text-white'
                          : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2]'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold bg-[#F4F6F9] text-[#181C26] hover:bg-[#E8ECF2] disabled:opacity-40 disabled:pointer-events-none"
              >
                <span>صفحه بعد</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Large Live Animated Inspector */}
        <div className="lg:col-span-6 xl:col-span-5 space-y-4">
          <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F2F6] gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold font-mono text-[#818A9D] shrink-0">
                  #{selectedMap.index}
                </span>
                <h3 className="font-bold text-[#181C26] truncate">{selectedMap.nameFa}</h3>
              </div>
              <span
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded text-white shrink-0"
                style={{ backgroundColor: activeStageMeta?.color ?? '#E85D2A' }}
              >
                {selectedMap.stageNameFa}
              </span>
            </div>

            {/* Top-down Terrain & Water Puddle Close-up Zoom Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-[#5A6275] flex items-center gap-1.5">
                <ZoomIn className="w-3.5 h-3.5 text-[#E85D2A]" />
                <span>نمای از بالا و بررسی جزئیات:</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-1 bg-[#F4F6F9] p-1 rounded-lg">
                  {(
                    [
                      { z: 1, label: 'کل نقشه' },
                      { z: 2.6, label: 'نمای جزیره' },
                      { z: 4.8, label: 'زوم جزئیات' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.z}
                      type="button"
                      onClick={() => setInspectorZoom(item.z)}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        inspectorZoom === item.z
                          ? 'bg-[#E85D2A] text-white shadow-xs'
                          : 'text-[#5A6275] hover:text-[#181C26]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleFocusTerrainFeature}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold bg-[#FAFBFD] border border-[#DDE2EA] text-[#181C26] hover:bg-[#F0F2F6] transition-colors"
                >
                  <Mountain className="w-3 h-3 text-[#E85D2A]" />
                  <Droplets className="w-3 h-3 text-[#0EA5E9]" />
                  <span>روی تپه و آبگیر</span>
                </button>
              </div>
            </div>

            {/* Live animated map preview (supports click-and-drag panning in zoomed 3D modes) */}
            <div className="relative rounded-xl overflow-hidden bg-[#1A2130] border border-[#DDE2EA]">
              <canvas
                ref={previewCanvasRef}
                onPointerDown={(e) => {
                  if (inspectorZoom === 1) return;
                  dragStateRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!dragStateRef.current.active || inspectorZoom === 1) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const viewWorldW = WORLD_W / inspectorZoom;
                  const viewWorldH = WORLD_H / inspectorZoom;
                  const dx = ((e.clientX - dragStateRef.current.lastX) / Math.max(1, rect.width)) * viewWorldW;
                  const dy = ((e.clientY - dragStateRef.current.lastY) / Math.max(1, rect.height)) * viewWorldH;
                  dragStateRef.current.lastX = e.clientX;
                  dragStateRef.current.lastY = e.clientY;
                  panRef.current = {
                    x: Math.max(viewWorldW * 0.5, Math.min(WORLD_W - viewWorldW * 0.5, panRef.current.x - dx)),
                    y: Math.max(viewWorldH * 0.5, Math.min(WORLD_H - viewWorldH * 0.5, panRef.current.y - dy)),
                  };
                }}
                onPointerUp={() => {
                  dragStateRef.current.active = false;
                }}
                onPointerCancel={() => {
                  dragStateRef.current.active = false;
                }}
                className={`w-full h-auto block ${
                  inspectorZoom > 1 ? 'cursor-grab active:cursor-grabbing touch-none' : ''
                }`}
                style={{ aspectRatio: `${WORLD_W} / ${WORLD_H}` }}
              />
              {inspectorZoom > 1 && (
                <div className="pointer-events-none absolute bottom-2 left-2 px-2 py-1 rounded bg-black/55 text-white text-[10px] font-medium flex items-center gap-1">
                  <Move className="w-3 h-3" />
                  <span>برای جابجایی روی نقشه بکشید</span>
                </div>
              )}
            </div>

            {/* Clean inline metadata summary (unboxed typographic hierarchy) */}
            <p className="text-[11px] font-semibold text-[#5A6275] leading-relaxed">
              اقلیم {selectedMap.climateFa} · شکل {selectedMap.layoutFa} · فضای بین جزایر{' '}
              {selectedMap.dividerFa}
            </p>

            {/* Dynamic Weather Controls */}
            <div className="bg-[#FAFBFD] border border-[#E2E6EE] rounded-lg p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#181C26] flex items-center gap-1.5">
                  <CloudRain className="w-4 h-4 text-[#E85D2A]" />
                  <span>افکت جوی و آب‌وهوا:</span>
                </span>
                <select
                  value={weatherOverride}
                  onChange={(e) => setWeatherOverride(e.target.value as MapWeatherKind | 'auto')}
                  className="bg-white border border-[#DDE2EA] rounded-md px-2.5 py-1 text-[11px] font-semibold text-[#181C26] focus:outline-none focus:border-[#E85D2A]"
                >
                  {WEATHER_PRESETS.map((wp) => (
                    <option key={wp.id} value={wp.id}>
                      {wp.labelFa}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'off', label: 'خاموش' },
                    { id: 'gentle', label: 'ملایم' },
                    { id: 'normal', label: 'متوسط' },
                    { id: 'intense', label: 'شدید' },
                  ] as const
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setWeatherIntensity(lvl.id)}
                    className={`flex-1 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                      weatherIntensity === lvl.id
                        ? 'bg-[#E85D2A] text-white'
                        : 'bg-white border border-[#DDE2EA] text-[#5A6275] hover:bg-[#F4F6F9]'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onSelectForArena(selectedMap)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg bg-[#E85D2A] text-white hover:bg-[#D14E1E] transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>اجرای این زمین در میدان تست زنده</span>
              </button>
              <button
                type="button"
                disabled={exportingMap}
                onClick={handleExportMap}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#181C26] text-white hover:bg-[#2B303E] transition-colors disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-[#E85D2A]" />
                <span>
                  {exportingMap
                    ? exportProgressText || 'در حال ساخت ZIP تایل‌شده…'
                    : 'خروجی تایل ۱۰۲۴ WebP بی‌افت (۱:۱ + برخورد + گودوت)'}
                </span>
              </button>
            </div>
          </div>

          {/* Details & Lore Card */}
          <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-3 text-xs">
            <h4 className="font-bold text-[#181C26] flex items-center gap-1.5">
              <Trees className="w-4 h-4 text-[#E85D2A]" />
              <span>مشخصات جزیره‌ها، اقلیم و پل‌ها</span>
            </h4>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">اقلیم نقشه:</span>
                <strong className="text-[#181C26]">{selectedMap.climateFa}</strong>
              </div>
              <div className="bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">شکل جزایر:</span>
                <strong className="text-[#181C26] truncate max-w-[120px]">{selectedMap.layoutFa}</strong>
              </div>
              <div className="bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">فضای میان جزایر:</span>
                <strong className="text-[#181C26]">{selectedMap.dividerFa}</strong>
              </div>
              <div className="bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">ساختارها:</span>
                <strong className="font-mono text-[#181C26]">
                  {selectedMap.features.ruinCount} بنا · {selectedMap.features.towerCount} برج
                </strong>
              </div>
              <div className="col-span-2 bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">اندازه جهان و راه ارتباطی:</span>
                <strong className="text-[#181C26]">
                  {WORLD_W}×{WORLD_H} · جزایر متصل با جاده و پل چوبی
                </strong>
              </div>
            </div>

            <div className="pt-2 border-t border-[#F0F2F6] flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
              <p className="text-[#5A6275] leading-relaxed">{selectedMap.loreFa}</p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#818A9D]">
              <Compass className="w-3.5 h-3.5" />
              <span>بخش‌های مجزای هر نقشه از طریق پل‌های چوبی و جاده‌های سنگ‌فرش به هم متصل هستند.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Staggered non-blocking miniature thumbnail renderer (max 1 canvas generated per animation frame) */
function MiniMapCanvas({ map }: { map: ArenaMapDefinition }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
    return scheduleThumbJob(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const tw = 210;
      const th = Math.round((tw * WORLD_H) / WORLD_W);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = tw * dpr;
      canvas.height = th * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cached = getCachedMapThumbnail(map, tw, th);
      ctx.drawImage(cached, 0, 0, tw, th);
      setReady(true);
    });
  }, [map]);

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full block transition-opacity duration-200 ${ready ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

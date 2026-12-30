import { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  Compass,
  Map as MapIcon,
  Play,
  Search,
  Shuffle,
  Sparkles,
  Trees,
} from 'lucide-react';
import { ARENA_MAPS_DATA, MAP_BIOMES } from '../data/arenaMaps';
import {
  WEATHER_PRESETS,
  WORLD_H,
  WORLD_W,
  WeatherIntensity,
  drawMapAnimatedOverlay,
  drawMapWaterAnimation,
  getCachedMapThumbnail,
  getMapWorldData,
} from '../engine/mapRenderer';
import { ArenaMapDefinition, MapBiome, MapWeatherKind } from '../types/map';

interface MapStudioViewProps {
  activeMapId?: string;
  onSelectForArena: (map: ArenaMapDefinition) => void;
}

const PREVIEW_W = 640;
const PREVIEW_H = Math.round((PREVIEW_W * WORLD_H) / WORLD_W);

export function MapStudioView({ activeMapId, onSelectForArena }: MapStudioViewProps) {
  const [selectedBiome, setSelectedBiome] = useState<MapBiome | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMap, setSelectedMap] = useState<ArenaMapDefinition>(
    () => ARENA_MAPS_DATA.find((m) => m.id === activeMapId) ?? ARENA_MAPS_DATA[0]
  );
  const [weatherOverride, setWeatherOverride] = useState<MapWeatherKind | 'auto'>('auto');
  const [weatherIntensity, setWeatherIntensity] = useState<WeatherIntensity>('normal');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const filteredMaps = ARENA_MAPS_DATA.filter((m) => {
    const matchBiome = selectedBiome === 'all' || m.biome === selectedBiome;
    const q = searchQuery.trim();
    const matchQuery =
      q === '' ||
      m.nameFa.includes(q) ||
      m.biomeFa.includes(q) ||
      m.layoutFa.includes(q) ||
      m.tagsFa.some((t) => t.includes(q));
    return matchBiome && matchQuery;
  });

  // Live animated inspector loop with weather & motes
  useEffect(() => {
    let rafId = 0;
    const loop = (now: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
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

          const cached = getCachedMapThumbnail(selectedMap, cw, ch);
          ctx.drawImage(cached, 0, 0, cw, ch);
          const world = getMapWorldData(selectedMap);
          ctx.save();
          ctx.scale(cw / WORLD_W, ch / WORLD_H);
          drawMapWaterAnimation(ctx, world, 0, 0, WORLD_W, WORLD_H, now * 0.001, true);
          ctx.restore();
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
  }, [selectedMap, weatherIntensity, weatherOverride]);

  const handleRandomMap = () => {
    const pool = filteredMaps.length > 0 ? filteredMaps : ARENA_MAPS_DATA;
    const next = pool[Math.floor(Math.random() * pool.length)];
    setSelectedMap(next);
  };

  const activeBiomeMeta = MAP_BIOMES.find((b) => b.id === selectedMap.biome);

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-6">
      {/* Biome Filter & Search Header */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#181C26] flex items-center gap-2">
              <MapIcon className="w-5 h-5 text-[#E85D2A]" />
              <span>استودیو ۱۵۰ مدل زمین بازی (فانتزی و تخیلی)</span>
            </h2>
            <p className="text-xs text-[#5A6275] mt-0.5">
              ۱۵۰ نقشه بزرگ ({WORLD_W}×{WORLD_H}) در ۱۰ اقلیم با جزئیات دقیق درختان، بوته‌ها، صخره‌ها، دریاچه‌ها، رودخانه و پل‌های قابل عبور، خانه‌ها و برج‌های ویران، جعبه‌ها و موانع فیزیکی
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-[230px]">
              <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#818A9D]" />
              <input
                type="text"
                placeholder="جستجو (پل، دریاچه، برج، برف، ساکورا…)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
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

        {/* 10 Biome Tabs */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-[#F0F2F6]">
          <button
            type="button"
            onClick={() => setSelectedBiome('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              selectedBiome === 'all'
                ? 'bg-[#181C26] text-white'
                : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26]'
            }`}
          >
            همه ۱۵۰ زمین ({ARENA_MAPS_DATA.length})
          </button>
          {MAP_BIOMES.map((biome) => {
            const count = ARENA_MAPS_DATA.filter((m) => m.biome === biome.id).length;
            const active = selectedBiome === biome.id;
            return (
              <button
                key={biome.id}
                type="button"
                onClick={() => setSelectedBiome(biome.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#E85D2A] text-white shadow-sm'
                    : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#FFFFFF' : biome.color }}
                />
                <span>
                  {biome.labelFa} ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Grid + Large Animated Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 150 Maps Grid */}
        <div className="lg:col-span-6 xl:col-span-7 bg-white border border-[#DDE2EA] rounded-xl p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0F2F6] mb-4 text-xs text-[#5A6275]">
            <span>نمایش {filteredMaps.length} زمین بازی</span>
            <span>کلیک روی هر زمین برای پیش‌نمایش زنده</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[680px] overflow-y-auto pl-1">
            {filteredMaps.map((m) => {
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
                  <div className="w-full rounded-lg overflow-hidden bg-[#1D2330] aspect-[3/2]">
                    <MiniMapCanvas map={m} />
                  </div>
                  <div className="w-full">
                    <div className="flex items-center justify-between text-[10px] text-[#818A9D]">
                      <span className="font-mono">#{m.index}</span>
                      <span className="truncate max-w-[100px]">{m.biomeFa}</span>
                    </div>
                    <h3 className="text-xs font-bold text-[#181C26] truncate mt-0.5">
                      {m.nameFa}
                    </h3>
                    <p className="text-[10px] text-[#5A6275] truncate">{m.layoutFa}</p>
                  </div>
                </button>
              );
            })}
          </div>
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
                style={{ backgroundColor: activeBiomeMeta?.color ?? '#E85D2A' }}
              >
                {selectedMap.biomeFa}
              </span>
            </div>

            {/* Live animated map preview */}
            <div className="relative rounded-xl overflow-hidden bg-[#1A2130] border border-[#DDE2EA]">
              <canvas
                ref={previewCanvasRef}
                className="w-full h-auto block"
                style={{ aspectRatio: `${WORLD_W} / ${WORLD_H}` }}
              />
            </div>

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

            {/* Feature Tags */}
            <div className="flex flex-wrap gap-1.5">
              {selectedMap.tagsFa.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#F4F6F9] text-[#181C26]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Action Button */}
            <button
              type="button"
              onClick={() => onSelectForArena(selectedMap)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg bg-[#E85D2A] text-white hover:bg-[#D14E1E] transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>اجرای این زمین در میدان تست زنده</span>
            </button>
          </div>

          {/* Details & Lore Card */}
          <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-3 text-xs">
            <h4 className="font-bold text-[#181C26] flex items-center gap-1.5">
              <Trees className="w-4 h-4 text-[#E85D2A]" />
              <span>جزئیات و عناصر محیطی نقشه</span>
            </h4>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">اندازه جهان:</span>
                <strong className="font-mono text-[#181C26]">
                  {WORLD_W}×{WORLD_H}
                </strong>
              </div>
              <div className="bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">چیدمان:</span>
                <strong className="text-[#181C26]">{selectedMap.layoutFa}</strong>
              </div>
              <div className="bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">خانه ویران:</span>
                <strong className="font-mono text-[#181C26]">{selectedMap.features.ruinCount}</strong>
              </div>
              <div className="bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">برج ویران:</span>
                <strong className="font-mono text-[#181C26]">{selectedMap.features.towerCount}</strong>
              </div>
              <div className="col-span-2 bg-[#F4F6F9] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#5A6275]">آب / پل و برخورد:</span>
                <strong className="text-[#181C26]">
                  {selectedMap.features.hasRiver
                    ? 'رودخانه + پل قابل عبور (موانع جامد)'
                    : selectedMap.features.hasLake
                      ? 'دریاچه غیرقابل عبور (موانع جامد)'
                      : 'خشکی با موانع جامد'}
                </strong>
              </div>
            </div>

            <div className="pt-2 border-t border-[#F0F2F6] flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-[#E85D2A] shrink-0 mt-0.5" />
              <p className="text-[#5A6275] leading-relaxed">{selectedMap.loreFa}</p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#818A9D]">
              <Compass className="w-3.5 h-3.5" />
              <span>تمام عناصر محیطی با ضخامت خط کارتونی ۰.۵ هماهنگ با کاراکترها و باس‌ها رسم شده‌اند.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Lightweight cached miniature thumbnail for each of the 150 maps */
function MiniMapCanvas({ map }: { map: ArenaMapDefinition }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const tw = 220;
    const th = Math.round((tw * WORLD_H) / WORLD_W);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = tw * dpr;
    canvas.height = th * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cached = getCachedMapThumbnail(map, tw, th);
    ctx.drawImage(cached, 0, 0, tw, th);
  }, [map]);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
}

import { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Crosshair,
  Download,
  Flame,
  Gauge,
  Heart,
  Pause,
  Play,
  RotateCw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { ENEMIES_DATA, ENEMY_CATEGORIES } from '../data/enemies';
import { DIRECTIONS } from '../data/presets';
import { downloadEntityZipBundle } from '../engine/assetExport';
import { drawEnemyFrame } from '../engine/enemyRenderer';
import { EnemyCategory, EnemyDefinition } from '../types/enemy';

interface EnemyStudioViewProps {
  onSelectForArena?: (enemy: EnemyDefinition) => void;
}

export function EnemyStudioView({ onSelectForArena }: EnemyStudioViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<EnemyCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEnemy, setSelectedEnemy] = useState<EnemyDefinition>(ENEMIES_DATA[0]);

  // Inspector turntable controls
  const [activeDir, setActiveDir] = useState<number>(2); // East (facing right)
  const [turntableRunning, setTurntableRunning] = useState(true);
  const [inspectorState, setInspectorState] = useState<'idle' | 'walk' | 'attack' | 'hit'>('walk');
  const [attackTriggerTime, setAttackTriggerTime] = useState(0);
  const [zoom, setZoom] = useState<number>(2.0);
  const [exportingEnemy, setExportingEnemy] = useState(false);

  const handleExportEnemy = async () => {
    try {
      setExportingEnemy(true);
      await downloadEntityZipBundle(selectedEnemy, 128, 16, false);
    } finally {
      setExportingEnemy(false);
    }
  };

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Filtered enemies
  const filteredEnemies = ENEMIES_DATA.filter((e) => {
    const matchCat = selectedCategory === 'all' || e.category === selectedCategory;
    const matchQuery =
      searchQuery.trim() === '' ||
      e.nameFa.includes(searchQuery) ||
      e.attackNameFa.includes(searchQuery) ||
      e.archetypeFa.includes(searchQuery);
    return matchCat && matchQuery;
  });

  // Turntable animation loop for inspector
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let frameClock = 0;
    let angleRad = DIRECTIONS[activeDir].angleRad;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      frameClock += dt * 36;

      if (turntableRunning) {
        angleRad = (angleRad + dt * 1.5) % (Math.PI * 2);
      } else {
        angleRad = DIRECTIONS[activeDir].angleRad;
      }

      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const w = 320;
          const h = 320;
          if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // Soft bright-slate studio floor with subtle spotlight so cartoon colors pop
          const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, w * 0.68);
          bgGrad.addColorStop(0, '#364159');
          bgGrad.addColorStop(0.62, '#242C3D');
          bgGrad.addColorStop(1, '#1A202E');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, w, h);

          // Subtle checker tiles
          ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
          for (let gx = 0; gx < w; gx += 32) {
            for (let gy = 0; gy < h; gy += 32) {
              if ((gx / 32 + gy / 32) % 2 === 0) {
                ctx.fillRect(gx, gy, 32, 32);
              }
            }
          }

          // Targeting reticle ring
          ctx.strokeStyle = `${selectedEnemy.energyColor}55`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, selectedEnemy.size * 1.6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          const attackProg =
            inspectorState === 'attack' ? Math.max(0, Math.sin(frameClock * 0.15)) : 0;

          // Render enemy with high-detail zoom scale
          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.scale(zoom, zoom);
          ctx.translate(-w / 2, -h / 2);

          drawEnemyFrame(
            ctx,
            w / 2,
            h / 2,
            selectedEnemy,
            activeDir,
            frameClock,
            angleRad,
            inspectorState,
            attackProg
          );
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [activeDir, turntableRunning, inspectorState, selectedEnemy, zoom]);

  const handleTestAttack = () => {
    setInspectorState('attack');
    setAttackTriggerTime(Date.now());
    window.setTimeout(() => {
      setInspectorState('walk');
    }, 1200);
  };

  const handleTestHit = () => {
    setInspectorState('hit');
    window.setTimeout(() => {
      setInspectorState('walk');
    }, 450);
  };

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-6">
      {/* Category Filter & Search Bar */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#181C26]">
              دایره‌المعارف و استودیو ۵۰ مدل دشمن (Bestiary)
            </h2>
            <p className="text-xs text-[#5A6275] mt-0.5">
              ۵۰ مدل منحصربه‌فرد با انیمیشن‌های تاپ‌داون ۸ جهت، مشخصات رزمی و شیوه حمله اختصاصی
            </p>
          </div>

          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#818A9D]" />
            <input
              type="text"
              placeholder="جستجو در نام، حمله، نوع دشمن…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-9 pl-4 py-2 text-xs bg-[#F4F6F9] border border-[#DDE2EA] rounded-lg focus:outline-none focus:border-[#E85D2A]"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-[#F0F2F6]">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#181C26] text-white'
                : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26]'
            }`}
          >
            همه ۵۰ دشمن ({ENEMIES_DATA.length})
          </button>
          {ENEMY_CATEGORIES.map((cat) => {
            const count = ENEMIES_DATA.filter((e) => e.category === cat.id).length;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#E85D2A] text-white shadow-sm'
                    : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span>
                  {cat.labelFa} ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Center: 50 Enemies Grid */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white border border-[#DDE2EA] rounded-xl p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0F2F6] mb-4 text-xs text-[#5A6275]">
            <span>نمایش {filteredEnemies.length} مدل دشمن</span>
            <span>کلیک روی هر دشمن برای مشاهده جزئیات ۳۶۰ درجه</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 max-h-[640px] overflow-y-auto pl-1">
            {filteredEnemies.map((enemy) => {
              const isSelected = selectedEnemy.id === enemy.id;
              return (
                <button
                  key={enemy.id}
                  type="button"
                  onClick={() => setSelectedEnemy(enemy)}
                  className={`text-right p-2.5 rounded-xl border transition-all flex flex-col items-center gap-2 group ${
                    isSelected
                      ? 'border-[#E85D2A] bg-[#FFF8F5] shadow-sm'
                      : 'border-[#E2E6EE] bg-white hover:border-[#CBD2DD] hover:bg-[#FAFBFD]'
                  }`}
                >
                  {/* Mini Canvas Thumbnail */}
                  <div className="w-16 h-16 rounded-lg bg-[#181C26] flex items-center justify-center overflow-hidden shrink-0">
                    <MiniEnemyCanvas enemy={enemy} />
                  </div>

                  {/* Card Info */}
                  <div className="w-full text-center">
                    <span className="text-[10px] font-mono text-[#818A9D] block">
                      #{enemy.index}
                    </span>
                    <h3 className="text-xs font-bold text-[#181C26] truncate">
                      {enemy.nameFa}
                    </h3>
                    <p className="text-[10px] text-[#5A6275] truncate mt-0.5">
                      {enemy.attackNameFa}
                    </p>
                  </div>

                  {/* Mini Badges */}
                  <div className="w-full flex items-center justify-between text-[10px] text-[#5A6275] pt-1 border-t border-[#F0F2F6]">
                    <span className="font-semibold">{enemy.archetypeFa}</span>
                    <span className="font-mono tabular-nums text-[#D9534F] font-bold">
                      {enemy.hp} HP
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Detailed 360° Inspector Panel */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
          <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F2F6]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono text-[#818A9D]">
                  #{selectedEnemy.index}
                </span>
                <h3 className="font-bold text-[#181C26]">{selectedEnemy.nameFa}</h3>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 bg-[#F4F6F9] rounded text-[#5A6275]">
                {selectedEnemy.archetypeFa}
              </span>
            </div>

            {/* 360° Interactive Canvas */}
            <div className="relative rounded-xl overflow-hidden bg-[#161B26] flex items-center justify-center p-3">
              <canvas
                ref={previewCanvasRef}
                className="w-full h-auto aspect-square max-w-[280px] block"
              />

              {/* Turntable Play/Pause overlay */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setTurntableRunning((r) => !r)}
                  className="p-1 rounded text-white/90 hover:text-white"
                  title={turntableRunning ? 'توقف چرخش' : 'چرخش خودکار'}
                >
                  {turntableRunning ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* Zoom Buttons overlay */}
              <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/60 backdrop-blur-sm rounded-lg p-1 text-[10px] font-mono text-white/80">
                {[1.2, 1.6, 2.0, 2.5].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoom(z)}
                    className={`px-1.5 py-0.5 rounded transition-colors ${
                      zoom === z ? 'bg-[#E85D2A] text-white font-bold' : 'hover:bg-white/20'
                    }`}
                  >
                    {z}x
                  </button>
                ))}
              </div>

              {/* Direction Indicator */}
              <div className="absolute bottom-3 left-3 text-[10px] text-white/70 bg-black/60 px-2 py-0.5 rounded">
                زاویه دید: {DIRECTIONS[activeDir].labelFa} ({DIRECTIONS[activeDir].code})
              </div>
            </div>

            {/* 8-Direction Quick Selector */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-[#5A6275] block">
                جهت‌های دستی دوربین:
              </span>
              <div className="grid grid-cols-4 gap-1 text-xs">
                {DIRECTIONS.map((dir, i) => (
                  <button
                    key={dir.code}
                    type="button"
                    onClick={() => {
                      setActiveDir(i);
                      setTurntableRunning(false);
                    }}
                    className={`py-1 text-[11px] font-bold rounded transition-colors ${
                      activeDir === i && !turntableRunning
                        ? 'bg-[#E85D2A] text-white'
                        : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2]'
                    }`}
                  >
                    {dir.code} ({dir.shortFa})
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons: Test Attack & Test Hit */}
            <div className="flex flex-col gap-2 pt-2 border-t border-[#F0F2F6]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleTestAttack}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#E85D2A] text-white hover:bg-[#D14E1E] transition-colors"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>شبیه‌سازی حمله</span>
                </button>
                <button
                  type="button"
                  onClick={handleTestHit}
                  className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26] transition-colors"
                >
                  تست ضربه
                </button>
              </div>

              {onSelectForArena && (
                <button
                  type="button"
                  onClick={() => onSelectForArena(selectedEnemy)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#181C26] text-white hover:bg-[#2B303E] transition-colors"
                >
                  <Swords className="w-3.5 h-3.5 text-[#E85D2A]" />
                  <span>نبرد با این دشمن در میدان تست زنده</span>
                </button>
              )}

              <button
                type="button"
                disabled={exportingEnemy}
                onClick={handleExportEnemy}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#E85D2A]/10 text-[#E85D2A] border border-[#E85D2A]/30 hover:bg-[#E85D2A]/15 transition-colors disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingEnemy ? 'در حال ساخت ZIP…' : 'خروجی ZIP این دشمن (۱۶ جهت + گودوت)'}</span>
              </button>
            </div>
          </div>

          {/* Combat Specs & Lore Card */}
          <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-3.5 text-xs">
            <h4 className="font-bold text-[#181C26] flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-[#E85D2A]" />
              <span>مشخصات شیوه حمله اختصاصی</span>
            </h4>

            <div className="bg-[#FAFBFD] border border-[#E2E6EE] rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between font-bold text-[#181C26]">
                <span>نام حمله: {selectedEnemy.attackNameFa}</span>
                <span className="text-[#E85D2A] font-mono">{selectedEnemy.damage} DMG</span>
              </div>
              <p className="text-[#5A6275] leading-relaxed">
                {selectedEnemy.attackDescFa}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EAEFF5] text-[11px] text-[#5A6275]">
                <div>
                  برد حمله: <strong className="font-mono text-[#181C26]">{selectedEnemy.attackRange}px</strong>
                </div>
                <div>
                  خنک‌شدن: <strong className="font-mono text-[#181C26]">{selectedEnemy.attackCooldown}s</strong>
                </div>
              </div>
            </div>

            {/* Basic Stats Grid */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 bg-[#F4F6F9] rounded-lg">
                <Heart className="w-3.5 h-3.5 text-[#D9534F] mx-auto mb-1" />
                <span className="text-[10px] text-[#5A6275] block">سلامتی</span>
                <span className="font-mono font-bold text-[#181C26]">{selectedEnemy.hp}</span>
              </div>
              <div className="p-2 bg-[#F4F6F9] rounded-lg">
                <Gauge className="w-3.5 h-3.5 text-[#00B4D8] mx-auto mb-1" />
                <span className="text-[10px] text-[#5A6275] block">سرعت</span>
                <span className="font-mono font-bold text-[#181C26]">{selectedEnemy.speed}</span>
              </div>
              <div className="p-2 bg-[#F4F6F9] rounded-lg">
                <Sparkles className="w-3.5 h-3.5 text-[#FFB703] mx-auto mb-1" />
                <span className="text-[10px] text-[#5A6275] block">امتیاز</span>
                <span className="font-mono font-bold text-[#181C26]">{selectedEnemy.scoreValue}</span>
              </div>
            </div>

            {/* Lore Card */}
            <div className="pt-2 border-t border-[#F0F2F6]">
              <span className="text-[11px] font-semibold text-[#818A9D] block mb-1">
                داستان و پرونده دشمن:
              </span>
              <p className="text-[#5A6275] text-[11px] leading-relaxed italic">
                «{selectedEnemy.loreFa}»
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Lightweight preview canvas for grid item */
function MiniEnemyCanvas({ enemy }: { enemy: EnemyDefinition }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 64 * dpr;
    canvas.height = 64 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bgGrad = ctx.createRadialGradient(32, 32, 4, 32, 32, 42);
    bgGrad.addColorStop(0, '#38435C');
    bgGrad.addColorStop(1, '#1E2536');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 64, 64);

    // Auto-fit scale so giant bosses don't clip and tiny swarmers stay crisp
    const fitScale = Math.max(0.56, Math.min(1.18, 22 / Math.max(14, enemy.size)));
    ctx.save();
    ctx.translate(32, 32);
    ctx.scale(fitScale, fitScale);
    ctx.translate(-32, -32);
    drawEnemyFrame(ctx, 32, 32, enemy, 1, 0, Math.PI / 6, 'idle');
    ctx.restore();
  }, [enemy]);

  return <canvas ref={canvasRef} className="w-16 h-16 block" />;
}

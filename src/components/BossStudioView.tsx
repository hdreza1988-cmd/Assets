import { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Crown,
  Download,
  Flame,
  Gauge,
  Heart,
  Pause,
  Play,
  Search,
  ShieldAlert,
  Sparkles,
  Swords,
} from 'lucide-react';
import { DRAGON_BOSSES_DATA, DRAGON_CLANS } from '../data/dragonBosses';
import { DIRECTIONS } from '../data/presets';
import {
  TelegraphedZone,
  buildTelegraphedZones,
  drawTelegraphedZone,
  getBossSpecialMeta,
} from '../engine/bossSpecials';
import { downloadEntityZipBundle } from '../engine/assetExport';
import { drawDragonBossFrame } from '../engine/dragonRenderer';
import { DragonBossDefinition, DragonClan } from '../types/dragon';
import { EnemyDefinition } from '../types/enemy';

interface BossStudioViewProps {
  onSelectForArena?: (boss: EnemyDefinition) => void;
}

export function BossStudioView({ onSelectForArena }: BossStudioViewProps) {
  const [selectedClan, setSelectedClan] = useState<DragonClan | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBoss, setSelectedBoss] = useState<DragonBossDefinition>(DRAGON_BOSSES_DATA[0]);

  // Inspector turntable controls
  const [activeDir, setActiveDir] = useState<number>(2); // East (facing right)
  const [turntableRunning, setTurntableRunning] = useState(true);
  const [inspectorState, setInspectorState] = useState<'idle' | 'walk' | 'attack' | 'hit'>('walk');
  const [zoom, setZoom] = useState<number>(1.2);
  const [exportingBoss, setExportingBoss] = useState(false);

  const handleExportBoss = async () => {
    try {
      setExportingBoss(true);
      await downloadEntityZipBundle(selectedBoss, 192, 16, true);
    } finally {
      setExportingBoss(false);
    }
  };

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateTimerRef = useRef<number | null>(null);
  const previewZonesRef = useRef<TelegraphedZone[]>([]);
  const previewAngleRef = useRef<number>(DIRECTIONS[2].angleRad);

  const filteredBosses = DRAGON_BOSSES_DATA.filter((b) => {
    const matchClan = selectedClan === 'all' || b.clan === selectedClan;
    const q = searchQuery.trim();
    const matchQuery =
      q === '' ||
      b.nameFa.includes(q) ||
      b.titleFa.includes(q) ||
      b.elementFa.includes(q) ||
      b.attackNameFa.includes(q) ||
      b.clanFa.includes(q);
    return matchClan && matchQuery;
  });

  useEffect(() => {
    return () => {
      if (stateTimerRef.current !== null) {
        window.clearTimeout(stateTimerRef.current);
      }
    };
  }, []);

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
        angleRad = (angleRad + dt * 1.15) % (Math.PI * 2);
      } else {
        angleRad = DIRECTIONS[activeDir].angleRad;
      }

      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const w = 340;
          const h = 340;
          if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // Bright radial-slate studio spotlight backdrop so cartoon dragons & glow pop
          const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, w * 0.72);
          bgGrad.addColorStop(0, '#3D4864');
          bgGrad.addColorStop(0.58, '#252E42');
          bgGrad.addColorStop(1, '#181E2C');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, w, h);

          // Subtle studio checker tiles
          ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
          for (let gx = 0; gx < w; gx += 34) {
            for (let gy = 0; gy < h; gy += 34) {
              if ((gx / 34 + gy / 34) % 2 === 0) {
                ctx.fillRect(gx, gy, 34, 34);
              }
            }
          }

          // Boss reticle ring tinted to dragon glow
          ctx.strokeStyle = `${selectedBoss.energyColor}55`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, Math.min(148, selectedBoss.size * 2.25 * zoom * 0.72), 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          const attackProg =
            inspectorState === 'attack' ? Math.max(0.15, Math.abs(Math.sin(frameClock * 0.14))) : 0;

          previewAngleRef.current = angleRad;

          // Update & draw telegraphed heavy special preview zones scaled neatly to fit inspector
          const nowSec = now * 0.001;
          previewZonesRef.current = previewZonesRef.current.filter((z) => {
            z.elapsed += dt;
            if (z.phase === 'warning' && z.elapsed >= z.warningTime) {
              z.phase = 'impact';
            }
            return z.elapsed < z.warningTime + z.impactTime;
          });

          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.scale(zoom, zoom);
          ctx.translate(-w / 2, -h / 2);

          for (const z of previewZonesRef.current) {
            drawTelegraphedZone(ctx, z, nowSec);
          }

          drawDragonBossFrame(
            ctx,
            w / 2,
            h / 2,
            selectedBoss,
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
  }, [activeDir, turntableRunning, inspectorState, selectedBoss, zoom]);

  const handleTestBreathAttack = () => {
    if (stateTimerRef.current !== null) window.clearTimeout(stateTimerRef.current);
    previewZonesRef.current = [];
    setInspectorState('attack');
    stateTimerRef.current = window.setTimeout(() => {
      setInspectorState('walk');
    }, 1500);
  };

  const handleTestHeavySpecial = () => {
    if (stateTimerRef.current !== null) window.clearTimeout(stateTimerRef.current);
    const w = 340;
    const h = 340;
    const cx = w / 2;
    const cy = h / 2;
    const ang = previewAngleRef.current;
    const targetX = cx + Math.cos(ang) * 78;
    const targetY = cy + Math.sin(ang) * 78;
    const { meta, zones } = buildTelegraphedZones(
      selectedBoss.index,
      selectedBoss,
      cx,
      cy,
      targetX,
      targetY,
      w,
      h
    );
    // Scale down geometry nicely to stay visible inside the 340x340 inspector frame
    const scaled = zones.map((z) => ({
      ...z,
      length: z.length * 0.36,
      halfWidth: z.halfWidth * 0.62,
      radius: z.shape === 'cone' ? z.radius * 0.56 : z.shape === 'ring' ? z.radius * 0.62 : z.radius * 0.65,
      x: z.shape === 'circle' ? cx + (z.x - cx) * 0.65 : cx,
      y: z.shape === 'circle' ? cy + (z.y - cy) * 0.65 : cy,
    }));
    previewZonesRef.current = scaled;
    setTurntableRunning(false);
    setInspectorState('attack');
    stateTimerRef.current = window.setTimeout(() => {
      setInspectorState('walk');
    }, (meta.warningTime + meta.impactTime) * 1000);
  };

  const handleTestHit = () => {
    if (stateTimerRef.current !== null) window.clearTimeout(stateTimerRef.current);
    setInspectorState('hit');
    stateTimerRef.current = window.setTimeout(() => {
      setInspectorState('walk');
    }, 450);
  };

  const activeClanMeta = DRAGON_CLANS.find((c) => c.id === selectedBoss.clan);
  const specialMeta = getBossSpecialMeta(selectedBoss);
  const heavyDmg = Math.max(24, Math.round(selectedBoss.damage * specialMeta.damageMultiplier));

  return (
    <div className="flex-1 min-w-0 p-4 lg:p-6 space-y-6">
      {/* Clan Filter & Search Bar */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#181C26] flex items-center gap-2">
              <Crown className="w-5 h-5 text-[#E85D2A]" />
              <span>استودیو ۵۰ باس اژدها (فانتزی و کارتونی)</span>
            </h2>
            <p className="text-xs text-[#5A6275] mt-0.5">
              ۵۰ مدل اژدهای فانتزی و تخیلی در ۵ طایفه با ضخامت خط کارتونی ۰.۵، بال‌های متحرک، هاله جادویی و نفس عنصری
            </p>
          </div>

          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#818A9D]" />
            <input
              type="text"
              placeholder="جستجو در نام، عنصر، طایفه، حمله…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-9 pl-4 py-2 text-xs bg-[#F4F6F9] border border-[#DDE2EA] rounded-lg focus:outline-none focus:border-[#E85D2A]"
            />
          </div>
        </div>

        {/* 5 Clan Tabs */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-[#F0F2F6]">
          <button
            type="button"
            onClick={() => setSelectedClan('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              selectedClan === 'all'
                ? 'bg-[#181C26] text-white'
                : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26]'
            }`}
          >
            همه ۵۰ اژدها ({DRAGON_BOSSES_DATA.length})
          </button>
          {DRAGON_CLANS.map((clan) => {
            const count = DRAGON_BOSSES_DATA.filter((b) => b.clan === clan.id).length;
            const active = selectedClan === clan.id;
            return (
              <button
                key={clan.id}
                type="button"
                onClick={() => setSelectedClan(clan.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#E85D2A] text-white shadow-sm'
                    : 'bg-[#F4F6F9] text-[#5A6275] hover:bg-[#E8ECF2] hover:text-[#181C26]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#FFFFFF' : clan.color }}
                />
                <span>
                  {clan.labelFa} ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Center: 50 Dragon Bosses Grid */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white border border-[#DDE2EA] rounded-xl p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0F2F6] mb-4 text-xs text-[#5A6275]">
            <span>نمایش {filteredBosses.length} باس اژدها</span>
            <span>کلیک روی هر اژدها برای بازرسی ۳۶۰ درجه و تست نفس</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 max-h-[680px] overflow-y-auto pl-1">
            {filteredBosses.map((boss) => {
              const isSelected = selectedBoss.id === boss.id;
              return (
                <button
                  key={boss.id}
                  type="button"
                  onClick={() => {
                    previewZonesRef.current = [];
                    setSelectedBoss(boss);
                  }}
                  className={`text-right p-2.5 rounded-xl border transition-all flex flex-col items-center gap-2 ${
                    isSelected
                      ? 'border-[#E85D2A] bg-[#FFF8F5] shadow-sm'
                      : 'border-[#E2E6EE] bg-white hover:border-[#CBD2DD] hover:bg-[#FAFBFD]'
                  }`}
                >
                  {/* Mini Canvas Thumbnail */}
                  <div className="w-[72px] h-[72px] rounded-lg bg-[#1A2130] flex items-center justify-center overflow-hidden shrink-0">
                    <MiniBossCanvas boss={boss} />
                  </div>

                  {/* Card Info */}
                  <div className="w-full text-center">
                    <span className="text-[10px] font-mono text-[#818A9D] block">
                      #{boss.index}
                    </span>
                    <h3 className="text-xs font-bold text-[#181C26] truncate">
                      {boss.nameFa}
                    </h3>
                    <p className="text-[10px] text-[#5A6275] truncate mt-0.5">
                      {boss.elementFa}
                    </p>
                  </div>

                  {/* Mini Badges */}
                  <div className="w-full flex items-center justify-between text-[10px] text-[#5A6275] pt-1 border-t border-[#F0F2F6] gap-1">
                    <span className="font-semibold truncate">{boss.titleFa}</span>
                    <span className="font-mono tabular-nums text-[#D9534F] font-bold shrink-0">
                      {boss.hp} HP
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
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F2F6] gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-bold font-mono text-[#818A9D] shrink-0">
                  #{selectedBoss.index}
                </span>
                <h3 className="font-bold text-[#181C26] truncate">{selectedBoss.nameFa}</h3>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 bg-[#F4F6F9] rounded text-[#5A6275] shrink-0">
                {selectedBoss.titleFa}
              </span>
            </div>

            {/* Clan & Element badges */}
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold text-white"
                style={{ backgroundColor: activeClanMeta?.color ?? '#E85D2A' }}
              >
                <Crown className="w-3 h-3" />
                <span>{selectedBoss.clanFa}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold bg-[#F4F6F9] text-[#181C26]">
                <Sparkles className="w-3 h-3 text-[#E85D2A]" />
                <span>عنصر: {selectedBoss.elementFa}</span>
              </span>
            </div>

            {/* 360° Interactive Canvas */}
            <div className="relative rounded-xl overflow-hidden bg-[#181E2C] flex items-center justify-center p-2.5">
              <canvas
                ref={previewCanvasRef}
                className="w-full h-auto aspect-square max-w-[300px] block"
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
                {[0.9, 1.2, 1.5, 1.9].map((z) => (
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
              <div className="absolute bottom-3 left-3 text-[10px] text-white/75 bg-black/60 px-2 py-0.5 rounded">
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

            {/* Action Buttons: Dragon Breath Attack, Heavy Telegraphed Special, Test Hit & Arena Fight */}
            <div className="flex flex-col gap-2 pt-2 border-t border-[#F0F2F6]">
              <button
                type="button"
                onClick={handleTestHeavySpecial}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-[#FFE066]" />
                <span>پیش‌نمایش حمله ویژه با اخطار ({specialMeta.labelFa})</span>
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleTestBreathAttack}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#E85D2A] text-white hover:bg-[#D14E1E] transition-colors"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>حمله معمولی</span>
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
                  onClick={() => onSelectForArena(selectedBoss)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#181C26] text-white hover:bg-[#2B303E] transition-colors"
                >
                  <Swords className="w-3.5 h-3.5 text-[#E85D2A]" />
                  <span>نبرد با این باس در میدان تست زنده</span>
                </button>
              )}

              <button
                type="button"
                disabled={exportingBoss}
                onClick={handleExportBoss}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#E85D2A]/10 text-[#E85D2A] border border-[#E85D2A]/30 hover:bg-[#E85D2A]/15 transition-colors disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingBoss ? 'در حال ساخت ZIP…' : 'خروجی ZIP این باس (۱۶ جهت + گودوت)'}</span>
              </button>
            </div>
          </div>

          {/* Combat Specs & Lore Card */}
          <div className="bg-white border border-[#DDE2EA] rounded-xl p-4 space-y-3.5 text-xs">
            <h4 className="font-bold text-[#181C26] flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-[#E85D2A]" />
              <span>مشخصات نفس و حمله ویژه باس</span>
            </h4>

            <div className="bg-[#FAFBFD] border border-[#E2E6EE] rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between font-bold text-[#181C26]">
                <span>حمله معمولی: {selectedBoss.attackNameFa}</span>
                <span className="text-[#E85D2A] font-mono">{selectedBoss.damage} DMG</span>
              </div>
              <p className="text-[#5A6275] leading-relaxed">
                {selectedBoss.attackDescFa}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EAEFF5] text-[11px] text-[#5A6275]">
                <div>
                  برد حمله: <strong className="font-mono text-[#181C26]">{selectedBoss.attackRange}px</strong>
                </div>
                <div>
                  خنک‌شدن: <strong className="font-mono text-[#181C26]">{selectedBoss.attackCooldown}s</strong>
                </div>
              </div>
            </div>

            {/* Heavy Special Attack Card */}
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between font-bold text-[#991B1B]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>حمله ویژه سنگین: {specialMeta.nameFa}</span>
                </span>
                <span className="font-mono text-[#B91C1C]">{heavyDmg} DMG</span>
              </div>
              <p className="text-[#7F1D1D] leading-relaxed">
                {specialMeta.descFa}
              </p>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#FECACA] text-[11px] text-[#7F1D1D]">
                <div>
                  الگو: <strong className="text-[#991B1B]">{specialMeta.labelFa}</strong>
                </div>
                <div>
                  اخطار: <strong className="font-mono text-[#991B1B]">{specialMeta.warningTime}s</strong>
                </div>
                <div>
                  کول‌داون: <strong className="font-mono text-[#991B1B]">{specialMeta.cooldown}s</strong>
                </div>
              </div>
            </div>

            {/* Basic Stats Grid */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 bg-[#F4F6F9] rounded-lg">
                <Heart className="w-3.5 h-3.5 text-[#D9534F] mx-auto mb-1" />
                <span className="text-[10px] text-[#5A6275] block">سلامتی</span>
                <span className="font-mono font-bold text-[#181C26]">{selectedBoss.hp}</span>
              </div>
              <div className="p-2 bg-[#F4F6F9] rounded-lg">
                <Gauge className="w-3.5 h-3.5 text-[#00B4D8] mx-auto mb-1" />
                <span className="text-[10px] text-[#5A6275] block">سرعت</span>
                <span className="font-mono font-bold text-[#181C26]">{selectedBoss.speed}</span>
              </div>
              <div className="p-2 bg-[#F4F6F9] rounded-lg">
                <Sparkles className="w-3.5 h-3.5 text-[#FFB703] mx-auto mb-1" />
                <span className="text-[10px] text-[#5A6275] block">امتیاز</span>
                <span className="font-mono font-bold text-[#181C26]">{selectedBoss.scoreValue}</span>
              </div>
            </div>

            {/* Lore Card */}
            <div className="pt-2 border-t border-[#F0F2F6]">
              <span className="text-[11px] font-semibold text-[#818A9D] block mb-1">
                افسانه و پرونده باس اژدها:
              </span>
              <p className="text-[#5A6275] text-[11px] leading-relaxed italic">
                «{selectedBoss.loreFa}»
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Lightweight auto-fit preview canvas so wide dragon wings never clip */
function MiniBossCanvas({ boss }: { boss: DragonBossDefinition }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 72;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bgGrad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size * 0.68);
    bgGrad.addColorStop(0, '#3C4762');
    bgGrad.addColorStop(1, '#1A2130');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Extra headroom for sweeping dragon wings, spear halos, and reaching claws
    const fitScale = Math.max(0.36, Math.min(0.62, 18.5 / Math.max(28, boss.size)));
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(fitScale, fitScale);
    ctx.translate(-size / 2, -size / 2);
    drawDragonBossFrame(ctx, size / 2, size / 2, boss, 1, 0, -Math.PI / 6, 'idle');
    ctx.restore();
  }, [boss]);

  return <canvas ref={canvasRef} className="w-[72px] h-[72px] block" />;
}

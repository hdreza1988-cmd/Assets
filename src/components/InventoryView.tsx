import { useEffect, useRef, useState } from 'react';
import { Check, Download, RotateCcw, RotateCw } from 'lucide-react';
import {
  applyEquipmentToConfig,
  EQUIPMENT_SLOT_META,
  getAggregatedEquipmentBonuses,
  getEquipmentBySlotForOwner,
  getEquipmentForOwner,
  RARITY_MAP,
  RARITY_TIERS,
} from '../data/equipment';
import { ANIMATION_MAP, CHARACTER_PRESETS, DIRECTIONS } from '../data/presets';
import { getWeaponsForOwner } from '../data/weapons';
import { downloadInventoryZipBundle } from '../engine/assetExport';
import { drawCharacterFrame, drawWeaponIcon } from '../engine/renderer';
import {
  AnimationState,
  CharacterConfig,
  EquipmentRarity,
  EquipmentSlot,
  PresetEquipment,
  PresetWeapon,
  WeaponMod,
  WeaponStyle,
} from '../types/character';

interface InventoryViewProps {
  config: CharacterConfig;
  activeOwnerId: string;
  onSelectCharacterInventory: (presetId: string) => void;
  onChange: (next: CharacterConfig) => void;
  onResetCharacterInventory: (ownerId: string) => void;
}

type InventoryFilter = 'all' | 'weapons' | EquipmentSlot;
type RarityFilter = 'all' | EquipmentRarity;

const PREVIEW_ANIMS: { id: AnimationState; labelFa: string }[] = [
  { id: 'idle', labelFa: 'ایستاده' },
  { id: 'walk', labelFa: 'حرکت' },
  { id: 'shoot', labelFa: 'شلیک' },
  { id: 'reload', labelFa: 'خشاب' },
];

function RarityCrestPattern({ rarity }: { rarity?: EquipmentRarity }) {
  if (!rarity || rarity === 'common') {
    return (
      <circle cx="20" cy="20" r="17" fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
    );
  }
  if (rarity === 'uncommon') {
    // Leaf-cut corner arcs
    return (
      <g stroke="#16A34A" strokeWidth="1.4" fill="none" opacity="0.6">
        <path d="M5 12 Q5 5 12 5" />
        <path d="M28 5 Q35 5 35 12" />
        <path d="M5 28 Q5 35 12 35" />
        <path d="M28 35 Q35 35 35 28" />
      </g>
    );
  }
  if (rarity === 'rare') {
    // Faceted diamond frame
    return (
      <polygon
        points="20,2 38,20 20,38 2,20"
        fill="none"
        stroke="#2563EB"
        strokeWidth="1.2"
        opacity="0.55"
      />
    );
  }
  if (rarity === 'epic') {
    // Arcane dual ring arcs
    return (
      <g stroke="#9333EA" fill="none" opacity="0.65">
        <circle cx="20" cy="20" r="17.5" strokeWidth="1.3" strokeDasharray="8 4" />
        <circle cx="20" cy="20" r="14.5" strokeWidth="0.9" />
      </g>
    );
  }
  if (rarity === 'legendary') {
    // Royal gilded octagon & corner pips
    return (
      <g stroke="#D97706" fill="none" opacity="0.72">
        <polygon points="12,3 28,3 37,12 37,28 28,37 12,37 3,28 3,12" strokeWidth="1.3" />
        <circle cx="20" cy="3" r="1.4" fill="#F59E0B" />
        <circle cx="20" cy="37" r="1.4" fill="#F59E0B" />
      </g>
    );
  }
  // Mythic: cosmic starlight aura + radiant compass rays
  return (
    <g opacity="0.85">
      <circle cx="20" cy="20" r="17.5" fill="none" stroke="#E11D48" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="14.5" fill="none" stroke="#F59E0B" strokeWidth="0.9" strokeDasharray="4 3" />
      <path d="M20 1 L21.6 5.4 L20 4.3 L18.4 5.4 Z" fill="#E11D48" />
      <path d="M20 39 L21.6 34.6 L20 35.7 L18.4 34.6 Z" fill="#E11D48" />
      <path d="M1 20 L5.4 18.4 L4.3 20 L5.4 21.6 Z" fill="#E11D48" />
      <path d="M39 20 L34.6 18.4 L35.7 20 L34.6 21.6 Z" fill="#E11D48" />
    </g>
  );
}

function GearSvgIcon({
  slot,
  primary,
  secondary,
  accent,
  rarity,
}: {
  slot: EquipmentSlot;
  primary: string;
  secondary: string;
  accent: string;
  rarity?: EquipmentRarity;
}) {
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
      <RarityCrestPattern rarity={rarity} />
      {slot === 'hat' && (
        <>
          <circle cx="20" cy="21" r="11" fill={primary} stroke="#1E2233" strokeWidth="1.7" />
          <path
            d="M11.5 18 Q20 11 28.5 18"
            fill="none"
            stroke={secondary}
            strokeWidth="3.0"
            strokeLinecap="round"
          />
          <circle cx="20" cy="14.5" r="3.0" fill={accent} stroke="#1E2233" strokeWidth="1.1" />
        </>
      )}
      {slot === 'shirt' && (
        <>
          <path
            d="M12.5 10.5 L8.5 16 L12 18.5 L13.5 16.8 L13.5 30 L26.5 30 L26.5 16.8 L28 18.5 L31.5 16 L27.5 10.5 L23 12.2 Q20 14 17 12.2 Z"
            fill={primary}
            stroke="#1E2233"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M16 12.2 L20 20 L24 12.2" fill="none" stroke={secondary} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="20" cy="21" r="2.1" fill={accent} />
        </>
      )}
      {slot === 'gloves' && (
        <>
          <rect x="9.5" y="13" width="8.5" height="13.5" rx="3.8" fill={primary} stroke="#1E2233" strokeWidth="1.5" />
          <rect x="22" y="13" width="8.5" height="13.5" rx="3.8" fill={primary} stroke="#1E2233" strokeWidth="1.5" />
          <rect x="9" y="21.5" width="9.5" height="4.8" rx="2" fill={secondary} stroke="#1E2233" strokeWidth="1.1" />
          <rect x="21.5" y="21.5" width="9.5" height="4.8" rx="2" fill={secondary} stroke="#1E2233" strokeWidth="1.1" />
          <circle cx="13.8" cy="17.2" r="1.5" fill={accent} />
          <circle cx="26.2" cy="17.2" r="1.5" fill={accent} />
        </>
      )}
      {slot === 'pants' && (
        <>
          <path
            d="M12.5 10.5 L27.5 10.5 L29.5 30 L21.8 30 L20 19 L18.2 30 L10.5 30 Z"
            fill={primary}
            stroke="#1E2233"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <rect x="12" y="9.5" width="16" height="3.8" rx="1.4" fill={secondary} stroke="#1E2233" strokeWidth="1.1" />
          <circle cx="20" cy="11.4" r="1.4" fill={accent} />
        </>
      )}
      {slot === 'shoes' && (
        <>
          <path
            d="M9.5 14 L17 14 L18 22 L27.5 23.8 Q31 24.8 31 27.5 L9.5 27.5 Z"
            fill={primary}
            stroke="#1E2233"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <rect x="9" y="13" width="8.5" height="3.8" rx="1.4" fill={secondary} stroke="#1E2233" strokeWidth="1.1" />
          <circle cx="13.2" cy="24.2" r="1.7" fill={accent} />
        </>
      )}
    </svg>
  );
}

function WeaponPreviewCanvas({
  shape,
  mod,
  bodyColor,
  trimColor,
  energyColor,
  outlineColor,
  size = 'md',
}: {
  shape: WeaponStyle;
  mod: WeaponMod;
  bodyColor: string;
  trimColor: string;
  energyColor: string;
  outlineColor?: string;
  size?: 'sm' | 'md';
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const w = size === 'sm' ? 52 : 62;
  const h = size === 'sm' ? 38 : 44;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawWeaponIcon(ctx, w, h, {
      weaponStyle: shape,
      weaponMod: mod,
      bodyColor,
      trimColor,
      energyColor,
      outlineColor,
    });
  }, [shape, mod, bodyColor, trimColor, energyColor, outlineColor, w, h]);

  return (
    <div
      className="shrink-0 rounded-lg bg-[#EDF2F8] border border-[#DCE3EE] flex items-center justify-center overflow-hidden"
      style={{ width: w, height: h }}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} style={{ width: w, height: h }} className="block" />
    </div>
  );
}

export function InventoryView({
  config,
  activeOwnerId,
  onSelectCharacterInventory,
  onChange,
  onResetCharacterInventory,
}: InventoryViewProps) {
  const [filter, setFilter] = useState<InventoryFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [previewAnim, setPreviewAnim] = useState<AnimationState>('idle');
  const [previewDir, setPreviewDir] = useState<number>(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef(config);
  const animRef = useRef(previewAnim);
  const dirRef = useRef(previewDir);
  configRef.current = config;
  animRef.current = previewAnim;
  dirRef.current = previewDir;

  const ownerPreset = CHARACTER_PRESETS.find((p) => p.id === activeOwnerId) ?? CHARACTER_PRESETS[0];
  const [exportingInv, setExportingInv] = useState(false);

  const handleExportOwnerInventory = async () => {
    try {
      setExportingInv(true);
      await downloadInventoryZipBundle([ownerPreset.id], 128);
    } finally {
      setExportingInv(false);
    }
  };
  const weapons = getWeaponsForOwner(ownerPreset.id);
  const allGear = getEquipmentForOwner(ownerPreset.id);

  const equippedWeapon =
    weapons.find((w) => w.id === config.weaponId) ?? weapons[0];
  const gearBonuses = getAggregatedEquipmentBonuses(config);

  const getEquippedForSlot = (slot: EquipmentSlot): PresetEquipment => {
    const slotList = getEquipmentBySlotForOwner(ownerPreset.id, slot);
    const idKey =
      slot === 'hat'
        ? config.hatId
        : slot === 'shirt'
          ? config.shirtId
          : slot === 'gloves'
            ? config.glovesId
            : slot === 'pants'
              ? config.pantsId
              : config.shoesId;
    return slotList.find((g) => g.id === idKey) ?? slotList[0];
  };

  const handleEquipWeapon = (wp: PresetWeapon) => {
    onChange({
      ...config,
      weaponOwnerId: wp.ownerId,
      weaponId: wp.id,
      weaponStyle: wp.shape,
      weaponMod: wp.mod,
      shotStyle: wp.shotStyle,
      weaponBodyColor: wp.bodyColor,
      weaponTrimColor: wp.trimColor,
      energyColor: wp.energyColor,
    });
  };

  const handleEquipGear = (item: PresetEquipment) => {
    onChange(applyEquipmentToConfig(config, item));
  };

  const handleEquipFullRaritySet = (rarity: EquipmentRarity) => {
    const matching = allGear.filter((g) => g.rarity === rarity);
    let next = { ...config };
    for (const item of matching) {
      next = applyEquipmentToConfig(next, item);
    }
    onChange(next);
  };

  // Smooth 60fps mannequin canvas preview
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const anim = animRef.current;
      const meta = ANIMATION_MAP[anim];
      if (meta.loop) {
        frame = (frame + dt * meta.defaultFps) % meta.frameCount;
      } else {
        frame = Math.min(meta.frameCount - 1, frame + dt * meta.defaultFps);
        if (frame >= meta.frameCount - 1) frame = 0;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const w = 320;
          const h = 230;
          if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          // Soft neutral backdrop grid for clear equipment readability
          ctx.fillStyle = '#F6F8FB';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = 'rgba(24, 28, 38, 0.04)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < w; gx += 24) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
            ctx.stroke();
          }
          for (let gy = 0; gy < h; gy += 24) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
            ctx.stroke();
          }

          drawCharacterFrame(
            ctx,
            w / 2,
            h / 2,
            210,
            configRef.current,
            anim,
            dirRef.current,
            frame
          );
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const visibleSlots =
    filter === 'all'
      ? EQUIPMENT_SLOT_META
      : filter === 'weapons'
        ? []
        : EQUIPMENT_SLOT_META.filter((m) => m.slot === filter);

  const showWeaponsSection = (filter === 'all' || filter === 'weapons') && rarityFilter === 'all';

  return (
    <div className="space-y-4">
      {/* Hero Inventory Switcher Strip — separate persistent inventory per character */}
      <div className="bg-white border border-[#DDE2EA] rounded-xl p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <h1 className="text-sm font-extrabold text-[#181C26]">
              اینونتوری اختصاصی هر کاراکتر
            </h1>
            <p className="text-xs text-[#5A6275] mt-0.5">
              هر کاراکتر دارای ۲۰ اسلحه مخصوص و ۳۰ قطعه تجهیزات در ۶ سطح کمیابی (معمولی تا اسطوره‌ای) با ذخیره‌سازی مجزا است
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={exportingInv}
              onClick={handleExportOwnerInventory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#E85D2A] hover:bg-[#D14E1E] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingInv ? 'در حال ساخت…' : `خروجی ZIP ${ownerPreset.name}`}</span>
            </button>
            <button
              type="button"
              onClick={() => onResetCharacterInventory(ownerPreset.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#3D4556] bg-[#F4F6F9] hover:bg-[#E7EBF2] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازنشانی اینونتوری {ownerPreset.name}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
          {CHARACTER_PRESETS.map((preset) => {
            const active = preset.id === ownerPreset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectCharacterInventory(preset.id)}
                className={`flex items-center gap-2 px-2.5 py-2 text-right rounded-lg border transition-colors ${
                  active
                    ? 'border-[#E85D2A] bg-[#E85D2A]/[0.07] text-[#181C26]'
                    : 'border-[#E5E9F0] bg-[#FAFBFD] text-[#3D4556] hover:border-[#C5CCD8]'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                  style={{ backgroundColor: preset.config.suitColor }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{preset.name}</div>
                  <div className="text-[11px] text-[#6D7688] truncate">{preset.roleFa}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Inventory Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-4 items-stretch">
        {/* Column 1: Live Character Mannequin & 6 Equipped Slots */}
        <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#181C26]">{ownerPreset.name}</h2>
              <p className="text-xs text-[#6D7688]">تجهیزات فعال کاراکتر</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPreviewDir((d) => (d + 7) % 8)}
                title="چرخش به راست"
                className="p-1.5 rounded-md bg-[#F4F6F9] hover:bg-[#E7EBF2] text-[#3D4556]"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#5A6275] px-1.5">
                {DIRECTIONS[previewDir].shortFa}
              </span>
              <button
                type="button"
                onClick={() => setPreviewDir((d) => (d + 1) % 8)}
                title="چرخش به چپ"
                className="p-1.5 rounded-md bg-[#F4F6F9] hover:bg-[#E7EBF2] text-[#3D4556]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[#E5E9F0] overflow-hidden bg-[#F6F8FB]">
            <canvas
              ref={canvasRef}
              width={320}
              height={230}
              className="w-full h-[230px] block"
            />
          </div>

          {/* Animation state toggle inside inventory preview */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#F4F6F9] rounded-lg">
            {PREVIEW_ANIMS.map((an) => {
              const active = previewAnim === an.id;
              return (
                <button
                  key={an.id}
                  type="button"
                  onClick={() => setPreviewAnim(an.id)}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#181C26] shadow-sm'
                      : 'text-[#5A6275] hover:text-[#181C26]'
                  }`}
                >
                  {an.labelFa}
                </button>
              );
            })}
          </div>

          {/* Active Loadout Slots (5 Equipment + Weapon) */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[#5A6275]">اسلات‌های تجهیز شده</h3>
            <div className="grid grid-cols-1 gap-1.5">
              {/* Active Weapon Slot */}
              <button
                type="button"
                onClick={() => {
                  setFilter('weapons');
                  setRarityFilter('all');
                }}
                className={`flex items-center justify-between gap-2.5 p-2 text-right rounded-lg border transition-colors ${
                  filter === 'weapons'
                    ? 'border-[#E85D2A] bg-[#E85D2A]/[0.06]'
                    : 'border-[#E5E9F0] bg-[#FAFBFD] hover:border-[#C5CCD8]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <WeaponPreviewCanvas
                    shape={equippedWeapon.shape}
                    mod={equippedWeapon.mod}
                    bodyColor={equippedWeapon.bodyColor}
                    trimColor={equippedWeapon.trimColor}
                    energyColor={equippedWeapon.energyColor}
                    outlineColor={config.outlineColor}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#6D7688]">سلاح فعال · {equippedWeapon.shotLabelFa}</div>
                    <div className="text-xs font-bold text-[#181C26] truncate">
                      {equippedWeapon.nameFa}
                    </div>
                  </div>
                </div>
                <span className="font-mono tabular-nums text-[11px] font-bold text-[#E85D2A] shrink-0">
                  #{String(equippedWeapon.index).padStart(2, '0')}
                </span>
              </button>

              {/* 5 Equipment Slots */}
              {EQUIPMENT_SLOT_META.map((meta) => {
                const eq = getEquippedForSlot(meta.slot);
                const rMeta = RARITY_MAP[eq.rarity];
                const selected = filter === meta.slot;
                return (
                  <button
                    key={meta.slot}
                    type="button"
                    onClick={() => setFilter(meta.slot)}
                    style={{
                      borderColor: selected ? '#E85D2A' : rMeta.borderColor,
                      backgroundColor: selected ? 'rgba(232,93,42,0.06)' : rMeta.tintBg,
                    }}
                    className="flex items-center justify-between gap-2.5 p-2 text-right rounded-lg border transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GearSvgIcon
                        slot={meta.slot}
                        primary={eq.primaryColor}
                        secondary={eq.secondaryColor}
                        accent={eq.accentColor}
                        rarity={eq.rarity}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] flex items-center gap-1.5">
                          <span className="text-[#6D7688]">{meta.labelFa}</span>
                          <span aria-hidden="true" className="text-[#A0A8B8]">·</span>
                          <span className="font-bold" style={{ color: rMeta.textColor }}>
                            {rMeta.labelFa}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#181C26] truncate">{eq.nameFa}</div>
                        <div className="text-[10px] text-[#5A6275] truncate tabular-nums">
                          زره +{eq.stats.armor} · جان +{eq.stats.maxHpBonus}
                          {eq.stats.moveSpeedPct > 0 ? ` · سرعت +${eq.stats.moveSpeedPct}%` : ''}
                          {eq.stats.attackPowerPct > 0 ? ` · قدرت +${eq.stats.attackPowerPct}%` : ''}
                        </div>
                      </div>
                    </div>
                    <span
                      className="font-mono tabular-nums text-[11px] font-bold shrink-0"
                      style={{ color: rMeta.textColor }}
                    >
                      {eq.index}/6
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Weapon Combat Stats Breakdown */}
          <div className="rounded-lg border border-[#E5E9F0] bg-[#FAFBFD] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#181C26]">مشخصات رزمی سلاح فعال</span>
              <span className="font-mono tabular-nums text-[11px] font-extrabold text-[#E85D2A]">
                قدرت کل {equippedWeapon.stats.powerRating}
              </span>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div>
                <div className="flex items-center justify-between text-[#4D5566] mb-0.5">
                  <span>قدرت شلیک</span>
                  <span className="font-mono tabular-nums font-bold text-[#181C26]">
                    {equippedWeapon.stats.damage}
                    {equippedWeapon.stats.pellets > 1
                      ? ` (${Math.round(equippedWeapon.stats.damage / equippedWeapon.stats.pellets)}×${equippedWeapon.stats.pellets})`
                      : ''}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#E5E9F0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#E85D2A]"
                    style={{ width: `${Math.min(100, Math.round((equippedWeapon.stats.damage / 80) * 100))}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[#4D5566] mb-0.5">
                  <span>سرعت شلیک</span>
                  <span className="font-mono tabular-nums font-bold text-[#181C26]">
                    {equippedWeapon.stats.fireRate} تیر/ثانیه
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#E5E9F0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2563EB]"
                    style={{ width: `${Math.min(100, Math.round((equippedWeapon.stats.fireRate / 10) * 100))}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[#4D5566] mb-0.5">
                  <span>سرعت لودینگ (ریلود)</span>
                  <span className="font-mono tabular-nums font-bold text-[#181C26]">
                    {equippedWeapon.stats.reloadTime} ثانیه
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#E5E9F0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#16A34A]"
                    style={{
                      width: `${Math.max(18, Math.min(100, Math.round(((2.5 - equippedWeapon.stats.reloadTime) / 1.85) * 100)))}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-[#E5E9F0] text-center">
              <div className="rounded bg-white px-1.5 py-1 border border-[#ECEFF4]">
                <div className="text-[10px] text-[#6D7688]">خشاب</div>
                <div className="text-[11px] font-mono tabular-nums font-bold text-[#181C26]">
                  {equippedWeapon.stats.magazineSize} تیر
                </div>
              </div>
              <div className="rounded bg-white px-1.5 py-1 border border-[#ECEFF4]">
                <div className="text-[10px] text-[#6D7688]">کریتیکال</div>
                <div className="text-[11px] font-mono tabular-nums font-bold text-[#181C26]">
                  {equippedWeapon.stats.critChance}%
                </div>
              </div>
              <div className="rounded bg-white px-1.5 py-1 border border-[#ECEFF4]">
                <div className="text-[10px] text-[#6D7688]">سرعت تیر</div>
                <div className="text-[11px] font-mono tabular-nums font-bold text-[#181C26]">
                  {equippedWeapon.stats.bulletSpeed}
                </div>
              </div>
            </div>

            <div className="text-[11px] font-semibold text-[#B44118] bg-[#E85D2A]/[0.08] rounded-md px-2.5 py-1.5">
              ویژگی خاص: {equippedWeapon.stats.specialLabelFa}
            </div>
          </div>

          {/* Aggregated Active Equipment Bonuses */}
          <div className="rounded-lg border border-[#E5E9F0] bg-[#FAFBFD] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#181C26]">مجموع خواص تجهیزات فعال</span>
              <span className="font-mono tabular-nums text-[11px] font-extrabold text-[#2563EB]">
                میانگین PWR {gearBonuses.gearPowerRating}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded bg-white px-1.5 py-1 border border-[#ECEFF4]">
                <div className="text-[10px] text-[#6D7688]">زره کل</div>
                <div className="text-[11px] font-mono tabular-nums font-bold text-[#181C26]">
                  +{gearBonuses.totalArmor}
                </div>
              </div>
              <div className="rounded bg-white px-1.5 py-1 border border-[#ECEFF4]">
                <div className="text-[10px] text-[#6D7688]">افزایش جان</div>
                <div className="text-[11px] font-mono tabular-nums font-bold text-[#16A34A]">
                  +{gearBonuses.totalMaxHpBonus} HP
                </div>
              </div>
              <div className="rounded bg-white px-1.5 py-1 border border-[#ECEFF4]">
                <div className="text-[10px] text-[#6D7688]">سرعت حرکت</div>
                <div className="text-[11px] font-mono tabular-nums font-bold text-[#2563EB]">
                  +{gearBonuses.totalMoveSpeedPct}%
                </div>
              </div>
              <div className="rounded bg-white px-1.5 py-1 border border-[#ECEFF4]">
                <div className="text-[10px] text-[#6D7688]">تقویت قدرت</div>
                <div className="text-[11px] font-mono tabular-nums font-bold text-[#E85D2A]">
                  +{gearBonuses.totalAttackPowerPct}%
                </div>
              </div>
              <div className="rounded bg-white px-1.5 py-1 border border-[#ECEFF4]">
                <div className="text-[10px] text-[#6D7688]">سرعت ریلود</div>
                <div className="text-[11px] font-mono tabular-nums font-bold text-[#7E22CE]">
                  +{gearBonuses.totalReloadSpeedPct}%
                </div>
              </div>
              <div className="rounded bg-white px-1.5 py-1 border border-[#ECEFF4]">
                <div className="text-[10px] text-[#6D7688]">شانس کریت</div>
                <div className="text-[11px] font-mono tabular-nums font-bold text-[#B45309]">
                  +{gearBonuses.totalCritBonusPct}%
                </div>
              </div>
            </div>

            {gearBonuses.activeTraitsFa.length > 0 ? (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {gearBonuses.activeTraitsFa.map((tr, i) => (
                  <span
                    key={`${tr}-${i}`}
                    className="text-[10px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded px-2 py-0.5"
                  >
                    {tr}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-[#6D7688]">
                تجهیزات سطح غیرمعمولی به بالا دارای ویژگی‌های ویژه فعال هستند.
              </div>
            )}
          </div>
        </section>

        {/* Column 2: Inventory Items Grid (Weapons + 6 Rarity Equipment Tiers) */}
        <section className="bg-white border border-[#DDE2EA] rounded-xl p-4 flex flex-col gap-4">
          <div className="space-y-3 border-b border-[#ECEFF4] pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#181C26]">
                  انبار تجهیزات و زرادخانه {ownerPreset.name}
                </h2>
                <p className="text-xs text-[#6D7688] mt-0.5 tabular-nums">
                  ۲۰ سلاح اختصاصی و {allGear.length} قطعه تجهیزات در ۶ سطح کمیابی
                </p>
              </div>

              {/* Category Filter Controls */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F6F9] rounded-lg">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === 'all'
                      ? 'bg-white text-[#181C26] shadow-sm'
                      : 'text-[#5A6275] hover:text-[#181C26]'
                  }`}
                >
                  همه
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilter('weapons');
                    setRarityFilter('all');
                  }}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === 'weapons'
                      ? 'bg-white text-[#181C26] shadow-sm'
                      : 'text-[#5A6275] hover:text-[#181C26]'
                  }`}
                >
                  سلاح‌ها (۲۰)
                </button>
                {EQUIPMENT_SLOT_META.map((meta) => (
                  <button
                    key={meta.slot}
                    type="button"
                    onClick={() => setFilter(meta.slot)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      filter === meta.slot
                        ? 'bg-white text-[#181C26] shadow-sm'
                        : 'text-[#5A6275] hover:text-[#181C26]'
                    }`}
                  >
                    {meta.labelFa} (۶)
                  </button>
                ))}
              </div>
            </div>

            {/* 6 Rarity Tier Filter & Quick Full-Set Action */}
            {filter !== 'weapons' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRarityFilter('all')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                      rarityFilter === 'all'
                        ? 'bg-[#181C26] text-white border-[#181C26]'
                        : 'bg-white text-[#5A6275] border-[#E2E6EE] hover:border-[#C5CCD8]'
                    }`}
                  >
                    همه سطوح
                  </button>
                  {RARITY_TIERS.map((tier) => {
                    const active = rarityFilter === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setRarityFilter(tier.id)}
                        style={{
                          borderColor: active ? tier.textColor : tier.borderColor,
                          backgroundColor: active ? tier.tintBg : '#FFFFFF',
                          color: tier.textColor,
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-md border transition-colors whitespace-nowrap"
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: tier.swatchColor }}
                        />
                        <span>{tier.labelFa}</span>
                      </button>
                    );
                  })}
                </div>

                {rarityFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => handleEquipFullRaritySet(rarityFilter)}
                    style={{
                      backgroundColor: RARITY_MAP[rarityFilter].tintBg,
                      borderColor: RARITY_MAP[rarityFilter].textColor,
                      color: RARITY_MAP[rarityFilter].textColor,
                    }}
                    className="px-3 py-1 text-xs font-bold rounded-md border transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    تجهیز ست کامل {RARITY_MAP[rarityFilter].labelFa}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="space-y-6">
            {/* Equipment Categories (6 Rarity Models each for Hat, Shirt, Gloves, Pants, Shoes) */}
            {visibleSlots.map((meta) => {
              const items = getEquipmentBySlotForOwner(ownerPreset.id, meta.slot).filter(
                (item) => rarityFilter === 'all' || item.rarity === rarityFilter
              );
              const equipped = getEquippedForSlot(meta.slot);
              return (
                <div key={meta.slot} className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#181C26]">
                      {meta.shortFa}
                    </h3>
                    <span className="text-xs text-[#6D7688] tabular-nums">
                      ۶ سطح کمیابی مخصوص {ownerPreset.name}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-2.5">
                    {items.map((item) => {
                      const isEquipped = equipped.id === item.id;
                      const rMeta = RARITY_MAP[item.rarity];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleEquipGear(item)}
                          style={{
                            borderColor: isEquipped ? '#E85D2A' : rMeta.borderColor,
                            backgroundColor: isEquipped ? '#FFFFFF' : rMeta.tintBg,
                          }}
                          className={`relative flex flex-col justify-between gap-2 p-2.5 text-right rounded-lg border transition-all ${
                            isEquipped ? 'ring-2 ring-[#E85D2A]/25 shadow-sm' : 'hover:brightness-[0.98]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 w-full">
                            <GearSvgIcon
                              slot={meta.slot}
                              primary={item.primaryColor}
                              secondary={item.secondaryColor}
                              accent={item.accentColor}
                              rarity={item.rarity}
                            />
                            <div className="text-left">
                              <div
                                className="text-[11px] font-extrabold leading-tight"
                                style={{ color: rMeta.textColor }}
                              >
                                {rMeta.labelFa}
                              </div>
                              <div className="font-mono tabular-nums text-[10px] text-[#6D7688] mt-0.5">
                                #{item.index}
                              </div>
                            </div>
                          </div>

                          <div className="min-w-0 w-full">
                            <div className="text-xs font-bold text-[#181C26] truncate">
                              {item.nameFa}
                            </div>
                            <div className="text-[11px] text-[#6D7688] mt-0.5 truncate">
                              {rMeta.patternLabelFa} · {item.styleLabelFa}
                            </div>
                          </div>

                          {/* Equipment Stat Chips */}
                          <div className="grid grid-cols-2 gap-1 w-full text-center">
                            <div className="rounded bg-white/85 px-1.5 py-0.5 border border-black/5">
                              <span className="text-[9px] text-[#6D7688]">زره </span>
                              <span className="text-[10px] font-mono tabular-nums font-bold text-[#181C26]">
                                +{item.stats.armor}
                              </span>
                            </div>
                            <div className="rounded bg-white/85 px-1.5 py-0.5 border border-black/5">
                              <span className="text-[9px] text-[#6D7688]">جان </span>
                              <span className="text-[10px] font-mono tabular-nums font-bold text-[#16A34A]">
                                +{item.stats.maxHpBonus}
                              </span>
                            </div>
                            {item.stats.attackPowerPct > 0 && (
                              <div className="rounded bg-white/85 px-1.5 py-0.5 border border-black/5">
                                <span className="text-[9px] text-[#6D7688]">قدرت </span>
                                <span className="text-[10px] font-mono tabular-nums font-bold text-[#E85D2A]">
                                  +{item.stats.attackPowerPct}%
                                </span>
                              </div>
                            )}
                            {item.stats.moveSpeedPct > 0 && (
                              <div className="rounded bg-white/85 px-1.5 py-0.5 border border-black/5">
                                <span className="text-[9px] text-[#6D7688]">سرعت </span>
                                <span className="text-[10px] font-mono tabular-nums font-bold text-[#2563EB]">
                                  +{item.stats.moveSpeedPct}%
                                </span>
                              </div>
                            )}
                            {item.stats.reloadSpeedPct > 0 && (
                              <div className="rounded bg-white/85 px-1.5 py-0.5 border border-black/5">
                                <span className="text-[9px] text-[#6D7688]">ریلود </span>
                                <span className="text-[10px] font-mono tabular-nums font-bold text-[#7E22CE]">
                                  +{item.stats.reloadSpeedPct}%
                                </span>
                              </div>
                            )}
                            {item.stats.critBonusPct > 0 && (
                              <div className="rounded bg-white/85 px-1.5 py-0.5 border border-black/5">
                                <span className="text-[9px] text-[#6D7688]">کریت </span>
                                <span className="text-[10px] font-mono tabular-nums font-bold text-[#B45309]">
                                  +{item.stats.critBonusPct}%
                                </span>
                              </div>
                            )}
                          </div>

                          <div
                            className="text-[10px] font-semibold truncate w-full px-1.5 py-0.5 rounded bg-white/75"
                            style={{ color: rMeta.textColor }}
                          >
                            {item.stats.specialLabelFa}
                          </div>

                          <div
                            className="flex items-center justify-between gap-2 pt-1.5 border-t w-full"
                            style={{ borderColor: rMeta.borderColor }}
                          >
                            <span
                              className="text-[11px] font-bold inline-flex items-center gap-1"
                              style={{ color: isEquipped ? '#E85D2A' : rMeta.textColor }}
                            >
                              {isEquipped && <Check className="w-3 h-3" />}
                              <span>{isEquipped ? 'تجهیز شده' : 'انتخاب'}</span>
                            </span>
                            <span className="font-mono tabular-nums text-[10px] font-bold text-[#5A6275]">
                              PWR {item.stats.powerRating}
                            </span>
                            <div className="flex items-center gap-1" aria-hidden="true">
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: item.primaryColor }}
                              />
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: item.secondaryColor }}
                              />
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: item.accentColor }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Character's 20 Dedicated Weapons inside Inventory */}
            {showWeaponsSection && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#181C26]">
                    سلاح‌های اختصاصی {ownerPreset.name}
                  </h3>
                  <span className="text-xs text-[#6D7688] tabular-nums">
                    ۲۰ تفنگ مخصوص · کلیک برای تجهیز
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-2.5">
                  {weapons.map((wp) => {
                    const isEquipped = equippedWeapon.id === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => handleEquipWeapon(wp)}
                        className={`flex flex-col justify-between gap-2 p-2.5 text-right rounded-lg border transition-colors ${
                          isEquipped
                            ? 'border-[#E85D2A] bg-[#E85D2A]/[0.06] ring-1 ring-[#E85D2A]/25'
                            : 'border-[#E5E9F0] bg-[#FAFBFD] hover:border-[#C5CCD8]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 w-full">
                          <div className="flex items-center gap-2 min-w-0">
                            <WeaponPreviewCanvas
                              shape={wp.shape}
                              mod={wp.mod}
                              bodyColor={wp.bodyColor}
                              trimColor={wp.trimColor}
                              energyColor={wp.energyColor}
                              outlineColor={config.outlineColor}
                              size="md"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#181C26] truncate">
                                {wp.nameFa}
                              </div>
                              <div className="text-[11px] text-[#6D7688] mt-0.5 flex items-center gap-1">
                                <span className="font-mono tabular-nums font-bold">
                                  #{String(wp.index).padStart(2, '0')}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{wp.shotLabelFa}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span
                              className={`text-[11px] font-semibold inline-flex items-center gap-0.5 ${
                                isEquipped ? 'text-[#E85D2A]' : 'text-[#5A6275]'
                              }`}
                            >
                              {isEquipped && <Check className="w-3 h-3" />}
                              <span>{isEquipped ? 'فعال' : 'انتخاب'}</span>
                            </span>
                            <div className="flex items-center gap-1" aria-hidden="true">
                              <span
                                className="w-2 h-2 rounded-full border border-black/15"
                                style={{ backgroundColor: wp.bodyColor }}
                              />
                              <span
                                className="w-2 h-2 rounded-full border border-black/15"
                                style={{ backgroundColor: wp.trimColor }}
                              />
                              <span
                                className="w-2 h-2 rounded-full border border-black/15"
                                style={{ backgroundColor: wp.energyColor }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-1 w-full text-center">
                          <div className="rounded bg-white px-1 py-1 border border-[#ECEFF4]">
                            <div className="text-[9px] text-[#6D7688]">قدرت</div>
                            <div className="text-[11px] font-mono tabular-nums font-bold text-[#181C26]">
                              {wp.stats.damage}
                            </div>
                          </div>
                          <div className="rounded bg-white px-1 py-1 border border-[#ECEFF4]">
                            <div className="text-[9px] text-[#6D7688]">شلیک/ث</div>
                            <div className="text-[11px] font-mono tabular-nums font-bold text-[#181C26]">
                              {wp.stats.fireRate}
                            </div>
                          </div>
                          <div className="rounded bg-white px-1 py-1 border border-[#ECEFF4]">
                            <div className="text-[9px] text-[#6D7688]">لودینگ</div>
                            <div className="text-[11px] font-mono tabular-nums font-bold text-[#181C26]">
                              {wp.stats.reloadTime}s
                            </div>
                          </div>
                          <div className="rounded bg-white px-1 py-1 border border-[#ECEFF4]">
                            <div className="text-[9px] text-[#6D7688]">خشاب</div>
                            <div className="text-[11px] font-mono tabular-nums font-bold text-[#181C26]">
                              {wp.stats.magazineSize}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#ECEFF4] w-full text-[10px]">
                          <span className="text-[#5A6275] truncate">{wp.stats.specialLabelFa}</span>
                          <span className="font-mono tabular-nums font-bold text-[#E85D2A] shrink-0">
                            PWR {wp.stats.powerRating}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

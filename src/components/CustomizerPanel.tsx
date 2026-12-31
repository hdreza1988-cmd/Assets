import { ChevronLeft, ChevronRight, RotateCcw, Shuffle } from 'lucide-react';
import {
  BACK_STYLES,
  CHARACTER_PRESETS,
  HEAD_STYLES,
} from '../data/presets';
import { getWeaponsForOwner } from '../data/weapons';
import {
  BackStyle,
  CellSize,
  CharacterConfig,
  HeadStyle,
  PresetWeapon,
} from '../types/character';

interface CustomizerPanelProps {
  config: CharacterConfig;
  cellSize: CellSize;
  onChange: (next: CharacterConfig) => void;
  onCellSizeChange: (size: CellSize) => void;
  onSelectPreset: (presetId: string) => void;
  onRandomize: () => void;
  onReset: () => void;
}

const CELL_SIZES: CellSize[] = [64, 96, 128, 192, 256];

const COLOR_FIELDS: { key: keyof CharacterConfig; label: string }[] = [
  { key: 'suitColor', label: 'رنگ لباس' },
  { key: 'trimColor', label: 'تزئین و دستکش' },
  { key: 'headColor', label: 'کلاه / مو' },
  { key: 'visorColor', label: 'ویزور / عینک' },
  { key: 'energyColor', label: 'نور انرژی تفنگ' },
  { key: 'weaponBodyColor', label: 'بدنه تفنگ' },
  { key: 'packColor', label: 'کوله / شنل' },
  { key: 'skinColor', label: 'رنگ پوست' },
];

export function CustomizerPanel({
  config,
  cellSize,
  onChange,
  onCellSizeChange,
  onSelectPreset,
  onRandomize,
  onReset,
}: CustomizerPanelProps) {
  const updateField = <K extends keyof CharacterConfig>(key: K, value: CharacterConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const ownerId =
    config.weaponOwnerId ?? (config.id !== 'custom' ? config.id : 'celestial');
  const ownerPreset = CHARACTER_PRESETS.find((p) => p.id === ownerId) ?? CHARACTER_PRESETS[0];
  const weapons = getWeaponsForOwner(ownerPreset.id);
  const currentWeaponIdx = Math.max(
    0,
    weapons.findIndex((w) => w.id === config.weaponId)
  );

  const selectWeapon = (wp: PresetWeapon) => {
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

  const cycleWeapon = (delta: number) => {
    const nextIdx = (currentWeaponIdx + delta + weapons.length) % weapons.length;
    selectWeapon(weapons[nextIdx]);
  };

  return (
    <aside className="w-full lg:w-[310px] xl:w-[330px] shrink-0 bg-white border-b lg:border-b-0 lg:border-l border-[#DDE2EA] flex flex-col">
      <div className="p-4 border-b border-[#ECEFF4] flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#181C26]">شخصی‌سازی کاراکتر</h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRandomize}
            title="ترکیب تصادفی"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#3D4556] bg-[#F4F6F9] hover:bg-[#E8ECF2] rounded-md transition-colors whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>تصادفی</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            title="بازنشانی تنظیمات"
            className="inline-flex items-center justify-center p-1.5 text-[#5A6275] hover:text-[#181C26] hover:bg-[#F4F6F9] rounded-md transition-colors"
            aria-label="بازنشانی تنظیمات"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-5 overflow-y-auto lg:max-h-[calc(100vh-4rem)]">
        {/* Presets */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-[#5A6275]">قالب‌های آماده</h3>
          <div className="grid grid-cols-2 gap-2">
            {CHARACTER_PRESETS.map((preset) => {
              const active = config.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  className={`flex flex-col items-start px-3 py-2 text-right rounded-lg border transition-colors ${
                    active
                      ? 'border-[#E85D2A] bg-[#E85D2A]/[0.06] text-[#181C26]'
                      : 'border-[#E2E6EE] bg-white text-[#3D4556] hover:border-[#C5CCD8]'
                  }`}
                >
                  <div className="flex items-center gap-2 w-full">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: preset.config.suitColor }}
                    />
                    <span className="text-xs font-bold truncate">{preset.name}</span>
                  </div>
                  <span className="text-[11px] text-[#6D7688] mt-0.5 pr-[18px]">
                    {preset.roleFa}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="h-px bg-[#ECEFF4]" />

        {/* Head style */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-[#5A6275]">مدل سر و کلاه</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {HEAD_STYLES.map((st) => {
              const active = config.headStyle === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => updateField('headStyle', st.id as HeadStyle)}
                  className={`px-2.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#181C26] text-white'
                      : 'bg-[#F4F6F9] text-[#3D4556] hover:bg-[#E7EBF2]'
                  }`}
                >
                  {st.labelFa}
                </button>
              );
            })}
          </div>
        </section>

        {/* Character's 20 Signature Fantasy Guns */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#5A6275] truncate">
              ۲۰ تفنگ اختصاصی {ownerPreset.name}
            </h3>
            <div className="flex items-center gap-1 shrink-0">
              <span className="font-mono tabular-nums text-[11px] font-bold text-[#E85D2A]">
                {String(currentWeaponIdx + 1).padStart(2, '0')}/20
              </span>
              <button
                type="button"
                onClick={() => cycleWeapon(-1)}
                title="تفنگ قبلی"
                className="p-1 rounded bg-[#F4F6F9] hover:bg-[#E7EBF2] text-[#3D4556]"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => cycleWeapon(1)}
                title="تفنگ بعدی"
                className="p-1 rounded bg-[#F4F6F9] hover:bg-[#E7EBF2] text-[#3D4556]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-1.5 max-h-[240px] overflow-y-auto pl-1">
            {weapons.map((wp) => {
              const active = config.weaponId === wp.id || (!config.weaponId && wp.index === 1);
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => selectWeapon(wp)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 text-right rounded-lg border transition-colors ${
                    active
                      ? 'border-[#E85D2A] bg-[#E85D2A]/[0.07] text-[#181C26]'
                      : 'border-[#E5E9F0] bg-[#F9FAFC] text-[#3D4556] hover:border-[#C5CCD8]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        active ? 'bg-[#E85D2A] text-white' : 'bg-[#E8ECF2] text-[#5A6275]'
                      }`}
                    >
                      {String(wp.index).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold truncate">{wp.nameFa}</div>
                      <div className="text-[10px] text-[#6D7688] truncate">
                        {wp.shotLabelFa} · قدرت {wp.stats.damage} · {wp.stats.fireRate}/s · {wp.stats.reloadTime}s
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: wp.bodyColor }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: wp.trimColor }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: wp.energyColor }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Back gear */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-[#5A6275]">تجهیزات پشت</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {BACK_STYLES.map((bk) => {
              const active = config.backStyle === bk.id;
              return (
                <button
                  key={bk.id}
                  type="button"
                  onClick={() => updateField('backStyle', bk.id as BackStyle)}
                  className={`px-2.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#181C26] text-white'
                      : 'bg-[#F4F6F9] text-[#3D4556] hover:bg-[#E7EBF2]'
                  }`}
                >
                  {bk.labelFa}
                </button>
              );
            })}
          </div>
        </section>

        <div className="h-px bg-[#ECEFF4]" />

        {/* Colors */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-[#5A6275]">پالت رنگ</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {COLOR_FIELDS.map((field) => {
              const val = config[field.key] as string;
              return (
                <label
                  key={field.key}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#F7F9FB] border border-[#E5E9F0] cursor-pointer hover:border-[#C5CCD8] transition-colors"
                >
                  <span className="text-[11px] font-medium text-[#2E3545] truncate">
                    {field.label}
                  </span>
                  <input
                    type="color"
                    value={val}
                    onChange={(e) => updateField(field.key, e.target.value)}
                    className="w-6 h-6 rounded border-0 bg-transparent p-0 cursor-pointer shrink-0"
                  />
                </label>
              );
            })}
          </div>
        </section>

        <div className="h-px bg-[#ECEFF4]" />

        {/* Line art & FX options */}
        <section className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#5A6275]">ضخامت خط کارتونی</span>
              <span className="font-mono tabular-nums text-[#181C26]">
                {config.outlineWidth.toFixed(1)} px
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={3.2}
              step={0.1}
              value={config.outlineWidth}
              onChange={(e) => updateField('outlineWidth', parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#2E3545]">سایه زیر پا</span>
            <button
              type="button"
              role="switch"
              aria-checked={config.showShadow}
              onClick={() => updateField('showShadow', !config.showShadow)}
              className={`relative w-10 h-5 rounded-full transition-colors ${
                config.showShadow ? 'bg-[#E85D2A]' : 'bg-[#CBD2DD]'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  config.showShadow ? 'right-0.5' : 'right-[22px]'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#2E3545]">موج‌دار شدن شنل/تجهیزات</span>
            <button
              type="button"
              role="switch"
              aria-checked={config.showCapeFlutter}
              onClick={() => updateField('showCapeFlutter', !config.showCapeFlutter)}
              className={`relative w-10 h-5 rounded-full transition-colors ${
                config.showCapeFlutter ? 'bg-[#E85D2A]' : 'bg-[#CBD2DD]'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  config.showCapeFlutter ? 'right-0.5' : 'right-[22px]'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#2E3545]">هاله و جرقه‌های جادویی</span>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(config.showAura)}
              onClick={() => updateField('showAura', !config.showAura)}
              className={`relative w-10 h-5 rounded-full transition-colors ${
                config.showAura ? 'bg-[#E85D2A]' : 'bg-[#CBD2DD]'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  config.showAura ? 'right-0.5' : 'right-[22px]'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#2E3545]">همراه جادویی معلق</span>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(config.showCompanion)}
              onClick={() => updateField('showCompanion', !config.showCompanion)}
              className={`relative w-10 h-5 rounded-full transition-colors ${
                config.showCompanion ? 'bg-[#E85D2A]' : 'bg-[#CBD2DD]'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  config.showCompanion ? 'right-0.5' : 'right-[22px]'
                }`}
              />
            </button>
          </div>
        </section>

        <div className="h-px bg-[#ECEFF4]" />

        {/* Export cell resolution */}
        <section className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-semibold text-[#5A6275]">اندازه هر فریم (خروجی)</h3>
            <span className="font-mono tabular-nums text-[#181C26]">
              {cellSize}×{cellSize}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1 p-1 bg-[#F4F6F9] rounded-lg">
            {CELL_SIZES.map((sz) => {
              const active = cellSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onCellSizeChange(sz)}
                  className={`py-1.5 text-[11px] font-mono tabular-nums font-semibold rounded-md transition-colors ${
                    active
                      ? 'bg-white text-[#181C26] shadow-sm'
                      : 'text-[#5A6275] hover:text-[#181C26]'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
}

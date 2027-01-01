import { ExportImageFormat } from '../engine/exportFormat';

interface GodotFormatPickerProps {
  format: ExportImageFormat;
  quality: number;
  onFormatChange: (fmt: ExportImageFormat) => void;
  onQualityChange: (q: number) => void;
  compact?: boolean;
}

const FORMAT_OPTIONS: { id: ExportImageFormat; label: string; hint: string }[] = [
  { id: 'webp', label: 'WebP باکیفیت', hint: '۷۵٪ سبک‌تر · پیشنهادی گودوت موبایل' },
  { id: 'webp_lossless', label: 'WebP بدون افت', hint: 'کیفیت ۱۰۰٪ اصلی' },
  { id: 'png', label: 'PNG اصلی', hint: 'حجم بالاتر' },
];

export function GodotFormatPicker({
  format,
  quality,
  onFormatChange,
  onQualityChange,
  compact = false,
}: GodotFormatPickerProps) {
  return (
    <div
      className={`flex flex-wrap items-center gap-3 ${
        compact ? '' : 'p-3 bg-[#F9FAFC] border border-[#E2E7F0] rounded-lg'
      }`}
    >
      <span className="text-xs font-bold text-[#3D4556] whitespace-nowrap">
        فرمت خروجی:
      </span>
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDF0F5] rounded-lg">
        {FORMAT_OPTIONS.map((opt) => {
          const active = format === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onFormatChange(opt.id)}
              title={opt.hint}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-[#E85D2A] shadow-sm'
                  : 'text-[#5A6275] hover:text-[#181C26]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {format === 'webp' && (
        <label className="inline-flex items-center gap-2 text-xs text-[#4A5264] whitespace-nowrap">
          <span>کیفیت:</span>
          <input
            type="range"
            min={80}
            max={100}
            step={1}
            value={Math.round(quality * 100)}
            onChange={(e) => onQualityChange(Number(e.target.value) / 100)}
            className="w-20 accent-[#E85D2A]"
          />
          <span className="font-mono font-bold tabular-nums text-[#181C26] w-9 text-left">
            {Math.round(quality * 100)}%
          </span>
        </label>
      )}
    </div>
  );
}

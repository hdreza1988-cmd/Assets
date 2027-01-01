import { Download } from 'lucide-react';
import { ExportDirectionMode } from '../data/presets';
import { StudioTab } from '../types/character';

interface TopBarProps {
  activeTab: StudioTab;
  onTabChange: (tab: StudioTab) => void;
  onQuickExportZip: () => void;
  exporting: boolean;
  dirMode: ExportDirectionMode;
}

const NAV_TABS: { id: StudioTab; label: string }[] = [
  { id: 'turntable', label: '۱۶ جهت' },
  { id: 'inventory', label: 'اینونتوری' },
  { id: 'enemies', label: 'دشمنان (۵۰)' },
  { id: 'bosses', label: 'باس اژدها (۵۰)' },
  { id: 'maps', label: 'زمین بازی (۲۲۵)' },
  { id: 'stages', label: 'استیج‌ها' },
  { id: 'arena', label: 'تست زنده' },
  { id: 'controls', label: 'دکمه‌های بازی' },
  { id: 'sheets', label: 'شیت انیمیشن' },
  { id: 'export', label: 'خروجی بازی' },
];

export function TopBar({ activeTab, onTabChange, onQuickExportZip, exporting, dirMode }: TopBarProps) {
  const dirLabel = dirMode === 1 ? '۳۶۰°' : `${dirMode} جهت`;
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 h-16 px-4 lg:px-6 bg-white border-b border-[#DDE2EA]">
      {/* Zone 1: Single-element brand wordmark */}
      <span className="text-[16px] font-extrabold tracking-tight text-[#181C26] whitespace-nowrap shrink-0">
        استودیو کاراکتر تاپ‌داون
      </span>

      {/* Zone 2: clean single-line navigation tabs */}
      <nav className="hidden md:flex items-center gap-3 lg:gap-5 overflow-x-auto" aria-label="بخش‌های استودیو">
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative py-5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D2A] ${
                active ? 'text-[#181C26]' : 'text-[#5A6275] hover:text-[#181C26]'
              }`}
            >
              {tab.id === 'turntable' ? dirLabel : tab.label}
              {active && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#E85D2A]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onQuickExportZip}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#E85D2A] rounded-lg hover:bg-[#D14E1E] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D2A]"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{exporting ? 'در حال ساخت…' : 'دانلود پکیج ZIP'}</span>
        </button>
      </div>
    </header>
  );
}

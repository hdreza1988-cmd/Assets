import { useEffect, useState } from 'react';
import { BossStudioView } from './components/BossStudioView';
import { CustomizerPanel } from './components/CustomizerPanel';
import { EnemyStudioView } from './components/EnemyStudioView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExportView } from './components/ExportView';
import { InventoryView } from './components/InventoryView';
import { MapStudioView } from './components/MapStudioView';
import { MobileControlsStudioView } from './components/MobileControlsStudioView';
import { PlayableArena } from './components/PlayableArena';
import { SpriteSheetView } from './components/SpriteSheetView';
import { StageDisplayStudioView } from './components/StageDisplayStudioView';
import { TopBar } from './components/TopBar';
import { TurntableView } from './components/TurntableView';
import { ARENA_MAPS_DATA } from './data/arenaMaps';
import {
  BACK_STYLES,
  CHARACTER_PRESETS,
  ExportDirectionMode,
  HEAD_STYLES,
  angleToDirectionIndexForMode,
  getExportDirections,
} from './data/presets';
import { getWeaponsForOwner } from './data/weapons';
import { downloadCompleteZipBundle } from './engine/spriteExport';
import {
  AnimationState,
  CellSize,
  CharacterConfig,
  StudioTab,
  SurfaceBg,
} from './types/character';
import { EnemyDefinition } from './types/enemy';
import { ArenaMapDefinition } from './types/map';

const STORAGE_KEY = 'topdown_character_studio_v7';
const INVENTORIES_STORAGE_KEY = 'topdown_character_inventories_v2';
const DIR_MODE_STORAGE_KEY = 'topdown_dir_mode_v1';

const VALID_GUN_STYLES = new Set([
  'plasma',
  'railgun',
  'crystal',
  'prism',
  'phoenix',
  'dragon',
  'alchemist',
  'gatling',
  'sniper',
  'shotgun',
  'smg',
  'revolver',
  'twin_blaster',
  'frost_cannon',
  'star_rifle',
  'tesla_gun',
]);

const RANDOM_PALETTES = [
  { suit: '#3558C8', trim: '#F6C453', head: '#F4F7FC', visor: '#54E8FF', energy: '#4EEBFF', pack: '#7BE8FF' },
  { suit: '#D95338', trim: '#F5C45E', head: '#F06A3B', visor: '#FFE074', energy: '#FFAA3B', pack: '#7C4B3B' },
  { suit: '#23856D', trim: '#F0AE4A', head: '#5B3782', visor: '#7EF5B1', energy: '#5CFFAE', pack: '#7C3E66' },
  { suit: '#634A94', trim: '#E2A85E', head: '#382F4B', visor: '#FF6B91', energy: '#FF6BB0', pack: '#9C6B3C' },
  { suit: '#E85D2A', trim: '#253237', head: '#F4F1DE', visor: '#00C2D1', energy: '#FFB703', pack: '#6B705C' },
  { suit: '#2E6BD6', trim: '#F4B942', head: '#EEF2F7', visor: '#27D7FF', energy: '#2EE6FF', pack: '#495670' },
];

const MOBILE_TABS: { id: StudioTab; label: string }[] = [
  { id: 'turntable', label: '۱۶ جهت' },
  { id: 'inventory', label: 'اینونتوری' },
  { id: 'enemies', label: 'دشمنان' },
  { id: 'bosses', label: 'باس اژدها' },
  { id: 'maps', label: 'زمین‌ها' },
  { id: 'stages', label: 'استیج‌ها' },
  { id: 'arena', label: 'تست زنده' },
  { id: 'controls', label: 'دکمه‌ها' },
  { id: 'sheets', label: 'شیت' },
  { id: 'export', label: 'خروجی' },
];

function loadInitialConfig(): CharacterConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CharacterConfig;
      if (
        parsed &&
        parsed.suitColor &&
        parsed.headStyle &&
        parsed.weaponStyle &&
        VALID_GUN_STYLES.has(parsed.weaponStyle)
      ) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ...CHARACTER_PRESETS[0].config };
}

function loadInitialInventories(): Record<string, CharacterConfig> {
  try {
    const raw = localStorage.getItem(INVENTORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, CharacterConfig>;
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export default function App() {
  const [config, setConfig] = useState<CharacterConfig>(loadInitialConfig);
  const [inventoriesByOwner, setInventoriesByOwner] = useState<Record<string, CharacterConfig>>(
    loadInitialInventories
  );
  const [cellSize, setCellSize] = useState<CellSize>(128);
  const [activeTab, setActiveTab] = useState<StudioTab>('turntable');
  const [activeAnim, setActiveAnim] = useState<AnimationState>('reload');
  const [dirMode, setDirMode] = useState<ExportDirectionMode>(() => {
    try {
      const saved = Number(localStorage.getItem(DIR_MODE_STORAGE_KEY));
      if (saved === 1 || saved === 8 || saved === 16 || saved === 32) return saved;
    } catch {
      // ignore storage errors
    }
    return 16;
  });
  const [activeDir, setActiveDir] = useState<number>(2); // SE in 16-dir mode
  const [surfaceBg, setSurfaceBg] = useState<SurfaceBg>('checker');
  const [exporting, setExporting] = useState(false);
  const [quickExportError, setQuickExportError] = useState<string | null>(null);
  const [arenaSpawnEnemy, setArenaSpawnEnemy] = useState<EnemyDefinition | null>(null);
  const [selectedArenaMap, setSelectedArenaMap] = useState<ArenaMapDefinition>(ARENA_MAPS_DATA[0]);

  useEffect(() => {
    try {
      localStorage.setItem(DIR_MODE_STORAGE_KEY, String(dirMode));
    } catch {
      // ignore storage errors
    }
  }, [dirMode]);

  const handleDirModeChange = (nextMode: ExportDirectionMode) => {
    const prevDirs = getExportDirections(dirMode === 1 ? 16 : dirMode);
    const clamped = Math.max(0, Math.min(prevDirs.length - 1, activeDir));
    const currentAngle = prevDirs[clamped].angleRad;
    setDirMode(nextMode);
    if (nextMode === 1) {
      setActiveDir(0);
    } else {
      setActiveDir(angleToDirectionIndexForMode(currentAngle, nextMode));
    }
  };

  const handleFightEnemyInArena = (enemy: EnemyDefinition) => {
    setArenaSpawnEnemy(enemy);
    setActiveTab('arena');
  };

  const handleSelectMapForArena = (map: ArenaMapDefinition) => {
    setSelectedArenaMap(map);
    setActiveTab('arena');
  };

  const activeOwnerId =
    config.id !== 'custom'
      ? config.id
      : config.weaponOwnerId ?? CHARACTER_PRESETS[0].id;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(INVENTORIES_STORAGE_KEY, JSON.stringify(inventoriesByOwner));
    } catch {
      // ignore storage errors
    }
  }, [inventoriesByOwner]);

  const handleUpdateConfig = (next: CharacterConfig) => {
    setConfig(next);
    const owner =
      next.id !== 'custom'
        ? next.id
        : next.weaponOwnerId ?? activeOwnerId;
    setInventoriesByOwner((prev) => ({
      ...prev,
      [owner]: next,
    }));
  };

  const handleSelectPreset = (presetId: string) => {
    const savedLoadout = inventoriesByOwner[presetId];
    if (savedLoadout) {
      setConfig({ ...savedLoadout });
      return;
    }
    const found = CHARACTER_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setConfig({ ...found.config });
    }
  };

  const handleResetCharacterInventory = (ownerId: string) => {
    const found = CHARACTER_PRESETS.find((p) => p.id === ownerId);
    if (!found) return;
    const fresh = { ...found.config };
    setInventoriesByOwner((prev) => ({
      ...prev,
      [ownerId]: fresh,
    }));
    setConfig(fresh);
  };

  const handleRandomize = () => {
    const pal = RANDOM_PALETTES[Math.floor(Math.random() * RANDOM_PALETTES.length)];
    const headStyle = HEAD_STYLES[Math.floor(Math.random() * HEAD_STYLES.length)].id;
    const backStyle = BACK_STYLES[Math.floor(Math.random() * BACK_STYLES.length)].id;
    const ownerId =
      config.weaponOwnerId ?? (config.id !== 'custom' ? config.id : 'celestial');
    const pool = getWeaponsForOwner(ownerId);
    const wp = pool[Math.floor(Math.random() * pool.length)];

    handleUpdateConfig({
      ...config,
      id: 'custom',
      name: 'کاراکتر سفارشی',
      suitColor: pal.suit,
      trimColor: pal.trim,
      headColor: pal.head,
      visorColor: pal.visor,
      packColor: pal.pack,
      headStyle,
      backStyle,
      weaponOwnerId: wp.ownerId,
      weaponId: wp.id,
      weaponStyle: wp.shape,
      weaponMod: wp.mod,
      shotStyle: wp.shotStyle,
      weaponBodyColor: wp.bodyColor,
      weaponTrimColor: wp.trimColor,
      energyColor: wp.energyColor,
      showAura: Math.random() > 0.3,
      showCompanion: Math.random() > 0.35,
    });
  };

  const handleReset = () => {
    handleResetCharacterInventory(CHARACTER_PRESETS[0].id);
  };

  const handleQuickExportZip = async () => {
    try {
      setQuickExportError(null);
      setExporting(true);
      await downloadCompleteZipBundle(config, cellSize, { dirMode });
    } catch (err) {
      setQuickExportError(
        err instanceof Error ? err.message : 'خطا در ساخت فایل خروجی ZIP رخ داد.'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#181C26]">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onQuickExportZip={handleQuickExportZip}
        exporting={exporting}
        dirMode={dirMode}
      />

      {/* Mobile tab bar */}
      <nav
        className="flex md:hidden items-center gap-1 px-3 py-2 bg-white border-b border-[#DDE2EA] overflow-x-auto"
        aria-label="بخش‌های استودیو"
      >
        {MOBILE_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors ${
                active ? 'bg-[#E85D2A] text-white' : 'text-[#5A6275] hover:bg-[#F4F6F9]'
              }`}
            >
              {t.id === 'turntable' ? (dirMode === 1 ? '۳۶۰°' : `${dirMode} جهت`) : t.label}
            </button>
          );
        })}
      </nav>

      {/* Optional Quick Export Error Banner */}
      {quickExportError && (
        <div className="px-4 py-2 bg-[#FEF2F2] border-b border-[#FECACA] text-[#B91C1C] text-xs font-semibold flex items-center justify-between gap-2">
          <span>خطا در خروجی سریع: {quickExportError}</span>
          <button
            type="button"
            onClick={() => setQuickExportError(null)}
            className="px-2 py-0.5 rounded bg-white/80 hover:bg-white text-[11px] font-bold border border-[#FCA5A5]"
          >
            بستن
          </button>
        </div>
      )}

      {/* Main Studio Workspace */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0">
        <ErrorBoundary resetKey={activeTab}>
        {activeTab !== 'enemies' &&
          activeTab !== 'bosses' &&
          activeTab !== 'maps' &&
          activeTab !== 'stages' &&
          activeTab !== 'controls' && (
          <CustomizerPanel
            config={config}
            cellSize={cellSize}
            onChange={handleUpdateConfig}
            onCellSizeChange={setCellSize}
            onSelectPreset={handleSelectPreset}
            onRandomize={handleRandomize}
            onReset={handleReset}
          />
        )}

        {activeTab === 'turntable' && (
          <TurntableView
            config={config}
            cellSize={cellSize}
            activeAnim={activeAnim}
            onAnimChange={setActiveAnim}
            activeDir={activeDir}
            onDirChange={setActiveDir}
            dirMode={dirMode}
            onDirModeChange={handleDirModeChange}
            surfaceBg={surfaceBg}
            onSurfaceBgChange={setSurfaceBg}
          />
        )}

        {activeTab === 'inventory' && (
          <div className="flex-1 min-w-0 p-4 lg:p-6 overflow-y-auto">
            <InventoryView
              config={config}
              activeOwnerId={activeOwnerId}
              onSelectCharacterInventory={handleSelectPreset}
              onChange={handleUpdateConfig}
              onResetCharacterInventory={handleResetCharacterInventory}
            />
          </div>
        )}

        {activeTab === 'enemies' && (
          <EnemyStudioView onSelectForArena={handleFightEnemyInArena} />
        )}

        {activeTab === 'bosses' && (
          <BossStudioView onSelectForArena={handleFightEnemyInArena} />
        )}

        {activeTab === 'maps' && (
          <MapStudioView
            activeMapId={selectedArenaMap.id}
            onSelectForArena={handleSelectMapForArena}
          />
        )}

        {activeTab === 'arena' && (
          <PlayableArena
            config={config}
            spawnEnemyDef={arenaSpawnEnemy}
            onClearSpawnDef={() => setArenaSpawnEnemy(null)}
            activeMap={selectedArenaMap}
            onSelectMap={setSelectedArenaMap}
          />
        )}

        {activeTab === 'stages' && (
          <StageDisplayStudioView onSelectMapForArena={handleSelectMapForArena} />
        )}

        {activeTab === 'controls' && <MobileControlsStudioView />}

        {activeTab === 'sheets' && (
          <SpriteSheetView
            config={config}
            cellSize={cellSize}
            dirMode={dirMode}
            onDirModeChange={handleDirModeChange}
          />
        )}

        {activeTab === 'export' && (
          <ExportView
            config={config}
            cellSize={cellSize}
            dirMode={dirMode}
            onDirModeChange={handleDirModeChange}
            activeOwnerId={activeOwnerId}
            activeMap={selectedArenaMap}
          />
        )}
        </ErrorBoundary>
      </main>
    </div>
  );
}

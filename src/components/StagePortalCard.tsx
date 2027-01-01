import React from 'react';
import { Check, Crown, Lock, Star } from 'lucide-react';
import { getStageArt } from '../data/stageArtAssets';
import { StageNodeState, StageThemeConfig } from '../engine/stageDisplayRenderer';

export type IllustratedStageFrameId =
  | 'orb_portal'
  | 'poster_card'
  | 'royal_shield'
  | 'hex_portal'
  | 'diamond_relic'
  | 'floating_medallion';

export interface IllustratedStageFrameMeta {
  id: IllustratedStageFrameId;
  nameFa: string;
  tagFa: string;
  descFa: string;
}

export const ILLUSTRATED_STAGE_FRAMES: IllustratedStageFrameMeta[] = [
  {
    id: 'orb_portal',
    nameFa: 'پورتال کروی کهکشانی',
    tagFa: 'Cosmic Portal',
    descFa: 'نمایش جزیره نقاشی‌شده درون گوی کریستالی شفاف با حلقه نئونی چرخان',
  },
  {
    id: 'poster_card',
    nameFa: 'پوستر سینمایی تمام‌تصویر',
    tagFa: 'AAA Card',
    descFa: 'کارت عمودی مدرن مشابه بازی‌های Archero و Genshin با پنل شیشه‌ای پایین',
  },
  {
    id: 'royal_shield',
    nameFa: 'نشان سپری سلطنتی',
    tagFa: 'Royal Crest',
    descFa: 'قاب سپری فانتزی با هاله طلایی-نئونی و تاج اختصاصی مراحل باس',
  },
  {
    id: 'hex_portal',
    nameFa: 'دروازه شش‌ضلعی بُعدی',
    tagFa: 'Cyber Gate',
    descFa: 'برش شش‌ضلعی سایبری با لبه درخشان و عمق سه‌بعدی مدرن',
  },
  {
    id: 'diamond_relic',
    nameFa: 'منشور الماسی جادویی',
    tagFa: 'Prism Relic',
    descFa: 'برش الماسی جواهرنشان با انعکاس شیشه‌ای و شماره عمودی خوانا',
  },
  {
    id: 'floating_medallion',
    nameFa: 'مدالیون جزیره معلق',
    tagFa: 'Fantasy Tile',
    descFa: 'کاشی گرد و خوش‌فرم فانتزی با روبان عنوان و ستاره‌های درخشان زیر قاب',
  },
];

const HEX_CLIP = 'polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)';
const SHIELD_CLIP =
  'polygon(50% 0%, 95% 15%, 92% 62%, 50% 100%, 8% 62%, 5% 15%)';
const DIAMOND_CLIP = 'polygon(50% 2%, 98% 50%, 50% 98%, 2% 50%)';

function toFaDigits(num: number): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}

interface StagePortalCardProps {
  frameStyle: IllustratedStageFrameId;
  stageNumber: number;
  titleShort?: string;
  state: StageNodeState;
  stars: number;
  isBoss: boolean;
  isSelected?: boolean;
  theme: StageThemeConfig;
  size?: number;
  animPhase?: number;
  onClick?: () => void;
}

export function StagePortalCard({
  frameStyle,
  stageNumber,
  titleShort,
  state,
  stars,
  isBoss,
  isSelected = false,
  theme,
  size = 108,
  animPhase = 0,
  onClick,
}: StagePortalCardProps) {
  const art = getStageArt(stageNumber);
  const isLocked = state === 'locked';
  const isCurrent = state === 'current';
  const isCompleted = state === 'completed';

  const accent = isLocked
    ? theme.lockedAccent
    : isBoss
      ? theme.bossAccent
      : isCurrent
        ? theme.currentAccent
        : isCompleted
          ? theme.completedAccent
          : theme.unlockedAccent;

  const isPoster = frameStyle === 'poster_card';
  const cardW = isPoster ? Math.round(size * 0.94) : size;
  const cardH = isPoster ? Math.round(size * 1.24) : size;

  const clipPath =
    frameStyle === 'hex_portal'
      ? HEX_CLIP
      : frameStyle === 'royal_shield'
        ? SHIELD_CLIP
        : frameStyle === 'diamond_relic'
          ? DIAMOND_CLIP
          : undefined;

  const borderRadiusClass =
    frameStyle === 'orb_portal'
      ? 'rounded-full'
      : frameStyle === 'poster_card'
        ? 'rounded-2xl'
        : frameStyle === 'floating_medallion'
          ? 'rounded-[28%]'
          : '';

  const ringRotateDeg = Math.round((animPhase * 34) % 360);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex flex-col items-center focus:outline-none transition-all duration-300 ease-out cursor-pointer ${
        isSelected
          ? 'stage-node-pop scale-108 z-20'
          : 'hover:scale-105 active:scale-95 z-10'
      }`}
      style={{ width: cardW + 12 }}
    >
      {/* Ambient pulsing glow behind current / boss / selected stage */}
      {!isLocked && (isCurrent || isBoss || isSelected) && (
        <div
          className="pointer-events-none absolute -inset-1.5 rounded-full blur-xl opacity-55 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle, ${accent} 0%, transparent 72%)`,
          }}
        />
      )}

      {/* Outer rotating neon conic ring for orb_portal current/boss */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: cardW, height: cardH }}
      >
        {frameStyle === 'orb_portal' && !isLocked && (isCurrent || isBoss) && (
          <div
            className="pointer-events-none absolute -inset-1.5 rounded-full opacity-90"
            style={{
              background: `conic-gradient(from ${ringRotateDeg}deg, ${accent}, #FFFFFF, transparent 42%, ${
                isBoss ? '#FFE600' : theme.bossAccent
              }, transparent 85%, ${accent})`,
              maskImage: 'radial-gradient(circle, transparent 62%, black 65%)',
              WebkitMaskImage: 'radial-gradient(circle, transparent 62%, black 65%)',
            }}
          />
        )}

        {/* Outer bevelled glow frame */}
        <div
          className={`relative w-full h-full p-[3px] transition-all duration-300 ${borderRadiusClass}`}
          style={{
            clipPath,
            background: isLocked
              ? 'linear-gradient(145deg, rgba(148,163,184,0.45), rgba(30,41,59,0.85))'
              : `linear-gradient(145deg, #FFFFFF 0%, ${accent} 48%, ${
                  isBoss ? '#FFE600' : isCurrent ? theme.bossAccent : accent
                } 100%)`,
            boxShadow: isLocked
              ? '0 8px 18px rgba(0,0,0,0.42)'
              : isSelected
                ? `0 0 24px ${accent}95, 0 10px 22px rgba(0,0,0,0.45)`
                : `0 6px 18px rgba(0,0,0,0.38)`,
          }}
        >
          {/* Clipped inner illustrated fantasy world */}
          <div
            className={`relative w-full h-full overflow-hidden bg-[#0F172A] ${borderRadiusClass}`}
            style={{ clipPath }}
          >
            <img
              src={art.url}
              alt={titleShort ?? `استیج ${stageNumber}`}
              draggable={false}
              className={`w-full h-full object-cover scale-[1.2] transition-all duration-500 ${
                isLocked
                  ? 'grayscale brightness-50 contrast-90 blur-[1px]'
                  : 'group-hover:scale-[1.28] brightness-105 saturate-115'
              }`}
            />

            {/* Subtle cyberpunk holographic scanlines */}
            <div className="pointer-events-none absolute inset-0 cyber-holo-scanlines opacity-55 mix-blend-screen" />

            {/* Iridescent holographic prism edge tint */}
            {!isLocked && (
              <div
                className="pointer-events-none absolute inset-0 opacity-30 mix-blend-color-dodge"
                style={{
                  background: `linear-gradient(125deg, ${accent}55 0%, transparent 38%, rgba(255,42,133,0.45) 68%, rgba(0,240,255,0.45) 100%)`,
                }}
              />
            )}

            {/* Top soft curved glass reflection */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-1/2"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 45%, rgba(255,255,255,0) 100%)',
              }}
            />

            {/* Bottom cinematic vignette for number readability */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5"
              style={{
                background: isLocked
                  ? 'linear-gradient(0deg, rgba(15,23,42,0.88) 0%, rgba(15,23,42,0.25) 100%)'
                  : isPoster
                    ? 'linear-gradient(0deg, rgba(10,14,28,0.92) 0%, rgba(10,14,28,0.4) 48%, rgba(0,0,0,0) 100%)'
                    : 'linear-gradient(0deg, rgba(10,14,28,0.72) 0%, rgba(0,0,0,0) 100%)',
              }}
            />

            {/* Animated diagonal glass sheen sweep */}
            {!isLocked && (
              <div
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-20deg] opacity-35"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent)',
                  transform: `translateX(${((animPhase * 65) % 420) - 60}%) skewX(-20deg)`,
                }}
              />
            )}

            {/* Locked overlay icon */}
            {isLocked && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/35 backdrop-blur-[1.5px]">
                <div className="p-2 rounded-full bg-slate-900/75 border border-white/25 shadow-md">
                  <Lock className="w-5 h-5 text-slate-200" />
                </div>
              </div>
            )}

            {/* Poster card bottom frosted glass bar */}
            {isPoster && !isLocked && (
              <div className="absolute inset-x-0 bottom-0 px-2 pb-2 pt-3 flex flex-col items-center">
                {theme.showNumber && (
                  <span
                    className="text-lg font-black text-white leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                  >
                    {toFaDigits(stageNumber)}
                  </span>
                )}
                {titleShort && (
                  <span className="mt-1 text-[9.5px] font-bold text-white/90 truncate max-w-full">
                    {titleShort.replace(/^استیج\s*[۰-۹]+\s*·\s*/, '')}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center/bottom number emblem for non-poster frames */}
        {!isPoster && !isLocked && theme.showNumber && (
          <div
            className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 min-w-[30px] h-[24px] px-2 rounded-full flex items-center justify-center text-xs font-black text-white border border-white/75 shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${accent}, #0F172A)`,
              boxShadow: `0 0 12px ${accent}80`,
            }}
          >
            {toFaDigits(stageNumber)}
          </div>
        )}

        {/* Boss crown emblem at top */}
        {isBoss && theme.showBossBadge && (
          <div
            className="absolute -top-3 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full flex items-center justify-center border border-white/80 shadow-lg"
            style={{
              background: `linear-gradient(135deg, #FFE600, ${theme.bossAccent})`,
              boxShadow: `0 0 14px ${theme.bossAccent}aa`,
            }}
          >
            <Crown className="w-3.5 h-3.5 text-white drop-shadow" />
          </div>
        )}

        {/* Cyber HUD corner reticle brackets for selected / current holographic stage */}
        {!isLocked && (isSelected || isCurrent) && frameStyle !== 'diamond_relic' && (
          <div className="pointer-events-none absolute -inset-1.5 cyber-neon-pulse">
            <span
              className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 rounded-tl-xs"
              style={{ borderColor: accent }}
            />
            <span
              className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 rounded-tr-xs"
              style={{ borderColor: accent }}
            />
            <span
              className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 rounded-bl-xs"
              style={{ borderColor: isBoss ? '#FFE600' : theme.bossAccent }}
            />
            <span
              className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 rounded-br-xs"
              style={{ borderColor: isBoss ? '#FFE600' : theme.bossAccent }}
            />
          </div>
        )}

        {/* Completed check badge */}
        {isCompleted && (
          <div
            className="absolute top-0 right-0 w-6 h-6 rounded-full flex items-center justify-center border border-white shadow-md"
            style={{
              background: `linear-gradient(135deg, ${theme.completedAccent}, #047857)`,
            }}
          >
            <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
          </div>
        )}
      </div>

      {/* Stars row under the portal */}
      {theme.showStars && !isLocked && (
        <div className="mt-2.5 flex items-center justify-center gap-0.5">
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className={`${n === 2 ? 'w-4 h-4 -mt-1' : 'w-3.5 h-3.5'} drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] transition-transform duration-200`}
              fill={n <= stars ? theme.starColor : 'rgba(15,23,42,0.65)'}
              stroke={n <= stars ? '#FFF5B8' : 'rgba(255,255,255,0.45)'}
              strokeWidth={1.6}
            />
          ))}
        </div>
      )}

      {/* Subtle title under floating_medallion */}
      {frameStyle === 'floating_medallion' && titleShort && (
        <span className="mt-1 px-2 py-0.5 rounded-md bg-slate-950/65 backdrop-blur-xs border border-white/15 text-[10px] font-bold text-white/95 truncate max-w-full">
          {titleShort.replace(/^استیج\s*[۰-۹]+\s*·\s*/, '')}
        </span>
      )}
    </button>
  );
}

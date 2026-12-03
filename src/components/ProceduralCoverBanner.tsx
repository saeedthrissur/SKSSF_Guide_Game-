import React, { useId } from 'react';
import { Check, Dices, Image as ImageIcon, X } from 'lucide-react';
import { type CoverBannerThemeId } from '../types/appContracts';
import { useRegisterModal } from '../utils/modalStack';
import { sound } from '../utils/sound';
import { Z_CLASS } from '../utils/zIndexScale';

export interface CoverBannerThemeMeta {
  id: CoverBannerThemeId;
  labelMl: string;
  subtitleMl: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  stroke: string;
  accent: string;
  glow: string;
  pattern: 'mihrab' | 'lantern' | 'rosette' | 'crescent' | 'lattice' | 'waves' | 'sunrise' | 'dome' | 'rub_el_hizb' | 'archway';
}

export const DEFAULT_COVER_BANNER_ID: CoverBannerThemeId = 'emerald_mihrab';

/**
 * 10 Strictly Aniconic Geometric & Kerala Heritage Cover Themes
 * (ZERO humans, faces, animals, birds, or weapons).
 */
export const COVER_BANNER_THEMES: CoverBannerThemeMeta[] = [
  {
    id: 'emerald_mihrab',
    labelMl: 'മരതക മിഹ്‌റാബ്',
    subtitleMl: 'സ്വർണ്ണ കമാനവും ജ്യാമിതീയ രേഖകളും',
    bgStart: '#022c22',
    bgMid: '#065f46',
    bgEnd: '#0f766e',
    stroke: '#fbbf24',
    accent: '#34d399',
    glow: '#fef08a',
    pattern: 'mihrab',
  },
  {
    id: 'malabar_lantern',
    labelMl: 'മലബാർ ദീപം',
    subtitleMl: 'പൈതൃക വിളക്കും പ്രകാശവലയവും',
    bgStart: '#1e1b4b',
    bgMid: '#312e81',
    bgEnd: '#064e3b',
    stroke: '#fcd34d',
    accent: '#fde68a',
    glow: '#fffbeb',
    pattern: 'lantern',
  },
  {
    id: 'golden_rosette',
    labelMl: 'സുവർണ്ണ റോസറ്റ്',
    subtitleMl: '12-കോൺ ഇസ്‌ലാമിക നക്ഷത്രജാലിക',
    bgStart: '#451a03',
    bgMid: '#78350f',
    bgEnd: '#064e3b',
    stroke: '#fde047',
    accent: '#fbbf24',
    glow: '#fef9c3',
    pattern: 'rosette',
  },
  {
    id: 'midnight_crescent',
    labelMl: 'നിശാ ചന്ദ്രക്കല',
    subtitleMl: 'ശാന്ത രാത്രിയും സ്വർണ്ണ ചന്ദ്രക്കലയും',
    bgStart: '#020617',
    bgMid: '#0f172a',
    bgEnd: '#1e3a5f',
    stroke: '#fbbf24',
    accent: '#38bdf8',
    glow: '#e0f2fe',
    pattern: 'crescent',
  },
  {
    id: 'ivory_calligraphy',
    labelMl: 'ദന്തരേഖാ പൈതൃകം',
    subtitleMl: 'സ്വർണ്ണ-മരതക അഷ്ടകോൺ ജാലിക',
    bgStart: '#14532d',
    bgMid: '#166534',
    bgEnd: '#115e59',
    stroke: '#fef3c7',
    accent: '#86efac',
    glow: '#ffffff',
    pattern: 'lattice',
  },
  {
    id: 'backwater_teal',
    labelMl: 'കായൽ തിരമാല',
    subtitleMl: 'കേരള കായൽ ജലതരംഗ രേഖകൾ',
    bgStart: '#083344',
    bgMid: '#0e7490',
    bgEnd: '#065f46',
    stroke: '#67e8f9',
    accent: '#5eead4',
    glow: '#ecfeff',
    pattern: 'waves',
  },
  {
    id: 'saffron_sunrise',
    labelMl: 'പ്രഭാത സൂര്യോദയം',
    subtitleMl: 'പുലർകാല കിരണങ്ങളും കമാനവും',
    bgStart: '#431407',
    bgMid: '#9a3412',
    bgEnd: '#b45309',
    stroke: '#fef08a',
    accent: '#fdba74',
    glow: '#fffbeb',
    pattern: 'sunrise',
  },
  {
    id: 'sapphire_dome',
    labelMl: 'നീലക്കൽ താഴികക്കുടം',
    subtitleMl: 'പൈതൃക മിനാര-താഴികക്കുട രേഖാചിത്രം',
    bgStart: '#172554',
    bgMid: '#1d4ed8',
    bgEnd: '#0f766e',
    stroke: '#fde047',
    accent: '#93c5fd',
    glow: '#dbeafe',
    pattern: 'dome',
  },
  {
    id: 'royal_olive',
    labelMl: 'ഒലിവ് പൈതൃകം',
    subtitleMl: 'റുബ്ഉൽ ഹിസ്ബ് രാജകീയ അലങ്കാരം',
    bgStart: '#1a2e05',
    bgMid: '#365314',
    bgEnd: '#064e3b',
    stroke: '#facc15',
    accent: '#a3e635',
    glow: '#fef9c3',
    pattern: 'rub_el_hizb',
  },
  {
    id: 'heritage_arch',
    labelMl: 'പൈതൃക കമാനം',
    subtitleMl: 'സമസ്ത വിജ്ഞാന സദസ്സ് കമാനനിര',
    bgStart: '#042f2e',
    bgMid: '#065f46',
    bgEnd: '#1e1b4b',
    stroke: '#fbbf24',
    accent: '#2dd4bf',
    glow: '#fef3c7',
    pattern: 'archway',
  },
];

export function sanitizeCoverBannerThemeId(id?: string | null): CoverBannerThemeId {
  if (id && COVER_BANNER_THEMES.some((t) => t.id === id)) {
    return id as CoverBannerThemeId;
  }
  return DEFAULT_COVER_BANNER_ID;
}

export function deterministicCoverBannerFromSeed(seed: string): CoverBannerThemeId {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return COVER_BANNER_THEMES[hash % COVER_BANNER_THEMES.length].id;
}

export interface ProceduralCoverBannerProps {
  themeId?: CoverBannerThemeId | string | null;
  className?: string;
  children?: React.ReactNode;
}

export const ProceduralCoverBanner: React.FC<ProceduralCoverBannerProps> = ({
  themeId,
  className = 'h-32 sm:h-36',
  children,
}) => {
  const reactUid = useId().replace(/:/g, '');
  const resolvedId = sanitizeCoverBannerThemeId(themeId);
  const meta = COVER_BANNER_THEMES.find((t) => t.id === resolvedId) ?? COVER_BANNER_THEMES[0];

  const bgGradId = `cb-bg-${reactUid}`;
  const glowGradId = `cb-glow-${reactUid}`;
  const tilePatId = `cb-pat-${reactUid}`;

  return (
    <div className={`relative w-full overflow-hidden select-none ${className}`}>
      <svg
        viewBox="0 0 800 220"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={meta.bgStart} />
            <stop offset="52%" stopColor={meta.bgMid} />
            <stop offset="100%" stopColor={meta.bgEnd} />
          </linearGradient>
          <radialGradient id={glowGradId} cx="76%" cy="32%" r="55%">
            <stop offset="0%" stopColor={meta.glow} stopOpacity="0.32" />
            <stop offset="55%" stopColor={meta.accent} stopOpacity="0.1" />
            <stop offset="100%" stopColor={meta.bgStart} stopOpacity="0" />
          </radialGradient>
          <pattern id={tilePatId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M32 6 L58 32 L32 58 L6 32 Z"
              fill="none"
              stroke={meta.stroke}
              strokeOpacity="0.11"
              strokeWidth="1"
            />
            <circle cx="32" cy="32" r="5" fill="none" stroke={meta.accent} strokeOpacity="0.12" strokeWidth="0.9" />
          </pattern>
        </defs>

        {/* Rich Gradient Backdrop + Subtle Geometric Tile + Soft Light */}
        <rect width="800" height="220" fill={`url(#${bgGradId})`} />
        <rect width="800" height="220" fill={`url(#${tilePatId})`} />
        <rect width="800" height="220" fill={`url(#${glowGradId})`} />

        {/* Pattern-Specific Pure Geometric Heritage Artwork */}
        {meta.pattern === 'mihrab' && (
          <g fill="none" stroke={meta.stroke} strokeOpacity="0.34">
            {[150, 400, 650].map((cx) => (
              <g key={cx}>
                <path
                  d={`M${cx - 85} 220 V110 C${cx - 85} 55 ${cx - 35} 28 ${cx} 16 C${cx + 35} 28 ${cx + 85} 55 ${cx + 85} 110 V220`}
                  strokeWidth="2"
                />
                <path
                  d={`M${cx - 62} 220 V116 C${cx - 62} 72 ${cx - 25} 50 ${cx} 40 C${cx + 25} 50 ${cx + 62} 72 ${cx + 62} 116 V220`}
                  stroke={meta.accent}
                  strokeWidth="1.2"
                />
              </g>
            ))}
          </g>
        )}

        {meta.pattern === 'lantern' && (
          <g fill="none" stroke={meta.stroke}>
            {[180, 400, 620].map((cx, i) => {
              const topY = i === 1 ? 42 : 24;
              return (
                <g key={cx} opacity={i === 1 ? 0.55 : 0.32}>
                  <line x1={cx} y1="0" x2={cx} y2={topY} strokeWidth="1.6" />
                  <polygon
                    points={`${cx},${topY} ${cx + 18},${topY + 26} ${cx + 14},${topY + 64} ${cx},${topY + 78} ${cx - 14},${topY + 64} ${cx - 18},${topY + 26}`}
                    fill={meta.glow}
                    fillOpacity="0.16"
                    strokeWidth="1.8"
                  />
                  <circle cx={cx} cy={topY + 42} r="8" fill={meta.glow} fillOpacity="0.45" stroke="none" />
                </g>
              );
            })}
          </g>
        )}

        {meta.pattern === 'rosette' && (
          <g fill="none" stroke={meta.stroke} opacity="0.38">
            {[170, 610].map((cx) => (
              <g key={cx} transform={`translate(${cx}, 105)`}>
                {[0, 30, 60, 90, 120, 150].map((deg) => (
                  <rect
                    key={deg}
                    x="-46"
                    y="-46"
                    width="92"
                    height="92"
                    rx="4"
                    transform={`rotate(${deg})`}
                    strokeWidth="1.2"
                  />
                ))}
                <circle r="28" stroke={meta.accent} strokeWidth="1.5" strokeDasharray="4 4" />
              </g>
            ))}
          </g>
        )}

        {meta.pattern === 'crescent' && (
          <g>
            <path
              d="M655 46 A42 42 0 1 0 688 118 A34 34 0 1 1 655 46 Z"
              fill={meta.stroke}
              fillOpacity="0.65"
            />
            {[
              [140, 52, 4],
              [220, 92, 3],
              [310, 44, 5],
              [470, 68, 3.5],
              [540, 38, 4],
              [720, 62, 3],
            ].map(([x, y, r], idx) => (
              <polygon
                key={idx}
                points={`${x},${y - r * 2} ${x + r * 0.7},${y - r * 0.7} ${x + r * 2},${y} ${x + r * 0.7},${y + r * 0.7} ${x},${y + r * 2} ${x - r * 0.7},${y + r * 0.7} ${x - r * 2},${y} ${x - r * 0.7},${y - r * 0.7}`}
                fill={meta.glow}
                fillOpacity="0.65"
              />
            ))}
          </g>
        )}

        {meta.pattern === 'lattice' && (
          <g fill="none" stroke={meta.stroke} strokeOpacity="0.32" strokeWidth="1.5">
            {[100, 250, 400, 550, 700].map((cx) => (
              <g key={cx} transform={`translate(${cx}, 110)`}>
                <polygon points="0,-54 38,-38 54,0 38,38 0,54 -38,38 -54,0 -38,-38" />
                <polygon points="0,-32 23,-23 32,0 23,23 0,32 -23,23 -32,0 -23,-23" stroke={meta.accent} />
              </g>
            ))}
          </g>
        )}

        {meta.pattern === 'waves' && (
          <g fill="none" strokeWidth="2">
            {[110, 138, 166, 194].map((y, idx) => (
              <path
                key={y}
                d={`M0 ${y} Q100 ${y - 22} 200 ${y} T400 ${y} T600 ${y} T800 ${y}`}
                stroke={idx % 2 === 0 ? meta.stroke : meta.accent}
                strokeOpacity={0.22 + idx * 0.08}
              />
            ))}
            <circle cx="640" cy="64" r="34" fill={meta.glow} fillOpacity="0.16" />
          </g>
        )}

        {meta.pattern === 'sunrise' && (
          <g>
            <circle cx="630" cy="175" r="78" fill={meta.glow} fillOpacity="0.24" />
            <circle cx="630" cy="175" r="46" fill={meta.stroke} fillOpacity="0.36" />
            {[0, 20, 40, 60, 80, 100, 120, 140, 160, 180].map((deg) => {
              const rad = ((180 + deg) * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={630 + Math.cos(rad) * 56}
                  y1={175 + Math.sin(rad) * 56}
                  x2={630 + Math.cos(rad) * 140}
                  y2={175 + Math.sin(rad) * 140}
                  stroke={meta.stroke}
                  strokeOpacity="0.28"
                  strokeWidth="1.5"
                />
              );
            })}
          </g>
        )}

        {meta.pattern === 'dome' && (
          <g fill="none" stroke={meta.stroke} strokeOpacity="0.38" strokeWidth="1.8">
            <path d="M520 220 V142 C520 82 575 46 620 26 C665 46 720 82 720 142 V220" fill={meta.accent} fillOpacity="0.1" />
            <line x1="620" y1="8" x2="620" y2="26" strokeWidth="2.2" />
            <circle cx="620" cy="12" r="4" fill={meta.stroke} />
            <rect x="478" y="96" width="22" height="124" rx="3" />
            <path d="M478 96 L489 66 L500 96 Z" fill={meta.stroke} fillOpacity="0.2" />
            <rect x="740" y="96" width="22" height="124" rx="3" />
            <path d="M740 96 L751 66 L762 96 Z" fill={meta.stroke} fillOpacity="0.2" />
          </g>
        )}

        {meta.pattern === 'rub_el_hizb' && (
          <g fill="none" stroke={meta.stroke} strokeOpacity="0.4" strokeWidth="1.8">
            {[160, 400, 640].map((cx) => (
              <g key={cx} transform={`translate(${cx}, 105)`}>
                <rect x="-44" y="-44" width="88" height="88" rx="6" />
                <rect x="-44" y="-44" width="88" height="88" rx="6" transform="rotate(45)" />
                <circle r="18" stroke={meta.accent} strokeWidth="1.4" />
              </g>
            ))}
          </g>
        )}

        {meta.pattern === 'archway' && (
          <g fill="none" stroke={meta.stroke} strokeOpacity="0.38" strokeWidth="1.8">
            {[90, 245, 400, 555, 710].map((cx) => (
              <path
                key={cx}
                d={`M${cx - 64} 220 V120 Q${cx - 64} 58 ${cx} 36 Q${cx + 64} 58 ${cx + 64} 120 V220`}
              />
            ))}
            <line x1="0" y1="204" x2="800" y2="204" stroke={meta.accent} strokeOpacity="0.35" />
          </g>
        )}
      </svg>

      {/* Bottom Readability Scrim */}
      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/55 to-transparent pointer-events-none" />

      {children}
    </div>
  );
};

// ==================== COVER BANNER PICKER MODAL ("🖼️ കവർ മാറ്റുക") ====================

export interface CoverBannerPickerModalProps {
  isOpen: boolean;
  currentThemeId?: CoverBannerThemeId | string | null;
  onSelectTheme: (themeId: CoverBannerThemeId) => void;
  onClose: () => void;
}

export const CoverBannerPickerModal: React.FC<CoverBannerPickerModalProps> = ({
  isOpen,
  currentThemeId,
  onSelectTheme,
  onClose,
}) => {
  useRegisterModal('cover-banner-picker', isOpen, onClose);

  if (!isOpen) return null;

  const activeId = sanitizeCoverBannerThemeId(currentThemeId);

  const handleCycleRandomCover = () => {
    sound.unlockAudio();
    sound.playUnlock();
    const candidates = COVER_BANNER_THEMES.filter((t) => t.id !== activeId);
    const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? COVER_BANNER_THEMES[0];
    onSelectTheme(picked.id);
  };

  return (
    <div
      className={`fixed inset-0 ${Z_CLASS.MODAL_BACKDROP} bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4`}
      role="dialog"
      aria-modal="true"
      aria-label="കവർ ബാനർ തിരഞ്ഞെടുക്കുക"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative ${Z_CLASS.MODAL_PANEL} w-full sm:max-w-xl max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden`}
      >
        {/* Header */}
        <div className="bg-emerald-950 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ImageIcon className="w-4.5 h-4.5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-black truncate">🖼️ കവർ ബാനർ തിരഞ്ഞെടുക്കാം</h2>
              <p className="text-[10px] font-bold text-emerald-200 truncate">
                10 ജ്യാമിതീയ &amp; പൈതൃക പാറ്റേണുകൾ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCycleRandomCover}
              className="min-h-[36px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5 shrink-0" />
              <span>പുതിയ കവർ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              aria-label="അടയ്ക്കുക"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Large Preview */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="rounded-2xl overflow-hidden border-2 border-emerald-400 shadow-sm">
            <ProceduralCoverBanner themeId={activeId} className="h-24 sm:h-28">
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                <span className="text-xs font-black text-white drop-shadow-xs">
                  {COVER_BANNER_THEMES.find((t) => t.id === activeId)?.labelMl}
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black">
                  നിലവിലെ കവർ
                </span>
              </div>
            </ProceduralCoverBanner>
          </div>
        </div>

        {/* 10-Theme Grid */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {COVER_BANNER_THEMES.map((theme) => {
            const selected = theme.id === activeId;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playPop();
                  onSelectTheme(theme.id);
                }}
                aria-pressed={selected}
                className={`rounded-2xl overflow-hidden border-2 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-emerald-600 ring-2 ring-amber-400 shadow-md'
                    : 'border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <ProceduralCoverBanner themeId={theme.id} className="h-20">
                  {selected && (
                    <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-amber-400 text-slate-950 inline-flex items-center justify-center shadow-xs">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </ProceduralCoverBanner>
                <div className="px-3 py-2 bg-white dark:bg-slate-800">
                  <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                    {theme.labelMl}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {theme.subtitleMl}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Confirm */}
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="min-h-[42px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
          >
            ശരി, സേവ് ചെയ്തു
          </button>
        </div>
      </div>
    </div>
  );
};

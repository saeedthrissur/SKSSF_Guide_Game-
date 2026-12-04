import React from 'react';
import { type PostCardThemeId } from '../types/appContracts';
import { generateAppQrDataUrl, getAppShareUrl } from './shareLink';

export interface PostCardThemeDef {
  id: PostCardThemeId;
  labelMl: string;
  shortLabelMl: string;
  emoji: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  borderHex: string;
  accentHex: string;
  badgeBgClass: string;
  gradientClass: string;
}

export const POST_CARD_THEMES: PostCardThemeDef[] = [
  {
    id: 'lesson_badge',
    labelMl: 'പാഠം & ബാഡ്ജ്',
    shortLabelMl: 'പാഠം/ബാഡ്ജ്',
    emoji: '🏅',
    bgStart: '#022c22',
    bgMid: '#065f46',
    bgEnd: '#0f766e',
    borderHex: '#fbbf24',
    accentHex: '#fde68a',
    badgeBgClass: 'bg-amber-400/20 border-amber-300/45 text-amber-200',
    gradientClass: 'from-emerald-950 via-emerald-900 to-teal-900 border-amber-400/60',
  },
  {
    id: 'gold',
    labelMl: 'സ്വർണ്ണ നാണയം',
    shortLabelMl: 'സ്വർണ്ണം',
    emoji: '🥇',
    bgStart: '#451a03',
    bgMid: '#92400e',
    bgEnd: '#064e3b',
    borderHex: '#facc15',
    accentHex: '#fef08a',
    badgeBgClass: 'bg-yellow-400/25 border-yellow-300/55 text-yellow-100',
    gradientClass: 'from-amber-950 via-amber-800 to-emerald-950 border-amber-400/75',
  },
  {
    id: 'diamond',
    labelMl: 'രത്ന നേട്ടം',
    shortLabelMl: 'രത്നം',
    emoji: '💎',
    bgStart: '#0c4a6e',
    bgMid: '#1e3a8a',
    bgEnd: '#020617',
    borderHex: '#38bdf8',
    accentHex: '#bae6fd',
    badgeBgClass: 'bg-sky-400/25 border-sky-300/55 text-sky-100',
    gradientClass: 'from-sky-950 via-indigo-950 to-slate-950 border-sky-400/70',
  },
  {
    id: 'quiz',
    labelMl: 'വിജ്ഞാന ക്വിസ്',
    shortLabelMl: 'ക്വിസ്',
    emoji: '📘',
    bgStart: '#0f172a',
    bgMid: '#134e4a',
    bgEnd: '#1e293b',
    borderHex: '#2dd4bf',
    accentHex: '#99f6e4',
    badgeBgClass: 'bg-teal-400/20 border-teal-300/50 text-teal-100',
    gradientClass: 'from-slate-900 via-teal-950 to-emerald-950 border-teal-400/60',
  },
  {
    id: 'poll',
    labelMl: 'വോട്ടെടുപ്പ് / സർവ്വേ',
    shortLabelMl: 'വോട്ടെടുപ്പ്',
    emoji: '📊',
    bgStart: '#064e3b',
    bgMid: '#0e7490',
    bgEnd: '#0f172a',
    borderHex: '#67e8f9',
    accentHex: '#cffafe',
    badgeBgClass: 'bg-cyan-400/20 border-cyan-300/50 text-cyan-100',
    gradientClass: 'from-emerald-950 via-cyan-900 to-slate-900 border-cyan-400/60',
  },
];

export function isValidHexColor(raw?: string | null): raw is string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim());
}

export function normalizeHexColor(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  const prefixed = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return /^#[0-9a-fA-F]{6}$/.test(prefixed) ? prefixed.toLowerCase() : undefined;
}

export function getPostCardThemeDef(themeId?: PostCardThemeId | null): PostCardThemeDef {
  return POST_CARD_THEMES.find((t) => t.id === themeId) ?? POST_CARD_THEMES[0];
}

export function inferPostCardThemeId(input: {
  cardThemeId?: PostCardThemeId;
  kind?: string;
  metricBadge?: string;
  headlineMl?: string;
}): PostCardThemeId {
  if (input.cardThemeId && POST_CARD_THEMES.some((t) => t.id === input.cardThemeId)) {
    return input.cardThemeId;
  }
  const kind = input.kind || '';
  if (kind === 'poll') return 'poll';
  if (kind === 'quiz_help') return 'quiz';
  if (kind === 'diamond_reward') return 'diamond';
  if (kind === 'gold_milestone' || kind === 'gift_celebration') return 'gold';

  const text = `${input.metricBadge || ''} ${input.headlineMl || ''}`.toLowerCase();
  if (
    text.includes('രത്ന') ||
    text.includes('വജ്ര') ||
    text.includes('diamond') ||
    text.includes('💎')
  ) {
    return 'diamond';
  }
  if (
    text.includes('സ്വർണ്ണ') ||
    text.includes('gold') ||
    text.includes('സമ്മാനം') ||
    text.includes('🥇')
  ) {
    return 'gold';
  }
  if (text.includes('വോട്ടെടുപ്പ്') || text.includes('സർവ്വേ') || text.includes('📊')) {
    return 'poll';
  }
  if (text.includes('ക്വിസ്') || text.includes('ചോദ്യം') || text.includes('quiz')) {
    return 'quiz';
  }
  return 'lesson_badge';
}

/** Darken a 6-digit hex color by a factor (0..1) for smooth procedural gradient pairing */
export function darkenHex(hex: string, factor = 0.42): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#022c22';
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function buildCardSurfaceStyle(
  themeId: PostCardThemeId,
  customBgHex?: string
): React.CSSProperties {
  const def = getPostCardThemeDef(themeId);
  const custom = normalizeHexColor(customBgHex);
  if (custom) {
    return {
      background: `linear-gradient(135deg, ${darkenHex(custom, 0.45)} 0%, ${custom} 55%, ${darkenHex(custom, 0.35)} 100%)`,
      borderColor: def.borderHex,
    };
  }
  return {
    background: `linear-gradient(135deg, ${def.bgStart} 0%, ${def.bgMid} 52%, ${def.bgEnd} 100%)`,
    borderColor: `${def.borderHex}99`,
  };
}

/**
 * Pure Geometric Category-Specific SVG Backdrop (Zero Humans / Animals / Weapons)
 * Renders distinct visual heritage art for Diamond, Gold Coin, Quiz, Poll/Survey, and Lesson/Badge cards.
 */
export const PostCardGeometricBackdrop: React.FC<{
  themeId: PostCardThemeId;
  className?: string;
}> = ({ themeId, className = 'absolute inset-0 w-full h-full opacity-25 pointer-events-none' }) => {
  const def = getPostCardThemeDef(themeId);

  return (
    <svg
      viewBox="0 0 320 200"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      {themeId === 'diamond' && (
        <g fill="none" stroke={def.borderHex} strokeWidth="1.3">
          {/* Faceted Crystal Diamond Motif */}
          <polygon points="248,22 292,66 248,136 204,66" fill={def.accentHex} fillOpacity="0.14" />
          <polyline points="204,66 292,66" />
          <polyline points="248,22 232,66 248,136 264,66 248,22" />
          <polygon points="44,132 66,154 44,184 22,154" opacity="0.6" />
          <line x1="16" y1="36" x2="112" y2="36" strokeDasharray="4 4" opacity="0.45" />
          <circle cx="248" cy="66" r="54" strokeDasharray="3 5" opacity="0.4" />
        </g>
      )}

      {themeId === 'gold' && (
        <g fill="none" stroke={def.borderHex} strokeWidth="1.4">
          {/* Imperial Gold Medallion & Sunburst Rings */}
          <circle cx="252" cy="68" r="46" fill={def.accentHex} fillOpacity="0.12" />
          <circle cx="252" cy="68" r="34" strokeDasharray="4 3" />
          <circle cx="252" cy="68" r="18" />
          {[0, 45, 90, 135].map((deg) => (
            <line
              key={deg}
              x1="252"
              y1="14"
              x2="252"
              y2="122"
              transform={`rotate(${deg} 252 68)`}
              opacity="0.35"
            />
          ))}
          <circle cx="44" cy="160" r="24" opacity="0.45" />
          <circle cx="44" cy="160" r="14" strokeDasharray="3 3" opacity="0.45" />
        </g>
      )}

      {themeId === 'quiz' && (
        <g fill="none" stroke={def.borderHex} strokeWidth="1.3">
          {/* Scholar Arch & Open Book Geometric Motif */}
          <path d="M210 156 V76 C210 44 234 24 256 16 C278 24 302 44 302 76 V156 Z" fill={def.accentHex} fillOpacity="0.1" />
          <path d="M224 146 V82 C224 58 240 42 256 36 C272 42 288 58 288 82 V146" opacity="0.7" />
          <path d="M232 108 Q244 100 256 108 Q268 100 280 108 V132 Q268 124 256 132 Q244 124 232 132 Z" />
          <line x1="256" y1="108" x2="256" y2="132" />
          <polygon points="40,34 62,48 62,74 40,88 18,74 18,48" opacity="0.55" />
        </g>
      )}

      {themeId === 'poll' && (
        <g fill="none" stroke={def.borderHex} strokeWidth="1.4">
          {/* Community Survey Balance Bars & Octagonal Frame */}
          <rect x="208" y="96" width="20" height="58" rx="4" fill={def.accentHex} fillOpacity="0.16" />
          <rect x="238" y="54" width="20" height="100" rx="4" fill={def.accentHex} fillOpacity="0.22" />
          <rect x="268" y="76" width="20" height="78" rx="4" fill={def.accentHex} fillOpacity="0.16" />
          <line x1="196" y1="154" x2="300" y2="154" strokeWidth="1.8" />
          <polygon points="44,126 66,135 75,157 66,179 44,188 22,179 13,157 22,135" opacity="0.45" />
        </g>
      )}

      {themeId === 'lesson_badge' && (
        <g fill="none" stroke={def.borderHex} strokeWidth="1.3">
          {/* Heritage Rub el Hizb 8-Point Rosette */}
          <rect x="224" y="34" width="60" height="60" rx="5" fill={def.accentHex} fillOpacity="0.1" />
          <rect
            x="224"
            y="34"
            width="60"
            height="60"
            rx="5"
            transform="rotate(45 254 64)"
            fill={def.accentHex}
            fillOpacity="0.08"
          />
          <circle cx="254" cy="64" r="22" strokeDasharray="3 3" />
          <polygon points="42,130 58,140 58,160 42,170 26,160 26,140" opacity="0.6" />
          <line x1="0" y1="184" x2="320" y2="184" strokeOpacity="0.4" />
        </g>
      )}
    </svg>
  );
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) break;
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

/**
 * Renders a crisp 1080x1080 Square Post Card PNG in Noto Serif Malayalam for WhatsApp / Social Sharing.
 */
export async function renderSquarePostCardCanvas(opts: {
  themeId: PostCardThemeId;
  customBgHex?: string;
  metricBadge: string;
  headlineMl: string;
  sublineMl: string;
  authorName: string;
  authorPlace: string;
  statsLine: string;
}): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const def = getPostCardThemeDef(opts.themeId);
  const custom = normalizeHexColor(opts.customBgHex);
  const bgStart = custom ? darkenHex(custom, 0.44) : def.bgStart;
  const bgMid = custom || def.bgMid;
  const bgEnd = custom ? darkenHex(custom, 0.32) : def.bgEnd;

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d')!;

  // 1. Rich Category Background Gradient
  const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
  grad.addColorStop(0, bgStart);
  grad.addColorStop(0.54, bgMid);
  grad.addColorStop(1, bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1080);

  // 2. Category Geometric Artwork Overlay (Pure Aniconic Vectors)
  ctx.save();
  ctx.strokeStyle = def.borderHex;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 4;
  if (opts.themeId === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(840, 110);
    ctx.lineTo(975, 245);
    ctx.lineTo(840, 460);
    ctx.lineTo(705, 245);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(705, 245);
    ctx.lineTo(975, 245);
    ctx.stroke();
  } else if (opts.themeId === 'gold') {
    ctx.beginPath();
    ctx.arc(845, 255, 138, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(845, 255, 96, 0, Math.PI * 2);
    ctx.stroke();
  } else if (opts.themeId === 'poll') {
    ctx.strokeRect(720, 290, 56, 160);
    ctx.strokeRect(800, 190, 56, 260);
    ctx.strokeRect(880, 240, 56, 210);
  } else if (opts.themeId === 'quiz') {
    ctx.beginPath();
    ctx.arc(845, 250, 128, Math.PI, 0);
    ctx.lineTo(973, 430);
    ctx.lineTo(717, 430);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.translate(845, 245);
    ctx.strokeRect(-100, -100, 200, 200);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-100, -100, 200, 200);
  }
  ctx.restore();

  // 3. Double Ornamental Border
  ctx.strokeStyle = def.borderHex;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(42, 42, 996, 996, 44);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(64, 64, 952, 952, 32);
  ctx.stroke();

  // 4. Header Brand + Category Chip
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = def.accentHex;
  ctx.font = '800 28px "Noto Serif Malayalam", "Noto Serif", Georgia, serif';
  ctx.fillText('SKSSF GUIDE GAME', 104, 132);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(104, 178, 360, 58, 18);
  ctx.fill();
  ctx.strokeStyle = def.borderHex;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = def.accentHex;
  ctx.font = '800 26px "Noto Serif Malayalam", "Noto Serif", Georgia, serif';
  ctx.fillText(`${def.emoji}  ${opts.metricBadge || def.labelMl}`, 128, 208, 316);

  // 5. Main Headline in Noto Serif Malayalam
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 54px "Noto Serif Malayalam", "Noto Serif", Georgia, serif';
  const headlineLines = wrapCanvasText(ctx, opts.headlineMl, 860, 3);
  let cursorY = 344;
  headlineLines.forEach((line) => {
    ctx.fillText(line, 104, cursorY, 860);
    cursorY += 76;
  });

  // 6. Subtitle in Noto Serif Malayalam
  if (opts.sublineMl.trim()) {
    ctx.fillStyle = 'rgba(241,245,249,0.92)';
    ctx.font = '600 32px "Noto Serif Malayalam", "Noto Serif", Georgia, serif';
    const subLines = wrapCanvasText(ctx, opts.sublineMl, 860, 3);
    cursorY += 18;
    subLines.forEach((line) => {
      ctx.fillText(line, 104, cursorY, 860);
      cursorY += 48;
    });
  }

  // 7. Author Identity & Stats Box
  ctx.fillStyle = 'rgba(15,23,42,0.45)';
  ctx.beginPath();
  ctx.roundRect(104, 706, 872, 136, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px "Noto Serif Malayalam", "Noto Serif", Georgia, serif';
  ctx.fillText(opts.authorName || 'SKSSF പഠിതാവ്', 138, 756, 620);

  ctx.fillStyle = def.accentHex;
  ctx.font = '700 24px "Noto Serif Malayalam", "Noto Serif", Georgia, serif';
  ctx.fillText(`${opts.authorPlace || 'കേരളം'}  ·  ${opts.statsLine}`, 138, 804, 800);

  // 8. Host-Agnostic App URL + QR Footer
  const appUrl = getAppShareUrl();
  const qrDataUrl = await generateAppQrDataUrl(140);
  if (qrDataUrl) {
    const qrImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = qrDataUrl;
    });
    if (qrImg) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(850, 866, 126, 126, 16);
      ctx.fill();
      ctx.drawImage(qrImg, 858, 874, 110, 110);
    }
  }

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '700 24px "Noto Serif Malayalam", "Noto Serif", Georgia, serif';
  ctx.fillText('വിജ്ഞാനം · വിനയം · സേവനം — കളിച്ചും പഠിച്ചും മുന്നേറാം', 104, 908, 720);

  ctx.fillStyle = def.accentHex;
  ctx.font = '700 21px "Noto Serif", Georgia, serif';
  ctx.fillText(appUrl.replace(/^https?:\/\//, ''), 104, 954, 720);

  return canvas;
}

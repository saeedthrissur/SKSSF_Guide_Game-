/**
 * Canvas PNG Achievement Card Generator (Section 24 / Step 8)
 * Strictly Photo-Free & Aniconic: renders crisp geometric patterns, full Arabic tashkeel header,
 * player rank/milestone, XP, Hijri + Gregorian dates, Malabar locality, and Weather badge to PNG.
 */

import {
  getActiveWorldDateObject,
  getActiveWorldIsoDate,
  getFormattedGameDate,
  loadGameWorldCalendar,
} from '../../utils/gameWorldCalendar';
import { loadWeatherSeason } from '../../ui/phone/phoneStorage';

export interface GeoDateWeatherMeta {
  locationMl: string;
  hijriDateMl: string;
  gregorianDateMl: string;
  weatherLabelMl: string;
}

const WEATHER_SEASON_LABELS: Record<string, string> = {
  summer: '☀️ തെളിഞ്ഞ വെയിൽ (32°C)',
  monsoon: '🌧️ മഴക്കാലം (24°C)',
  winter: '🌫️ മഞ്ഞുകാലം (18°C)',
  spring: '🌸 പൂക്കാലം (26°C)',
};

export function getCurrentGeoDateWeatherMeta(locationOverrideMl?: string): GeoDateWeatherMeta {
  const cal = loadGameWorldCalendar();
  const formatted = getFormattedGameDate(cal);
  const worldDateObj = getActiveWorldDateObject(cal);
  const isoDate = getActiveWorldIsoDate(cal);

  let hijriDateMl = 'റമളാൻ 1447 هـ';
  try {
    hijriDateMl = new Intl.DateTimeFormat('en-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(worldDateObj);
  } catch {
    // Fallback label preserved
  }

  const season = loadWeatherSeason();
  const weatherLabelMl = WEATHER_SEASON_LABELS[season] || WEATHER_SEASON_LABELS.summer;

  return {
    locationMl: locationOverrideMl?.trim() || 'മലബാർ സെൻട്രൽ · കൈരളി',
    hijriDateMl,
    gregorianDateMl: `${formatted.dateMl} (${isoDate})`,
    weatherLabelMl,
  };
}

export interface AchievementPngCardInput {
  authorName: string;
  regionLabel: string;
  rankTitleMl: string;
  headlineMl: string;
  sublineMl?: string;
  metricBadge: string;
  xp?: number;
  completedLessonsCount?: number;
  meta?: GeoDateWeatherMeta;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0 || !text.trim()) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) {
        break;
      }
    }
  }
  if (lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function renderAchievementPngCardDataUrl(input: AchievementPngCardInput): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const meta = input.meta || getCurrentGeoDateWeatherMeta(input.regionLabel);

  // Rich emerald-teal background gradient
  const grad = ctx.createLinearGradient(0, 0, 960, 540);
  grad.addColorStop(0, '#022c22');
  grad.addColorStop(0.55, '#064e3b');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 540);

  // Decorative geometric 8-point rosette rings (strictly aniconic)
  ctx.save();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(820, 120, 52 + i * 32, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.translate(820, 120);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-44, -44, 88, 88);
  }
  ctx.restore();

  // Outer gold frame
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 20, 20, 920, 500, 26);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 32, 32, 896, 476, 20);
  ctx.stroke();

  // Full Arabic tashkeel top banner
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 20px "Noto Naskh Arabic", "Amiri", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('بِسْمِ ٱللّٰهِ الرَّحْمٰنِ الرَّحِيمِ · إِنْجَازٌ مَعْرِفِيٌّ', 56, 76);

  // Metric Badge pill
  const badgeText = input.metricBadge || 'വിജ്ഞാന നേട്ടം';
  ctx.font = 'bold 17px "Noto Sans Malayalam", sans-serif';
  const badgeWidth = Math.min(340, Math.max(150, ctx.measureText(badgeText).width + 36));
  ctx.fillStyle = '#f59e0b';
  drawRoundedRect(ctx, 56, 102, badgeWidth, 36, 12);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillText(badgeText, 74, 126);

  // Main Achievement Headline
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 31px "Noto Serif Malayalam", "Noto Sans Malayalam", sans-serif';
  const headlineLines = wrapLines(ctx, input.headlineMl, 720, 2);
  headlineLines.forEach((line, idx) => {
    ctx.fillText(line, 56, 194 + idx * 42);
  });

  // Subline
  if (input.sublineMl) {
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 18px "Noto Sans Malayalam", sans-serif';
    const subLines = wrapLines(ctx, input.sublineMl, 760, 2);
    const baseY = 194 + headlineLines.length * 42 + 12;
    subLines.forEach((line, idx) => {
      ctx.fillText(line, 56, baseY + idx * 26);
    });
  }

  // Player Name, Rank, XP & Lesson stats panel
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  drawRoundedRect(ctx, 56, 326, 848, 86, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Noto Sans Malayalam", sans-serif';
  ctx.fillText(input.authorName, 76, 362);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 16px "Noto Sans Malayalam", sans-serif';
  ctx.fillText(`⭐ ${input.rankTitleMl} · ${input.regionLabel}`, 76, 392);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 22px "Noto Sans Malayalam", sans-serif';
  const xpText = typeof input.xp === 'number' ? `${input.xp} XP` : 'SKSSF ഗൈഡ് ഗെയിം';
  ctx.fillText(xpText, 884, 362);

  if (typeof input.completedLessonsCount === 'number') {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 15px "Noto Sans Malayalam", sans-serif';
    ctx.fillText(`പൂർത്തിയാക്കിയ പാഠങ്ങൾ: ${input.completedLessonsCount}/62`, 884, 392);
  }
  ctx.textAlign = 'left';

  // Bottom Geo / Hijri / Gregorian / Weather Metadata Bar
  ctx.fillStyle = 'rgba(6, 78, 59, 0.75)';
  drawRoundedRect(ctx, 56, 430, 848, 54, 14);
  ctx.fill();

  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 14px "Noto Sans Malayalam", sans-serif';
  const footerSummary = `📍 ${meta.locationMl}   ·   🌙 ${meta.hijriDateMl}   ·   📅 ${meta.gregorianDateMl}   ·   ${meta.weatherLabelMl}`;
  ctx.fillText(footerSummary, 74, 462, 812);

  return canvas.toDataURL('image/png');
}

export function downloadPngDataUrl(dataUrl: string, filename = 'skssf-achievement-card.png'): void {
  if (typeof document === 'undefined' || !dataUrl) return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

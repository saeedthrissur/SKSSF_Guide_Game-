import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  GameFullscreenShell,
  useGameFullscreen,
  useGameStagePortal,
} from './GameFullscreenShell';
import { GameDefeatBurstOverlay, GameShatterLives } from './GameLivesHud';
import { setGraphicsMode } from '../storage/prefs/graphicsModePrefs';
import { sound } from '../audio/ui-sfx/sound';
import {
  KEYBINDINGS_UPDATED_EVENT,
  loadKeyBindings,
  matchesKeyBinding,
  normalizeKeyboardEventKey,
  type KeyBindingsMap,
} from '../controls/keybindingsStore';
import { narrator } from '../audio/malayalam-narrator/narrator';
import keralaJeepStudioSrc from '../assets/images/kerala_jeep_2d_1796575170009.jpg';
import keralaCarStudioSrc from '../assets/images/kerala_car_2d_1796575170565.jpg';

export interface Classic2DAnnouncementJeepProps {
  onComplete: () => void;
  onAwardXp: (amount: number, actionId: string) => void;
  onOpenBadgeStudio?: (presetBadgeId: string) => void;
}

interface RoadEventStop {
  id: string;
  dist: number; // 0..1000 route meters
  kind: 'bay' | 'masjid' | 'quiet_school' | 'quiet_hospital' | 'madrasa';
  label: string;
  emoji: string;
  badgeText?: string;
}

const ROUTE_LEN = 1000;
const MAX_LIVES = 4;

const ROAD_STOPS: RoadEventStop[] = [
  { id: 'bay1', dist: 150, kind: 'bay', label: 'പാർക്കിംഗ് 1 · ടൗൺ ജംഗ്ഷൻ', emoji: '🅿️', badgeText: 'P1' },
  { id: 'school', dist: 290, kind: 'quiet_school', label: 'സ്കൂൾ · നിശബ്ദ മേഖല', emoji: '🏫' },
  { id: 'bay2', dist: 420, kind: 'bay', label: 'പാർക്കിംഗ് 2 · മാർക്കറ്റ് കവല', emoji: '🅿️', badgeText: 'P2' },
  { id: 'masjid', dist: 560, kind: 'masjid', label: 'മഹല്ല് പള്ളി · ബാങ്ക് & നിസ്കാരം', emoji: '🕌' },
  { id: 'bay3', dist: 700, kind: 'bay', label: 'പാർക്കിംഗ് 3 · ഓഡിറ്റോറിയം', emoji: '🅿️', badgeText: 'P3' },
  { id: 'hospital', dist: 815, kind: 'quiet_hospital', label: 'ആശുപത്രി · നിശബ്ദ മേഖല', emoji: '🏥' },
  { id: 'bay4', dist: 910, kind: 'bay', label: 'പാർക്കിംഗ് 4 · അങ്ങാടി സ്റ്റോപ്പ്', emoji: '🅿️', badgeText: 'P4' },
  { id: 'madrasa', dist: 985, kind: 'madrasa', label: 'അൽബിർ മദ്രസ (ലക്ഷ്യം)', emoji: '📚' },
];

const BAY_IDS = ['bay1', 'bay2', 'bay3', 'bay4'] as const;

const RIG_ITEMS = [
  { id: 'horn', label: '📢 മൈക്ക് & ഹോൺ', short: 'മൈക്ക്' },
  { id: 'flag', label: '🚩 SKSSF പതാക', short: 'പതാക' },
  { id: 'banner', label: '🏷️ സമ്മേളന ബോർഡ്', short: 'ബോർഡ്' },
  { id: 'amp', label: '🔋 ആംപ്ലിഫയർ', short: 'ആംപ്' },
] as const;

/**
 * Module-level cache for sky-chroma transparent cutouts so studio vehicle sprites
 * convert to crisp transparent PNG data URLs only once per session.
 */
const cutoutCache = new Map<string, string>();

function useSkyChromaCutout(src: string): string {
  const [cutoutUrl, setCutoutUrl] = useState<string>(() => cutoutCache.get(src) ?? src);

  useEffect(() => {
    const cached = cutoutCache.get(src);
    if (cached) {
      setCutoutUrl(cached);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) return;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;

        // Sample average background RGB from top-left & top-right corners
        const r0 = (d[0] + d[(w - 1) * 4]) * 0.5;
        const g0 = (d[1] + d[(w - 1) * 4 + 1]) * 0.5;
        const b0 = (d[2] + d[(w - 1) * 4 + 2]) * 0.5;

        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];

          const blueLead = b - r;
          const distToBg = Math.hypot(r - r0, g - g0, b - b0);

          // Pure studio sky-blue (#1D9BF0) + roof-rack interior sky holes + soft blue floor shadow bar
          const isStrongSky =
            (blueLead > 96 && b > 148 && r < 98 && b >= g - 4) ||
            (distToBg < 68 && blueLead > 72);

          if (isStrongSky) {
            d[i + 3] = 0;
          } else if (blueLead > 68 && b > 142 && r < 116 && b >= g - 6) {
            // Smooth anti-aliased edge feathering + gentle blue de-spill
            const t = Math.max(0, Math.min(1, (96 - blueLead) / 28));
            d[i + 3] = Math.round(t * 255);
            d[i + 2] = Math.min(b, Math.round((r + g) * 0.5 + 22));
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        cutoutCache.set(src, dataUrl);
        if (!cancelled) setCutoutUrl(dataUrl);
      } catch {
        // Safe fallback to original studio asset
      }
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return cutoutUrl;
}

/**
 * 100% Authentic 2D Official SKSSF & Samastha (SKJU) Vector Flag
 * Matches official flag artwork:
 * - Samastha (SKJU): Maroon (#7A122E) canton + upper-left-opening white crescent & 5-point star +
 *   white field with navy-blue ribbed Mosque Qubba & tall left minaret + plain deep green (#007A33) band.
 * - SKSSF: Royal Blue (#0B62B5) canton + upper-left-opening white crescent & 5-point star +
 *   white field with charcoal ribbed Mosque Qubba & tall left minaret + deep green (#007A33) band with white "SKSSF".
 */
const AuthenticFlag2D: React.FC<{
  variant: 'skssf' | 'samastha';
  x: number;
  y: number;
  w?: number;
  h?: number;
}> = ({ variant, x, y, w = 36, h = 23 }) => {
  const upperH = h * 0.68;
  const lowerH = h - upperH;
  const cantonW = w * 0.40;
  const cantonColor = variant === 'samastha' ? '#7A122E' : '#0B62B5';
  const mosqueInk = variant === 'samastha' ? '#2B4C8C' : '#1E293B';

  // Crescent & star positioned inside canton (opening toward upper-left!)
  const cx = cantonW * 0.54;
  const cy = upperH * 0.54;
  const cr = Math.min(cantonW, upperH) * 0.29;
  const sx = cx - cr * 0.28;
  const sy = cy - cr * 0.21;
  const sr = cr * 0.37;

  const starPoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? sr : sr * 0.42;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(`${(sx + Math.cos(ang) * rad).toFixed(2)},${(sy + Math.sin(ang) * rad).toFixed(2)}`);
    }
    return pts.join(' ');
  }, [sx, sy, sr]);

  // Mosque Qubba & Left Minaret inside white field
  const fieldX = cantonW;
  const fieldW = w - cantonW;
  const domeCx = fieldX + fieldW * 0.58;
  const baseY = upperH * 0.88;
  const domeBaseY = upperH * 0.64;
  const domeHalfW = fieldW * 0.25;
  const domeTopY = upperH * 0.24;
  const minX = domeCx - domeHalfW - fieldW * 0.08;
  const minW = Math.max(1.5, fieldW * 0.11);

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Crisp subtle flag border */}
      <rect x={0} y={0} width={w} height={h} fill="#FFFFFF" stroke="#0F172A" strokeWidth={0.45} rx={0.6} />

      {/* Top-Left Official Canton (Maroon for Samastha, Royal Blue for SKSSF) */}
      <rect x={0} y={0} width={cantonW} height={upperH} fill={cantonColor} />

      {/* White Crescent opening upper-left + 5-pointed Star */}
      <circle cx={cx} cy={cy} r={cr} fill="#FFFFFF" />
      <circle cx={cx - cr * 0.29} cy={cy - cr * 0.23} r={cr * 0.84} fill={cantonColor} />
      <polygon points={starPoints} fill="#FFFFFF" />

      {/* White Field Architectural Ribbed Mosque Qubba + Tall Left Minaret + 2-Tier Base */}
      <g fill="none" stroke={mosqueInk} strokeWidth={Math.max(0.55, w * 0.017)} strokeLinecap="round" strokeLinejoin="round">
        {/* Left Tall Minaret */}
        <rect
          x={minX - minW * 0.5}
          y={upperH * 0.23}
          width={minW}
          height={baseY - upperH * 0.23}
          fill="#FFFFFF"
        />
        <line x1={minX - minW * 0.72} y1={upperH * 0.34} x2={minX + minW * 0.72} y2={upperH * 0.34} />
        <line x1={minX - minW * 0.72} y1={upperH * 0.48} x2={minX + minW * 0.72} y2={upperH * 0.48} />
        <path
          d={`M ${minX - minW * 0.55} ${upperH * 0.23} Q ${minX} ${upperH * 0.09} ${minX + minW * 0.55} ${upperH * 0.23} Z`}
          fill="#FFFFFF"
        />
        <line x1={minX} y1={upperH * 0.12} x2={minX} y2={upperH * 0.06} />

        {/* Ribbed Mosque Qubba Dome */}
        <path
          d={`M ${domeCx - domeHalfW} ${domeBaseY} C ${domeCx - domeHalfW * 1.05} ${domeTopY + 1}, ${domeCx - domeHalfW * 0.45} ${domeTopY}, ${domeCx} ${domeTopY} C ${domeCx + domeHalfW * 0.45} ${domeTopY}, ${domeCx + domeHalfW * 1.05} ${domeTopY + 1}, ${domeCx + domeHalfW} ${domeBaseY} Z`}
          fill="#FFFFFF"
        />
        {/* Meridian & latitude lattice lines */}
        <line x1={domeCx} y1={domeTopY} x2={domeCx} y2={domeBaseY} strokeWidth={Math.max(0.4, w * 0.011)} />
        <path
          d={`M ${domeCx - domeHalfW * 0.45} ${domeBaseY} Q ${domeCx - domeHalfW * 0.52} ${(domeTopY + domeBaseY) * 0.5} ${domeCx} ${domeTopY}`}
          strokeWidth={Math.max(0.35, w * 0.01)}
        />
        <path
          d={`M ${domeCx + domeHalfW * 0.45} ${domeBaseY} Q ${domeCx + domeHalfW * 0.52} ${(domeTopY + domeBaseY) * 0.5} ${domeCx} ${domeTopY}`}
          strokeWidth={Math.max(0.35, w * 0.01)}
        />
        <path
          d={`M ${domeCx - domeHalfW * 0.85} ${(domeTopY + domeBaseY) * 0.56} Q ${domeCx} ${(domeTopY + domeBaseY) * 0.62} ${domeCx + domeHalfW * 0.85} ${(domeTopY + domeBaseY) * 0.56}`}
          strokeWidth={Math.max(0.35, w * 0.01)}
        />
        {/* Qubba top spire */}
        <line x1={domeCx} y1={domeTopY} x2={domeCx} y2={domeTopY - upperH * 0.1} />

        {/* Two-tier stepped sanctuary base */}
        <rect
          x={domeCx - domeHalfW * 1.06}
          y={domeBaseY}
          width={domeHalfW * 2.12}
          height={(baseY - domeBaseY) * 0.5}
          fill="#FFFFFF"
        />
        <rect
          x={domeCx - domeHalfW * 1.24}
          y={domeBaseY + (baseY - domeBaseY) * 0.5}
          width={domeHalfW * 2.48}
          height={(baseY - domeBaseY) * 0.5}
          fill="#FFFFFF"
        />
      </g>

      {/* Bottom Official Deep Green Band (#007A33) */}
      <rect x={0} y={upperH} width={w} height={lowerH} fill="#007A33" />

      {/* Bold white serif "SKSSF" ONLY on SKSSF flag — Samastha green band is pure plain green! */}
      {variant === 'skssf' && (
        <text
          x={w * 0.5}
          y={upperH + lowerH * 0.74}
          textAnchor="middle"
          fontSize={Math.max(3.6, lowerH * 0.78)}
          fontWeight="900"
          fontFamily="Georgia, serif"
          fill="#FFFFFF"
          letterSpacing={w * 0.02}
        >
          SKSSF
        </text>
      )}
    </g>
  );
};

const OfficialSkssfFlag2D: React.FC<{ x: number; y: number; w?: number; h?: number }> = (props) => (
  <AuthenticFlag2D variant="skssf" {...props} />
);

const OfficialSamasthaFlag2D: React.FC<{ x: number; y: number; w?: number; h?: number }> = (props) => (
  <AuthenticFlag2D variant="samastha" {...props} />
);

/**
 * Realistic Layered 2D Kerala Announcement Jeep (210x118 coordinate space)
 * Uses the real Kerala Bolero/Marshal Jeep studio cutout + animated spinning wheel hubs +
 * dynamic headlights/brake/reverse lights + roof PA horns, amp, side banner & authentic SKSSF flag.
 */
const RealisticAnnouncementJeep2D: React.FC<{
  jeepCutoutUrl: string;
  wheelAngle: number;
  bobY?: number;
  rigged: { horn: boolean; flag: boolean; banner: boolean; amp: boolean };
  micOn: boolean;
  isBraking?: boolean;
  isReversing?: boolean;
  isMoving?: boolean;
  flagWaveDeg?: number;
  x?: number;
  y?: number;
  scale?: number;
}> = ({
  jeepCutoutUrl,
  wheelAngle,
  bobY = 0,
  rigged,
  micOn,
  isBraking = false,
  isReversing = false,
  isMoving = false,
  flagWaveDeg = 0,
  x = 0,
  y = 0,
  scale = 1,
}) => {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Soft Ground Contact Shadow beneath tires */}
      <ellipse cx={114} cy={109} rx={88} ry={6.5} fill="rgba(15,23,42,0.44)" />

      {/* Main Jeep Body + Suspension Bounce */}
      <g transform={`translate(0, ${bobY})`}>
        {/* Warm Headlight Beam Cone when driving */}
        {isMoving && !isReversing && (
          <polygon
            points="192,62 276,42 276,92 192,74"
            fill="url(#jeepHeadlightGrad)"
            opacity={0.75}
          />
        )}

        {/* Realistic Cutout White Kerala Jeep Image */}
        <image
          href={jeepCutoutUrl}
          x={0}
          y={0}
          width={210}
          height={118}
          preserveAspectRatio="xMidYMid meet"
        />

        {/* Animated Rotating Wheel Lug/Spoke Overlay (Rear Wheel) */}
        <g transform={`translate(56.3, 91.5) rotate(${wheelAngle})`}>
          <circle cx={0} cy={0} r={9.2} fill="none" stroke="rgba(15,23,42,0.28)" strokeWidth={1.3} strokeDasharray="3.2 4.2" />
          <line x1={-6.5} y1={0} x2={6.5} y2={0} stroke="rgba(30,41,59,0.48)" strokeWidth={1.5} strokeLinecap="round" />
          <line x1={0} y1={-6.5} x2={0} y2={6.5} stroke="rgba(30,41,59,0.48)" strokeWidth={1.5} strokeLinecap="round" />
          <circle cx={0} cy={0} r={2.3} fill="#334155" />
        </g>

        {/* Animated Rotating Wheel Lug/Spoke Overlay (Front Wheel) */}
        <g transform={`translate(174.7, 91.5) rotate(${wheelAngle})`}>
          <circle cx={0} cy={0} r={9.2} fill="none" stroke="rgba(15,23,42,0.28)" strokeWidth={1.3} strokeDasharray="3.2 4.2" />
          <line x1={-6.5} y1={0} x2={6.5} y2={0} stroke="rgba(30,41,59,0.48)" strokeWidth={1.5} strokeLinecap="round" />
          <line x1={0} y1={-6.5} x2={0} y2={6.5} stroke="rgba(30,41,59,0.48)" strokeWidth={1.5} strokeLinecap="round" />
          <circle cx={0} cy={0} r={2.3} fill="#334155" />
        </g>

        {/* Brake Tail-Lamp Red Glow */}
        {isBraking && (
          <g>
            <ellipse cx={22} cy={67} rx={6.5} ry={9.5} fill="#EF4444" opacity={0.62} />
            <rect x={20.5} y={60} width={3.6} height={13} rx={1.2} fill="#FCA5A5" />
          </g>
        )}

        {/* Reverse White Tail-Lamp Glow + Reverse Warning Arcs */}
        {isReversing && (
          <g>
            <ellipse cx={21.5} cy={70} rx={8} ry={8} fill="#FFFFFF" opacity={0.78} />
            <circle cx={21.5} cy={70} r={3.5} fill="#E0F2FE" />
            <path d="M 11 63 Q 4 70 11 77" fill="none" stroke="#FDE047" strokeWidth={2.2} strokeLinecap="round" />
            <path d="M 5 59 Q -3 70 5 81" fill="none" stroke="#FEF08A" strokeWidth={1.7} strokeLinecap="round" opacity={0.75} />
          </g>
        )}

        {/* 1. Side Door Campaign Banner Board (SKSSF · സമസ്ത) */}
        {rigged.banner && (
          <g transform="translate(65, 56)">
            <rect
              x={0}
              y={0}
              width={71}
              height={19.5}
              rx={3}
              fill="#047857"
              stroke="#FDE68A"
              strokeWidth={1.2}
            />
            <rect x={0} y={0} width={11} height={19.5} rx={2.5} fill="#0B62B5" />
            <rect x={60} y={0} width={11} height={19.5} rx={2.5} fill="#7A122E" />
            <text
              x={35.5}
              y={9.5}
              textAnchor="middle"
              fontSize={6.3}
              fontWeight="900"
              fill="#FFFFFF"
            >
              SKSSF · സമസ്ത
            </text>
            <text
              x={35.5}
              y={16.5}
              textAnchor="middle"
              fontSize={4.8}
              fontWeight="800"
              fill="#FEF08A"
            >
              പ്രചാരണ വാഹനം
            </text>
          </g>
        )}

        {/* 2. Roof Carrier Amplifier & Battery Unit */}
        {rigged.amp && (
          <g transform="translate(41, 1.5)">
            <rect x={0} y={2} width={22} height={10} rx={2} fill="#1E293B" stroke="#94A3B8" strokeWidth={0.9} />
            <rect x={3} y={4.5} width={9} height={5} rx={1} fill="#334155" />
            <circle cx={16.5} cy={7} r={2} fill={micOn ? '#4ADE80' : '#F59E0B'} />
            <line x1={22} y1={7} x2={34} y2={7} stroke="#475569" strokeWidth={1.4} />
          </g>
        )}

        {/* 3. Twin Roof PA Loudspeaker Horns + Live Sound Waves */}
        {rigged.horn && (
          <g transform="translate(74, -5)">
            {/* Mounting Stanchion onto Roof Rack */}
            <rect x={14} y={9} width={4} height={9} rx={1} fill="#334155" />
            <rect x={6} y={15.5} width={20} height={2.8} rx={1} fill="#475569" />
            {/* Rear-Facing PA Horn */}
            <polygon points="14,9 1,3 1,15" fill="#E2E8F0" stroke="#334155" strokeWidth={1.1} />
            <ellipse cx={1} cy={9} rx={1.8} ry={6} fill="#94A3B8" stroke="#334155" strokeWidth={0.8} />
            {/* Forward-Facing PA Horn */}
            <polygon points="18,9 35,1.5 35,16.5" fill="#F8FAFC" stroke="#1E293B" strokeWidth={1.2} />
            <ellipse cx={35} cy={9} rx={2.4} ry={7.4} fill={micOn ? '#10B981' : '#94A3B8'} stroke="#1E293B" strokeWidth={0.9} />
            {/* Central Driver Cap */}
            <circle cx={16} cy={9} r={3.2} fill="#0F172A" />

            {/* Animated Sound Waves when Mic is ON */}
            {micOn && (
              <g fill="none" stroke="#10B981" strokeLinecap="round">
                <path d="M 41 2 Q 49 9 41 16" strokeWidth={2.2} />
                <path d="M 48 -3 Q 59 9 48 21" strokeWidth={1.8} opacity={0.78} />
                <path d="M 55 -7 Q 68 9 55 25" strokeWidth={1.4} opacity={0.5} />
                <path d="M -5 4 Q -11 9 -5 14" strokeWidth={1.8} opacity={0.68} />
              </g>
            )}
          </g>
        )}

        {/* 4. Front Chrome Flagpole + Authentic Waving SKSSF Flag */}
        {rigged.flag && (
          <g transform="translate(188, 12)">
            <rect x={0} y={0} width={2.4} height={47} rx={1.1} fill="#CBD5E1" stroke="#475569" strokeWidth={0.5} />
            <circle cx={1.2} cy={0} r={2.2} fill="#F59E0B" />
            <g transform={`translate(2, 2) skewY(${flagWaveDeg})`}>
              <OfficialSkssfFlag2D x={0} y={0} w={34} h={22} />
            </g>
          </g>
        )}
      </g>
    </g>
  );
};

/**
 * Realistic Side-Profile Kerala Hatchback Car (for oncoming traffic & parked vehicles)
 */
const RealisticKeralaCar2D: React.FC<{
  carCutoutUrl: string;
  x: number;
  y: number;
  wheelAngle: number;
  facingLeft?: boolean;
  scale?: number;
  showHeadlight?: boolean;
  tintFilter?: string;
}> = ({
  carCutoutUrl,
  x,
  y,
  wheelAngle,
  facingLeft = false,
  scale = 1,
  showHeadlight = false,
  tintFilter,
}) => {
  const w = 166;
  const h = 93;
  return (
    <g
      transform={
        facingLeft
          ? `translate(${x + w * scale}, ${y}) scale(${-scale}, ${scale})`
          : `translate(${x}, ${y}) scale(${scale})`
      }
    >
      {/* Ground Contact Shadow */}
      <ellipse cx={84} cy={83} rx={68} ry={5.5} fill="rgba(15,23,42,0.38)" />

      {/* Oncoming Headlight Glow */}
      {showHeadlight && (
        <polygon points="154,50 220,38 220,76 154,61" fill="url(#carHeadlightGrad)" opacity={0.65} />
      )}

      {/* Realistic Car Cutout */}
      <image
        href={carCutoutUrl}
        x={0}
        y={0}
        width={w}
        height={h}
        preserveAspectRatio="xMidYMid meet"
        style={tintFilter ? { filter: tintFilter } : undefined}
      />

      {/* Rotating Alloy Wheel Spoke Overlays */}
      <g transform={`translate(35.5, 68.5) rotate(${wheelAngle})`}>
        <line x1={-6} y1={0} x2={6} y2={0} stroke="rgba(226,232,240,0.45)" strokeWidth={1.3} />
        <line x1={0} y1={-6} x2={0} y2={6} stroke="rgba(226,232,240,0.45)" strokeWidth={1.3} />
      </g>
      <g transform={`translate(131.0, 68.5) rotate(${wheelAngle})`}>
        <line x1={-6} y1={0} x2={6} y2={0} stroke="rgba(226,232,240,0.45)" strokeWidth={1.3} />
        <line x1={0} y1={-6} x2={0} y2={6} stroke="rgba(226,232,240,0.45)" strokeWidth={1.3} />
      </g>
    </g>
  );
};

const Classic2DJeepInner: React.FC<Classic2DAnnouncementJeepProps> = ({
  onComplete,
  onAwardXp,
  onOpenBadgeStudio,
}) => {
  const fullscreenCtx = useGameFullscreen();
  const stagePortal = useGameStagePortal();

  const jeepCutoutUrl = useSkyChromaCutout(keralaJeepStudioSrc);
  const carCutoutUrl = useSkyChromaCutout(keralaCarStudioSrc);

  // Phase 1: Garage Rigging -> Phase 2: 2D Kerala Road Driving -> Victory / Defeat
  const [phase, setPhase] = useState<'rigging' | 'driving' | 'victory' | 'defeat'>('rigging');
  const [rigged, setRigged] = useState({
    horn: false,
    flag: false,
    banner: false,
    amp: false,
  });

  // Live Driving State (synced smoothly at ~30fps for buttery SVG rendering)
  const [distance, setDistance] = useState(0); // 0..1000
  const [speed, setSpeed] = useState(0); // -34..+54 (negative = Reverse!)
  const [micOn, setMicOn] = useState(false);
  const [lives, setLives] = useState(MAX_LIVES);
  const [doneBays, setDoneBays] = useState<string[]>([]);
  const [masjidDone, setMasjidDone] = useState(false);
  const [bayProgress, setBayProgress] = useState(0); // 0..100
  const [masjidProgress, setMasjidProgress] = useState(0); // 0..100
  const [activeStopHint, setActiveStopHint] = useState<string>(
    '➡️ മുന്നോട്ട് അമർത്തി യാത്ര തുടങ്ങൂ! തെറ്റിയാൽ ⬅️ റിവേഴ്സ് എടുക്കാം.'
  );
  const [quietWarningActive, setQuietWarningActive] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [trafficCarX, setTrafficCarX] = useState<number | null>(null);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [isBrakeHeld, setIsBrakeHeld] = useState(false);
  const [defeatReason, setDefeatReason] = useState<string | null>(null);

  // Refs for smooth 60fps RAF loop
  const controlsRef = useRef({ gas: false, brake: false, reverse: false });
  const distRef = useRef(0);
  const speedRef = useRef(0);
  const micRef = useRef(false);
  const livesRef = useRef(MAX_LIVES);
  const doneBaysRef = useRef<Set<string>>(new Set());
  const masjidDoneRef = useRef(false);
  const bayProgRef = useRef(0);
  const masjidProgRef = useRef(0);
  const quietGraceTimerRef = useRef(0); // Forgiving 1.6s grace warning before shield penalty!
  const penaltyCooldownRef = useRef(0);
  const trafficRef = useRef<{ screenX: number; speed: number; warned: boolean } | null>(null);
  const nextTrafficDistRef = useRef(230);
  const wheelRef = useRef(0);
  const phaseRef = useRef(phase);
  const victoryFiredRef = useRef(false);
  const madrasaGateNotifiedRef = useRef(false);

  phaseRef.current = phase;
  micRef.current = micOn;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const riggedCount =
    (rigged.horn ? 1 : 0) +
    (rigged.flag ? 1 : 0) +
    (rigged.banner ? 1 : 0) +
    (rigged.amp ? 1 : 0);

  const handleToggleRig = (id: keyof typeof rigged) => {
    sound.unlockAudio();
    if (rigged[id]) return;
    sound.playPop();
    setRigged((prev) => ({ ...prev, [id]: true }));
  };

  const handleStartDrive = () => {
    sound.unlockAudio();
    sound.playSuccess();
    setPhase('driving');
    narrator.speak(
      'യാത്ര ആരംഭിച്ചു! മുന്നോട്ടും റിവേഴ്സും ഉപയോഗിച്ച് എളുപ്പത്തിൽ പാർക്കിംഗ് സ്ഥലങ്ങളിൽ നിർത്തി മൈക്ക് ഓൺ ആക്കൂ.'
    );
  };

  const resetDrive = useCallback(() => {
    sound.unlockAudio();
    sound.playClick();
    controlsRef.current = { gas: false, brake: false, reverse: false };
    distRef.current = 0;
    speedRef.current = 0;
    micRef.current = false;
    livesRef.current = MAX_LIVES;
    doneBaysRef.current = new Set();
    masjidDoneRef.current = false;
    bayProgRef.current = 0;
    masjidProgRef.current = 0;
    quietGraceTimerRef.current = 0;
    penaltyCooldownRef.current = 0;
    trafficRef.current = null;
    nextTrafficDistRef.current = 230;
    victoryFiredRef.current = false;
    madrasaGateNotifiedRef.current = false;
    setDistance(0);
    setSpeed(0);
    setMicOn(false);
    setLives(MAX_LIVES);
    setDoneBays([]);
    setMasjidDone(false);
    setBayProgress(0);
    setMasjidProgress(0);
    setQuietWarningActive(false);
    setTrafficCarX(null);
    setIsBrakeHeld(false);
    setDefeatReason(null);
    setActiveStopHint('➡️ മുന്നോട്ട് അമർത്തി യാത്ര തുടങ്ങൂ! തെറ്റിയാൽ ⬅️ റിവേഴ്സ് എടുക്കാം.');
    setPhase('driving');
  }, []);

  const triggerHorn = useCallback(() => {
    sound.unlockAudio();
    sound.playPop();
    // Generous horn range clears oncoming traffic smoothly!
    if (trafficRef.current && trafficRef.current.screenX > 150 && trafficRef.current.screenX < 920) {
      trafficRef.current = null;
      setTrafficCarX(null);
      showToast('📣 ഹോൺ അടിച്ചു — എതിരെ വന്ന കാർ വഴി മാറിത്തന്നു!');
    } else {
      showToast('📣 ഹോൺ മുഴങ്ങി! (വഴി സുരക്ഷിതം)');
    }
  }, [showToast]);

  const toggleMic = useCallback(() => {
    sound.unlockAudio();
    setMicOn((prev) => {
      const next = !prev;
      if (next) {
        sound.playPop();
      } else {
        sound.playClick();
      }
      return next;
    });
  }, []);

  // Keyboard support: Right/Up/W/D = Forward, Left/A = Reverse, Down/S = Brake, Space/M = Mic, H = Horn
  useEffect(() => {
    if (phase !== 'driving') return;
    let bindings: KeyBindingsMap = loadKeyBindings();
    const syncBindings = () => {
      bindings = loadKeyBindings();
    };
    const isEditable = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      const key = normalizeKeyboardEventKey(e);
      if (
        matchesKeyBinding(bindings, 'gas', key, e.code) ||
        matchesKeyBinding(bindings, 'right', key, e.code)
      ) {
        e.preventDefault();
        controlsRef.current.gas = true;
      } else if (matchesKeyBinding(bindings, 'left', key, e.code)) {
        e.preventDefault();
        controlsRef.current.reverse = true;
      } else if (matchesKeyBinding(bindings, 'brake', key, e.code)) {
        e.preventDefault();
        controlsRef.current.brake = true;
        setIsBrakeHeld(true);
      } else if (
        (matchesKeyBinding(bindings, 'mic', key, e.code) ||
          matchesKeyBinding(bindings, 'handbrake', key, e.code)) &&
        !e.repeat
      ) {
        e.preventDefault();
        toggleMic();
      } else if (matchesKeyBinding(bindings, 'horn', key, e.code) && !e.repeat) {
        e.preventDefault();
        triggerHorn();
      } else if (matchesKeyBinding(bindings, 'soundMute', key, e.code) && !e.repeat) {
        e.preventDefault();
        const nextMuted = !sound.isMuted();
        sound.setMuted(nextMuted);
        if (!nextMuted) {
          sound.unlockAudio();
          sound.playClick();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const key = normalizeKeyboardEventKey(e);
      if (
        matchesKeyBinding(bindings, 'gas', key, e.code) ||
        matchesKeyBinding(bindings, 'right', key, e.code)
      ) {
        controlsRef.current.gas = false;
      } else if (matchesKeyBinding(bindings, 'left', key, e.code)) {
        controlsRef.current.reverse = false;
      } else if (matchesKeyBinding(bindings, 'brake', key, e.code)) {
        controlsRef.current.brake = false;
        setIsBrakeHeld(false);
      }
    };
    window.addEventListener(KEYBINDINGS_UPDATED_EVENT, syncBindings);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener(KEYBINDINGS_UPDATED_EVENT, syncBindings);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, toggleMic, triggerHorn]);

  // Smooth 60fps Driving Loop (with Full Reverse Gear & Forgiving Mechanics)
  useEffect(() => {
    if (phase !== 'driving') return;
    let rafId = 0;
    let lastTs = performance.now();
    let syncAcc = 0;

    const applyShieldHit = (reason: string) => {
      if (penaltyCooldownRef.current > 0) return;
      penaltyCooldownRef.current = 2.6;
      quietGraceTimerRef.current = 0;
      const nextLives = Math.max(0, livesRef.current - 1);
      livesRef.current = nextLives;
      setLives(nextLives);
      sound.playError();
      showToast(reason);
      if (nextLives <= 0) {
        controlsRef.current = { gas: false, brake: false, reverse: false };
        setDefeatReason(reason);
        setPhase('defeat');
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (phaseRef.current !== 'driving') return;
      if (penaltyCooldownRef.current > 0) {
        penaltyCooldownRef.current = Math.max(0, penaltyCooldownRef.current - dt);
      }

      // 1. Speed & Distance Physics (Smooth Forward + Brake + Reverse!)
      const { gas, brake, reverse } = controlsRef.current;

      if (brake) {
        // Firm smooth stop toward 0 from either direction
        if (speedRef.current > 0) {
          speedRef.current = Math.max(0, speedRef.current - 125 * dt);
        } else if (speedRef.current < 0) {
          speedRef.current = Math.min(0, speedRef.current + 125 * dt);
        }
      } else if (gas && !reverse) {
        // Smooth forward acceleration (capped at friendly 54 for easy stopping)
        const accel = speedRef.current < 0 ? 115 : 54;
        speedRef.current = Math.min(54, speedRef.current + accel * dt);
      } else if (reverse && !gas) {
        // Smooth reverse gear (up to -34 so backing into a missed bay is effortless!)
        const decel = speedRef.current > 0 ? 115 : 46;
        speedRef.current = Math.max(-34, speedRef.current - decel * dt);
      } else {
        // Natural gentle engine braking to 0
        if (speedRef.current > 0) {
          speedRef.current = Math.max(0, speedRef.current - 32 * dt);
        } else if (speedRef.current < 0) {
          speedRef.current = Math.min(0, speedRef.current + 36 * dt);
        }
      }

      // Clamp road bounds cleanly (0..ROUTE_LEN)
      const nextDist = distRef.current + speedRef.current * dt * 0.92;
      if (nextDist < 0) {
        distRef.current = 0;
        speedRef.current = 0;
      } else if (nextDist > ROUTE_LEN) {
        distRef.current = ROUTE_LEN;
        speedRef.current = 0;
      } else {
        distRef.current = nextDist;
      }

      // Wheel rotation matches forward OR reverse movement!
      wheelRef.current = (wheelRef.current + speedRef.current * dt * 15) % 360;

      const curDist = distRef.current;
      const curSpeed = speedRef.current;
      const absSpeed = Math.abs(curSpeed);
      const curMic = micRef.current;

      // 2. Check Quiet Zones with Forgiving 1.6s Grace Warning before losing a life
      const nearQuiet = ROAD_STOPS.find(
        (s) =>
          (s.kind === 'quiet_school' || s.kind === 'quiet_hospital' || s.kind === 'masjid') &&
          Math.abs(s.dist - curDist) < 30
      );

      if (nearQuiet && curMic) {
        quietGraceTimerRef.current += dt;
        setQuietWarningActive(true);
        if (quietGraceTimerRef.current >= 1.65) {
          const msg =
            nearQuiet.kind === 'quiet_school'
              ? '🏫 സ്കൂളിന് മുന്നിൽ മൈക്ക് OFF ആക്കണമായിരുന്നു!'
              : nearQuiet.kind === 'quiet_hospital'
              ? '🏥 ആശുപത്രിക്ക് മുന്നിൽ മൈക്ക് OFF ആക്കണമായിരുന്നു!'
              : '🕌 പള്ളിക്ക് മുന്നിൽ മൈക്ക് OFF ആക്കണം!';
          applyShieldHit(msg);
        }
      } else {
        quietGraceTimerRef.current = Math.max(0, quietGraceTimerRef.current - dt * 2.5);
        setQuietWarningActive(false);
      }

      // 3. Check Parking Bay Announcement (Wide forgiving ±36m stop zone, fast ~1.5s completion!)
      const activeBay = ROAD_STOPS.find(
        (s) => s.kind === 'bay' && !doneBaysRef.current.has(s.id) && Math.abs(s.dist - curDist) < 36
      );
      if (activeBay) {
        if (absSpeed < 12 && curMic) {
          bayProgRef.current = Math.min(100, bayProgRef.current + dt * 68);
          if (bayProgRef.current >= 100) {
            doneBaysRef.current.add(activeBay.id);
            bayProgRef.current = 0;
            const list = Array.from(doneBaysRef.current);
            setDoneBays(list);
            sound.playSuccess();
            onAwardXp(5, `2d_bay_${activeBay.id}`);
            showToast(`✅ ${activeBay.badgeText} അനൗൺസ്മെന്റ് പൂർത്തിയായി! മതിലിൽ കൊടികൾ ഉയർന്നു.`);
          }
        } else {
          bayProgRef.current = Math.max(0, bayProgRef.current - dt * 12);
        }
      } else {
        bayProgRef.current = 0;
      }

      // 4. Check Masjid Stop (Wide forgiving ±34m zone, Mic OFF & slow/stopped)
      const masjidStop = ROAD_STOPS.find((s) => s.kind === 'masjid')!;
      if (!masjidDoneRef.current && Math.abs(masjidStop.dist - curDist) < 34) {
        if (absSpeed < 12 && !curMic) {
          masjidProgRef.current = Math.min(100, masjidProgRef.current + dt * 66);
          if (masjidProgRef.current >= 100) {
            masjidDoneRef.current = true;
            masjidProgRef.current = 0;
            setMasjidDone(true);
            sound.playSuccess();
            onAwardXp(5, '2d_masjid_respect');
            showToast('🕌 ബാങ്കിനും നിസ്കാരത്തിനും ആദരവ് നൽകി — +5 XP!');
          }
        } else {
          masjidProgRef.current = Math.max(0, masjidProgRef.current - dt * 10);
        }
      } else if (!masjidDoneRef.current) {
        masjidProgRef.current = 0;
      }

      // 5. Gentler Oncoming Traffic (never spawns near stops; easy to clear with Horn OR slowing down!)
      const nearAnyStop = ROAD_STOPS.some((s) => Math.abs(s.dist - curDist) < 55);
      if (!trafficRef.current && curDist > nextTrafficDistRef.current && curDist < 850 && !nearAnyStop && curSpeed > 10) {
        trafficRef.current = { screenX: 860, speed: 125, warned: false };
        nextTrafficDistRef.current = curDist + 320;
      }
      if (trafficRef.current) {
        const relativeMove = trafficRef.current.speed + Math.max(-18, curSpeed) * 1.45;
        trafficRef.current.screenX -= relativeMove * dt;

        // Only triggers a gentle warning/hit if player rams straight into it at high speed (> 35)
        if (trafficRef.current.screenX < 250 && trafficRef.current.screenX > 130 && !trafficRef.current.warned) {
          trafficRef.current.warned = true;
          if (curSpeed > 35) {
            applyShieldHit('🚗 എതിരെ കാർ വന്നു — വേഗം കുറയ്ക്കുകയോ ഹോൺ അടിക്കുകയോ ചെയ്യൂ!');
          } else {
            showToast('👍 വേഗം കുറച്ചതിനാൽ എതിരെ വന്ന കാർ സുരക്ഷിതമായി കടന്നുപോയി!');
          }
        }
        if (trafficRef.current.screenX < -200 || trafficRef.current.screenX > 980) {
          trafficRef.current = null;
        }
      }

      // 6. Check Madrasa Finish Goal (At least 2 parking bays announced — if fewer, gently stop & invite reverse!)
      if (curDist >= 962 && !victoryFiredRef.current) {
        if (doneBaysRef.current.size >= 2) {
          victoryFiredRef.current = true;
          controlsRef.current = { gas: false, brake: false, reverse: false };
          speedRef.current = 0;
          setPhase('victory');
          sound.playRewardCelebration('big');
          onAwardXp(30, '2d_announcement_jeep_victory');
          onComplete();
          narrator.speak(
            'അഭിനന്ദനങ്ങൾ! 2D പ്രചാരണ യാത്ര വിജയകരമായി അൽബിർ മദ്രസയിൽ എത്തിച്ചേർന്നു!'
          );
          return;
        } else {
          // Gentle stop at gate — player can simply hit Reverse to visit bay4/bay3!
          speedRef.current = Math.min(0, speedRef.current);
          distRef.current = 960;
          if (!madrasaGateNotifiedRef.current) {
            madrasaGateNotifiedRef.current = true;
            showToast('⬅️ റിവേഴ്സ് എടുത്ത് കുറഞ്ഞത് 2 പാർക്കിംഗ് സ്ഥലങ്ങളിൽ അനൗൺസ്മെന്റ് പൂർത്തിയാക്കൂ!');
          }
        }
      } else if (curDist < 940) {
        madrasaGateNotifiedRef.current = false;
      }

      // 7. Compute Helpful Contextual Next-Step Hint
      let hint = '➡️ മുന്നോട്ട് ഓടിക്കൂ · തെറ്റിയാൽ ⬅️ റിവേഴ്സ് എടുക്കാം';
      if (nearQuiet && curMic) {
        hint = `⚠️ ${nearQuiet.label} — ഉടൻ മൈക്ക് OFF ആക്കൂ!`;
      } else if (activeBay) {
        hint =
          absSpeed >= 12
            ? `🅿️ ${activeBay.badgeText} എത്തി! ബ്രേക്ക് പിടിച്ച് നിർത്തൂ`
            : curMic
            ? `📢 ${activeBay.badgeText} അനൗൺസ്മെന്റ് നടക്കുന്നു...`
            : `🎙️ നിർത്തി! ഇനി "മൈക്ക് ON" അമർത്തൂ`;
      } else if (!masjidDoneRef.current && Math.abs(masjidStop.dist - curDist) < 34) {
        hint = curMic
          ? '🕌 മഹല്ല് പള്ളി! മൈക്ക് OFF ആക്കൂ'
          : absSpeed >= 12
          ? '🕌 പള്ളിക്ക് മുന്നിൽ അല്പം നിർത്തി ആദരവ് നൽകൂ'
          : '🕌 ബാങ്കിനും നിസ്കാരത്തിനും ആദരവ് നൽകുന്നു...';
      } else if (trafficRef.current && trafficRef.current.screenX > 240 && trafficRef.current.screenX < 780) {
        hint = '🚗 എതിരെ കാർ വരുന്നു — 📣 ഹോൺ അടിക്കൂ അല്ലെങ്കിൽ വേഗം കുറയ്ക്കൂ!';
      } else {
        // Point to nearest incomplete bay (ahead OR behind!)
        const nextBayAhead = ROAD_STOPS.find(
          (s) => s.kind === 'bay' && !doneBaysRef.current.has(s.id) && s.dist >= curDist
        );
        const missedBayBehind = [...ROAD_STOPS]
          .reverse()
          .find((s) => s.kind === 'bay' && !doneBaysRef.current.has(s.id) && s.dist < curDist);

        if (nextBayAhead) {
          const d = Math.round(nextBayAhead.dist - curDist);
          hint = `➡️ അടുത്ത സ്റ്റോപ്പ്: ${nextBayAhead.badgeText} (${d}m മുന്നിൽ)`;
        } else if (doneBaysRef.current.size < 2 && missedBayBehind) {
          const d = Math.round(curDist - missedBayBehind.dist);
          hint = `⬅️ ${missedBayBehind.badgeText} ${d}m പിറകിലാണ് — റിവേഴ്സ് എടുക്കാം!`;
        } else {
          const dMad = Math.max(0, Math.round(965 - curDist));
          hint = `📚 അൽബിർ മദ്രസ ലക്ഷ്യം — ${dMad}m മുന്നിൽ!`;
        }
      }

      // Sync React HUD & SVG at ~30fps
      syncAcc += dt;
      if (syncAcc >= 0.032) {
        syncAcc = 0;
        setDistance(distRef.current);
        setSpeed(speedRef.current);
        setBayProgress(bayProgRef.current);
        setMasjidProgress(masjidProgRef.current);
        setTrafficCarX(trafficRef.current ? trafficRef.current.screenX : null);
        setWheelAngle(wheelRef.current);
        setActiveStopHint(hint);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, onAwardXp, onComplete, showToast]);

  // Convert route distance (meters) to SVG screen X (Jeep sits comfortably around X=120..330)
  const jeepScreenX = 112;
  const pxPerMeter = 4.5;
  const worldToScreenX = (worldDist: number) => (jeepScreenX + 105) + (worldDist - distance) * pxPerMeter;

  const isReversing = speed < -1.5;
  const isMoving = Math.abs(speed) > 1.5;
  const bobY = isMoving ? Math.sin(distance * 0.65) * 1.4 : 0;
  const flagWaveDeg = isMoving
    ? Math.sin(wheelAngle * 0.1) * (isReversing ? -6 : 6)
    : Math.sin(Date.now() * 0.004) * 2.5;

  const gearLabel = isReversing ? 'R റിവേഴ്സ്' : speed > 1.5 ? 'D മുന്നോട്ട്' : 'P നിൽക്കുന്നു';
  const gearBadgeCls = isReversing
    ? 'bg-amber-400/25 border-amber-300/60 text-amber-200'
    : speed > 1.5
    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
    : 'bg-slate-700/70 border-slate-500/50 text-slate-200';

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Mode Switch + Compact Live Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white rounded-2xl px-3.5 py-2.5 border border-emerald-500/35 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-black">
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            2D ക്ലാസിക്
          </span>
          <span className="text-xs sm:text-sm font-black truncate text-emerald-50">
            {phase === 'rigging'
              ? `🔧 ജീപ്പ് ഒരുക്കാം (${riggedCount}/4)`
              : `📢 ${doneBays.length}/4 ബേകൾ · 🕌 ${masjidDone ? '✓' : 'ബാക്കി'}`}
          </span>
          {phase === 'driving' && (
            <span className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-lg border text-[11px] font-black ${gearBadgeCls}`}>
              {gearLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {phase === 'driving' && (
            <div className="flex items-center gap-2">
              <GameShatterLives lives={lives} maxLives={MAX_LIVES} compact />
              <span className="text-xs font-black tabular-nums bg-slate-800 border border-white/10 px-2 py-1 rounded-lg text-amber-300">
                {Math.round(Math.abs(speed))} km/h
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setGraphicsMode('3d');
            }}
            className="text-[11px] font-black px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-100 border border-white/15 transition-colors cursor-pointer"
            title="3D മോഡിലേക്ക് മാറുക"
          >
            3D-ലേക്ക് മാറൂ
          </button>
        </div>
      </div>

      {/* PHASE 1: GARAGE RIGGING — Real Kerala Jeep Preview */}
      {phase === 'rigging' && (
        <div className="rounded-3xl bg-gradient-to-b from-sky-100 via-emerald-50 to-amber-50 border-2 border-emerald-200 p-4 sm:p-5 shadow-md space-y-4">
          <div className="text-center space-y-1">
            <h3 className="text-base sm:text-lg font-black text-emerald-950">
              🚐 SKSSF പ്രചാരണ ജീപ്പ് ഒരുക്കാം
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-slate-600">
              താഴെയുള്ള 4 ഉപകരണങ്ങളും ഓരോന്നായി തൊട്ട് ജീപ്പിൽ ഘടിപ്പിക്കൂ — എന്നിട്ട് യാത്ര തുടങ്ങാം!
            </p>
          </div>

          {/* Live Realistic 2D Garage Jeep Preview */}
          <div className="relative rounded-2xl overflow-hidden border border-emerald-200 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100">
            <svg viewBox="0 0 460 195" className="w-full h-auto block select-none">
              <defs>
                <linearGradient id="jeepHeadlightGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="garageSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#BAE6FD" />
                  <stop offset="65%" stopColor="#E0F2FE" />
                  <stop offset="100%" stopColor="#DCFCE7" />
                </linearGradient>
              </defs>
              <rect x={0} y={0} width={460} height={195} fill="url(#garageSky)" />
              {/* Garage Wall & Decorative Arch */}
              <rect x={0} y={134} width={460} height={61} fill="#334155" />
              <rect x={0} y={132} width={460} height={4} fill="#CBD5E1" />
              <line x1={18} y1={164} x2={442} y2={164} stroke="#FACC15" strokeWidth={2.5} strokeDasharray="18 14" opacity={0.7} />

              {/* Decorative Samastha & SKSSF Welcome Flags at Garage Sides */}
              <g transform="translate(26, 56)">
                <rect x={0} y={0} width={2.5} height={76} fill="#64748B" />
                <OfficialSamasthaFlag2D x={2.5} y={2} w={42} h={27} />
              </g>
              <g transform="translate(390, 56)">
                <rect x={0} y={0} width={2.5} height={76} fill="#64748B" />
                <OfficialSkssfFlag2D x={2.5} y={2} w={42} h={27} />
              </g>

              {/* Real Studio Kerala Jeep with Live Attached Rig Equipment */}
              <RealisticAnnouncementJeep2D
                jeepCutoutUrl={jeepCutoutUrl}
                wheelAngle={0}
                rigged={rigged}
                micOn={rigged.horn && rigged.amp}
                x={110}
                y={30}
                scale={1.15}
              />
            </svg>
          </div>

          {/* 4 Rigging Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {RIG_ITEMS.map((item) => {
              const attached = rigged[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleToggleRig(item.id)}
                  className={`px-3 py-3 rounded-2xl font-black text-xs sm:text-sm border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    attached
                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-inner'
                      : 'bg-white hover:bg-emerald-50 text-emerald-950 border-emerald-300 shadow-sm active:scale-95'
                  }`}
                >
                  {attached && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {riggedCount < 4 ? (
              <button
                type="button"
                onClick={() => {
                  sound.unlockAudio();
                  sound.playSuccess();
                  setRigged({ horn: true, flag: true, banner: true, amp: true });
                }}
                className="px-4 py-2.5 rounded-2xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-black text-xs sm:text-sm border border-emerald-300 cursor-pointer"
              >
                ⚡ എല്ലാം ഒന്നിച്ച് ഘടിപ്പിക്കൂ
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartDrive}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm sm:text-base shadow-lg active:scale-95 transition-all cursor-pointer"
              >
                🚐 യാത്ര ആരംഭിക്കൂ!
              </button>
            )}
          </div>
        </div>
      )}

      {/* PHASE 2: REALISTIC 2D KERALA ROAD STAGE */}
      {phase !== 'rigging' && (
        <div
          className={`relative rounded-3xl overflow-hidden border-2 border-emerald-900/30 bg-slate-950 shadow-xl ${
            fullscreenCtx ? 'flex-1 flex flex-col justify-between' : ''
          }`}
        >
          {/* Top Route Progress Mini-Map Strip */}
          <div className="bg-slate-900/95 px-3 py-2 border-b border-white/10">
            <div className="relative h-7 flex items-center">
              <div className="w-full h-2 rounded-full bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-100"
                  style={{ width: `${Math.min(100, (distance / ROUTE_LEN) * 100)}%` }}
                />
              </div>
              {ROAD_STOPS.map((stop) => {
                const leftPct = (stop.dist / ROUTE_LEN) * 100;
                const isDone =
                  (stop.kind === 'bay' && doneBays.includes(stop.id)) ||
                  (stop.kind === 'masjid' && masjidDone);
                return (
                  <div
                    key={stop.id}
                    className="absolute -translate-x-1/2 -top-0.5 flex flex-col items-center pointer-events-none"
                    style={{ left: `${leftPct}%` }}
                    title={stop.label}
                  >
                    <span
                      className={`text-[11px] leading-none px-1 py-0.5 rounded-md font-black ${
                        isDone
                          ? 'bg-emerald-500 text-white shadow'
                          : stop.kind === 'bay'
                          ? 'bg-amber-400 text-slate-950'
                          : stop.kind === 'masjid'
                          ? 'bg-emerald-700 text-white'
                          : stop.kind === 'madrasa'
                          ? 'bg-sky-500 text-white'
                          : 'bg-rose-500/85 text-white'
                      }`}
                    >
                      {isDone ? '✓' : stop.badgeText || stop.emoji}
                    </span>
                  </div>
                );
              })}
              {/* Moving Jeep Marker on Mini-Map */}
              <div
                className="absolute -translate-x-1/2 top-2.5 text-xs pointer-events-none transition-all duration-75"
                style={{ left: `${Math.min(98, Math.max(2, (distance / ROUTE_LEN) * 100))}%` }}
              >
                🚐
              </div>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-bold">
              <span
                className={`truncate ${
                  quietWarningActive ? 'text-rose-300 animate-pulse font-black' : 'text-emerald-200'
                }`}
              >
                {activeStopHint}
              </span>
              <span className="text-slate-400 tabular-nums shrink-0">
                {Math.round(distance)}m / {ROUTE_LEN}m
              </span>
            </div>
          </div>

          {/* Main 2D Scenic Kerala Highway SVG Stage */}
          <div className="relative w-full bg-sky-200 select-none">
            <svg viewBox="0 0 820 325" className="w-full h-auto block" preserveAspectRatio="xMidYMid slice">
              <defs>
                <linearGradient id="keralaSky2d" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="55%" stopColor="#BAE6FD" />
                  <stop offset="100%" stopColor="#FEF3C7" />
                </linearGradient>
                <linearGradient id="keralaHills2d" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#15803D" />
                  <stop offset="100%" stopColor="#065F46" />
                </linearGradient>
                <linearGradient id="asphaltRoad2d" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#475569" />
                  <stop offset="22%" stopColor="#334155" />
                  <stop offset="85%" stopColor="#1E293B" />
                  <stop offset="100%" stopColor="#0F172A" />
                </linearGradient>
                <linearGradient id="jeepHeadlightGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="carHeadlightGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Sky + Warm Kerala Sun */}
              <rect x={0} y={0} width={820} height={198} fill="url(#keralaSky2d)" />
              <circle cx={724} cy={48} r={27} fill="#FDE047" opacity={0.92} />
              <circle cx={724} cy={48} r={40} fill="#FEF08A" opacity={0.3} />

              {/* Soft Parallax Clouds */}
              {[0, 1, 2, 3].map((ci) => {
                const cx = (((ci * 240 - distance * 0.35) % 960) + 960) % 960 - 70;
                return (
                  <g key={`cl-${ci}`} transform={`translate(${cx}, ${26 + (ci % 2) * 20})`} opacity={0.86}>
                    <ellipse cx={28} cy={14} rx={24} ry={10} fill="#FFFFFF" />
                    <ellipse cx={48} cy={10} rx={18} ry={12} fill="#FFFFFF" />
                    <ellipse cx={64} cy={15} rx={17} ry={9} fill="#FFFFFF" />
                  </g>
                );
              })}

              {/* Distant Western Ghats Rolling Hills (Slow Parallax) */}
              <path
                d={`M -20 198 Q ${140 - ((distance * 0.5) % 300)} 118, ${320 - ((distance * 0.5) % 300)} 164 T ${760 - ((distance * 0.5) % 300)} 152 T 1180 198 Z`}
                fill="url(#keralaHills2d)"
                opacity={0.72}
              />

              {/* Mid-ground Lush Kerala Green Verge & Coconut Palm Groves */}
              <rect x={0} y={176} width={820} height={42} fill="#15803D" />
              <rect x={0} y={182} width={820} height={6} fill="#22C55E" opacity={0.5} />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((ti) => {
                const tx = (((ti * 135 - distance * 2.0) % 1080) + 1080) % 1080 - 90;
                return (
                  <g key={`palm-${ti}`} transform={`translate(${tx}, 116)`}>
                    <path d="M 10 64 Q 15 32 19 8" stroke="#78350F" strokeWidth={5.2} fill="none" strokeLinecap="round" />
                    <path d="M 19 8 Q -4 -2 -12 18" stroke="#166534" strokeWidth={4.2} fill="none" strokeLinecap="round" />
                    <path d="M 19 8 Q 4 -11 26 -6" stroke="#15803D" strokeWidth={4.2} fill="none" strokeLinecap="round" />
                    <path d="M 19 8 Q 42 -4 48 16" stroke="#16A34A" strokeWidth={4.2} fill="none" strokeLinecap="round" />
                    <path d="M 19 8 Q 36 12 40 27" stroke="#15803D" strokeWidth={3.6} fill="none" strokeLinecap="round" />
                    <path d="M 19 8 Q 2 14 -4 26" stroke="#166534" strokeWidth={3.6} fill="none" strokeLinecap="round" />
                  </g>
                );
              })}

              {/* Wide Crisp Kerala Asphalt Highway */}
              <rect x={0} y={208} width={820} height={117} fill="url(#asphaltRoad2d)" />
              {/* White Roadside Shoulder Edge Lines */}
              <rect x={0} y={208} width={820} height={4.5} fill="#E2E8F0" />
              <rect x={0} y={316} width={820} height={4.5} fill="#94A3B8" opacity={0.65} />

              {/* Animated Road Center Yellow Dashed Lane Markings */}
              {Array.from({ length: 14 }).map((_, i) => {
                const lx = (((i * 78 - distance * pxPerMeter) % 1092) + 1092) % 1092 - 90;
                return (
                  <rect
                    key={`lane-${i}`}
                    x={lx}
                    y={260}
                    width={42}
                    height={5}
                    rx={2.5}
                    fill="#FACC15"
                    opacity={0.9}
                  />
                );
              })}

              {/* World Stops: Parking Bays (with 6 Authentic SKSSF + Samastha Wall Flags!), Masjid, Schools, Hospitals, Madrasa */}
              {ROAD_STOPS.map((stop) => {
                const sx = worldToScreenX(stop.dist);
                if (sx < -280 || sx > 1100) return null;

                const isBayDone = stop.kind === 'bay' && doneBays.includes(stop.id);
                const isMasjidClear = stop.kind === 'masjid' && masjidDone;

                return (
                  <g key={stop.id} transform={`translate(${sx}, 0)`}>
                    {/* PARKING BAY */}
                    {stop.kind === 'bay' && (
                      <g>
                        {/* Wide Highlighted Asphalt Parking Bay Pull-Off Zone */}
                        <rect
                          x={-110}
                          y={208}
                          width={220}
                          height={102}
                          rx={8}
                          fill={isBayDone ? 'rgba(16,185,129,0.22)' : 'rgba(250,204,21,0.18)'}
                          stroke={isBayDone ? '#34D399' : '#FACC15'}
                          strokeWidth={3}
                          strokeDasharray="10 6"
                        />
                        <text
                          x={0}
                          y={296}
                          textAnchor="middle"
                          fontSize={12}
                          fontWeight="900"
                          fill={isBayDone ? '#A7F3D0' : '#FEF08A'}
                        >
                          {isBayDone ? `✅ ${stop.badgeText} അനൗൺസ്മെന്റ് കഴിഞ്ഞു` : `🅿️ ${stop.badgeText} — ഇവിടെ നിർത്തി മൈക്ക് ON ആക്കൂ`}
                        </text>

                        {/* Compound Wall behind the parking bay */}
                        <rect x={-102} y={168} width={204} height={38} rx={3} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={2} />
                        <rect x={-104} y={163} width={208} height={6} rx={2} fill="#CBD5E1" />

                        {/* Parking Board Signpost */}
                        <rect x={-12} y={120} width={5} height={45} fill="#475569" />
                        <rect
                          x={-48}
                          y={95}
                          width={76}
                          height={28}
                          rx={7}
                          fill={isBayDone ? '#059669' : '#1D4ED8'}
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        />
                        <text x={-10} y={114} textAnchor="middle" fontSize={13} fontWeight="900" fill="#FFFFFF">
                          {isBayDone ? `✓ ${stop.badgeText}` : `🅿️ ${stop.badgeText}`}
                        </text>

                        {/* 6 Alternating Authentic SKSSF & Samastha Flags on Compound Wall once Announced! */}
                        {isBayDone && (
                          <g>
                            {[0, 1, 2, 3, 4, 5].map((fi) => {
                              const fx = -86 + fi * 34;
                              return (
                                <g key={`wall-flag-${fi}`} transform={`translate(${fx}, 136)`}>
                                  <rect x={0} y={0} width={2} height={30} fill="#475569" />
                                  <circle cx={1} cy={0} r={1.8} fill="#F59E0B" />
                                  {fi % 2 === 0 ? (
                                    <OfficialSkssfFlag2D x={2} y={1} w={23} h={15} />
                                  ) : (
                                    <OfficialSamasthaFlag2D x={2} y={1} w={23} h={15} />
                                  )}
                                </g>
                              );
                            })}
                          </g>
                        )}
                      </g>
                    )}

                    {/* MAHALLU MASJID */}
                    {stop.kind === 'masjid' && (
                      <g>
                        <rect x={-125} y={170} width={250} height={36} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={2} />
                        {/* Parked realistic visitor car inside compound */}
                        <RealisticKeralaCar2D
                          carCutoutUrl={carCutoutUrl}
                          x={52}
                          y={142}
                          wheelAngle={0}
                          scale={0.48}
                        />
                        {/* Mosque Main Building & Emerald Dome */}
                        <rect x={-72} y={110} width={118} height={66} rx={4} fill="#FFFFFF" stroke="#047857" strokeWidth={2.5} />
                        <path d="M -52 110 C -50 64, 24 64, 26 110 Z" fill="#059669" stroke="#065F46" strokeWidth={2} />
                        <line x1={-13} y1={62} x2={-13} y2={76} stroke="#F59E0B" strokeWidth={2.5} />
                        <circle cx={-13} cy={60} r={3.5} fill="#F59E0B" />
                        {/* Twin Minarets */}
                        <rect x={-82} y={84} width={12} height={92} fill="#F8FAFC" stroke="#047857" strokeWidth={2} />
                        <path d="M -83 84 Q -76 68 -69 84 Z" fill="#059669" />
                        <rect x={44} y={84} width={12} height={92} fill="#F8FAFC" stroke="#047857" strokeWidth={2} />
                        <path d="M 43 84 Q 50 68 57 84 Z" fill="#059669" />
                        {/* Pointed Entrance Arch */}
                        <path d="M -27 176 L -27 142 Q -13 128 1 142 L 1 176 Z" fill="#065F46" />
                        <rect
                          x={-72}
                          y={180}
                          width={144}
                          height={22}
                          rx={6}
                          fill={isMasjidClear ? '#059669' : '#064E3B'}
                        />
                        <text x={0} y={195} textAnchor="middle" fontSize={10.5} fontWeight="900" fill="#FFFFFF">
                          {isMasjidClear ? '✓ മഹല്ല് പള്ളി · ആദരിച്ചു' : '🕌 പള്ളി · മൈക്ക് OFF'}
                        </text>
                      </g>
                    )}

                    {/* QUIET ZONE: SCHOOL OR HOSPITAL */}
                    {(stop.kind === 'quiet_school' || stop.kind === 'quiet_hospital') && (
                      <g>
                        {/* Soft red quiet zone road strip */}
                        <rect
                          x={-90}
                          y={208}
                          width={180}
                          height={102}
                          fill="rgba(225,29,72,0.12)"
                          stroke="#FB7185"
                          strokeWidth={2}
                          strokeDasharray="8 6"
                        />
                        <rect
                          x={-68}
                          y={114}
                          width={136}
                          height={90}
                          rx={6}
                          fill={stop.kind === 'quiet_school' ? '#FEF3C7' : '#FFFFFF'}
                          stroke={stop.kind === 'quiet_school' ? '#D97706' : '#E11D48'}
                          strokeWidth={2.5}
                        />
                        <rect
                          x={-74}
                          y={104}
                          width={148}
                          height={15}
                          rx={4}
                          fill={stop.kind === 'quiet_school' ? '#B45309' : '#E11D48'}
                        />
                        {stop.kind === 'quiet_hospital' && (
                          <g>
                            <rect x={-16} y={128} width={32} height={10} rx={2} fill="#E11D48" />
                            <rect x={-5} y={117} width={10} height={32} rx={2} fill="#E11D48" />
                          </g>
                        )}
                        <rect x={-60} y={162} width={120} height={24} rx={6} fill="#991B1B" />
                        <text x={0} y={178} textAnchor="middle" fontSize={11} fontWeight="900" fill="#FFFFFF">
                          🔇 {stop.kind === 'quiet_school' ? 'സ്കൂൾ · മൈക്ക് OFF' : 'ആശുപത്രി · മൈക്ക് OFF'}
                        </text>
                      </g>
                    )}

                    {/* AL-BIRR MADRASA DESTINATION */}
                    {stop.kind === 'madrasa' && (
                      <g>
                        <rect x={-125} y={168} width={250} height={38} fill="#ECFDF5" stroke="#059669" strokeWidth={2} />
                        {/* Parked realistic staff car inside Madrasa compound */}
                        <RealisticKeralaCar2D
                          carCutoutUrl={carCutoutUrl}
                          x={44}
                          y={140}
                          wheelAngle={0}
                          scale={0.48}
                        />
                        {/* Madrasa Hall */}
                        <rect x={-82} y={100} width={144} height={82} rx={7} fill="#ECFDF5" stroke="#047857" strokeWidth={3} />
                        <polygon points="-92,102 -10,68 72,102" fill="#047857" />
                        {/* Authentic Samastha & SKSSF Welcome Flags at Madrasa Entrance */}
                        <g transform="translate(-88, 124)">
                          <rect x={0} y={0} width={2.2} height={42} fill="#475569" />
                          <OfficialSamasthaFlag2D x={2} y={1} w={26} h={17} />
                        </g>
                        <g transform="translate(68, 124)">
                          <rect x={0} y={0} width={2.2} height={42} fill="#475569" />
                          <OfficialSkssfFlag2D x={2} y={1} w={26} h={17} />
                        </g>
                        {/* Flower Garden preview next to Madrasa */}
                        <g transform="translate(-112, 186)">
                          <circle cx={6} cy={4} r={5} fill="#EC4899" />
                          <circle cx={18} cy={6} r={5} fill="#F59E0B" />
                          <circle cx={30} cy={4} r={5} fill="#A855F7" />
                        </g>
                        <rect x={-72} y={120} width={124} height={28} rx={7} fill="#064E3B" />
                        <text x={-10} y={139} textAnchor="middle" fontSize={12} fontWeight="900" fill="#FEF08A">
                          📚 അൽബിർ മദ്രസ
                        </text>
                        <rect x={-32} y={154} width={44} height={28} rx={4} fill="#065F46" />
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Oncoming Realistic Traffic Car (Upper Lane) */}
              {trafficCarX !== null && (
                <RealisticKeralaCar2D
                  carCutoutUrl={carCutoutUrl}
                  x={trafficCarX}
                  y={162}
                  wheelAngle={-wheelAngle * 1.4}
                  facingLeft
                  scale={0.92}
                  showHeadlight
                />
              )}

              {/* PLAYER'S REALISTIC 2D KERALA ANNOUNCEMENT JEEP (Lower Lane) */}
              <RealisticAnnouncementJeep2D
                jeepCutoutUrl={jeepCutoutUrl}
                wheelAngle={wheelAngle}
                bobY={bobY}
                rigged={rigged}
                micOn={micOn}
                isBraking={isBrakeHeld}
                isReversing={isReversing}
                isMoving={isMoving}
                flagWaveDeg={flagWaveDeg}
                x={jeepScreenX}
                y={192}
                scale={1}
              />

              {/* Live Announcement / Masjid Respect Progress Bar directly over Jeep */}
              {(bayProgress > 0 || masjidProgress > 0) && (
                <g transform={`translate(${jeepScreenX + 24}, 168)`}>
                  <rect x={0} y={0} width={160} height={18} rx={9} fill="#0F172A" stroke="#34D399" strokeWidth={1.6} />
                  <rect
                    x={3}
                    y={3}
                    width={((bayProgress || masjidProgress) / 100) * 154}
                    height={12}
                    rx={6}
                    fill="#10B981"
                  />
                  <text x={80} y={13} textAnchor="middle" fontSize={9.5} fontWeight="900" fill="#FFFFFF">
                    {bayProgress > 0
                      ? `📢 അനൗൺസ്മെന്റ് ${Math.round(bayProgress)}%`
                      : `🕌 ആദരവ് ${Math.round(masjidProgress)}%`}
                  </text>
                </g>
              )}
            </svg>

            {/* Live Quiet Zone Flashing Alert Pill */}
            {quietWarningActive && phase === 'driving' && (
              <div className="pointer-events-none absolute top-3 inset-x-0 flex justify-center px-3 z-20">
                <div className="px-4 py-1.5 rounded-full bg-rose-600/95 text-white text-xs sm:text-sm font-black shadow-lg border-2 border-amber-300 animate-bounce">
                  🔇 നിശബ്ദ മേഖല! ഉടൻ മൈക്ക് OFF ആക്കൂ!
                </div>
              </div>
            )}

            {/* Floating Toast Notification inside Stage */}
            {toastMsg && !quietWarningActive && (
              <div className="pointer-events-none absolute top-3 inset-x-0 flex justify-center px-3 z-20">
                <div className="px-3.5 py-1.5 rounded-full bg-slate-900/92 text-amber-200 text-xs font-black shadow-lg border border-amber-400/40 backdrop-blur-sm">
                  {toastMsg}
                </div>
              </div>
            )}

            {/* Defeat Burst Overlay */}
            {phase === 'defeat' && (
              <GameDefeatBurstOverlay
                reason={defeatReason || 'ജീപ്പ് ശ്രദ്ധിച്ച് ഓടിക്കൂ — റിവേഴ്സും ബ്രേക്കും ഉപയോഗിച്ച് വീണ്ടും ശ്രമിക്കാം!'}
                onRetry={resetDrive}
              />
            )}
          </div>

          {/* TACTILE CONTROLS BAR (Includes Full Reverse Gear!) */}
          {phase === 'driving' && (
            <div className="bg-slate-900 px-2.5 sm:px-3 py-3 border-t border-white/10 grid grid-cols-5 gap-1.5 sm:gap-2 select-none">
              {/* REVERSE GEAR */}
              <button
                type="button"
                onPointerDown={() => {
                  sound.unlockAudio();
                  controlsRef.current.reverse = true;
                }}
                onPointerUp={() => {
                  controlsRef.current.reverse = false;
                }}
                onPointerLeave={() => {
                  controlsRef.current.reverse = false;
                }}
                onPointerCancel={() => {
                  controlsRef.current.reverse = false;
                }}
                className={`py-3 rounded-2xl font-black text-[11px] sm:text-sm shadow active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center leading-tight border ${
                  isReversing
                    ? 'bg-amber-400 text-slate-950 border-amber-200 ring-2 ring-amber-300/60'
                    : 'bg-amber-500/90 hover:bg-amber-400 text-slate-950 border-amber-400/50'
                }`}
              >
                <span>⬅️ റിവേഴ്സ്</span>
                <span className="text-[9px] opacity-80 hidden sm:inline">← / A</span>
              </button>

              {/* BRAKE */}
              <button
                type="button"
                onPointerDown={() => {
                  sound.unlockAudio();
                  controlsRef.current.brake = true;
                  setIsBrakeHeld(true);
                }}
                onPointerUp={() => {
                  controlsRef.current.brake = false;
                  setIsBrakeHeld(false);
                }}
                onPointerLeave={() => {
                  controlsRef.current.brake = false;
                  setIsBrakeHeld(false);
                }}
                onPointerCancel={() => {
                  controlsRef.current.brake = false;
                  setIsBrakeHeld(false);
                }}
                className="py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-black text-[11px] sm:text-sm shadow transition-all cursor-pointer flex flex-col items-center justify-center leading-tight"
              >
                <span>🛑 ബ്രേക്ക്</span>
                <span className="text-[9px] opacity-80 hidden sm:inline">↓ / S</span>
              </button>

              {/* MIC ON / OFF */}
              <button
                type="button"
                onClick={toggleMic}
                className={`py-3 rounded-2xl font-black text-[11px] sm:text-sm shadow active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 leading-tight ${
                  micOn
                    ? quietWarningActive
                      ? 'bg-rose-500 text-white ring-2 ring-amber-300 animate-pulse'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 ring-2 ring-emerald-300'
                    : 'bg-slate-700 hover:bg-slate-600 text-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                  <span>{micOn ? 'മൈക്ക് ON' : 'മൈക്ക് OFF'}</span>
                </span>
                <span className="text-[9px] opacity-80 hidden sm:inline">Space</span>
              </button>

              {/* HORN */}
              <button
                type="button"
                onClick={triggerHorn}
                className="py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 active:scale-95 text-slate-950 font-black text-[11px] sm:text-sm shadow transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 leading-tight"
              >
                <span className="inline-flex items-center gap-1">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>ഹോൺ</span>
                </span>
                <span className="text-[9px] opacity-80 hidden sm:inline">H</span>
              </button>

              {/* FORWARD DRIVE */}
              <button
                type="button"
                onPointerDown={() => {
                  sound.unlockAudio();
                  controlsRef.current.gas = true;
                }}
                onPointerUp={() => {
                  controlsRef.current.gas = false;
                }}
                onPointerLeave={() => {
                  controlsRef.current.gas = false;
                }}
                onPointerCancel={() => {
                  controlsRef.current.gas = false;
                }}
                className="py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black text-[11px] sm:text-sm shadow transition-all cursor-pointer flex flex-col items-center justify-center leading-tight"
              >
                <span>➡️ മുന്നോട്ട്</span>
                <span className="text-[9px] opacity-80 hidden sm:inline">→ / W</span>
              </button>
            </div>
          )}

          {/* VICTORY RIBBON */}
          {phase === 'victory' && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-900 px-4 py-3.5 border-t border-emerald-400/40 flex flex-wrap items-center justify-between gap-3 text-white"
            >
              <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-amber-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>🎉 2D യാത്ര വിജയിച്ചു! +30 XP</span>
              </div>
              <div className="flex items-center gap-2">
                {onOpenBadgeStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playPop();
                      onOpenBadgeStudio('jeep_starter');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>ബാഡ്ജ്</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetDrive}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>വീണ്ടും</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    if (stagePortal?.hasLesson) {
                      stagePortal.openLesson();
                    } else {
                      window.dispatchEvent(new CustomEvent('skssf:go-to-study'));
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>പാഠത്തിലേക്ക്</span>
                </button>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};

export const Classic2DAnnouncementJeepGame: React.FC<Classic2DAnnouncementJeepProps> = (props) => {
  const [done, setDone] = useState(false);

  return (
    <GameFullscreenShell
      title="🚐 SKSSF പ്രചാരണ വാഹനം (2D ക്ലാസിക് മോഡ്)"
      subtitle="റിയലിസ്റ്റിക് 2D റോഡിലൂടെ മുന്നോട്ടും റിവേഴ്സും ഓടിച്ച് അനൗൺസ്മെന്റ് നടത്തൂ — പള്ളി, സ്കൂൾ, ആശുപത്രി എന്നിവടങ്ങളിൽ മൈക്ക് OFF ആക്കൂ!"
      isGameDone={done}
      onSkipGame={() => {
        setDone(true);
        props.onComplete();
      }}
    >
      <Classic2DJeepInner
        {...props}
        onComplete={() => {
          setDone(true);
          props.onComplete();
        }}
      />
    </GameFullscreenShell>
  );
};

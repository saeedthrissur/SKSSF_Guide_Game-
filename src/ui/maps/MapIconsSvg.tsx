import React from 'react';
import type { NavigationGuidance, NavigationTurnMarker } from '../../utils/mahalluLoopRoute';

export function MasjidMapIconSvg({
  cx,
  cy,
  r,
}: {
  cx: number;
  cy: number;
  r: number;
}) {
  const s = r / 10;
  return (
    <g transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${s.toFixed(3)})`}>
      <circle cx="0" cy="0" r="10.8" fill="#047857" stroke="#FFFFFF" strokeWidth="1.9" />
      {/* Left & Right Minarets */}
      <rect x="-7.2" y="-3.2" width="2.2" height="8.4" rx="0.6" fill="#FFFFFF" />
      <polygon points="-7.4,-3.2 -6.1,-6.0 -4.8,-3.2" fill="#FDE047" />
      <rect x="5.0" y="-3.2" width="2.2" height="8.4" rx="0.6" fill="#FFFFFF" />
      <polygon points="4.8,-3.2 6.1,-6.0 7.4,-3.2" fill="#FDE047" />
      {/* Central Qubba (Dome) & Base */}
      <path d="M-4.8,1.0 C-4.8,-3.6 -2.4,-5.4 0,-7.0 C2.4,-5.4 4.8,-3.6 4.8,1.0 Z" fill="#FFFFFF" />
      <rect x="-5.4" y="0.8" width="10.8" height="4.6" rx="0.8" fill="#FFFFFF" />
      {/* Central Arch Portal */}
      <path d="M-1.8,5.4 L-1.8,3.0 C-1.8,1.8 1.8,1.8 1.8,3.0 L1.8,5.4 Z" fill="#065F46" />
      {/* Golden Crescent Finial */}
      <circle cx="0" cy="-8.2" r="1.3" fill="#FDE047" />
    </g>
  );
}

/** Directional forward chevron arrowheads along a screen-space GPS polyline */
export function NavRouteChevrons({
  points,
  spacingPx,
  sizePx,
}: {
  points: Array<{ mx: number; my: number }>;
  spacingPx: number;
  sizePx: number;
}) {
  if (points.length < 2) return null;
  const chevrons: Array<{ x: number; y: number; deg: number }> = [];
  let accum = spacingPx * 0.55;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const segLen = Math.hypot(b.mx - a.mx, b.my - a.my);
    if (segLen < 0.5) continue;
    const deg = (Math.atan2(b.my - a.my, b.mx - a.mx) * 180) / Math.PI;
    let dist = accum;
    while (dist < segLen) {
      const f = dist / segLen;
      chevrons.push({
        x: a.mx + (b.mx - a.mx) * f,
        y: a.my + (b.my - a.my) * f,
        deg,
      });
      dist += spacingPx;
    }
    accum = dist - segLen;
  }
  return (
    <>
      {chevrons.map((c, idx) => (
        <polygon
          key={`nav_chv_${idx}`}
          points={`${sizePx},0 ${-sizePx * 0.72},${-sizePx * 0.65} ${-sizePx * 0.28},0 ${-sizePx * 0.72},${sizePx * 0.65}`}
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="0.6"
          transform={`translate(${c.x.toFixed(1)}, ${c.y.toFixed(1)}) rotate(${c.deg.toFixed(1)})`}
        />
      ))}
    </>
  );
}

/* ============================================================================
 * 1. COMPACT ZOOMED HEADING-UP NAVIGATION MINIMAP (TOP-LEFT CORNER)
 *  - Shows ONLY the zoomed turn-by-turn GPS navigation around the Jeep
 *  - Rotates smoothly with Jeep heading (UP = straight ahead!)
 *  - Shows glowing Navigation Route Line into unvisited segments when Nav ON
 *  - Tapping opens the Full Main Map (when Navigation is ON; or turns Nav ON!)
 * ========================================================================== */

/** Google-Maps-style crisp white Turn & Roundabout U-Turn arrows on top of the blue nav line */
export const NavTurnMarkersSvg: React.FC<{
  markers: Array<{ mx: number; my: number; angleDeg: number; kind: NavigationTurnMarker['kind'] }>;
  scale?: number;
}> = ({ markers, scale = 1 }) => {
  if (!markers.length) return null;
  return (
    <g>
      {markers.map((m, idx) => (
        <g
          key={`tm_${idx}`}
          transform={`translate(${m.mx.toFixed(1)}, ${m.my.toFixed(1)}) rotate(${m.angleDeg.toFixed(1)}) scale(${scale.toFixed(2)})`}
        >
          {m.kind === 'uturn' ? (
            <>
              <circle cx="0" cy="0" r="6.8" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.95" />
              <path
                d="M-3.5,2.4 L-3.5,-1.2 A2.4,2.4 0 0,1 1.4,-1.2 L1.4,2.2 M-0.8,0.2 L1.4,2.8 L3.6,0.2"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <>
              <circle cx="0" cy="0" r="5.4" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.95" />
              <path
                d="M-3.2,0 L2.6,0 M0.2,-2.6 L3.0,0 L0.2,2.6"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}
        </g>
      ))}
    </g>
  );
};

/** GTA-style small glowing Hot-Pink Target Square (#FF2E97) for the exact next destination! */
export const GtaPinkTargetSquareSvg: React.FC<{ cx: number; cy: number; size?: number }> = ({
  cx,
  cy,
  size = 9,
}) => {
  const half = size * 0.5;
  const outer = size + 5;
  const outerHalf = outer * 0.5;
  return (
    <g>
      <rect
        x={cx - outerHalf}
        y={cy - outerHalf}
        width={outer}
        height={outer}
        rx="2"
        fill="#FF2E97"
        opacity="0.28"
        stroke="#FF2E97"
        strokeWidth="1.4"
      />
      <rect
        x={cx - half}
        y={cy - half}
        width={size}
        height={size}
        rx="1.5"
        fill="#FF2E97"
        stroke="#FFFFFF"
        strokeWidth="1.6"
      />
    </g>
  );
};


export const LandmarkMapIconSvg: React.FC<{
  id: string;
  color: string;
  cx: number;
  cy: number;
  r?: number;
}> = ({ id, color, cx, cy, r = 11.5 }) => {
  if (id === 'masjid') {
    return <MasjidMapIconSvg cx={cx} cy={cy} r={r + 1} />;
  }
  const s = r / 11;
  return (
    <g transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${s.toFixed(2)})`}>
      <circle cx="0" cy="0" r="11" fill={color} stroke="#FFFFFF" strokeWidth="2.1" />
      {id === 'hospital' && (
        <>
          <rect x="-2.2" y="-6.2" width="4.4" height="12.4" rx="1" fill="#FFFFFF" />
          <rect x="-6.2" y="-2.2" width="12.4" height="4.4" rx="1" fill="#FFFFFF" />
        </>
      )}
      {id === 'madrasa' && (
        <>
          <circle cx="0" cy="0" r="10.2" fill="#FFFFFF" />
          <clipPath id={`clip_albirr_${Math.round(cx)}_${Math.round(cy)}`}>
            <circle cx="0" cy="0" r="9.4" />
          </clipPath>
          <image
            href="./assets/aistudio/image_d5faca3e.png"
            x="-9.4"
            y="-9.4"
            width="18.8"
            height="18.8"
            preserveAspectRatio="xMidYMid meet"
            clipPath={`url(#clip_albirr_${Math.round(cx)}_${Math.round(cy)})`}
          />
        </>
      )}
      {id === 'general_madrasa' && (
        <>
          <circle cx="0" cy="0" r="10.2" fill="#FFFFFF" />
          <clipPath id={`clip_skimvb_${Math.round(cx)}_${Math.round(cy)}`}>
            <circle cx="0" cy="0" r="9.4" />
          </clipPath>
          {/* Official SKIMVB Logo */}
          <image
            href="./assets/aistudio/image_52ac759d.png"
            x="-9.2"
            y="-9.2"
            width="18.4"
            height="18.4"
            preserveAspectRatio="xMidYMid meet"
            clipPath={`url(#clip_skimvb_${Math.round(cx)}_${Math.round(cy)})`}
          />
        </>
      )}
      {id === 'school' && (
        <>
          <polygon points="0,-6.6 6.8,-1.2 -6.8,-1.2" fill="#FFFFFF" />
          <rect x="-5.2" y="-1.2" width="10.4" height="6.4" rx="0.8" fill="#FFFFFF" />
          <rect x="-1.6" y="1.4" width="3.2" height="3.8" fill={color} />
        </>
      )}
      {id === 'auditorium' && (
        <>
          <path d="M-6.4,4.8 L-6.4,-1.5 A6.4,5.2 0 0,1 6.4,-1.5 L6.4,4.8 Z" fill="#FFFFFF" />
          <rect x="-3.4" y="0.5" width="6.8" height="4.3" rx="0.6" fill={color} />
        </>
      )}
      {id === 'supermarket' && (
        <>
          <rect x="-5.8" y="-1.4" width="11.6" height="6.6" rx="1" fill="#FFFFFF" />
          <path d="M-6.8,-1.4 L-5.2,-5.4 L5.2,-5.4 L6.8,-1.4 Z" fill="#FDE047" />
          <rect x="-2.2" y="1.2" width="4.4" height="4" fill={color} />
        </>
      )}
      {id === 'skssf_office' && (
        <>
          {/* Authentic SKSSF Flag: White top half, Deep Green bottom half, Royal Blue top-left canton with Crescent & Star */}
          <rect x="-7.4" y="-5.2" width="14.8" height="5.2" fill="#FFFFFF" />
          <rect x="-7.4" y="0" width="14.8" height="5.2" fill="#007A33" />
          <rect x="-7.4" y="-5.2" width="6.4" height="5.2" fill="#0A2A96" />
          <circle cx="-4.6" cy="-2.6" r="1.7" fill="#FFFFFF" />
          <circle cx="-3.9" cy="-2.8" r="1.45" fill="#0A2A96" />
          <circle cx="-2.7" cy="-2.7" r="0.65" fill="#FFFFFF" />
          <rect x="-7.4" y="-5.2" width="14.8" height="10.4" fill="none" stroke="#0F172A" strokeWidth="0.7" rx="0.8" />
        </>
      )}
      {id === 'samastha_office' && (
        <>
          {/* Authentic Samastha Flag ONLY: White top half, Deep Green bottom half, Maroon top-left canton with Crescent & Star */}
          <rect x="-7.4" y="-5.2" width="14.8" height="5.2" fill="#FFFFFF" />
          <rect x="-7.4" y="0" width="14.8" height="5.2" fill="#007A33" />
          <rect x="-7.4" y="-5.2" width="6.4" height="5.2" fill="#7F1D1D" />
          <circle cx="-4.6" cy="-2.6" r="1.7" fill="#FFFFFF" />
          <circle cx="-3.9" cy="-2.8" r="1.45" fill="#7F1D1D" />
          <circle cx="-2.7" cy="-2.7" r="0.65" fill="#FFFFFF" />
          <rect x="-7.4" y="-5.2" width="14.8" height="10.4" fill="none" stroke="#0F172A" strokeWidth="0.7" rx="0.8" />
        </>
      )}
      {id === 'petrol_pump' && (
        <>
          <rect x="-5.4" y="-6.0" width="7.4" height="11.6" rx="1.2" fill="#FFFFFF" />
          <rect x="-3.8" y="-4.4" width="4.2" height="3.2" rx="0.5" fill="#059669" />
          <path d="M2.2,-3.2 L4.8,-1.2 L4.8,3.8 Q4.8,5.2 3.4,5.2 L2.0,5.2" fill="none" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {id === 'sahachari_center' && (
        <>
          <path
            d="M0,5.6 C-5.8,1.8 -6.8,-3.2 -3.4,-5.0 C-1.6,-6.0 0,-4.4 0,-3.2 C0,-4.4 1.6,-6.0 3.4,-5.0 C6.8,-3.2 5.8,1.8 0,5.6 Z"
            fill="#FFFFFF"
          />
          <rect x="-1.1" y="-2.5" width="2.2" height="4.8" rx="0.5" fill={color} />
          <rect x="-2.4" y="-1.2" width="4.8" height="2.2" rx="0.5" fill={color} />
        </>
      )}
      {id === 'fire_station' && (
        <>
          <path
            d="M0,-6.4 C2.8,-3.4 5.2,-1.2 4.8,2.2 C4.5,4.8 2.4,6.2 0,6.2 C-2.4,6.2 -4.5,4.8 -4.8,2.2 C-5.2,-1.2 -2.8,-3.4 0,-6.4 Z"
            fill="#FDE047"
          />
          <path
            d="M0,-2.2 C1.4,-0.4 2.4,0.8 2.1,2.6 C1.9,4.0 1.0,4.8 0,4.8 C-1.0,4.8 -1.9,4.0 -2.1,2.6 C-2.4,0.8 -1.4,-0.4 0,-2.2 Z"
            fill="#DC2626"
          />
        </>
      )}
      {id === 'library' && (
        <>
          <rect x="-6.0" y="-5.2" width="3.4" height="10.4" rx="0.7" fill="#FFFFFF" />
          <rect x="-1.7" y="-5.2" width="3.4" height="10.4" rx="0.7" fill="#FDE047" />
          <rect x="2.6" y="-5.2" width="3.4" height="10.4" rx="0.7" fill="#FFFFFF" />
        </>
      )}
      {id === 'construction_site' && (
        <>
          <rect x="-4.4" y="-5.6" width="2.2" height="11.2" rx="0.6" fill="#FDE047" />
          <rect x="-5.8" y="-5.6" width="11.6" height="2.2" rx="0.6" fill="#FFFFFF" />
          <line x1="3.4" y1="-3.4" x2="3.4" y2="2.6" stroke="#FFFFFF" strokeWidth="1.4" />
          <circle cx="3.4" cy="3.6" r="1.5" fill="#FDE047" />
        </>
      )}
    </g>
  );
};


import React from 'react';

interface ImageFlagProps {
  className?: string;
}

export const OFFICIAL_FLAG_ASSETS = {
  samastha: './assets/illustrations/image_376c67eb.png',
  skssf: './assets/illustrations/image_26225796.png',
  sksbv: './assets/illustrations/image_6f3b1f1a.png',
} as const;

export const OfficialSamasthaFlagImg: React.FC<ImageFlagProps> = ({
  className = 'w-full max-w-[240px] mx-auto',
}) => (
  <img
    src={OFFICIAL_FLAG_ASSETS.samastha}
    alt="സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ (SKJU) ഔദ്യോഗിക പതാക"
    className={`object-contain rounded-lg ${className}`}
    referrerPolicy="no-referrer"
    loading="lazy"
    decoding="async"
  />
);

export const OfficialSkssfFlagImg: React.FC<ImageFlagProps> = ({
  className = 'w-full max-w-[240px] mx-auto',
}) => (
  <svg
    viewBox="0 0 320 200"
    className={`object-contain ${className}`}
    role="img"
    aria-label="SKSSF official flag"
  >
    <rect x="0" y="0" width="320" height="136" fill="#FFFFFF" />
    <rect x="0" y="0" width="124" height="136" fill="#0B62B5" />
    <g transform="translate(65, 70)">
      <path d="M 2.14,-30.92 A 31,31 0 1,1 -30.92,2.14 A 26,26 0 1,0 2.14,-30.92 Z" fill="#FFFFFF" />
      <polygon
        points="-7.2,-18.8 -4.6,-11.2 3.4,-11.0 -3.0,-6.2 -0.6,1.4 -7.2,-3.2 -13.8,1.4 -11.4,-6.2 -17.8,-11.0 -9.8,-11.2"
        fill="#FFFFFF"
      />
    </g>
    <g
      transform="translate(158, 12)"
      fill="#FFFFFF"
      stroke="#1E293B"
      strokeWidth="2.0"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="10" y="29" width="15" height="58" />
      <rect x="6" y="26" width="23" height="6" />
      <rect x="6" y="42" width="23" height="6" />
      <rect x="11" y="17" width="13" height="9" />
      <path d="M 10,17 C 10,8 25,8 25,17 Z" />
      <line x1="17.5" y1="3" x2="17.5" y2="9" />
      <path d="M 28,85 C 26,48 58,34 66,22 C 74,34 106,48 104,85 Z" />
      <path d="M 66,22 L 66,85" fill="none" strokeWidth="1.25" />
      <path d="M 66,22 C 52,44 46,62 46,85" fill="none" strokeWidth="1.2" />
      <path d="M 66,22 C 80,44 86,62 86,85" fill="none" strokeWidth="1.2" />
      <path d="M 41,46 Q 66,52 91,46" fill="none" strokeWidth="1.2" />
      <path d="M 31,61 Q 66,68 101,61" fill="none" strokeWidth="1.2" />
      <path d="M 28,74 Q 66,80 104,74" fill="none" strokeWidth="1.15" />
      <line x1="66" y1="8" x2="66" y2="22" />
      <circle cx="66" cy="13.5" r="2.1" fill="#1E293B" />
      <rect x="16" y="85" width="98" height="14" />
      <rect x="6" y="99" width="118" height="15" />
      {[24, 42, 60, 78, 96].map((ax) => (
        <path
          key={`u${ax}`}
          d={`M ${ax},99 L ${ax},92 A 4,4 0 0 1 ${ax + 8},92 L ${ax + 8},99`}
          fill="none"
          strokeWidth="1.3"
        />
      ))}
      {[14, 33, 52, 71, 90, 109].map((ax) => (
        <path
          key={`l${ax}`}
          d={`M ${ax},114 L ${ax},106 A 4,4 0 0 1 ${ax + 8},106 L ${ax + 8},114`}
          fill="none"
          strokeWidth="1.3"
        />
      ))}
    </g>
    <rect x="0" y="136" width="320" height="64" fill="#007A33" />
    <text
      x="160"
      y="181"
      textAnchor="middle"
      fill="#FFFFFF"
      fontFamily='Georgia, "Noto Serif", "Times New Roman", serif'
      fontWeight="900"
      fontSize="44"
      letterSpacing="7"
    >
      SKSSF
    </text>
    <rect x="0" y="0" width="320" height="200" fill="none" stroke="rgba(15,23,42,0.2)" strokeWidth="1" />
  </svg>
);

export const OfficialSksbvFlagImg: React.FC<ImageFlagProps> = ({
  className = 'w-full max-w-[240px] mx-auto',
}) => (
  <img
    src={OFFICIAL_FLAG_ASSETS.sksbv}
    alt="SKSBV ഔദ്യോഗിക പതാക"
    className={`object-contain rounded-lg ${className}`}
    referrerPolicy="no-referrer"
    loading="lazy"
    decoding="async"
  />
);

export const OfficialSkimvbLogoImg: React.FC<ImageFlagProps> = ({
  className = 'w-28 h-28 mx-auto',
}) => (
  <img
    src="./assets/illustrations/image_e03981e1.png"
    alt="SKIMVB ഔദ്യോഗിക ലോഗോ"
    className={`object-contain ${className}`}
    referrerPolicy="no-referrer"
    loading="lazy"
    decoding="async"
  />
);

/* Exact Authentic Vector Flag Builder SVG (Matches real SKJU / SKSSF / SKSBV flags) */
export type FlagSlotId = 'canton' | 'mosque' | 'green';

interface AuthenticVectorFlagProps {
  variant: 'skju' | 'skssf' | 'sksbv';
  hasCanton?: boolean;
  hasMosqueField?: boolean;
  hasGreenStrip?: boolean;
  animated?: boolean;
  className?: string;
  selectedPiece?: FlagSlotId | null;
  onSlotClick?: (slot: FlagSlotId) => void;
  onSlotDrop?: (slot: FlagSlotId) => void;
}

export const AuthenticFlagCanvas: React.FC<AuthenticVectorFlagProps> = ({
  variant,
  hasCanton = true,
  hasMosqueField = true,
  hasGreenStrip = true,
  animated = true,
  className = 'w-full max-w-md mx-auto',
  selectedPiece = null,
  onSlotClick,
  onSlotDrop,
}) => {
  const cantonColor = variant === 'skju' ? '#7A122E' : '#0B62B5';
  const mosqueStroke = variant === 'skju' ? '#1E3A8A' : '#0F172A';
  const bottomText =
    variant === 'skssf' ? 'S K S S F' : variant === 'sksbv' ? 'S K S B V' : '';

  const isInteractive = Boolean(onSlotClick || onSlotDrop);

  const handleZoneClick = (slot: FlagSlotId, e: React.MouseEvent) => {
    if (!onSlotClick) return;
    e.stopPropagation();
    onSlotClick(slot);
  };

  const handleZoneDrop = (slot: FlagSlotId, e: React.DragEvent) => {
    if (!onSlotDrop) return;
    e.preventDefault();
    e.stopPropagation();
    onSlotDrop(slot);
  };

  return (
    <svg
      viewBox="0 0 360 220"
      className={`${className} ${animated ? 'flag-wave' : ''} ${
        isInteractive ? 'select-none' : ''
      }`}
      role="img"
      aria-label={`${variant.toUpperCase()} പതാക ക്യാൻവാസ്`}
    >
      {/* Flag Pole */}
      <rect x="12" y="10" width="7" height="202" rx="3.5" fill="#78350F" />
      <circle cx="15.5" cy="10" r="5.5" fill="#D97706" />

      <g transform="translate(19, 18)">
        {/* Base dashed blueprint slots when empty */}
        <rect
          x="0"
          y="0"
          width="320"
          height="182"
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />

        {/* Right White Field + Mosque Dome & Left Minaret */}
        {hasMosqueField ? (
          <g>
            <rect
              x="118"
              y="0"
              width="202"
              height="126"
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
            <g
              transform="translate(166, 20)"
              fill="none"
              stroke={mosqueStroke}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Left Tall Minaret (exact match to official Samastha/SKSSF flag) */}
              <rect x="6" y="18" width="9" height="72" fill="#FFFFFF" />
              <line x1="6" y1="34" x2="15" y2="34" />
              <line x1="6" y1="50" x2="15" y2="50" />
              <line x1="6" y1="66" x2="15" y2="66" />
              <path d="M 5,18 C 5,10 16,10 16,18 Z" fill={mosqueStroke} />
              <line x1="10.5" y1="5" x2="10.5" y2="11" />
              {/* Ribbed Onion Mosque Dome */}
              <path d="M 20,76 C 22,42 52,32 58,20 C 64,32 94,42 96,76 Z" fill="#FFFFFF" />
              <path d="M 58,20 C 48,40 46,56 46,76" />
              <path d="M 58,20 C 68,40 70,56 70,76" />
              <path d="M 58,20 L 58,76" />
              <path d="M 32,48 Q 58,54 84,48" />
              <path d="M 24,62 Q 58,68 92,62" />
              {/* Crescent atop Dome */}
              <path d="M 58,9 L 58,20" />
              <path d="M 55,6 A 5,5 0 1,0 61,6 A 3.8,3.8 0 1,1 55,6 Z" fill={mosqueStroke} />
              {/* Base */}
              <path d="M 16,76 L 98,76 L 102,90 L 12,90 Z" fill="#FFFFFF" />
              <line x1="22" y1="84" x2="94" y2="84" />
            </g>
          </g>
        ) : (
          <g
            onClick={(e) => handleZoneClick('mosque', e)}
            onDragOver={(e) => {
              if (onSlotDrop) e.preventDefault();
            }}
            onDrop={(e) => handleZoneDrop('mosque', e)}
            className={isInteractive ? 'cursor-pointer' : undefined}
          >
            <rect
              x="119"
              y="1"
              width="200"
              height="124"
              fill={
                selectedPiece === 'mosque'
                  ? '#FEF3C7'
                  : selectedPiece
                  ? '#F1F5F9'
                  : '#F8FAFC'
              }
              stroke={selectedPiece === 'mosque' ? '#D97706' : '#CBD5E1'}
              strokeWidth={selectedPiece === 'mosque' ? '2.5' : '1.2'}
              strokeDasharray="5 4"
            />
            <text
              x="219"
              y="60"
              textAnchor="middle"
              fontSize="12"
              fontWeight="800"
              fill={selectedPiece === 'mosque' ? '#B45309' : '#475569'}
            >
              + മസ്ജിദ് &amp; വെള്ള ഭാഗം
            </text>
            {isInteractive && (
              <text
                x="219"
                y="79"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={selectedPiece === 'mosque' ? '#92400E' : '#64748B'}
              >
                {selectedPiece === 'mosque'
                  ? 'ഇവിടെ തൊടുക — ഉറപ്പിക്കാം'
                  : 'തൊട്ട് ഘടിപ്പിക്കുക'}
              </text>
            )}
          </g>
        )}

        {/* Top-Left Canton (Official Maroon for SKJU, Official Royal Blue for SKSSF/SKSBV) */}
        {hasCanton ? (
          <g>
            <rect x="0" y="0" width="118" height="126" fill={cantonColor} />
            <g transform="translate(62, 65)">
              {/* Mathematically Verified Pure White Crescent Opening Toward Upper-Left Flagpole */}
              <path
                d="M 2.14,-27.92 A 28,28 0 1,1 -27.92,2.14 A 23.5,23.5 0 1,0 2.14,-27.92 Z"
                fill="#FFFFFF"
              />
              {/* Crisp 5-Pointed Pure White Star Cleanly Centered in Opening (+12.5px Clearance) */}
              <polygon
                points="-6.72,-16.52 -4.41,-9.89 2.6,-9.75 -2.99,-5.51 -0.96,1.21 -6.72,-2.8 -12.48,1.21 -10.45,-5.51 -16.04,-9.75 -9.02,-9.89"
                fill="#FFFFFF"
              />
            </g>
          </g>
        ) : (
          <g
            onClick={(e) => handleZoneClick('canton', e)}
            onDragOver={(e) => {
              if (onSlotDrop) e.preventDefault();
            }}
            onDrop={(e) => handleZoneDrop('canton', e)}
            className={isInteractive ? 'cursor-pointer' : undefined}
          >
            <rect
              x="1"
              y="1"
              width="116"
              height="124"
              fill={
                selectedPiece === 'canton'
                  ? '#FEF3C7'
                  : selectedPiece
                  ? '#F1F5F9'
                  : '#F8FAFC'
              }
              stroke={selectedPiece === 'canton' ? '#D97706' : '#CBD5E1'}
              strokeWidth={selectedPiece === 'canton' ? '2.5' : '1.2'}
              strokeDasharray="5 4"
            />
            <text
              x="59"
              y="59"
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill={selectedPiece === 'canton' ? '#B45309' : '#475569'}
            >
              + ചന്ദ്രക്കല
            </text>
            <text
              x="59"
              y="76"
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fill={selectedPiece === 'canton' ? '#92400E' : '#64748B'}
            >
              {selectedPiece === 'canton' ? 'ഇവിടെ തൊടുക' : 'തൊട്ട് വെക്കുക'}
            </text>
          </g>
        )}

        {/* Bottom Green Strip */}
        {hasGreenStrip ? (
          <g>
            <rect x="0" y="126" width="320" height="56" fill="#007A33" />
            {bottomText && (
              <text
                x="160"
                y="165"
                textAnchor="middle"
                fontSize="30"
                fontWeight="800"
                fill="#FFFFFF"
                letterSpacing="5"
                fontFamily="'Noto Serif', Georgia, serif"
              >
                {bottomText}
              </text>
            )}
          </g>
        ) : (
          <g
            onClick={(e) => handleZoneClick('green', e)}
            onDragOver={(e) => {
              if (onSlotDrop) e.preventDefault();
            }}
            onDrop={(e) => handleZoneDrop('green', e)}
            className={isInteractive ? 'cursor-pointer' : undefined}
          >
            <rect
              x="1"
              y="127"
              width="318"
              height="54"
              fill={
                selectedPiece === 'green'
                  ? '#DCFCE7'
                  : selectedPiece
                  ? '#F1F5F9'
                  : '#F8FAFC'
              }
              stroke={selectedPiece === 'green' ? '#15803D' : '#CBD5E1'}
              strokeWidth={selectedPiece === 'green' ? '2.5' : '1.2'}
              strokeDasharray="5 4"
            />
            <text
              x="160"
              y="153"
              textAnchor="middle"
              fontSize="12"
              fontWeight="800"
              fill={selectedPiece === 'green' ? '#166534' : '#475569'}
            >
              + പച്ച വരമ്പ് {selectedPiece === 'green' ? '(ഇവിടെ തൊടുക)' : '(തൊട്ട് ഘടിപ്പിക്കുക)'}
            </text>
          </g>
        )}
      </g>
    </svg>
  );
};

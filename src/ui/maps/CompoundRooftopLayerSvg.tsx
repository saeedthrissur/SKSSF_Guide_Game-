import React from 'react';
import {
  AIRPORT_WORLD_SPEC,
  MAHALLU_LANDMARKS,
  sampleEdgeAtT,
} from '../../utils/mahalluLoopRoute';

interface CompoundRooftopLayerProps {
  proj: (wx: number, wz: number) => { mx: number; my: number };
  scale: number;
  invZoom: number;
  masjidGateOpen: boolean;
  madrasaGateOpen: boolean;
}

const WALLED_COMPOUND_IDS = new Set([
  'masjid',
  'madrasa',
  'hospital',
  'school',
  'skssf_office',
  'samastha_office',
  'general_madrasa',
  'sahachari_center',
  'library',
]);

/**
 * Layer 6 (7.2×–12.0×) — Maximum Rooftop & Compound Inspection Layer (`കെട്ടിടത്തിന്റെ മുകൾഭാഗം & കോമ്പൗണ്ട്`)
 *
 * Renders top-down architectural compound walls, open/closed gates, courtyards, gardens,
 * internal parking aprons, fuel canopies, hospital helipads, Masjid domes/minarets,
 * Industrial Area factory roofs, Thonipparambu beached boats, and Thazhathangadi market shops.
 */
export const CompoundRooftopLayerSvg: React.FC<CompoundRooftopLayerProps> = ({
  proj,
  scale,
  invZoom,
  masjidGateOpen,
  madrasaGateOpen,
}) => {
  // Helper to project a compound-local (alongRoad, inwardFromRoad) point for a landmark
  const buildLocalPoint = (
    originX: number,
    originZ: number,
    tx: number,
    tz: number,
    inX: number,
    inZ: number,
    alongM: number,
    inwardM: number
  ) => {
    const wx = originX + tx * alongM + inX * inwardM;
    const wz = originZ + tz * alongM + inZ * inwardM;
    return proj(wx, wz);
  };

  const polyPoints = (pts: Array<{ mx: number; my: number }>) =>
    pts.map((p) => `${p.mx.toFixed(2)},${p.my.toFixed(2)}`).join(' ');

  return (
    <g className="pointer-events-none">
      {/* 1. Every Mahallu Compound & Architectural Building Rooftop */}
      {MAHALLU_LANDMARKS.map((lm) => {
        const edgeS = sampleEdgeAtT(lm.edgeId, lm.t);
        const tx = edgeS.tx;
        const tz = edgeS.tz;
        const inX = edgeS.rx * lm.side;
        const inZ = edgeS.rz * lm.side;

        const lp = (along: number, inward: number) =>
          buildLocalPoint(edgeS.x, edgeS.z, tx, tz, inX, inZ, along, inward);

        const isWalled = WALLED_COMPOUND_IDS.has(lm.id);
        const gateIsOpen =
          lm.id === 'masjid'
            ? masjidGateOpen
            : lm.id === 'madrasa'
            ? madrasaGateOpen
            : true;

        // Compound courtyard outer footprint (aligned strictly with onFootPhysics.ts: 7.6m..24.2m inward, ±12.2m along)
        const yardTL = lp(-12.2, 7.6);
        const yardTR = lp(12.2, 7.6);
        const yardBR = lp(12.2, 24.2);
        const yardBL = lp(-12.2, 24.2);
        const gateL = lp(-3.6, 7.6);
        const gateR = lp(3.6, 7.6);
        const gateCenter = lp(0, 7.2);

        // Building roof footprint inside compound (inward 11.4m..21.6m, ±7.6m along)
        const halfW =
          lm.id === 'masjid' || lm.id === 'madrasa' || lm.id === 'auditorium'
            ? 8.0
            : lm.id === 'petrol_pump'
            ? 6.6
            : 6.8;
        const roofFront = lm.id === 'petrol_pump' ? 10.2 : 12.0;
        const roofBack = lm.id === 'petrol_pump' ? 17.5 : 21.8;
        const roofFL = lp(-halfW, roofFront);
        const roofFR = lp(halfW, roofFront);
        const roofBR = lp(halfW, roofBack);
        const roofBL = lp(-halfW, roofBack);
        const roofCenter = lp(0, (roofFront + roofBack) * 0.5);
        const ridgeL = lp(-halfW + 0.8, (roofFront + roofBack) * 0.5);
        const ridgeR = lp(halfW - 0.8, (roofFront + roofBack) * 0.5);

        // Front courtyard parking bay & garden patches
        const parkCenter = lp(-5.6, 9.8);
        const gardenCenter = lp(7.4, 10.2);

        const roofFill =
          lm.id === 'masjid'
            ? '#065f46'
            : lm.id === 'madrasa'
            ? '#b45309'
            : lm.id === 'hospital'
            ? '#f8fafc'
            : lm.id === 'sahachari_center'
            ? '#0d9488'
            : lm.id === 'fire_station'
            ? '#b91c1c'
            : lm.id === 'petrol_pump'
            ? '#1d4ed8'
            : lm.id === 'skssf_office'
            ? '#047857'
            : lm.id === 'samastha_office'
            ? '#065f46'
            : lm.id === 'school'
            ? '#9a3412'
            : lm.id === 'supermarket'
            ? '#7c3aed'
            : '#334155';

        const roofTitleMl =
          lm.id === 'masjid'
            ? 'മസ്ജിദ് മേൽക്കൂര · മിനാരം'
            : lm.id === 'madrasa'
            ? 'അൽബിർ പ്രീ-സ്കൂൾ മേൽക്കൂര'
            : lm.id === 'hospital'
            ? 'ആശുപത്രി മേൽക്കൂര · H'
            : lm.id === 'sahachari_center'
            ? 'സഹചാരി ക്ലിനിക്ക്'
            : lm.id === 'petrol_pump'
            ? 'പെട്രോൾ പമ്പ് മേൽക്കൂര'
            : lm.id === 'fire_station'
            ? 'ഫയർ സ്റ്റേഷൻ ബേ'
            : lm.id === 'skssf_office'
            ? 'SKSSF ഓഫീസ്'
            : lm.id === 'samastha_office'
            ? 'സമസ്ത ഓഫീസ്'
            : lm.shortMl;

        return (
          <g key={`rooftop_cmp_${lm.id}`}>
            {/* Compound Courtyard Ground Slab */}
            <polygon
              points={polyPoints([yardTL, yardTR, yardBR, yardBL])}
              fill={lm.id === 'petrol_pump' ? '#1e293b' : '#263a35'}
              stroke={isWalled ? '#cbd5e1' : '#64748b'}
              strokeWidth={isWalled ? (1.8 * invZoom).toFixed(2) : (0.9 * invZoom).toFixed(2)}
              strokeDasharray={isWalled ? undefined : `${(3 * invZoom).toFixed(1)} ${(2 * invZoom).toFixed(1)}`}
            />

            {/* Compound Gate Opening & Open/Closed Gate Status Bar */}
            {isWalled && (
              <g>
                <line
                  x1={gateL.mx}
                  y1={gateL.my}
                  x2={gateR.mx}
                  y2={gateR.my}
                  stroke={gateIsOpen ? '#10b981' : '#f59e0b'}
                  strokeWidth={(3.0 * invZoom).toFixed(2)}
                  strokeDasharray={gateIsOpen ? `${(2.5 * invZoom).toFixed(1)} ${(2.5 * invZoom).toFixed(1)}` : undefined}
                />
                <g transform={`translate(${gateCenter.mx.toFixed(1)}, ${gateCenter.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                  <rect x="-15" y="-5.5" width="30" height="10" rx="3" fill="#020617" fillOpacity="0.88" stroke={gateIsOpen ? '#34d399' : '#f59e0b'} strokeWidth="0.9" />
                  <text x="0" y="1.8" textAnchor="middle" fill={gateIsOpen ? '#6ee7b7' : '#fde68a'} fontSize="5.8" fontWeight="900">
                    {gateIsOpen ? 'ഗേറ്റ് തുറന്നു' : 'ഗേറ്റ് അടച്ചു'}
                  </text>
                </g>
              </g>
            )}

            {/* Internal Courtyard Parking Apron & Garden Trees */}
            {lm.id !== 'petrol_pump' && (
              <>
                <g transform={`translate(${parkCenter.mx.toFixed(1)}, ${parkCenter.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                  <rect x="-11" y="-5" width="22" height="10" rx="2" fill="#1e293b" stroke="#60a5fa" strokeWidth="0.8" />
                  <text x="0" y="2" textAnchor="middle" fill="#93c5fd" fontSize="5.6" fontWeight="900">
                    P പാർക്കിംഗ്
                  </text>
                </g>
                <g transform={`translate(${gardenCenter.mx.toFixed(1)}, ${gardenCenter.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                  <circle cx="-4" cy="0" r="4.2" fill="#16a34a" stroke="#86efac" strokeWidth="0.8" />
                  <circle cx="3.5" cy="-1.5" r="3.6" fill="#15803d" stroke="#86efac" strokeWidth="0.8" />
                  <text x="0" y="9" textAnchor="middle" fill="#bbf7d0" fontSize="5.2" fontWeight="900">
                    പൂന്തോട്ടം
                  </text>
                </g>
              </>
            )}

            {/* Main Building Rooftop Polygon */}
            <polygon
              points={polyPoints([roofFL, roofFR, roofBR, roofBL])}
              fill={roofFill}
              stroke="#f8fafc"
              strokeWidth={(1.3 * invZoom).toFixed(2)}
            />

            {/* Sloped Roof Ridge Line (for Mangalore-tiled / pitched roofs) */}
            {(lm.id === 'madrasa' || lm.id === 'school' || lm.id === 'library' || lm.id === 'general_madrasa') && (
              <line
                x1={ridgeL.mx}
                y1={ridgeL.my}
                x2={ridgeR.mx}
                y2={ridgeR.my}
                stroke="#fed7aa"
                strokeWidth={(1.3 * invZoom).toFixed(2)}
              />
            )}

            {/* Specialized Rooftop Features by Building Type */}
            {lm.id === 'masjid' && (
              <>
                {/* Main Emerald Dome + Twin Minaret Tops + Wudu Courtyard Pool */}
                <circle
                  cx={roofCenter.mx}
                  cy={roofCenter.my}
                  r={3.2 * scale}
                  fill="#10b981"
                  stroke="#fef08a"
                  strokeWidth={(1.4 * invZoom).toFixed(2)}
                />
                {[lp(-6.4, 13.0), lp(6.4, 13.0)].map((mp, mi) => (
                  <circle
                    key={`min_${mi}`}
                    cx={mp.mx}
                    cy={mp.my}
                    r={1.3 * scale}
                    fill="#fef9c3"
                    stroke="#047857"
                    strokeWidth={(1.0 * invZoom).toFixed(2)}
                  />
                ))}
                {(() => {
                  const wudu = lp(6.5, 19.6);
                  return (
                    <circle
                      cx={wudu.mx}
                      cy={wudu.my}
                      r={1.9 * scale}
                      fill="#0284c7"
                      stroke="#bae6fd"
                      strokeWidth={(0.9 * invZoom).toFixed(2)}
                    />
                  );
                })()}
              </>
            )}

            {lm.id === 'hospital' && (
              <g transform={`translate(${roofCenter.mx.toFixed(1)}, ${roofCenter.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                <rect x="-6.5" y="-6.5" width="13" height="13" rx="2.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.2" />
                <rect x="-1.6" y="-4.5" width="3.2" height="9" fill="#ffffff" />
                <rect x="-4.5" y="-1.6" width="9" height="3.2" fill="#ffffff" />
              </g>
            )}

            {lm.id === 'petrol_pump' && (
              <>
                {/* Fuel Dispenser Islands + Cashier Office Behind */}
                {[-3.2, 0, 3.2].map((along, idx) => {
                  const island = lp(along, 13.8);
                  return (
                    <circle
                      key={`pump_${idx}`}
                      cx={island.mx}
                      cy={island.my}
                      r={1.1 * scale}
                      fill="#facc15"
                      stroke="#0f172a"
                      strokeWidth={(0.9 * invZoom).toFixed(2)}
                    />
                  );
                })}
                {(() => {
                  const cash = lp(0, 20.6);
                  return (
                    <g transform={`translate(${cash.mx.toFixed(1)}, ${cash.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                      <rect x="-14" y="-5" width="28" height="10" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="0.9" />
                      <text x="0" y="2" textAnchor="middle" fill="#e2e8f0" fontSize="5.2" fontWeight="900">
                        പമ്പ് ഓഫീസ്
                      </text>
                    </g>
                  );
                })()}
              </>
            )}

            {/* Crisp Fixed-Size Rooftop Label */}
            <g transform={`translate(${roofCenter.mx.toFixed(1)}, ${(roofCenter.my + 0.5).toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
              <text
                x="0"
                y={lm.id === 'hospital' ? '14' : '2.2'}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="6.4"
                fontWeight="900"
                stroke="#020617"
                strokeWidth="2.4"
                paintOrder="stroke"
              >
                {roofTitleMl}
              </text>
            </g>
          </g>
        );
      })}

      {/* 2. Airport Apron & Terminal Rooftop Detail */}
      {(() => {
        const term = proj(AIRPORT_WORLD_SPEC.terminalX, AIRPORT_WORLD_SPEC.terminalZ);
        const jet = proj(AIRPORT_WORLD_SPEC.aviationFuelX, AIRPORT_WORLD_SPEC.aviationFuelZ);
        return (
          <g>
            <g transform={`translate(${term.mx.toFixed(1)}, ${term.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
              <rect x="-26" y="-9" width="52" height="18" rx="3" fill="#0369a1" stroke="#e0f2fe" strokeWidth="1.2" />
              <text x="0" y="2.4" textAnchor="middle" fill="#f0f9ff" fontSize="6.4" fontWeight="900">
                ടെർമിനൽ മേൽക്കൂര · ഗേറ്റുകൾ
              </text>
            </g>
            <g transform={`translate(${jet.mx.toFixed(1)}, ${jet.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
              <circle cx="-5" cy="0" r="4" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.9" />
              <circle cx="5" cy="0" r="4" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.9" />
              <text x="0" y="10" textAnchor="middle" fill="#fde68a" fontSize="5.4" fontWeight="900">
                ഇന്ധന ഡിപ്പോ
              </text>
            </g>
          </g>
        );
      })()}

      {/* 3. Terrain-Matched Special Scenery Rooftops: Industrial Area, Thonipparambu Boats & Thazhathangadi Shops */}
      {(() => {
        const ind = proj(-226, -94);
        const thoni = proj(-268, 38);
        const thaza = proj(112, -136);
        return (
          <g>
            {/* Industrial Area Factories & Container Yard */}
            <g transform={`translate(${ind.mx.toFixed(1)}, ${ind.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
              <rect x="-22" y="-14" width="18" height="11" rx="1.5" fill="#475569" stroke="#e2e8f0" strokeWidth="1" />
              <rect x="2" y="-14" width="20" height="11" rx="1.5" fill="#334155" stroke="#cbd5e1" strokeWidth="1" />
              <rect x="-18" y="2" width="11" height="5" rx="1" fill="#0284c7" stroke="#f8fafc" strokeWidth="0.7" />
              <rect x="-4" y="2" width="11" height="5" rx="1" fill="#ea580c" stroke="#f8fafc" strokeWidth="0.7" />
              <text x="0" y="15" textAnchor="middle" fill="#e2e8f0" fontSize="6" fontWeight="900" stroke="#020617" strokeWidth="2.2" paintOrder="stroke">
                ഫാക്ടറി മേൽക്കൂരകൾ · കണ്ടെയ്‌നർ യാർഡ്
              </text>
            </g>

            {/* Thonipparambu Beached Wooden Country Boats */}
            <g transform={`translate(${thoni.mx.toFixed(1)}, ${thoni.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
              {[-14, -7, 0, 7, 14].map((bx, i) => (
                <ellipse
                  key={`boat_roof_${i}`}
                  cx={bx}
                  cy={0}
                  rx="2.2"
                  ry="6.5"
                  fill="#92400e"
                  stroke="#fde68a"
                  strokeWidth="0.8"
                />
              ))}
              <text x="0" y="14" textAnchor="middle" fill="#bae6fd" fontSize="6" fontWeight="900" stroke="#020617" strokeWidth="2.2" paintOrder="stroke">
                കരയിൽ കയറ്റിയ തോണികൾ
              </text>
            </g>

            {/* Thazhathangadi 5-Shop Foothill Market Row */}
            <g transform={`translate(${thaza.mx.toFixed(1)}, ${thaza.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
              {[-16, -8, 0, 8, 16].map((sx, i) => (
                <rect
                  key={`shop_roof_${i}`}
                  x={sx - 3.4}
                  y="-5"
                  width="6.8"
                  height="10"
                  rx="1"
                  fill={i % 2 === 0 ? '#b45309' : '#c2410c'}
                  stroke="#fef3c7"
                  strokeWidth="0.8"
                />
              ))}
              <text x="0" y="13" textAnchor="middle" fill="#a7f3d0" fontSize="6" fontWeight="900" stroke="#020617" strokeWidth="2.2" paintOrder="stroke">
                താഴത്തങ്ങാടി കടമുറികൾ
              </text>
            </g>
          </g>
        );
      })()}
    </g>
  );
};

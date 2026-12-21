import React from 'react';
import {
  KAIRALI_DISTRICTS_DIRECTORY,
  WORLD_COUNTRIES_DIRECTORY,
  type KairaliDistrictPin,
  type ContinentPolygonSpec,
  type WorldCountryMapEntry,
} from '../../../world/globe/worldGlobeData';
import {
  MAHALLU_BOUNDS,
  MAHALLU_ISLAND_COAST_RADIUS,
} from '../../../utils/mahalluLoopRoute';
import { AL_BAYAN_DISTRICT_SPEC } from '../../../world/districts/al-bayan-township/alBayanTownshipSpecs';
import { LOCAL_BODY_TERRITORY_POLYGONS } from '../semanticZoomLayers';
import type { DisplayPrefsSnapshot } from '../../../storage/prefs/displayPrefs';

export interface MacroSvgPolygonsData {
  continents: Array<{
    spec: ContinentPolygonSpec;
    points: string;
    center: { mx: number; my: number };
  }>;
  india: string;
  indiaCenter: { mx: number; my: number };
  sriLanka: string;
  kerala: string;
  keralaCenter: { mx: number; my: number };
}

export interface MapMacroLayersSvgProps {
  mapZoom: number;
  zoomLayer: number;
  invZoom: number;
  scale: number;
  proj: (wx: number, wz: number) => { mx: number; my: number };
  projLatLon: (lat: number, lon: number) => { mx: number; my: number };
  keralaHomeMx: number;
  keralaHomeMy: number;
  macroSvgPolygons: MacroSvgPolygonsData;
  prefs: DisplayPrefsSnapshot;
  selectedCountry: WorldCountryMapEntry | null;
  selectedCountryId: string | null;
  labelsRevealedByDoubleTap: boolean;
  formatCountryLabel: (country: WorldCountryMapEntry, expanded?: boolean) => string;
  onSelectCountry: (country: WorldCountryMapEntry) => void;
  onSelectKairaliDistrict: (dist: KairaliDistrictPin) => void;
  onSelectDistrictTab: () => void;
}

export const MapMacroLayersSvg: React.FC<MapMacroLayersSvgProps> = ({
  mapZoom,
  zoomLayer,
  invZoom,
  scale,
  proj,
  projLatLon,
  keralaHomeMx,
  keralaHomeMy,
  macroSvgPolygons,
  prefs,
  selectedCountry,
  selectedCountryId,
  labelsRevealedByDoubleTap,
  formatCountryLabel,
  onSelectCountry,
  onSelectKairaliDistrict,
  onSelectDistrictTab,
}) => {
  const isLayer0World = zoomLayer === 0;
  const isLayer1Country = zoomLayer === 1;
  const isLayer2State = zoomLayer === 2;
  const isLayer3District = zoomLayer === 3;
  const showMacroGeography = mapZoom < 0.72;
  const showMalabarDistrictDetail = mapZoom >= 0.12;

  return (
    <>
      <rect x="-180000" y="-70000" width="290000" height="140000" fill="#062238" />
      {mapZoom < 0.25 && (
        <g className="pointer-events-none" opacity="0.2" stroke="#38BDF8" strokeWidth={(0.8 * invZoom).toFixed(2)}>
          {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => {
            const pTop = projLatLon(85, lon);
            const pBot = projLatLon(-85, lon);
            return <line key={`glon_${lon}`} x1={pTop.mx} y1={pTop.my} x2={pBot.mx} y2={pBot.my} />;
          })}
          {[-60, -30, 0, 30, 60].map((lat) => {
            const pW = projLatLon(lat, -180);
            const pE = projLatLon(lat, 180);
            return <line key={`glat_${lat}`} x1={pW.mx} y1={pW.my} x2={pE.mx} y2={pE.my} />;
          })}
        </g>
      )}

      {showMacroGeography && (
        <g>
          {macroSvgPolygons.continents.map(({ spec, points }) => (
            <polygon
              key={`cont_2d_${spec.id}`}
              points={points}
              fill={spec.groundHex}
              fillOpacity={isLayer2State ? 0.42 : 0.88}
              stroke={spec.sandHex}
              strokeWidth={(1.6 * invZoom).toFixed(2)}
              strokeLinejoin="round"
            />
          ))}

          <polygon
            points={macroSvgPolygons.india}
            fill={isLayer1Country ? '#1e3a5f' : '#2a4d5c'}
            fillOpacity={isLayer3District ? 0.25 : 0.94}
            stroke="#38BDF8"
            strokeWidth={(1.8 * invZoom).toFixed(2)}
            strokeLinejoin="round"
          />
          <polygon
            points={macroSvgPolygons.sriLanka}
            fill="#c8b688"
            fillOpacity={isLayer2State ? 0.5 : 0.85}
            stroke="#e2c997"
            strokeWidth={(1.1 * invZoom).toFixed(2)}
            strokeLinejoin="round"
          />

          <polygon
            points={macroSvgPolygons.kerala}
            fill="#065F46"
            fillOpacity={mapZoom > 0.7 ? 0.45 : 0.92}
            stroke="#34D399"
            strokeWidth={(2.1 * invZoom).toFixed(2)}
            strokeLinejoin="round"
          />

          {isLayer0World &&
            [
              { lat: 46, lon: 94, ml: 'ഏഷ്യ', ar: 'آسْيَا' },
              { lat: 5, lon: 20, ml: 'ആഫ്രിക്ക', ar: 'إِفْرِيقْيَا' },
              { lat: 52, lon: 14, ml: 'യൂറോപ്പ്', ar: 'أُورُوبَّا' },
              { lat: 44, lon: -102, ml: 'വടക്കേ അമേരിക്ക', ar: 'أَمْرِيكَا الشَّمَالِيَّة' },
              { lat: -16, lon: -58, ml: 'തെക്കേ അമേരിക്ക', ar: 'أَمْرِيكَا الْجَنُوبِيَّة' },
              { lat: -25, lon: 134, ml: 'ഓഷ്യാനിയ', ar: 'أُوقْيَانُوسْيَا' },
              { lat: -76, lon: 15, ml: 'അന്റാർട്ടിക്ക', ar: 'أَنْتَارْكْتِيكَا' },
            ]
              .filter(
                (cl) =>
                  !selectedCountry ||
                  Math.hypot(cl.lat - selectedCountry.lat, cl.lon - selectedCountry.lon) > 26
              )
              .map((cl) => {
                const cp = projLatLon(cl.lat, cl.lon);
                return (
                  <g
                    key={`cont_lbl_${cl.ml}`}
                    transform={`translate(${cp.mx.toFixed(1)}, ${cp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    className="pointer-events-none"
                  >
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      fill="#FEF3C7"
                      fontSize="9.5"
                      fontWeight="900"
                      stroke="#020617"
                      strokeWidth="3.2"
                      paintOrder="stroke"
                    >
                      {cl.ml}
                    </text>
                    <text
                      x="0"
                      y="10.5"
                      textAnchor="middle"
                      fill="#93C5FD"
                      fontSize="6.8"
                      fontWeight="800"
                      stroke="#020617"
                      strokeWidth="2.2"
                      paintOrder="stroke"
                    >
                      {cl.ar}
                    </text>
                  </g>
                );
              })}

          {mapZoom < 0.095 &&
            WORLD_COUNTRIES_DIRECTORY.map((country) => {
              const cp = projLatLon(country.lat, country.lon);
              const isSelected = selectedCountryId === country.id;
              const showName =
                prefs.mapNavShowLabels &&
                (isSelected ||
                  (isLayer1Country && !isLayer0World) ||
                  (labelsRevealedByDoubleTap && country.isHomeCountry));
              return (
                <g
                  key={`cty_pin_${country.id}`}
                  transform={`translate(${cp.mx.toFixed(1)}, ${cp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCountry(country);
                  }}
                >
                  {isSelected && (
                    <circle
                      cx="0"
                      cy="0"
                      r="11"
                      fill="#38BDF8"
                      fillOpacity="0.28"
                      stroke="#38BDF8"
                      strokeWidth="1.8"
                    />
                  )}
                  <circle
                    cx="0"
                    cy="0"
                    r={isSelected ? '5.2' : country.isHomeCountry ? '4.8' : '3.4'}
                    fill={
                      isSelected
                        ? '#FACC15'
                        : country.isHomeCountry
                        ? '#10B981'
                        : '#38BDF8'
                    }
                    stroke="#020617"
                    strokeWidth="1.4"
                  />
                  {showName && (
                    <text
                      x="0"
                      y={isSelected ? '-13' : '-8'}
                      textAnchor="middle"
                      fill={isSelected ? '#FEF08A' : '#E0F2FE'}
                      fontSize={isSelected ? '9.5' : '7.6'}
                      fontWeight="900"
                      stroke="#020617"
                      strokeWidth="2.8"
                      paintOrder="stroke"
                    >
                      {formatCountryLabel(country, isSelected)}
                    </text>
                  )}
                </g>
              );
            })}

          {isLayer2State &&
            KAIRALI_DISTRICTS_DIRECTORY.map((dist) => {
              const dp = projLatLon(dist.lat, dist.lon);
              const labelText =
                prefs.mapScriptMode === 'local_script'
                  ? dist.localScript
                  : prefs.language === 'en'
                  ? dist.nameEn
                  : dist.nameMl;
              return (
                <g
                  key={`kairali_dist_${dist.id}`}
                  transform={`translate(${dp.mx.toFixed(1)}, ${dp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectKairaliDistrict(dist);
                  }}
                >
                  <circle
                    cx="0"
                    cy="0"
                    r={dist.isBuilt ? '8.5' : '6'}
                    fill={dist.isBuilt ? '#10B981' : '#38BDF8'}
                    fillOpacity="0.25"
                    stroke={dist.isBuilt ? '#34D399' : '#7DD3FC'}
                    strokeWidth="1.4"
                  />
                  <circle
                    cx="0"
                    cy="0"
                    r={dist.isBuilt ? '4' : '3'}
                    fill={dist.isBuilt ? '#10B981' : '#38BDF8'}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  />
                  {prefs.mapNavShowLabels && (
                    <text
                      x="0"
                      y="-11"
                      textAnchor="middle"
                      fill={dist.isBuilt ? '#A7F3D0' : '#E0F2FE'}
                      fontSize={dist.isBuilt ? '8.5' : '7.6'}
                      fontWeight="900"
                      stroke="#020617"
                      strokeWidth="2.6"
                      paintOrder="stroke"
                    >
                      {labelText}
                    </text>
                  )}
                </g>
              );
            })}

          {!showMalabarDistrictDetail && (
            <g
              transform={`translate(${keralaHomeMx.toFixed(1)}, ${keralaHomeMy.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectDistrictTab();
              }}
            >
              <circle cx="0" cy="0" r="10" fill="#10B981" fillOpacity="0.28" stroke="#34D399" strokeWidth="1.6" />
              <circle cx="0" cy="0" r="4.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.4" />
              {isLayer1Country && prefs.mapNavShowLabels && (
                <text
                  x="0"
                  y="17"
                  textAnchor="middle"
                  fill="#6EE7B7"
                  fontSize="8.2"
                  fontWeight="900"
                  stroke="#020617"
                  strokeWidth="2.6"
                  paintOrder="stroke"
                >
                  കൈരളി · മലബാർ ജില്ല
                </text>
              )}
            </g>
          )}
        </g>
      )}

      {showMalabarDistrictDetail && (() => {
        const cPt = proj(MAHALLU_BOUNDS.centerX, MAHALLU_BOUNDS.centerZ);
        const rPx = MAHALLU_ISLAND_COAST_RADIUS * scale;
        const coastPts: string[] = [];
        const outerBeachPts: string[] = [];
        const steps = 40;
        for (let i = 0; i < steps; i++) {
          const ang = (i / steps) * Math.PI * 2;
          const eastBulge = Math.cos(ang - 0.16) > 0.45 ? 1.18 : 1.0;
          const organic =
            1 +
            0.065 * Math.sin(ang * 3 + 0.4) +
            0.042 * Math.cos(ang * 5 - 0.8) +
            0.024 * Math.sin(ang * 7 + 1.1);
          const rLand = rPx * organic * eastBulge;
          const rBeach = rLand + 3.2;
          coastPts.push(
            `${(cPt.mx + Math.cos(ang) * rLand).toFixed(1)},${(cPt.my + Math.sin(ang) * rLand).toFixed(1)}`
          );
          outerBeachPts.push(
            `${(cPt.mx + Math.cos(ang) * rBeach).toFixed(1)},${(cPt.my + Math.sin(ang) * rBeach).toFixed(1)}`
          );
        }
        const alBayanPt = proj(AL_BAYAN_DISTRICT_SPEC.centerX, AL_BAYAN_DISTRICT_SPEC.centerZ);
        return (
          <g opacity={isLayer2State ? 0.82 : 1}>
            <polygon points={outerBeachPts.join(' ')} fill="#D6C296" opacity="0.58" strokeLinejoin="round" />
            <polygon
              points={coastPts.join(' ')}
              fill="#14332B"
              stroke="#34D399"
              strokeOpacity="0.55"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {isLayer3District && (
              <g className="pointer-events-none">
                <g transform={`translate(${alBayanPt.mx.toFixed(1)}, ${(alBayanPt.my - 28).toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                  <rect x="-46" y="-8" width="92" height="16" rx="6" fill="#064E3B" stroke="#34D399" strokeWidth="1" opacity="0.92" />
                  <text x="0" y="3" textAnchor="middle" fill="#A7F3D0" fontSize="7.5" fontWeight="900">
                    അൽ ബയാൻ ടൗൺഷിപ്പ്
                  </text>
                </g>
              </g>
            )}
          </g>
        );
      })()}

      {zoomLayer >= 4 && zoomLayer <= 6 && (
        <g className="pointer-events-none" opacity={zoomLayer === 3 ? 0.95 : 0.48}>
          {LOCAL_BODY_TERRITORY_POLYGONS.map((zone) => {
            const pts = zone.points
              .map((p) => {
                const pp = proj(p.x, p.z);
                return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={`zone_poly_${zone.id}`}
                points={pts}
                fill={zone.fill}
                stroke={zone.stroke}
                strokeWidth={(1.6 * invZoom).toFixed(2)}
                strokeDasharray={`${(6 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
              />
            );
          })}
        </g>
      )}
    </>
  );
};

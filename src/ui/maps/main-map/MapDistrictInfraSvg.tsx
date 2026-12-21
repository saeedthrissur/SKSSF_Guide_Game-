import React from 'react';
import { WATERWAY_SPECS } from '../../../world/infrastructure/waterways';
import {
  MALABAR_LOCAL_BODIES,
  MALABAR_WARDS,
  resolveAdministrativeZoneAt,
} from '../../../world/regions/borderSignLogic';
import {
  MALABAR_BUS_STOPS,
  MALABAR_DISTINCT_AREAS,
  MALABAR_DISTRICT_SPEC,
  MALABAR_HONORIFIC_ROADS,
  type GpsModePlanSummary,
  type GpsTravelMode,
} from '../../../world/regions/malabarPlacesRegistry';
import {
  AIRPORT_WORLD_SPEC,
  ANNOUNCEMENT_BAYS,
  CITY_CONNECTOR_ROADS,
  CROSS_WEST_ZONES,
  EDGE_IDS,
  MAHALLU_LANDMARKS,
  RAILWAY_LOOP_SAMPLES,
  RAILWAY_WORLD_SPEC,
  ROAD_NODES,
  ROUNDABOUT_ISLAND_RADIUS,
  ROUNDABOUT_OUTER_RADIUS,
  TRAFFIC_SIGNALS,
  getCrossWestElevation,
  getTrafficLightState,
  sampleEdgeAtT,
  sampleRailwayLoop,
  type MahalluEdgeId,
  type NavigationGuidance,
} from '../../../utils/mahalluLoopRoute';
import {
  ELEVATED_TRANSIT_STATIONS,
  METRO_LOOP_SAMPLES,
  MONORAIL_LOOP_SAMPLES,
} from '../../../world/infrastructure/metro/metroSpecs';
import {
  AL_BAYAN_COMPOUNDS,
  AL_BAYAN_DISTRICT_SPEC,
} from '../../../world/districts/al-bayan-township/alBayanTownshipSpecs';
import {
  IRC_HIGHWAY_BUS_STOPS,
  IRC_HIGHWAY_SAMPLES,
} from '../../../world/highway/ircHighwaySpecs';
import { TRANSPORT_STAND_SPECS } from '../../../world/stands/transportStandsSpecs';
import { CompoundRooftopLayerSvg } from '../CompoundRooftopLayerSvg';
import {
  GtaPinkTargetSquareSvg,
  LandmarkMapIconSvg,
  NavRouteChevrons,
  NavTurnMarkersSvg,
} from '../MapIconsSvg';
import type { VisitedPlaceTimelineEntry } from '../../../storage/visitedPlacesTimelineStore';
import type { DisplayPrefsSnapshot } from '../../../storage/prefs/displayPrefs';
import type { WorldCountryMapEntry } from '../../../world/globe/worldGlobeData';
import type { MacroSvgPolygonsData } from './MapMacroLayersSvg';
import type { CustomMapDestinationSelection, PinnedTargetState } from './mainMapTypes';

export interface MapDistrictInfraSvgProps {
  mapZoom: number;
  zoomLayer: number;
  invZoom: number;
  scale: number;
  proj: (wx: number, wz: number) => { mx: number; my: number };
  edgePolylines: Record<MahalluEdgeId, Array<{ x: number; z: number; segIdx: number }>>;
  coveredBits: boolean[];
  drivenWithoutMicBits: boolean[];
  rivalSegmentColors: Record<number, string>;
  rivalPositions: Array<{ id: string; x: number; z: number; colorHex: string; label: string }>;
  showRoadCoverage: boolean;
  completedBays: string[];
  nextTargetPoint: { x: number; z: number } | null;
  visitedTimeline: VisitedPlaceTimelineEntry[];
  timelineOpen: boolean;
  showTimelinePath: boolean;
  azanActive: boolean;
  masjidGateOpen: boolean;
  madrasaGateOpen: boolean;
  navigationOn: boolean;
  navGuidance: NavigationGuidance;
  trafficClockSec: number;
  prefs: DisplayPrefsSnapshot;
  selectedCountry: WorldCountryMapEntry | null;
  macroSvgPolygons: MacroSvgPolygonsData;
  pinnedTarget: PinnedTargetState | null;
  gpsMode: GpsTravelMode;
  gpsPlan: GpsModePlanSummary | null;
  jeepPt: { mx: number; my: number };
  jeepArrowDeg: number;
  onPinTarget: (target: PinnedTargetState) => void;
  onSelectCustomDestination?: (dest: CustomMapDestinationSelection | null) => void;
}

export const MapDistrictInfraSvg: React.FC<MapDistrictInfraSvgProps> = ({
  mapZoom,
  zoomLayer,
  invZoom,
  scale,
  proj,
  edgePolylines,
  coveredBits,
  drivenWithoutMicBits,
  rivalSegmentColors,
  rivalPositions,
  showRoadCoverage,
  completedBays,
  nextTargetPoint,
  visitedTimeline,
  timelineOpen,
  showTimelinePath,
  azanActive,
  masjidGateOpen,
  madrasaGateOpen,
  navigationOn,
  navGuidance,
  trafficClockSec,
  prefs,
  selectedCountry,
  macroSvgPolygons,
  pinnedTarget,
  gpsMode,
  gpsPlan,
  jeepPt,
  jeepArrowDeg,
  onPinTarget,
  onSelectCustomDestination,
}) => {
  const isLayer1Country = zoomLayer === 1;
  const isLayer2State = zoomLayer === 2;
  const isLayer3District = zoomLayer === 3;
  const showMalabarDistrictDetail = mapZoom >= 0.055;
  const showLocalBodiesLayer = zoomLayer >= 4 && zoomLayer <= 5;
  const showWardsAndLocalitiesLayer = zoomLayer >= 5 && zoomLayer <= 6;
  const showLandmarkLabels = zoomLayer >= 5 && zoomLayer <= 6 && prefs.mapNavShowLabels;
  const showBusStopsAndStreetsLayer = zoomLayer >= 6;
  const showRooftopCompoundLayer = zoomLayer >= 7;

  return (
    <>
      {zoomLayer >= 3 && (
        <g clipPath="url(#clip_malabar_island)">
          {[
            WATERWAY_SPECS.villageRiverPath,
            WATERWAY_SPECS.cityCanalWest,
            WATERWAY_SPECS.cityCanalEast,
          ].map((wPath, wi) => {
            const ptsStr = wPath
              .map((p) => {
                const pp = proj(p.x, p.z);
                return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polyline
                key={`fullmap_water_${wi}`}
                points={ptsStr}
                fill="none"
                stroke="#0284C7"
                strokeWidth={wi === 0 ? '6.5' : '5.5'}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.92"
              />
            );
          })}
        </g>
      )}

      {zoomLayer >= 3 && (() => {
        const b = AL_BAYAN_DISTRICT_SPEC.bounds;
        const topL = proj(b.minX, b.minZ);
        const botR = proj(b.maxX, b.maxZ);
        const rectX = Math.min(topL.mx, botR.mx);
        const rectY = Math.min(topL.my, botR.my);
        const rectW = Math.abs(botR.mx - topL.mx);
        const rectH = Math.abs(botR.my - topL.my);
        return (
          <rect
            x={rectX}
            y={rectY}
            width={rectW}
            height={rectH}
            rx="12"
            fill="#065f46"
            fillOpacity="0.30"
            stroke="#34d399"
            strokeOpacity="0.55"
            strokeWidth="1.4"
            strokeDasharray="6 4"
            className="pointer-events-none"
          />
        );
      })()}

      {zoomLayer >= 3 &&
        (() => {
          const railPoly = RAILWAY_LOOP_SAMPLES.filter((_, idx) => idx % 2 === 0)
            .map((s) => {
              const pp = proj(s.x, s.z);
              return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
            })
            .join(' ');
          const tunnelSample = sampleRailwayLoop(RAILWAY_WORLD_SPEC.tunnels[0].trackU);
          const tunnelPt = proj(tunnelSample.x, tunnelSample.z);
          return (
            <g>
              <polygon points={railPoly} fill="none" stroke="#0F172A" strokeWidth="5.4" />
              <polygon points={railPoly} fill="none" stroke="#94A3B8" strokeWidth="2.8" />
              <polygon
                points={railPoly}
                fill="none"
                stroke="#F8FAFC"
                strokeWidth="1.3"
                strokeDasharray="3.5 3.5"
              />
              {showBusStopsAndStreetsLayer && !showRooftopCompoundLayer && (
                <g
                  transform={`translate(${tunnelPt.mx.toFixed(1)}, ${tunnelPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                >
                  <rect
                    x="-24"
                    y="-8"
                    width="48"
                    height="14"
                    rx="5"
                    fill="#1E293B"
                    stroke="#A78BFA"
                    strokeWidth="1"
                  />
                  <text x="0" y="2.2" textAnchor="middle" fill="#DDD6FE" fontSize="7.2" fontWeight="900">
                    തുരങ്കം
                  </text>
                </g>
              )}
            </g>
          );
        })()}

      {zoomLayer >= 3 &&
        (() => {
          const metroPoly = METRO_LOOP_SAMPLES.filter((_, idx) => idx % 3 === 0)
            .map((s) => {
              const pp = proj(s.x, s.z);
              return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
            })
            .join(' ');
          const monoPoly = MONORAIL_LOOP_SAMPLES.filter((_, idx) => idx % 3 === 0)
            .map((s) => {
              const pp = proj(s.x, s.z);
              return `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`;
            })
            .join(' ');
          return (
            <g>
              <polygon
                points={metroPoly}
                fill="none"
                stroke="#14B8A6"
                strokeWidth="3.2"
                strokeDasharray="6 2.5"
                opacity="0.9"
              />
              <polygon
                points={monoPoly}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.6"
                strokeDasharray="4 2"
                opacity="0.9"
              />
              {ELEVATED_TRANSIT_STATIONS.map((st) => {
                const pt = proj(st.x, st.z);
                const isMetro = st.lineId === 'metro';
                return (
                  <g key={st.id} transform={`translate(${pt.mx.toFixed(1)}, ${pt.my.toFixed(1)})`}>
                    <circle
                      r="4.2"
                      fill={isMetro ? '#0D9488' : '#D97706'}
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                    />
                    {showBusStopsAndStreetsLayer && !showRooftopCompoundLayer && (
                      <g transform={`scale(${invZoom.toFixed(3)})`}>
                        <rect
                          x="-28"
                          y="-16"
                          width="56"
                          height="11"
                          rx="3.5"
                          fill={isMetro ? '#042F2E' : '#451A03'}
                          stroke={isMetro ? '#2DD4BF' : '#FBBF24'}
                          strokeWidth="0.8"
                        />
                        <text
                          x="0"
                          y="-8.5"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="5.8"
                          fontWeight="800"
                        >
                          {st.shortMl}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })()}

      {zoomLayer >= 3 &&
        (() => {
          const rwyLeft = proj(
            AIRPORT_WORLD_SPEC.centerX - AIRPORT_WORLD_SPEC.runwayLength * 0.5,
            AIRPORT_WORLD_SPEC.runwayZ
          );
          const rwyRight = proj(
            AIRPORT_WORLD_SPEC.centerX + AIRPORT_WORLD_SPEC.runwayLength * 0.5,
            AIRPORT_WORLD_SPEC.runwayZ
          );
          const termPt = proj(AIRPORT_WORLD_SPEC.terminalX, AIRPORT_WORLD_SPEC.terminalZ);
          const heliPt = proj(AIRPORT_WORLD_SPEC.helipadX, AIRPORT_WORLD_SPEC.helipadZ);
          const avFuelPt = proj(AIRPORT_WORLD_SPEC.aviationFuelX, AIRPORT_WORLD_SPEC.aviationFuelZ);
          const accStart = proj(AIRPORT_WORLD_SPEC.accessRoadX, AIRPORT_WORLD_SPEC.accessRoadStartZ);
          const accEnd = proj(AIRPORT_WORLD_SPEC.accessRoadX, AIRPORT_WORLD_SPEC.accessRoadEndZ);
          const cargoPt = proj(AIRPORT_WORLD_SPEC.cargoTerminalX, AIRPORT_WORLD_SPEC.cargoTerminalZ);
          return (
            <g>
              {CITY_CONNECTOR_ROADS.map((road) => {
                const ptsStr = road.points
                  .map((pt) => {
                    const p = proj(pt.x, pt.z);
                    return `${p.mx.toFixed(1)},${p.my.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <g key={`map_conn_${road.id}`}>
                    <polyline
                      points={ptsStr}
                      fill="none"
                      stroke="#334155"
                      strokeWidth="6.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polyline
                      points={ptsStr}
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polyline
                      points={ptsStr}
                      fill="none"
                      stroke="#F8FAFC"
                      strokeWidth="0.9"
                      strokeDasharray="3.5 3.5"
                      opacity="0.7"
                    />
                  </g>
                );
              })}
              {/* Clean Junction Node Caps so connector intersections never look sliced or jagged */}
              {[
                { x: 458, z: 80 },
                { x: 458, z: -170 },
                { x: 458, z: 170 },
                { x: 340, z: -280 },
                { x: 355.5, z: -10 },
                { x: 249.7, z: -10 },
                { x: 229.6, z: 80 },
                { x: -56, z: 276 },
                { x: -56, z: 325.5 },
                { x: -158, z: 242 },
                { x: 174, z: 218 },
                { x: -24.6, z: -316 },
                { x: 16, z: -316 },
                { x: -124, z: -316 },
                { x: 84, z: -316 },
              ].map((jn, idx) => {
                const jp = proj(jn.x, jn.z);
                return (
                  <g key={`conn_junc_${idx}`} className="pointer-events-none">
                    <circle cx={jp.mx} cy={jp.my} r="4.6" fill="#334155" stroke="#E2E8F0" strokeWidth="0.8" />
                    <circle cx={jp.mx} cy={jp.my} r="2.1" fill="#64748B" />
                  </g>
                );
              })}
              <line
                x1={accStart.mx}
                y1={accStart.my}
                x2={accEnd.mx}
                y2={accEnd.my}
                stroke="#475569"
                strokeWidth="5.4"
              />
              <rect
                x={cargoPt.mx - 9}
                y={cargoPt.my - 4}
                width="18"
                height="8"
                rx="1.5"
                fill="#F59E0B"
                stroke="#0F172A"
                strokeWidth="0.9"
              />
              <line
                x1={rwyLeft.mx}
                y1={rwyLeft.my}
                x2={rwyRight.mx}
                y2={rwyRight.my}
                stroke="#0F172A"
                strokeWidth="11"
                strokeLinecap="butt"
              />
              <line
                x1={rwyLeft.mx}
                y1={rwyLeft.my}
                x2={rwyRight.mx}
                y2={rwyRight.my}
                stroke="#E2E8F0"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <rect
                x={termPt.mx - 15}
                y={termPt.my - 4.5}
                width="30"
                height="9"
                rx="2"
                fill="#38BDF8"
                stroke="#0F172A"
                strokeWidth="1"
              />
              {zoomLayer >= 3 && !showRooftopCompoundLayer && (
                <g
                  transform={`translate(${termPt.mx.toFixed(1)}, ${(termPt.my - 8).toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                >
                  <text
                    x="0"
                    y="0"
                    textAnchor="middle"
                    fill="#E0F2FE"
                    fontSize="8.8"
                    fontWeight="900"
                    stroke="#0F172A"
                    strokeWidth="2.8"
                    paintOrder="stroke"
                  >
                    മലബാർ എയർപോർട്ട്
                  </text>
                </g>
              )}
              {zoomLayer >= 4 && (
                <g
                  transform={`translate(${heliPt.mx.toFixed(1)}, ${heliPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                >
                  <circle cx="0" cy="0" r="6.5" fill="#0F172A" stroke="#FBBF24" strokeWidth="1.4" />
                  <text x="0" y="2.6" textAnchor="middle" fill="#FDE047" fontSize="7.5" fontWeight="900">
                    H
                  </text>
                </g>
              )}
              {showBusStopsAndStreetsLayer && !showRooftopCompoundLayer && (
                <g
                  transform={`translate(${avFuelPt.mx.toFixed(1)}, ${avFuelPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                >
                  <circle cx="0" cy="0" r="5" fill="#059669" stroke="#FEF08A" strokeWidth="1.1" />
                  <text x="0" y="12" textAnchor="middle" fill="#A7F3D0" fontSize="7" fontWeight="900">
                    വിമാന ഇന്ധനം
                  </text>
                </g>
              )}
            </g>
          );
        })()}

      {showMalabarDistrictDetail && (
        <g opacity={isLayer2State ? 0.36 : 1}>
          {(['underpass', 'ground', 'overpass'] as const).map((layer) => (
            <g key={`map_layer_${layer}`}>
              {layer === 'overpass' ? (
                (() => {
                  const ovA = proj(CROSS_WEST_ZONES.overpassEastRampStartX, 0);
                  const ovB = proj(CROSS_WEST_ZONES.overpassWestRampEndX, 0);
                  return (
                    <>
                      <line
                        x1={ovA.mx}
                        y1={ovA.my}
                        x2={ovB.mx}
                        y2={ovB.my}
                        stroke="#020617"
                        strokeWidth="21"
                        strokeLinecap="butt"
                      />
                      <line
                        x1={ovA.mx}
                        y1={ovA.my}
                        x2={ovB.mx}
                        y2={ovB.my}
                        stroke="#E2E8F0"
                        strokeWidth="16"
                        strokeLinecap="butt"
                      />
                    </>
                  );
                })()
              ) : (
                EDGE_IDS.map((eid) => {
                  if (layer !== 'ground' && eid !== 'cross_west') return null;
                  const pts = edgePolylines[eid];
                  return pts.slice(0, pts.length - 1).map((p0, i) => {
                    const p1 = pts[i + 1];
                    if (eid === 'cross_west') {
                      const elev = getCrossWestElevation((p0.x + p1.x) * 0.5).y;
                      const segLayer = elev < -0.25 ? 'underpass' : elev > 0.25 ? 'overpass' : 'ground';
                      if (segLayer !== layer) return null;
                    }
                    const a = proj(p0.x, p0.z);
                    const b = proj(p1.x, p1.z);
                    return (
                      <line
                        key={`casing_${layer}_${eid}_${i}`}
                        x1={a.mx}
                        y1={a.my}
                        x2={b.mx}
                        y2={b.my}
                        stroke="#0F172A"
                        strokeWidth={layer === 'underpass' ? '16' : '18'}
                        strokeLinecap="round"
                      />
                    );
                  });
                })
              )}

              {EDGE_IDS.map((eid) => {
                if (layer !== 'ground' && eid !== 'cross_west') return null;
                const pts = edgePolylines[eid];
                return pts.slice(0, pts.length - 1).map((p0, i) => {
                  const p1 = pts[i + 1];
                  const midX = (p0.x + p1.x) * 0.5;
                  if (eid === 'cross_west') {
                    const elev = getCrossWestElevation(midX).y;
                    const segLayer = elev < -0.25 ? 'underpass' : elev > 0.25 ? 'overpass' : 'ground';
                    if (segLayer !== layer) return null;
                  }
                  const a = proj(p0.x, p0.z);
                  const b = proj(p1.x, p1.z);
                  const announced = showRoadCoverage && coveredBits[p0.segIdx];
                  const rivalCol = showRoadCoverage ? rivalSegmentColors[p0.segIdx] : undefined;
                  const missedMic =
                    showRoadCoverage && !announced && !rivalCol && drivenWithoutMicBits[p0.segIdx];
                  const roadStroke = announced
                    ? '#10B981'
                    : rivalCol
                    ? rivalCol
                    : missedMic
                    ? '#F59E0B'
                    : '#475569';
                  const underBridgeCore =
                    layer === 'underpass' && Math.abs(midX - CROSS_WEST_ZONES.lensLeftX) < 22;
                  return (
                    <g key={`seg_${layer}_${eid}_${i}`}>
                      <line
                        x1={a.mx}
                        y1={a.my}
                        x2={b.mx}
                        y2={b.my}
                        stroke={roadStroke}
                        strokeWidth={layer === 'underpass' ? '11' : '13'}
                        strokeDasharray={underBridgeCore ? '4 4' : undefined}
                        strokeLinecap={layer === 'overpass' ? 'butt' : 'round'}
                        opacity={layer === 'underpass' ? 0.85 : 1}
                      />
                      {missedMic && (
                        <line
                          x1={a.mx}
                          y1={a.my}
                          x2={b.mx}
                          y2={b.my}
                          stroke="#FEF08A"
                          strokeWidth="2.4"
                          strokeDasharray="4 4"
                          strokeLinecap="round"
                        />
                      )}
                      {!announced && !rivalCol && !missedMic && zoomLayer >= 2 && (
                        <line
                          x1={a.mx}
                          y1={a.my}
                          x2={b.mx}
                          y2={b.my}
                          stroke={layer === 'underpass' ? '#60A5FA' : '#94A3B8'}
                          strokeWidth="1.8"
                          strokeDasharray="3 5"
                          strokeLinecap="round"
                        />
                      )}
                    </g>
                  );
                });
              })}
            </g>
          ))}
        </g>
      )}

      {showMalabarDistrictDetail && (() => {
        const hwPts = IRC_HIGHWAY_SAMPLES.filter((_, idx) => idx % 3 === 0)
          .map((s) => {
            const p = proj(s.x, s.z);
            return `${p.mx.toFixed(1)},${p.my.toFixed(1)}`;
          })
          .join(' ');
        return (
          <g opacity={isLayer2State ? 0.3 : 0.92} className="pointer-events-none">
            <polygon
              points={hwPts}
              fill="none"
              stroke="#0F172A"
              strokeWidth="12.5"
              strokeLinejoin="round"
            />
            <polygon
              points={hwPts}
              fill="none"
              stroke="#334155"
              strokeWidth="9.5"
              strokeLinejoin="round"
            />
            <polygon
              points={hwPts}
              fill="none"
              stroke="#F59E0B"
              strokeWidth="1.2"
              strokeDasharray="5 4"
              strokeLinejoin="round"
            />
          </g>
        );
      })()}

      {zoomLayer >= 2 &&
        (['RB_N', 'RB_S'] as const).map((nid) => {
          const rb = ROAD_NODES[nid];
          const pt = proj(rb.x, rb.z);
          return (
            <g key={nid}>
              <circle
                cx={pt.mx}
                cy={pt.my}
                r={ROUNDABOUT_OUTER_RADIUS * scale}
                fill="#334155"
                stroke="#E2E8F0"
                strokeWidth="2"
              />
              <circle
                cx={pt.mx}
                cy={pt.my}
                r={ROUNDABOUT_ISLAND_RADIUS * scale}
                fill="#047857"
                stroke="#FBBF24"
                strokeWidth="1.8"
              />
            </g>
          );
        })}

      {showRooftopCompoundLayer && (
        <CompoundRooftopLayerSvg
          proj={proj}
          scale={scale}
          invZoom={invZoom}
          masjidGateOpen={masjidGateOpen}
          madrasaGateOpen={madrasaGateOpen}
        />
      )}

      {timelineOpen && showTimelinePath && visitedTimeline.length >= 2 && (() => {
        const ordered = [...visitedTimeline].reverse();
        const ptsStr = ordered
          .map((e) => {
            const p = proj(e.x, e.z);
            return `${p.mx.toFixed(1)},${p.my.toFixed(1)}`;
          })
          .join(' ');
        return (
          <g className="pointer-events-none">
            <polyline
              points={ptsStr}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={(3.4 * invZoom).toFixed(2)}
              strokeDasharray={`${(5 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.92"
            />
            {ordered.map((entry, idx) => {
              const p = proj(entry.x, entry.z);
              return (
                <g
                  key={`tl_dot_${entry.id}`}
                  transform={`translate(${p.mx.toFixed(1)}, ${p.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                >
                  <circle
                    cx="0"
                    cy="0"
                    r="6.2"
                    fill={idx === ordered.length - 1 ? '#10B981' : '#F59E0B'}
                    stroke="#0F172A"
                    strokeWidth="1.5"
                  />
                  <text x="0" y="2.4" textAnchor="middle" fill="#0F172A" fontSize="6.5" fontWeight="900">
                    {idx + 1}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })()}

      {navigationOn && zoomLayer >= 3 && navGuidance.pathPoints.length > 1 && (() => {
        const rawNav = navGuidance.pathPoints.map((pt) => proj(pt.x, pt.z));
        const laneShift = 2.6;
        const projectedNav = rawNav.map((pt, idx) => {
          const prev = idx > 0 ? rawNav[idx - 1] : pt;
          const next = idx < rawNav.length - 1 ? rawNav[idx + 1] : pt;
          let dx = next.mx - prev.mx;
          let dy = next.my - prev.my;
          let len = Math.hypot(dx, dy);
          if (len < 0.01 && idx < rawNav.length - 1) {
            dx = rawNav[idx + 1].mx - pt.mx;
            dy = rawNav[idx + 1].my - pt.my;
            len = Math.hypot(dx, dy);
          }
          if (len < 0.01 && idx > 0) {
            dx = pt.mx - rawNav[idx - 1].mx;
            dy = pt.my - rawNav[idx - 1].my;
            len = Math.hypot(dx, dy);
          }
          if (len < 0.01) return pt;
          return {
            mx: pt.mx + (dy / len) * laneShift,
            my: pt.my - (dx / len) * laneShift,
          };
        });
        const polyStr = projectedNav.map((pp) => `${pp.mx.toFixed(1)},${pp.my.toFixed(1)}`).join(' ');
        const projectedTurns = (navGuidance.turnMarkers ?? []).map((tm) => {
          const p = proj(tm.x, tm.z);
          return { mx: p.mx, my: p.my, angleDeg: tm.angleDeg, kind: tm.kind };
        });
        return (
          <>
            <polyline
              points={polyStr}
              fill="none"
              stroke="#2563EB"
              strokeWidth={(Math.min(5.2, 5.2 * invZoom * 1.4)).toFixed(2)}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.88"
            />
            <polyline
              points={polyStr}
              fill="none"
              stroke="#60A5FA"
              strokeWidth={(Math.min(2.6, 2.6 * invZoom * 1.4)).toFixed(2)}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <NavRouteChevrons points={projectedNav} spacingPx={26 * invZoom} sizePx={4.4 * invZoom} />
            <NavTurnMarkersSvg markers={projectedTurns} scale={1.15 * invZoom} />
          </>
        );
      })()}

      {zoomLayer >= 5 &&
        TRAFFIC_SIGNALS.map((sig) => {
          const s = sampleEdgeAtT(sig.edgeId, sig.t);
          const pt = proj(s.x, s.z);
          const st = getTrafficLightState(trafficClockSec, sig.cycleOffsetSec);
          const fill =
            st.color === 'red' ? '#EF4444' : st.color === 'yellow' ? '#FACC15' : '#22C55E';
          return (
            <g
              key={sig.id}
              transform={`translate(${pt.mx.toFixed(1)}, ${pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
            >
              <circle cx="0" cy="0" r="4" fill={fill} stroke="#0F172A" strokeWidth="1.3" />
            </g>
          );
        })}

      {isLayer1Country && (!selectedCountry || selectedCountry.id === 'dakshina_bharata') && prefs.mapNavShowLabels && (
        <g
          transform={`translate(${macroSvgPolygons.indiaCenter.mx.toFixed(1)}, ${macroSvgPolygons.indiaCenter.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
          className="pointer-events-none"
        >
          <text
            x="0"
            y="-4"
            textAnchor="middle"
            fill="#F8FAFC"
            fontSize="14.5"
            fontWeight="900"
            stroke="#020617"
            strokeWidth="4.2"
            paintOrder="stroke"
          >
            ദക്ഷിണ ഭാരതം · നോർത്ത് ഭാരതം · دَكْشِنَا بَارَتَا
          </text>
          <text
            x="0"
            y="12"
            textAnchor="middle"
            fill="#93C5FD"
            fontSize="8.8"
            fontWeight="800"
            stroke="#020617"
            strokeWidth="2.6"
            paintOrder="stroke"
          >
            South &amp; North Bharata · സൂം ചെയ്ത് കൈരളി കാണൂ
          </text>
        </g>
      )}

      {isLayer2State && prefs.mapNavShowLabels && (
        <g
          transform={`translate(${macroSvgPolygons.keralaCenter.mx.toFixed(1)}, ${(macroSvgPolygons.keralaCenter.my + 2600).toFixed(1)}) scale(${invZoom.toFixed(3)})`}
          className="pointer-events-none"
        >
          <text
            x="0"
            y="-4"
            textAnchor="middle"
            fill="#E0F2FE"
            fontSize="15.5"
            fontWeight="900"
            stroke="#020617"
            strokeWidth="4.2"
            paintOrder="stroke"
          >
            കൈരളി സംസ്ഥാനം
          </text>
          <text
            x="0"
            y="13"
            textAnchor="middle"
            fill="#6EE7B7"
            fontSize="8.8"
            fontWeight="800"
            stroke="#020617"
            strokeWidth="2.8"
            paintOrder="stroke"
          >
            മലബാർ · വയൽനാട് · തീരദേശം · ഹരിതഗിരി
          </text>
        </g>
      )}

      {isLayer3District && prefs.mapNavShowLabels &&
        (() => {
          const dPt = proj(-15, -365);
          return (
            <g
              transform={`translate(${dPt.mx.toFixed(1)}, ${dPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
              className="pointer-events-none"
            >
              <rect
                x="-82"
                y="-15"
                width="164"
                height="32"
                rx="8"
                fill="#022C22"
                fillOpacity="0.88"
                stroke="#34D399"
                strokeWidth="1.2"
              />
              <text
                x="0"
                y="-1"
                textAnchor="middle"
                fill="#F8FAFC"
                fontSize="13.5"
                fontWeight="900"
              >
                {MALABAR_DISTRICT_SPEC.nameMl}
              </text>
              <text
                x="0"
                y="11"
                textAnchor="middle"
                fill="#6EE7B7"
                fontSize="7.4"
                fontWeight="800"
              >
                പ്രധാന ഹൈവേകൾ · റെയിൽവേ · മെട്രോ
              </text>
            </g>
          );
        })()}

      {zoomLayer >= 3 && (() => {
        const cPt = proj(AL_BAYAN_DISTRICT_SPEC.centerX, AL_BAYAN_DISTRICT_SPEC.bounds.maxZ + 22);
        return (
          <g>
            {zoomLayer <= 5 && (
              <g
                transform={`translate(${cPt.mx.toFixed(1)}, ${cPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                className="pointer-events-none"
              >
                <rect
                  x="-54"
                  y="-12"
                  width="108"
                  height="24"
                  rx="6"
                  fill="#022C22"
                  fillOpacity="0.9"
                  stroke="#34D399"
                  strokeWidth="1.0"
                />
                <text
                  x="0"
                  y="-1.5"
                  textAnchor="middle"
                  fill="#A7F3D0"
                  fontSize="8.8"
                  fontWeight="900"
                >
                  {AL_BAYAN_DISTRICT_SPEC.shortNameMl}
                </text>
                <text
                  x="0"
                  y="8"
                  textAnchor="middle"
                  fill="#FDE68A"
                  fontSize="6.8"
                  fontWeight="800"
                >
                  13 മേഖലകൾ
                </text>
              </g>
            )}
            {showWardsAndLocalitiesLayer &&
              AL_BAYAN_COMPOUNDS.map((comp) => {
                const cp = proj(comp.x, comp.z);
                return (
                  <g
                    key={`albayan_map_${comp.id}`}
                    transform={`translate(${cp.mx.toFixed(1)}, ${cp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCustomDestination?.({
                        x: comp.roadSide === -1 ? comp.x + 24 : comp.x - 24,
                        z: comp.z,
                        labelMl: comp.nameMl,
                        mode: 'driving',
                        startAutoRide: false,
                        action: 'pin',
                      });
                    }}
                  >
                    <circle
                      cx="0"
                      cy="0"
                      r="4.2"
                      fill={`#${comp.accentHex.toString(16).padStart(6, '0')}`}
                      stroke="#F8FAFC"
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="-7"
                      textAnchor="middle"
                      fill="#ECFDF5"
                      fontSize="6.8"
                      fontWeight="800"
                      stroke="#020617"
                      strokeWidth="2.4"
                      paintOrder="stroke"
                    >
                      {comp.nameMl.slice(0, 22)}
                    </text>
                  </g>
                );
              })}
          </g>
        );
      })()}

      {showLocalBodiesLayer && (
        <g className="pointer-events-none" opacity={zoomLayer === 3 ? 0.98 : 0.42}>
          {MALABAR_LOCAL_BODIES.map((lb) => {
            const lp = proj(lb.centerX, lb.centerZ);
            return (
              <g
                key={`lb_lbl_${lb.id}`}
                transform={`translate(${lp.mx.toFixed(1)}, ${lp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
              >
                <rect
                  x="-58"
                  y="-12"
                  width="116"
                  height="21"
                  rx="7"
                  fill="#020617"
                  fillOpacity="0.72"
                  stroke={lb.color}
                  strokeWidth="1.2"
                />
                <text x="0" y="2" textAnchor="middle" fill="#F8FAFC" fontSize="9.2" fontWeight="900">
                  {lb.fullNameMl}
                </text>
              </g>
            );
          })}
          {zoomLayer === 3 &&
            (() => {
              const ovPt = proj(CROSS_WEST_ZONES.lensRightX, -18);
              const unPt = proj(CROSS_WEST_ZONES.lensLeftX - 42, 18);
              return (
                <>
                  <g transform={`translate(${ovPt.mx.toFixed(1)}, ${ovPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                    <text x="0" y="0" textAnchor="middle" fill="#6EE7B7" fontSize="8.4" fontWeight="900" stroke="#0F172A" strokeWidth="2.8" paintOrder="stroke">
                      ▲ മേൽപ്പാലം ജംഗ്ഷൻ
                    </text>
                  </g>
                  <g transform={`translate(${unPt.mx.toFixed(1)}, ${unPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
                    <text x="0" y="0" textAnchor="middle" fill="#93C5FD" fontSize="8.4" fontWeight="900" stroke="#0F172A" strokeWidth="2.8" paintOrder="stroke">
                      ▼ അടിപ്പാത
                    </text>
                  </g>
                </>
              );
            })()}
        </g>
      )}

      {showWardsAndLocalitiesLayer && (
        <g className="pointer-events-none">
          {MALABAR_WARDS.map((ward) => {
            const wp = proj(ward.centerX, ward.centerZ);
            return (
              <g
                key={`ward_lbl_${ward.id}`}
                transform={`translate(${wp.mx.toFixed(1)}, ${wp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                opacity={zoomLayer === 4 ? 0.94 : 0.45}
              >
                <rect
                  x="-32"
                  y="-10"
                  width="64"
                  height="14"
                  rx="5"
                  fill="#1E1B4B"
                  fillOpacity="0.86"
                  stroke="#A5B4FC"
                  strokeWidth="1"
                />
                <text x="0" y="0.5" textAnchor="middle" fill="#E0E7FF" fontSize="7.4" fontWeight="900">
                  {ward.fullNameMl}
                </text>
              </g>
            );
          })}

          {MALABAR_DISTINCT_AREAS.map((area) => {
            const ap = proj(area.x, area.z);
            return (
              <g
                key={`area_lbl_${area.id}`}
                transform={`translate(${ap.mx.toFixed(1)}, ${ap.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
                opacity={zoomLayer === 4 ? 0.96 : 0.56}
              >
                <text
                  x="0"
                  y="0"
                  textAnchor="middle"
                  fill={area.color}
                  fontSize="9.4"
                  fontWeight="900"
                  stroke="#020617"
                  strokeWidth="3.2"
                  paintOrder="stroke"
                >
                  {area.nameMl}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {showBusStopsAndStreetsLayer &&
        MALABAR_HONORIFIC_ROADS.map((rd) => {
          const rp = proj(rd.anchorX, rd.anchorZ);
          return (
            <g
              key={`street_lbl_${rd.id}`}
              transform={`translate(${rp.mx.toFixed(1)}, ${rp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
              className="pointer-events-none"
              opacity={showRooftopCompoundLayer ? 0.72 : 0.96}
            >
              <rect
                x="-58"
                y="-8"
                width="116"
                height="16"
                rx="5"
                fill="#0F172A"
                fillOpacity="0.86"
                stroke="#38BDF8"
                strokeWidth="0.9"
              />
              <text x="0" y="2.6" textAnchor="middle" fill="#E0F2FE" fontSize="6.9" fontWeight="900">
                {rd.nameMl}
              </text>
            </g>
          );
        })}

      {showBusStopsAndStreetsLayer && !showRooftopCompoundLayer && (
        <g className="pointer-events-none">
          {RAILWAY_WORLD_SPEC.stations.map((st, idx) => {
            const sp = proj(st.x, st.z);
            return (
              <g
                key={`fm_st_${st.id}`}
                transform={`translate(${sp.mx.toFixed(1)}, ${sp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
              >
                <rect x="-26" y="-7.5" width="52" height="14" rx="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.2" />
                <text x="0" y="2.4" textAnchor="middle" fill="#FDE68A" fontSize="7.2" fontWeight="900">
                  സ്റ്റേഷൻ {idx === 0 ? 'A' : 'B'}
                </text>
              </g>
            );
          })}
          {[
            { pt: proj(WATERWAY_SPECS.boatJetty.x, WATERWAY_SPECS.boatJetty.z), txt: 'വാട്ടർ മെട്രോ കടവ്', col: '#BAE6FD', w: 66 },
            { pt: proj(WATERWAY_SPECS.coastalJetty.x, WATERWAY_SPECS.coastalJetty.z), txt: 'തീരനഗർ ജെട്ടി', col: '#7DD3FC', w: 56 },
            { pt: proj(WATERWAY_SPECS.shipHarbor.x, WATERWAY_SPECS.shipHarbor.z), txt: 'കപ്പൽ ഹാർബർ', col: '#93C5FD', w: 56 },
          ].map((j, idx) => (
            <g
              key={`fm_jt_${idx}`}
              transform={`translate(${j.pt.mx.toFixed(1)}, ${j.pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
            >
              <rect x={-j.w / 2} y="-7" width={j.w} height="13.5" rx="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.1" />
              <text x="0" y="2.2" textAnchor="middle" fill={j.col} fontSize="6.8" fontWeight="900">
                {j.txt}
              </text>
            </g>
          ))}
        </g>
      )}

      {zoomLayer >= 4 &&
        !showRooftopCompoundLayer &&
        MAHALLU_LANDMARKS.map((lm) => {
          const pt = proj(lm.x, lm.z);
          const isAzanMasjid = (azanActive || masjidGateOpen) && lm.id === 'masjid';
          const isOpenMadrasa = madrasaGateOpen && lm.id === 'madrasa';
          const labelText = lm.id === 'madrasa' ? 'അൽബിർ പ്രീ-സ്കൂൾ' : lm.shortMl;
          const showLabel = isAzanMasjid || isOpenMadrasa || showLandmarkLabels;
          return (
            <g
              key={lm.id}
              transform={`translate(${pt.mx.toFixed(1)}, ${pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                const z = resolveAdministrativeZoneAt(lm.x, lm.z);
                onPinTarget({
                  x: lm.x,
                  z: lm.z,
                  labelMl: labelText,
                  subtitleMl: `${z.wardMl} · ${z.localBodyMl}`,
                });
              }}
            >
              {(isAzanMasjid || isOpenMadrasa) && (
                <circle
                  cx="0"
                  cy="0"
                  r="16"
                  fill={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                  opacity="0.28"
                  stroke={isOpenMadrasa ? '#34D399' : '#FBBF24'}
                  strokeWidth="2.2"
                />
              )}
              <LandmarkMapIconSvg id={lm.id} color={lm.color} cx={0} cy={0} r={zoomLayer >= 4 ? 10 : 7.5} />
              {showLabel && (
                <text
                  x="0"
                  y="-13"
                  textAnchor="middle"
                  fill={isAzanMasjid ? '#FDE047' : isOpenMadrasa ? '#6EE7B7' : '#FFFFFF'}
                  fontSize="9.2"
                  fontWeight="900"
                  stroke="#0F172A"
                  strokeWidth="3.0"
                  paintOrder="stroke"
                >
                  {isAzanMasjid || isOpenMadrasa ? `${labelText} (തുറന്നു!)` : labelText}
                </text>
              )}
            </g>
          );
        })}

      {showBusStopsAndStreetsLayer &&
        MALABAR_BUS_STOPS.map((stop) => {
          const sp = proj(stop.roadX, stop.roadZ);
          const badgeFill =
            stop.transitHubKind === 'water_metro'
              ? '#0284C7'
              : stop.transitHubKind === 'railway'
              ? '#DC2626'
              : stop.transitHubKind === 'airport'
              ? '#4F46E5'
              : '#0D9488';
          return (
            <g
              key={stop.id}
              transform={`translate(${sp.mx.toFixed(1)}, ${sp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                const z = resolveAdministrativeZoneAt(stop.roadX, stop.roadZ);
                onPinTarget({
                  x: stop.roadX,
                  z: stop.roadZ,
                  labelMl: stop.nameMl,
                  subtitleMl: `ബസ് സ്റ്റോപ്പ് · ${z.wardMl}`,
                });
              }}
            >
              <circle cx="0" cy="0" r="7.2" fill={badgeFill} stroke="#FFFFFF" strokeWidth="1.5" />
              <text x="0" y="2.6" textAnchor="middle" fill="#FFFFFF" fontSize="7.2" fontWeight="900">
                B
              </text>
              <text
                x="0"
                y="15"
                textAnchor="middle"
                fill="#FEF08A"
                fontSize="8.2"
                fontWeight="900"
                stroke="#020617"
                strokeWidth="2.8"
                paintOrder="stroke"
              >
                {stop.nameMl}
              </text>
            </g>
          );
        })}

      {showBusStopsAndStreetsLayer &&
        IRC_HIGHWAY_BUS_STOPS.map((stop) => {
          const sp = proj(stop.x, stop.z);
          return (
            <g
              key={stop.id}
              transform={`translate(${sp.mx.toFixed(1)}, ${sp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onPinTarget({
                  x: stop.x,
                  z: stop.z,
                  labelMl: stop.nameMl,
                  subtitleMl: stop.subtitleMl,
                });
              }}
            >
              <rect x="-7" y="-7" width="14" height="14" rx="4" fill="#B45309" stroke="#FEF08A" strokeWidth="1.3" />
              <text x="0" y="2.6" textAnchor="middle" fill="#FFFFFF" fontSize="6.8" fontWeight="900">
                NH
              </text>
            </g>
          );
        })}

      {showBusStopsAndStreetsLayer &&
        TRANSPORT_STAND_SPECS.map((stand) => {
          const stp = proj(stand.x, stand.z);
          const shortCode =
            stand.kind === 'ksrtc_bus'
              ? 'KS'
              : stand.kind === 'private_bus'
              ? 'PB'
              : stand.kind === 'auto_stand'
              ? 'AU'
              : 'TX';
          const bg =
            stand.kind === 'ksrtc_bus'
              ? '#DC2626'
              : stand.kind === 'private_bus'
              ? '#0284C7'
              : stand.kind === 'auto_stand'
              ? '#D97706'
              : '#059669';
          return (
            <g
              key={stand.id}
              transform={`translate(${stp.mx.toFixed(1)}, ${stp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onPinTarget({
                  x: stand.x,
                  z: stand.z,
                  labelMl: stand.nameMl,
                  subtitleMl: stand.subtitleMl,
                });
              }}
            >
              <rect x="-8.5" y="-8.5" width="17" height="17" rx="5" fill={bg} stroke="#FFFFFF" strokeWidth="1.5" />
              <text x="0" y="2.8" textAnchor="middle" fill="#FFFFFF" fontSize="6.8" fontWeight="900">
                {shortCode}
              </text>
              <text
                x="0"
                y="16"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="7.4"
                fontWeight="900"
                stroke="#020617"
                strokeWidth="2.6"
                paintOrder="stroke"
              >
                {stand.nameMl.slice(0, 18)}
              </text>
            </g>
          );
        })}

      {showBusStopsAndStreetsLayer &&
        ANNOUNCEMENT_BAYS.map((bay, bIdx) => {
          const s = sampleEdgeAtT(bay.edgeId, bay.centerT);
          const pt = proj(s.x + s.rx * bay.side * 13.5, s.z + s.rz * bay.side * 13.5);
          const done = completedBays.includes(bay.id);
          return (
            <g
              key={bay.id}
              transform={`translate(${pt.mx.toFixed(1)}, ${pt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
            >
              <rect
                x="-8"
                y="-8"
                width="16"
                height="16"
                rx="4"
                fill={done ? '#10B981' : '#1D4ED8'}
                stroke="#FFFFFF"
                strokeWidth="1.6"
              />
              <text
                x="0"
                y="3.6"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize={done ? '11' : '10'}
                fontWeight="900"
              >
                {done ? '✓' : 'P'}
              </text>
              {!done && (
                <text
                  x="11"
                  y="3.2"
                  textAnchor="start"
                  fill="#F8FAFC"
                  fontSize="9.5"
                  fontWeight="900"
                  stroke="#0F172A"
                  strokeWidth="2.8"
                  paintOrder="stroke"
                >
                  {bIdx + 1}
                </text>
              )}
            </g>
          );
        })}

      {pinnedTarget && (() => {
        const pPt = proj(pinnedTarget.x, pinnedTarget.z);
        const isTransitWithStops =
          gpsMode === 'transit' &&
          gpsPlan?.nearestBoardStop &&
          gpsPlan?.nearestDropStop &&
          gpsPlan.nearestBoardStop.id !== gpsPlan.nearestDropStop.id;
        const boardPt = isTransitWithStops
          ? proj(gpsPlan!.nearestBoardStop!.roadX, gpsPlan!.nearestBoardStop!.roadZ)
          : null;
        const dropPt = isTransitWithStops
          ? proj(gpsPlan!.nearestDropStop!.roadX, gpsPlan!.nearestDropStop!.roadZ)
          : null;

        return (
          <g>
            {isTransitWithStops && boardPt && dropPt ? (
              <>
                <line
                  x1={jeepPt.mx}
                  y1={jeepPt.my}
                  x2={boardPt.mx}
                  y2={boardPt.my}
                  stroke="#34D399"
                  strokeWidth={(2.4 * invZoom).toFixed(2)}
                  strokeDasharray={`${(4 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                />
                <line
                  x1={boardPt.mx}
                  y1={boardPt.my}
                  x2={dropPt.mx}
                  y2={dropPt.my}
                  stroke="#FBBF24"
                  strokeWidth={(3.8 * invZoom).toFixed(2)}
                  strokeLinecap="round"
                />
                <line
                  x1={dropPt.mx}
                  y1={dropPt.my}
                  x2={pPt.mx}
                  y2={pPt.my}
                  stroke="#34D399"
                  strokeWidth={(2.4 * invZoom).toFixed(2)}
                  strokeDasharray={`${(4 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                />
              </>
            ) : (
              <line
                x1={jeepPt.mx}
                y1={jeepPt.my}
                x2={pPt.mx}
                y2={pPt.my}
                stroke={gpsMode === 'walking' ? '#34D399' : gpsMode === 'transit' ? '#FBBF24' : '#38BDF8'}
                strokeWidth={(2.8 * invZoom).toFixed(2)}
                strokeDasharray={`${(6 * invZoom).toFixed(1)} ${(4 * invZoom).toFixed(1)}`}
                opacity="0.92"
              />
            )}

            <g transform={`translate(${pPt.mx.toFixed(1)}, ${pPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
              <circle cx="0" cy="0" r="14" fill="#F43F5E" opacity="0.28" />
              <path
                d="M0,-16 C-6.5,-16 -11,-11 -11,-5 C-11,2 0,13 0,13 C0,13 11,2 11,-5 C11,-11 6.5,-16 0,-16 Z"
                fill="#F43F5E"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <circle cx="0" cy="-5" r="3.6" fill="#FFFFFF" />
              <text
                x="0"
                y="-21"
                textAnchor="middle"
                fill="#FFE4E6"
                fontSize="9.2"
                fontWeight="900"
                stroke="#020617"
                strokeWidth="3"
                paintOrder="stroke"
              >
                {pinnedTarget.labelMl}
              </text>
            </g>
          </g>
        );
      })()}

      {zoomLayer >= 3 &&
        (() => {
          const effectiveMapTarget =
            nextTargetPoint ??
            navGuidance.targetPoint ??
            (navGuidance.pathPoints.length > 0
              ? navGuidance.pathPoints[navGuidance.pathPoints.length - 1]
              : null);
          if (!effectiveMapTarget) return null;
          const tp = proj(effectiveMapTarget.x, effectiveMapTarget.z);
          return (
            <g transform={`translate(${tp.mx.toFixed(1)}, ${tp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}>
              <GtaPinkTargetSquareSvg cx={0} cy={0} size={12.5} />
            </g>
          );
        })()}

      {zoomLayer >= 3 &&
        rivalPositions.map((rv) => {
          const rp = proj(rv.x, rv.z);
          const shortLabel = rv.label.length > 10 ? `${rv.label.slice(0, 9)}…` : rv.label;
          return (
            <g
              key={`fm_rv_${rv.id}`}
              transform={`translate(${rp.mx.toFixed(1)}, ${rp.my.toFixed(1)}) scale(${invZoom.toFixed(3)})`}
            >
              <circle cx="0" cy="0" r="7" fill={rv.colorHex} stroke="#FFFFFF" strokeWidth="1.8" />
              <text
                x="0"
                y="-10"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="900"
                stroke="#0F172A"
                strokeWidth="2.8"
                paintOrder="stroke"
              >
                {shortLabel}
              </text>
            </g>
          );
        })}

      <g
        transform={`translate(${jeepPt.mx.toFixed(1)}, ${jeepPt.my.toFixed(1)}) scale(${invZoom.toFixed(3)}) rotate(${jeepArrowDeg.toFixed(1)})`}
      >
        <circle cx="0" cy="0" r="13.5" fill="#3B82F6" opacity="0.32" />
        <polygon
          points="0,-10.5 7.5,7.5 0,3.8 -7.5,7.5"
          fill="#2563EB"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>
    </>
  );
};

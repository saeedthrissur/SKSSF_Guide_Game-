/**
 * Unified Continuous 2D Map Progressive Semantic Zoom System (0.0022× World .. 12.0× Compound)
 *
 * One single continuous zoomable 2D canvas calibrated at 640 SVG px/deg so Malabar sits
 * 100% strictly inside Kairali State (`കൈരളി സംസ്ഥാനം`) with zero coastal protrusion:
 *  - Layer 0 (0.0022×–0.012×): World 2D Map (`ലോകം` — all 7 continents & 21 made-up regions)
 *  - Layer 1 (0.012×–0.075×):  Macro Region Level (`മേഖല` — ദക്ഷിണ ഭാരതം / നോർത്ത് ഭാരതം / any region)
 *  - Layer 2 (0.075×–0.45×):   State Level (`സംസ്ഥാനം` — കൈരളി സംസ്ഥാനം & neighboring districts)
 *  - Layer 3 (0.45×–1.85×):    District Level (`ജില്ല` — മലബാർ നിർമ്മിത ജില്ല)
 *  - Layer 4 (1.85×–2.80×):    Local Bodies (Municipality & Grama Panchayats)
 *  - Layer 5 (2.80×–4.40×):    Wards & Localities
 *  - Layer 6 (4.40×–7.20×):    Bus Stops, Rail/Metro/Kadavu Stations & Streets
 *  - Layer 7 (7.20×–12.0×):    Maximum Rooftop & Compound Zoom
 */

export type SemanticZoomLayerIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type PrimaryMapLevelId = 'district' | 'state' | 'country' | 'world';

export interface PrimaryMapLevelTab {
  id: PrimaryMapLevelId;
  labelMl: string;
  subtitleMl: string;
  targetZoom: number;
}

export interface SemanticZoomLayerSpec {
  layer: SemanticZoomLayerIndex;
  minZoom: number;
  maxZoom: number;
  presetZoom: number;
  shortLabelMl: string;
  titleMl: string;
  badgeColor: string;
}

export const MAP_MIN_ZOOM = 0.0011;
export const MAP_MAX_ZOOM = 12.0;

/** Clean 4-level top hierarchy tabs for the unified continuous 2D Map (made-up names only) */
export const PRIMARY_MAP_LEVEL_TABS: readonly PrimaryMapLevelTab[] = [
  {
    id: 'district',
    labelMl: 'ജില്ല',
    subtitleMl: 'മലബാർ ജില്ല',
    targetZoom: 1.48,
  },
  {
    id: 'state',
    labelMl: 'സംസ്ഥാനം',
    subtitleMl: 'കൈരളി സംസ്ഥാനം',
    targetZoom: 0.072,
  },
  {
    id: 'country',
    labelMl: 'രാജ്യം',
    subtitleMl: 'ദക്ഷിണ & നോർത്ത് ഭാരതം',
    targetZoom: 0.012,
  },
  {
    id: 'world',
    labelMl: 'ലോകം',
    subtitleMl: '2D ലോക മാപ്പ്',
    targetZoom: 0.0013,
  },
] as const;

export const SEMANTIC_ZOOM_LAYERS: readonly SemanticZoomLayerSpec[] = [
  {
    layer: 0,
    minZoom: 0.0011,
    maxZoom: 0.006,
    presetZoom: 0.0013,
    shortLabelMl: 'ലോകം',
    titleMl: '2D ലോക മാപ്പ് · 7 ഭൂഖണ്ഡങ്ങൾ · 21 മേഖലകൾ',
    badgeColor: '#818cf8',
  },
  {
    layer: 1,
    minZoom: 0.006,
    maxZoom: 0.038,
    presetZoom: 0.012,
    shortLabelMl: 'രാജ്യം',
    titleMl: 'ദക്ഷിണ ഭാരതം · നോർത്ത് ഭാരതം',
    badgeColor: '#60a5fa',
  },
  {
    layer: 2,
    minZoom: 0.038,
    maxZoom: 0.34,
    presetZoom: 0.08,
    shortLabelMl: 'സംസ്ഥാനം',
    titleMl: 'കൈരളി സംസ്ഥാനം · ജില്ലകൾ',
    badgeColor: '#38bdf8',
  },
  {
    layer: 3,
    minZoom: 0.34,
    maxZoom: 1.85,
    presetZoom: 1.48,
    shortLabelMl: 'ജില്ല',
    titleMl: 'മലബാർ ജില്ല · ഹൈവേ',
    badgeColor: '#34d399',
  },
  {
    layer: 4,
    minZoom: 1.85,
    maxZoom: 2.8,
    presetZoom: 2.25,
    shortLabelMl: 'തദ്ദേശം',
    titleMl: 'മുനിസിപ്പാലിറ്റി · പഞ്ചായത്ത്',
    badgeColor: '#2dd4bf',
  },
  {
    layer: 5,
    minZoom: 2.8,
    maxZoom: 4.4,
    presetZoom: 3.45,
    shortLabelMl: 'വാർഡ്',
    titleMl: 'വാർഡുകൾ · പ്രദേശങ്ങൾ',
    badgeColor: '#fbbf24',
  },
  {
    layer: 6,
    minZoom: 4.4,
    maxZoom: 7.2,
    presetZoom: 5.5,
    shortLabelMl: 'റോഡ്',
    titleMl: 'ബസ് സ്റ്റോപ്പുകൾ · റോഡുകൾ',
    badgeColor: '#fb923c',
  },
  {
    layer: 7,
    minZoom: 7.2,
    maxZoom: 12.0,
    presetZoom: 9.2,
    shortLabelMl: 'കോമ്പൗണ്ട്',
    titleMl: 'മേൽക്കൂര · കോമ്പൗണ്ട്',
    badgeColor: '#f472b6',
  },
] as const;

export function resolveSemanticZoomLayer(zoom: number): SemanticZoomLayerSpec {
  for (let i = SEMANTIC_ZOOM_LAYERS.length - 1; i >= 0; i--) {
    const spec = SEMANTIC_ZOOM_LAYERS[i];
    if (zoom >= spec.minZoom) {
      return spec;
    }
  }
  return SEMANTIC_ZOOM_LAYERS[0];
}

export function resolvePrimaryMapLevel(zoom: number): PrimaryMapLevelId {
  if (zoom < 0.006) return 'world';
  if (zoom < 0.038) return 'country';
  if (zoom < 0.34) return 'state';
  return 'district';
}

export interface MacroRegionMapNode {
  id: 'kairali' | 'arabian_sea' | 'indian_ocean';
  nameMl: string;
  subtitleMl: string;
  svgX: number;
  svgY: number;
  rx: number;
  ry: number;
  silhouettePoints?: string;
  fill: string;
  stroke: string;
  textColor: string;
  isInternational?: boolean;
}

export const MACRO_WORLD_REGIONS: readonly MacroRegionMapNode[] = [
  {
    id: 'kairali',
    nameMl: 'കൈരളി · മലബാർ — അൽ ബയാൻ ജില്ല',
    subtitleMl: 'നിർമ്മിത ജില്ല · ഏഷ്യ',
    svgX: 280,
    svgY: 215,
    rx: 0,
    ry: 0,
    fill: '#14332b',
    stroke: '#34d399',
    textColor: '#6ee7b7',
  },
] as const;

export interface LocalBodyZonePolygonSpec {
  id: 'kayalkkara_municipality' | 'kunnummal_grama_panchayat' | 'theeranagar_grama_panchayat';
  fill: string;
  stroke: string;
  points: ReadonlyArray<{ x: number; z: number }>;
}

export const LOCAL_BODY_TERRITORY_POLYGONS: readonly LocalBodyZonePolygonSpec[] = [
  {
    id: 'kayalkkara_municipality',
    fill: 'rgba(2, 132, 199, 0.14)',
    stroke: '#38bdf8',
    points: [
      { x: -345, z: -180 },
      { x: 40, z: -265 },
      { x: 52, z: 58 },
      { x: -328, z: 96 },
    ],
  },
  {
    id: 'kunnummal_grama_panchayat',
    fill: 'rgba(16, 185, 129, 0.14)',
    stroke: '#34d399',
    points: [
      { x: 40, z: -265 },
      { x: 330, z: -185 },
      { x: 332, z: 115 },
      { x: 52, z: 58 },
    ],
  },
  {
    id: 'theeranagar_grama_panchayat',
    fill: 'rgba(20, 184, 166, 0.14)',
    stroke: '#2dd4bf',
    points: [
      { x: -328, z: 96 },
      { x: 52, z: 58 },
      { x: 332, z: 115 },
      { x: 215, z: 295 },
      { x: -245, z: 295 },
    ],
  },
] as const;

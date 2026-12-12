/**
 * Google Maps-Style 7-Layer Progressive Semantic Zoom System (Layers 0..6)
 *
 * Strictly prevents initial text clutter by revealing geographic hierarchy progressively:
 *  - Layer 0 (0.55×–0.84×): Outermost World / Macro-Regions (കൈരളി, തമിഴകം, ഗംഗാവാലി, ഡെക്കാൻ, دُبَيْ)
 *  - Layer 1 (0.85×–1.19×): State Level — Highest Regional Priority (കൈരളി സംസ്ഥാനം)
 *  - Layer 2 (1.20×–1.84×): District Level (മലബാർ ജില്ല) + Main Highway Corridors
 *  - Layer 3 (1.85×–2.79×): Municipality & Grama Panchayat Level + Major Junctions
 *  - Layer 4 (2.80×–4.39×): Wards (ഒന്നാം വാർഡ്..ആറാം വാർഡ്) & 18 Distinct Localities
 *  - Layer 5 (4.40×–7.19×): 14 Bus Stops, Rail/Metro/Kadavu Stations & 7 Honorific Streets
 *  - Layer 6 (7.20×–12.0×): Maximum Rooftop & Compound Zoom (കെട്ടിടത്തിന്റെ മുകൾഭാഗം & കോമ്പൗണ്ട്)
 */

export type SemanticZoomLayerIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface SemanticZoomLayerSpec {
  layer: SemanticZoomLayerIndex;
  minZoom: number;
  maxZoom: number;
  /** Ideal jump-to zoom value when user taps this layer preset */
  presetZoom: number;
  shortLabelMl: string;
  titleMl: string;
  badgeColor: string;
}

export const MAP_MIN_ZOOM = 0.55;
export const MAP_MAX_ZOOM = 12.0;

export const SEMANTIC_ZOOM_LAYERS: readonly SemanticZoomLayerSpec[] = [
  {
    layer: 0,
    minZoom: 0.55,
    maxZoom: 0.85,
    presetZoom: 0.62,
    shortLabelMl: 'L0 ലോകം',
    titleMl: 'മേഖലകൾ · ലോകം',
    badgeColor: '#818cf8',
  },
  {
    layer: 1,
    minZoom: 0.85,
    maxZoom: 1.2,
    presetZoom: 1.0,
    shortLabelMl: 'L1 സംസ്ഥാനം',
    titleMl: 'കൈരളി സംസ്ഥാനം',
    badgeColor: '#38bdf8',
  },
  {
    layer: 2,
    minZoom: 1.2,
    maxZoom: 1.85,
    presetZoom: 1.48,
    shortLabelMl: 'L2 ജില്ല',
    titleMl: 'മലബാർ ജില്ല · ഹൈവേ',
    badgeColor: '#34d399',
  },
  {
    layer: 3,
    minZoom: 1.85,
    maxZoom: 2.8,
    presetZoom: 2.25,
    shortLabelMl: 'L3 തദ്ദേശം',
    titleMl: 'മുനിസിപ്പാലിറ്റി · പഞ്ചായത്ത്',
    badgeColor: '#2dd4bf',
  },
  {
    layer: 4,
    minZoom: 2.8,
    maxZoom: 4.4,
    presetZoom: 3.45,
    shortLabelMl: 'L4 വാർഡ്',
    titleMl: 'വാർഡുകൾ · പ്രദേശങ്ങൾ',
    badgeColor: '#fbbf24',
  },
  {
    layer: 5,
    minZoom: 4.4,
    maxZoom: 7.2,
    presetZoom: 5.5,
    shortLabelMl: 'L5 റോഡ്',
    titleMl: 'ബസ് സ്റ്റോപ്പുകൾ · റോഡുകൾ',
    badgeColor: '#fb923c',
  },
  {
    layer: 6,
    minZoom: 7.2,
    maxZoom: 12.0,
    presetZoom: 9.2,
    shortLabelMl: 'L6 കോമ്പൗണ്ട്',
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

export interface MacroRegionMapNode {
  id: 'kairali' | 'tamizhagam' | 'deccan' | 'ganga_valley' | 'dubai_sic';
  nameMl: string;
  subtitleMl: string;
  /** Positioned in base SVG coordinate space (560x440, extending outside island when zoomed out to Layer 0) */
  svgX: number;
  svgY: number;
  rx: number;
  ry: number;
  fill: string;
  stroke: string;
  textColor: string;
  isInternational?: boolean;
}

/**
 * Layer 0 Macro-Regions shown ONLY when zoomed out to Outermost World Overview (0.55×–0.84×).
 * Surrounding landmasses frame Kairali & the Arabian Sea corridor to Gulf SIC Hub (دُبَيْ).
 */
export const MACRO_WORLD_REGIONS: readonly MacroRegionMapNode[] = [
  {
    id: 'ganga_valley',
    nameMl: 'ഗംഗാവാലി',
    subtitleMl: 'വടക്കൻ സമതലം',
    svgX: 332,
    svgY: -102,
    rx: 138,
    ry: 52,
    fill: '#1e3a2f',
    stroke: '#34d399',
    textColor: '#a7f3d0',
  },
  {
    id: 'deccan',
    nameMl: 'ഡെക്കാൻ',
    subtitleMl: 'പീഠഭൂമി മേഖല',
    svgX: 342,
    svgY: 16,
    rx: 122,
    ry: 56,
    fill: '#2c2f24',
    stroke: '#fbbf24',
    textColor: '#fde68a',
  },
  {
    id: 'tamizhagam',
    nameMl: 'തമിഴകം',
    subtitleMl: 'കിഴക്കൻ മേഖല',
    svgX: 545,
    svgY: 256,
    rx: 96,
    ry: 108,
    fill: '#23342c',
    stroke: '#fb923c',
    textColor: '#fed7aa',
  },
  {
    id: 'kairali',
    nameMl: 'കൈരളി',
    subtitleMl: 'മലബാർ തീരം',
    svgX: 280,
    svgY: 215,
    rx: 0,
    ry: 0,
    fill: '#14332b',
    stroke: '#34d399',
    textColor: '#6ee7b7',
  },
  {
    id: 'dubai_sic',
    nameMl: 'دُبَيْ',
    subtitleMl: 'ഗൾഫ് എസ്.ഐ.സി ഹബ്ബ്',
    svgX: -124,
    svgY: 112,
    rx: 84,
    ry: 64,
    fill: '#3b2f1e',
    stroke: '#f59e0b',
    textColor: '#fef08a',
    isInternational: true,
  },
] as const;

export interface LocalBodyZonePolygonSpec {
  id: 'kayalkkara_municipality' | 'kunnummal_grama_panchayat' | 'theeranagar_grama_panchayat';
  fill: string;
  stroke: string;
  /** World-space polygon vertices outlining each fictional local body cleanly across Malabar Island */
  points: ReadonlyArray<{ x: number; z: number }>;
}

/**
 * Clean territorial boundary overlays rendered at Layer 3 (Municipality & Grama Panchayat)
 * and subtly retained at Layer 4 so administrative borders are visually unmistakable.
 */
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

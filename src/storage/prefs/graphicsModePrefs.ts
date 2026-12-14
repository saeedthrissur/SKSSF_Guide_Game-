import { useEffect, useState } from 'react';

/** Legacy binary graphics mode kept for backwards compatibility across existing modules. */
export type AppGraphicsMode = '3d' | '2d';

/** Concrete rendering tier resolved at runtime. */
export type GraphicsTierId = 'high' | 'medium' | 'low' | '2d';

/** User preference stored in localStorage ('auto' is the default). */
export type GraphicsQualityPref = 'auto' | GraphicsTierId;

export type AutoDetectReasonKey =
  | 'high_default'
  | 'mid_device'
  | 'slow_3g'
  | 'low_hardware'
  | 'slow_2g'
  | 'software_gl'
  | 'no_webgl';

export interface AutoDetectReport {
  detectedTier: GraphicsTierId;
  reasonKey: AutoDetectReasonKey;
  reasonEn: string;
  reasonMl: string;
  webgl2Supported: boolean;
  webglSupported: boolean;
  isSoftwareGl: boolean;
  deviceMemoryGb: number | null;
  hardwareCores: number | null;
  effectiveNetwork: string | null;
  saveData: boolean;
}

export interface GraphicsRuntimeProfile {
  tier: GraphicsTierId;
  is3D: boolean;
  dprCap: number;
  antialias: boolean;
  shadowsEnabled: boolean;
  shadowAutoUpdate: boolean;
  envReflections: boolean;
  rainEffectsEnabled: boolean;
  rainDensityScale: number;
  interiorsEnabled: boolean;
  chunkRadiusScale: number;
  fogNearScale: number;
  fogFarScale: number;
  maxAnisotropy: number;
  treeSwayFrameStride: 1 | 2 | 4;
  deferNonEssentialAssets: boolean;
  labelEn: string;
  labelMl: string;
  shortLabelEn: string;
  shortLabelMl: string;
  descriptionMl: string;
}

export const GRAPHICS_TIER_PROFILES: Record<GraphicsTierId, GraphicsRuntimeProfile> = {
  high: {
    tier: 'high',
    is3D: true,
    dprCap: 2.0,
    antialias: true,
    shadowsEnabled: true,
    shadowAutoUpdate: true,
    envReflections: true,
    rainEffectsEnabled: true,
    rainDensityScale: 1.0,
    interiorsEnabled: true,
    chunkRadiusScale: 1.25,
    fogNearScale: 1.08,
    fogFarScale: 1.15,
    maxAnisotropy: 8,
    treeSwayFrameStride: 1,
    deferNonEssentialAssets: false,
    labelEn: 'High 3D',
    labelMl: 'ഹൈ / അൾട്രാ 3D',
    shortLabelEn: 'High 3D',
    shortLabelMl: 'ഹൈ 3D',
    descriptionMl: 'പൂർണ്ണ നിഴലുകൾ, മഴ/പ്രളയ ഇഫക്റ്റുകൾ, വിശാലമായ കാഴ്ച & കെട്ടിട ഇന്റീരിയറുകൾ.',
  },
  medium: {
    tier: 'medium',
    is3D: true,
    dprCap: 1.15,
    antialias: false,
    shadowsEnabled: false,
    shadowAutoUpdate: false,
    envReflections: false,
    rainEffectsEnabled: true,
    rainDensityScale: 0.45,
    interiorsEnabled: true,
    chunkRadiusScale: 0.85,
    fogNearScale: 0.88,
    fogFarScale: 0.88,
    maxAnisotropy: 2,
    treeSwayFrameStride: 2,
    deferNonEssentialAssets: true,
    labelEn: 'Medium 3D',
    labelMl: 'മീഡിയം 3D (മൊബൈൽ സുരക്ഷിതം)',
    shortLabelEn: 'Medium 3D',
    shortLabelMl: 'മീഡിയം 3D',
    descriptionMl: 'മൊബൈലുകൾക്കും iOS പ്രിവ്യൂവിനും കുറഞ്ഞ റാമിൽ സുഗമമായ 60 FPS.',
  },
  low: {
    tier: 'low',
    is3D: true,
    dprCap: 1.0,
    antialias: false,
    shadowsEnabled: false,
    shadowAutoUpdate: false,
    envReflections: false,
    rainEffectsEnabled: false,
    rainDensityScale: 0,
    interiorsEnabled: false,
    chunkRadiusScale: 0.52,
    fogNearScale: 0.58,
    fogFarScale: 0.56,
    maxAnisotropy: 1,
    treeSwayFrameStride: 4,
    deferNonEssentialAssets: true,
    labelEn: 'Low 3D Lite',
    labelMl: 'ലോ 3D ലൈറ്റ് (2G / പഴയ PC)',
    shortLabelEn: 'Low 3D Lite',
    shortLabelMl: 'ലോ 3D ലൈറ്റ്',
    descriptionMl: 'കുറഞ്ഞ റാം PC & 2G നെറ്റ്‌വർക്കിനായി നിഴലുകൾ ഒഴിവാക്കി ചുറ്റുപാട് മാത്രം ലോഡ് ചെയ്യുന്നു.',
  },
  '2d': {
    tier: '2d',
    is3D: false,
    dprCap: 1.0,
    antialias: false,
    shadowsEnabled: false,
    shadowAutoUpdate: false,
    envReflections: false,
    rainEffectsEnabled: false,
    rainDensityScale: 0,
    interiorsEnabled: false,
    chunkRadiusScale: 0.5,
    fogNearScale: 0.5,
    fogFarScale: 0.5,
    maxAnisotropy: 1,
    treeSwayFrameStride: 4,
    deferNonEssentialAssets: true,
    labelEn: '2D Equivalent',
    labelMl: '2D ക്ലാസിക് മോഡ്',
    shortLabelEn: '2D Mode',
    shortLabelMl: '2D മോഡ്',
    descriptionMl: 'WebGL / Three.js ലോഡ് ചെയ്യാതെ നേരിട്ട് വേഗതയേറിയ 2D മോഡിൽ കളിക്കാം.',
  },
};

const GRAPHICS_QUALITY_KEY = 'skssf_graphics_quality_v2';
const LEGACY_GRAPHICS_MODE_KEY = 'skssf_graphics_mode_v1';
const GRAPHICS_CHOSEN_KEY = 'skssf_graphics_mode_chosen_v1';

type LegacyGraphicsListener = (mode: AppGraphicsMode) => void;
type QualityGraphicsListener = (pref: GraphicsQualityPref, resolved: GraphicsTierId) => void;

const legacyListeners = new Set<LegacyGraphicsListener>();
const qualityListeners = new Set<QualityGraphicsListener>();

let cachedAutoReport: AutoDetectReport | null = null;

interface NavigatorWithDeviceHints extends Navigator {
  deviceMemory?: number;
  connection?: {
    effectiveType?: string;
    saveData?: boolean;
    addEventListener?: (type: string, listener: () => void) => void;
  };
}

function probeWebGLSupport(): {
  webgl2Supported: boolean;
  webglSupported: boolean;
  isSoftwareGl: boolean;
} {
  if (typeof document === 'undefined') {
    return { webgl2Supported: true, webglSupported: true, isSoftwareGl: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2') as WebGL2RenderingContext | null;
    const gl = gl2 || (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { webgl2Supported: false, webglSupported: false, isSoftwareGl: false };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    // Free probe context immediately so we never exhaust browser WebGL context limits
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return {
      webgl2Supported: Boolean(gl2),
      webglSupported: true,
      isSoftwareGl,
    };
  } catch {
    return { webgl2Supported: false, webglSupported: false, isSoftwareGl: false };
  }
}

/**
 * Smart Auto-Detect Engine with High-Graphics Priority:
 * 1. First Priority: `high` (High / Ultra 3D) whenever WebGL2 is supported and the device
 *    does not report low memory (<4GB), low CPU cores (<4), or slow network (2g/slow-2g/3g).
 * 2. Step down to `medium` on mid-range devices (3–4GB RAM, <4 cores, WebGL1-only, or 3g).
 * 3. Step down to `low` (Low 3D Lite — Low-End PC & 2G Mode) if RAM <= 2GB, <= 2 CPU cores,
 *    software WebGL, saveData, or 2g / slow-2g network is detected.
 * 4. Step down to `2d` automatically ONLY if WebGL/3D context creation is unavailable.
 */
export function detectOptimalGraphicsTier(forceRefresh = false): AutoDetectReport {
  if (cachedAutoReport && !forceRefresh) {
    return cachedAutoReport;
  }

  const probe = probeWebGLSupport();
  const nav = (typeof navigator !== 'undefined' ? navigator : null) as NavigatorWithDeviceHints | null;
  const deviceMemoryGb =
    nav && typeof nav.deviceMemory === 'number' && Number.isFinite(nav.deviceMemory)
      ? nav.deviceMemory
      : null;
  const hardwareCores =
    nav && typeof nav.hardwareConcurrency === 'number' && Number.isFinite(nav.hardwareConcurrency)
      ? nav.hardwareConcurrency
      : null;
  const effectiveNetwork = nav?.connection?.effectiveType
    ? String(nav.connection.effectiveType).toLowerCase()
    : null;
  const saveData = Boolean(nav?.connection?.saveData);

  let detectedTier: GraphicsTierId = 'high';
  let reasonKey: AutoDetectReasonKey = 'high_default';
  let reasonEn = 'High 3D Active';
  let reasonMl = 'ഹൈ 3D സജീവം';

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isMobileOrIos =
    /iPhone|iPad|iPod|Android|Mobile/i.test(ua) ||
    (typeof window !== 'undefined' &&
      Math.min(window.innerWidth || 9999, window.innerHeight || 9999) <= 768);

  if (!probe.webglSupported) {
    detectedTier = '2d';
    reasonKey = 'no_webgl';
    reasonEn = '2D Mode — WebGL Unavailable';
    reasonMl = '2D മോഡ് — WebGL ലഭ്യമല്ല';
  } else if (effectiveNetwork === '2g' || effectiveNetwork === 'slow-2g' || saveData) {
    detectedTier = 'low';
    reasonKey = 'slow_2g';
    reasonEn = 'Low 3D Lite — 2G Mode';
    reasonMl = 'ലോ 3D ലൈറ്റ് — 2G മോഡ്';
  } else if (
    (deviceMemoryGb !== null && deviceMemoryGb <= 2) ||
    (hardwareCores !== null && hardwareCores <= 2)
  ) {
    detectedTier = 'low';
    reasonKey = 'low_hardware';
    reasonEn = 'Low 3D Lite — Low-End Device';
    reasonMl = 'ലോ 3D ലൈറ്റ് — ലൈറ്റ് ഡിവൈസ്';
  } else if (probe.isSoftwareGl) {
    detectedTier = 'low';
    reasonKey = 'software_gl';
    reasonEn = 'Low 3D Lite — Software Renderer';
    reasonMl = 'ലോ 3D ലൈറ്റ് — സോഫ്റ്റ്‌വെയർ GPU';
  } else if (isMobileOrIos || effectiveNetwork === '3g') {
    detectedTier = 'medium';
    reasonKey = effectiveNetwork === '3g' ? 'slow_3g' : 'mid_device';
    reasonEn = isMobileOrIos ? 'Medium 3D — Mobile Safe' : 'Medium 3D — 3G Network';
    reasonMl = isMobileOrIos ? 'മീഡിയം 3D — മൊബൈൽ സുരക്ഷിതം' : 'മീഡിയം 3D — 3G നെറ്റ്‌വർക്ക്';
  } else if (
    !probe.webgl2Supported ||
    (deviceMemoryGb !== null && deviceMemoryGb < 4) ||
    (hardwareCores !== null && hardwareCores < 4)
  ) {
    detectedTier = 'medium';
    reasonKey = 'mid_device';
    reasonEn = 'Medium 3D — Mid-Range Device';
    reasonMl = 'മീഡിയം 3D — മീഡിയം ഡിവൈസ്';
  } else {
    detectedTier = 'high';
    reasonKey = 'high_default';
    reasonEn = 'High 3D Active';
    reasonMl = 'ഹൈ 3D സജീവം';
  }

  cachedAutoReport = {
    detectedTier,
    reasonKey,
    reasonEn,
    reasonMl,
    webgl2Supported: probe.webgl2Supported,
    webglSupported: probe.webglSupported,
    isSoftwareGl: probe.isSoftwareGl,
    deviceMemoryGb,
    hardwareCores,
    effectiveNetwork,
    saveData,
  };
  return cachedAutoReport;
}

function isValidQualityPref(val: string | null): val is GraphicsQualityPref {
  return val === 'auto' || val === 'high' || val === 'medium' || val === 'low' || val === '2d';
}

export function getGraphicsQualityPref(): GraphicsQualityPref {
  if (typeof window === 'undefined') return 'auto';
  try {
    const v2 = window.localStorage.getItem(GRAPHICS_QUALITY_KEY);
    if (isValidQualityPref(v2)) return v2;
    const legacy = window.localStorage.getItem(LEGACY_GRAPHICS_MODE_KEY);
    if (legacy === '2d') return '2d';
    // Default to Smart Auto-Detect ("auto") for fresh installs and legacy '3d' users
    return 'auto';
  } catch {
    return 'auto';
  }
}

export function getResolvedGraphicsTier(pref?: GraphicsQualityPref): GraphicsTierId {
  const activePref = pref ?? getGraphicsQualityPref();
  if (activePref === 'auto') {
    return detectOptimalGraphicsTier().detectedTier;
  }
  // If user manually selected a 3D tier on a device without WebGL, safely step down to 2D
  if (activePref !== '2d') {
    const report = detectOptimalGraphicsTier();
    if (!report.webglSupported) return '2d';
  }
  return activePref;
}

export function getActiveGraphicsProfile(pref?: GraphicsQualityPref): GraphicsRuntimeProfile {
  return GRAPHICS_TIER_PROFILES[getResolvedGraphicsTier(pref)];
}

export function shouldDeferNonEssentialAssets(): boolean {
  return getActiveGraphicsProfile().deferNonEssentialAssets;
}

export function formatActiveGraphicsBadge(
  pref: GraphicsQualityPref = getGraphicsQualityPref(),
  report: AutoDetectReport = detectOptimalGraphicsTier()
): { en: string; ml: string; resolvedTier: GraphicsTierId } {
  const resolvedTier = getResolvedGraphicsTier(pref);
  const profile = GRAPHICS_TIER_PROFILES[resolvedTier];
  if (pref === 'auto') {
    return {
      en: `Auto (${report.reasonEn})`,
      ml: `ഓട്ടോ (${report.reasonMl})`,
      resolvedTier,
    };
  }
  return {
    en: `${profile.labelEn} (Manual)`,
    ml: `${profile.shortLabelMl}`,
    resolvedTier,
  };
}

function notifyAllListeners(pref: GraphicsQualityPref): void {
  const resolved = getResolvedGraphicsTier(pref);
  const legacyMode: AppGraphicsMode = resolved === '2d' ? '2d' : '3d';
  qualityListeners.forEach((cb) => {
    try {
      cb(pref, resolved);
    } catch {
      // Ignore listener errors
    }
  });
  legacyListeners.forEach((cb) => {
    try {
      cb(legacyMode);
    } catch {
      // Ignore listener errors
    }
  });
}

export function setGraphicsQualityPref(pref: GraphicsQualityPref, markChosen = true): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GRAPHICS_QUALITY_KEY, pref);
      const resolved = getResolvedGraphicsTier(pref);
      window.localStorage.setItem(LEGACY_GRAPHICS_MODE_KEY, resolved === '2d' ? '2d' : '3d');
      if (markChosen) {
        window.localStorage.setItem(GRAPHICS_CHOSEN_KEY, '1');
      }
    } catch {
      // Ignore storage quota errors
    }
  }
  notifyAllListeners(pref);
}

/** Legacy getter returning '2d' or '3d' based on the resolved active tier. */
export function getGraphicsMode(): AppGraphicsMode {
  return getResolvedGraphicsTier() === '2d' ? '2d' : '3d';
}

export function hasChosenGraphicsMode(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(GRAPHICS_CHOSEN_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Legacy binary setter kept for existing toggles:
 * - '2d' switches to 2D Equivalent Mode.
 * - '3d' switches back to Smart Auto-Detect ('auto') if currently on '2d',
 *   preserving any specific 3D tier ('high' | 'medium' | 'low' | 'auto') already selected.
 */
export function setGraphicsMode(mode: AppGraphicsMode, markChosen = true): void {
  if (mode === '2d') {
    setGraphicsQualityPref('2d', markChosen);
    return;
  }
  const current = getGraphicsQualityPref();
  setGraphicsQualityPref(current === '2d' ? 'auto' : current, markChosen);
}

export function subscribeGraphicsMode(cb: LegacyGraphicsListener): () => void {
  legacyListeners.add(cb);
  return () => {
    legacyListeners.delete(cb);
  };
}

export function subscribeGraphicsQuality(cb: QualityGraphicsListener): () => void {
  qualityListeners.add(cb);
  return () => {
    qualityListeners.delete(cb);
  };
}

/** React hook providing reactive access to the Smart Auto-Detect 4-tier graphics state. */
export function useGraphicsQuality() {
  const [pref, setPrefState] = useState<GraphicsQualityPref>(() => getGraphicsQualityPref());
  const [autoReport, setAutoReport] = useState<AutoDetectReport>(() => detectOptimalGraphicsTier());

  useEffect(() => {
    const unsub = subscribeGraphicsQuality((nextPref) => {
      setPrefState(nextPref);
      setAutoReport(detectOptimalGraphicsTier());
    });
    const nav = (typeof navigator !== 'undefined' ? navigator : null) as NavigatorWithDeviceHints | null;
    const onConnChange = () => {
      const refreshed = detectOptimalGraphicsTier(true);
      setAutoReport(refreshed);
      if (getGraphicsQualityPref() === 'auto') {
        notifyAllListeners('auto');
      }
    };
    nav?.connection?.addEventListener?.('change', onConnChange);
    return () => {
      unsub();
    };
  }, []);

  const resolvedTier = getResolvedGraphicsTier(pref);
  const profile = GRAPHICS_TIER_PROFILES[resolvedTier];
  const badge = formatActiveGraphicsBadge(pref, autoReport);

  return {
    pref,
    resolvedTier,
    profile,
    autoReport,
    badgeEn: badge.en,
    badgeMl: badge.ml,
    setPref: (next: GraphicsQualityPref) => setGraphicsQualityPref(next, true),
  };
}

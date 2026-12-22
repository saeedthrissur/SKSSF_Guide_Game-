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
  /** Cap active 3D AI traffic vehicles to prevent GPU/RAM spikes on preview/mobile */
  maxTrafficVehicles: number;
  /** Cap floating spring petal particle count */
  springPetalCount: number;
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
    dprCap: 1.5,
    antialias: true,
    shadowsEnabled: true,
    shadowAutoUpdate: false,
    envReflections: true,
    rainEffectsEnabled: true,
    rainDensityScale: 1.0,
    interiorsEnabled: true,
    chunkRadiusScale: 1.15,
    fogNearScale: 1.08,
    fogFarScale: 1.15,
    maxAnisotropy: 4,
    treeSwayFrameStride: 2,
    deferNonEssentialAssets: false,
    maxTrafficVehicles: 14,
    springPetalCount: 64,
    labelEn: 'High 3D HD',
    labelMl: 'ഹൈ / അൾട്രാ 3D HD',
    shortLabelEn: 'High 3D HD',
    shortLabelMl: 'ഹൈ 3D HD',
    descriptionMl: 'പൂർണ്ണ HD ദൃശ്യങ്ങൾ, നിഴലുകൾ, മഴ/പ്രളയ ഇഫക്റ്റുകൾ, വിശാലമായ കാഴ്ച & കെട്ടിട ഇന്റീരിയറുകൾ.',
  },
  medium: {
    tier: 'medium',
    is3D: true,
    dprCap: 1.2,
    antialias: false,
    shadowsEnabled: false,
    shadowAutoUpdate: false,
    envReflections: false,
    rainEffectsEnabled: true,
    rainDensityScale: 0.4,
    interiorsEnabled: true,
    chunkRadiusScale: 0.85,
    fogNearScale: 0.88,
    fogFarScale: 0.88,
    maxAnisotropy: 2,
    treeSwayFrameStride: 2,
    deferNonEssentialAssets: true,
    maxTrafficVehicles: 8,
    springPetalCount: 48,
    labelEn: 'Medium 3D',
    labelMl: 'മീഡിയം 3D (ബാലൻസ്ഡ്)',
    shortLabelEn: 'Medium 3D',
    shortLabelMl: 'മീഡിയം 3D',
    descriptionMl: 'മൊബൈലുകൾക്കും പ്രിവ്യൂവിനും കുറഞ്ഞ റാമിൽ സുഗമമായ 60 FPS.',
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
    chunkRadiusScale: 0.54,
    fogNearScale: 0.62,
    fogFarScale: 0.58,
    maxAnisotropy: 1,
    treeSwayFrameStride: 4,
    deferNonEssentialAssets: true,
    maxTrafficVehicles: 5,
    springPetalCount: 0,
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
    maxTrafficVehicles: 0,
    springPetalCount: 0,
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
/** Live YouTube-style runtime FPS override (only active when user preference === 'auto') */
let adaptiveRuntimeTierOverride: GraphicsTierId | null = null;
let consecutiveLowFpsWindows = 0;
let consecutiveHighFpsWindows = 0;

interface NavigatorWithDeviceHints extends Navigator {
  deviceMemory?: number;
  connection?: {
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
    saveData?: boolean;
    addEventListener?: (type: string, listener: () => void) => void;
    removeEventListener?: (type: string, listener: () => void) => void;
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
 * YouTube-Style Auto Quality Engine (Device + Network + Offline/Full-Build Aware):
 * 1. Offline / Standalone PWA / Local Full Builds on capable hardware preserve full High 3D HD
 *    (never downgraded just because navigator.onLine is false!).
 * 2. Strong 4G/Wi-Fi (downlink >= 4.5 Mbps & rtt <= 220ms) + capable hardware runs full High 3D HD.
 * 3. Mid-range devices, mobile viewports, 3G / moderate networks (downlink 1.2–4.5 Mbps), or
 *    constrained preview iframes run balanced Medium 3D (and can live-adapt via FPS sampling).
 * 4. Low-RAM (<= 2GB), <= 2 CPU cores, software WebGL, saveData, or 2G/slow-2G (< 1.2 Mbps)
 *    step down cleanly to Low 3D Lite.
 * 5. Step down to 2D automatically ONLY if WebGL context creation is unavailable.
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
  const downlinkMbps =
    nav?.connection && typeof nav.connection.downlink === 'number' && Number.isFinite(nav.connection.downlink)
      ? nav.connection.downlink
      : null;
  const rttMs =
    nav?.connection && typeof nav.connection.rtt === 'number' && Number.isFinite(nav.connection.rtt)
      ? nav.connection.rtt
      : null;
  const saveData = Boolean(nav?.connection?.saveData);
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const isStandaloneOrLocalBuild = (() => {
    if (typeof window === 'undefined') return false;
    try {
      const proto = window.location.protocol;
      const host = window.location.hostname || '';
      const standalone =
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      return standalone || proto === 'file:' || host === 'localhost' || host === '127.0.0.1';
    } catch {
      return false;
    }
  })();

  let detectedTier: GraphicsTierId = 'high';
  let reasonKey: AutoDetectReasonKey = 'high_default';
  let reasonEn = 'High 3D HD Active';
  let reasonMl = 'ഹൈ 3D HD സജീവം';

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isIosDevice = /iPhone|iPad|iPod/i.test(ua);
  const isMobileOrIos =
    isIosDevice ||
    /Android|Mobile/i.test(ua) ||
    (typeof window !== 'undefined' &&
      Math.min(window.innerWidth || 9999, window.innerHeight || 9999) <= 768);
  const isPreviewIframe = (() => {
    if (typeof window === 'undefined') return false;
    try {
      const host = window.location.hostname || '';
      return (
        window.self !== window.top ||
        host.startsWith('ais-dev-') ||
        host.startsWith('ais-pre-')
      );
    } catch {
      return true;
    }
  })();

  const isVerySlowNet =
    !isOffline &&
    !isStandaloneOrLocalBuild &&
    (effectiveNetwork === '2g' ||
      effectiveNetwork === 'slow-2g' ||
      saveData ||
      (downlinkMbps !== null && downlinkMbps > 0 && downlinkMbps < 1.2) ||
      (rttMs !== null && rttMs >= 650));

  const isModerateNet =
    !isOffline &&
    !isStandaloneOrLocalBuild &&
    (effectiveNetwork === '3g' ||
      (downlinkMbps !== null && downlinkMbps >= 1.2 && downlinkMbps < 4.5) ||
      (rttMs !== null && rttMs >= 260 && rttMs < 650));

  if (!probe.webglSupported) {
    detectedTier = '2d';
    reasonKey = 'no_webgl';
    reasonEn = '2D Mode — WebGL Unavailable';
    reasonMl = '2D മോഡ് — WebGL ലഭ്യമല്ല';
  } else if (isIosDevice) {
    detectedTier = 'low';
    reasonKey = 'low_hardware';
    reasonEn = 'Low 3D Lite — iOS Safari Safe Mode';
    reasonMl = 'ലോ 3D ലൈറ്റ് — iOS Safari സുരക്ഷിത മോഡ്';
  } else if (isVerySlowNet) {
    detectedTier = 'low';
    reasonKey = 'slow_2g';
    reasonEn = saveData ? 'Low 3D Lite — Data Saver' : 'Low 3D Lite — Slow Network';
    reasonMl = saveData ? 'ലോ 3D ലൈറ്റ് — ഡാറ്റാ സേവർ' : 'ലോ 3D ലൈറ്റ് — വേഗത കുറഞ്ഞ നെറ്റ്‌വർക്ക്';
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
  } else if (isMobileOrIos || isPreviewIframe || isModerateNet) {
    detectedTier = 'medium';
    reasonKey = isModerateNet ? 'slow_3g' : 'mid_device';
    reasonEn = isMobileOrIos
      ? 'Medium 3D — Mobile Adaptive'
      : isPreviewIframe
      ? 'Medium 3D — Preview Safe'
      : 'Medium 3D — 3G / Moderate Network';
    reasonMl = isMobileOrIos
      ? 'മീഡിയം 3D — മൊബൈൽ ഓട്ടോ'
      : isPreviewIframe
      ? 'മീഡിയം 3D — പ്രിവ്യൂ സുരക്ഷിതം'
      : 'മീഡിയം 3D — 3G നെറ്റ്‌വർക്ക്';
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
    reasonEn = isOffline || isStandaloneOrLocalBuild ? 'High 3D HD — Full Offline/Local' : 'High 3D HD Active';
    reasonMl = isOffline || isStandaloneOrLocalBuild ? 'ഹൈ 3D HD — ഫുൾ ഓഫ്‌ലൈൻ മോഡ്' : 'ഹൈ 3D HD സജീവം';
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

/**
 * YouTube-Style Live Runtime FPS Adaptation:
 * Called periodically (~every 3s) from the 3D render loop when quality is set to 'auto'.
 * - Steps down smoothly (high -> medium -> low) if rolling FPS drops below 26 for 2 windows.
 * - Steps back up smoothly toward optimal hardware/network ceiling (low -> medium -> high)
 *   when rolling FPS holds >= 50 for 3 consecutive windows.
 */
export function reportRuntimeFrameSample(avgFps: number): GraphicsTierId | null {
  if (getGraphicsQualityPref() !== 'auto') {
    adaptiveRuntimeTierOverride = null;
    consecutiveLowFpsWindows = 0;
    consecutiveHighFpsWindows = 0;
    return null;
  }
  const baseReport = detectOptimalGraphicsTier();
  if (!baseReport.webglSupported || baseReport.detectedTier === '2d') return null;

  const order: GraphicsTierId[] = ['low', 'medium', 'high'];
  const currentTier = adaptiveRuntimeTierOverride ?? baseReport.detectedTier;
  const curIdx = order.indexOf(currentTier);
  const ceilingIdx = order.indexOf(baseReport.detectedTier);
  if (curIdx < 0 || ceilingIdx < 0) return null;

  if (avgFps < 26) {
    consecutiveLowFpsWindows += 1;
    consecutiveHighFpsWindows = 0;
    if (consecutiveLowFpsWindows >= 2 && curIdx > 0) {
      consecutiveLowFpsWindows = 0;
      adaptiveRuntimeTierOverride = order[curIdx - 1];
      notifyAllListeners('auto');
      return adaptiveRuntimeTierOverride;
    }
  } else if (avgFps >= 50) {
    consecutiveHighFpsWindows += 1;
    consecutiveLowFpsWindows = 0;
    if (consecutiveHighFpsWindows >= 3 && curIdx < ceilingIdx) {
      consecutiveHighFpsWindows = 0;
      const nextTier = order[curIdx + 1];
      adaptiveRuntimeTierOverride = nextTier === baseReport.detectedTier ? null : nextTier;
      notifyAllListeners('auto');
      return nextTier;
    }
  } else {
    consecutiveLowFpsWindows = 0;
    consecutiveHighFpsWindows = 0;
  }
  return null;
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
    const base = detectOptimalGraphicsTier().detectedTier;
    if (base === '2d') return '2d';
    return adaptiveRuntimeTierOverride ?? base;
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
    if (adaptiveRuntimeTierOverride && adaptiveRuntimeTierOverride !== report.detectedTier) {
      return {
        en: `Auto · ${profile.labelEn}`,
        ml: `ഓട്ടോ · ${profile.shortLabelMl}`,
        resolvedTier,
      };
    }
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
  adaptiveRuntimeTierOverride = null;
  consecutiveLowFpsWindows = 0;
  consecutiveHighFpsWindows = 0;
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
      adaptiveRuntimeTierOverride = null;
      consecutiveLowFpsWindows = 0;
      consecutiveHighFpsWindows = 0;
      const refreshed = detectOptimalGraphicsTier(true);
      setAutoReport(refreshed);
      if (getGraphicsQualityPref() === 'auto') {
        notifyAllListeners('auto');
      }
    };
    nav?.connection?.addEventListener?.('change', onConnChange);
    if (typeof window !== 'undefined') {
      window.addEventListener('online', onConnChange);
      window.addEventListener('offline', onConnChange);
    }
    return () => {
      unsub();
      nav?.connection?.removeEventListener?.('change', onConnChange);
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', onConnChange);
        window.removeEventListener('offline', onConnChange);
      }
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

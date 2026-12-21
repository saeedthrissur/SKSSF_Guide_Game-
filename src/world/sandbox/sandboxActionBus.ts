/**
 * Decoupled Action Bus connecting React HUD Sandbox/House Builder/Tea Shop panels
 * directly to active 3D scene handles without heavy React re-renders or prop drilling.
 */
import type { HouseBlockMaterialId } from '../house-builder/houseBuilderSpecs';

export type SandboxActionPayload =
  | { type: 'earth_dig'; lx?: number; lz?: number }
  | { type: 'earth_dump'; lx?: number; lz?: number }
  | { type: 'earth_water'; lx?: number; lz?: number }
  | { type: 'earth_reset' }
  | { type: 'house_place'; gx: number; gy: number; gz: number; material: HouseBlockMaterialId }
  | { type: 'house_undo' }
  | { type: 'house_clear' }
  | { type: 'house_starter' }
  | { type: 'jump_to_site'; site: 'earth_yard' | 'house_plot' | 'tea_shop' };

export const SANDBOX_ACTION_EVENT = 'skssf:sandbox-action';
export const SANDBOX_METRICS_EVENT = 'skssf:sandbox-metrics';

export interface SandboxLiveMetrics {
  dugVolume: number;
  dumpedVolume: number;
  waterVolume: number;
  houseBlockCount: number;
  earthYardX: number;
  earthYardZ: number;
  housePlotX: number;
  housePlotZ: number;
  teaShopX: number;
  teaShopZ: number;
}

export function dispatchSandboxAction(payload: SandboxActionPayload): void {
  try {
    window.dispatchEvent(new CustomEvent<SandboxActionPayload>(SANDBOX_ACTION_EVENT, { detail: payload }));
  } catch {
    // Ignore non-browser environments
  }
}

export function emitSandboxMetrics(metrics: SandboxLiveMetrics): void {
  try {
    window.dispatchEvent(new CustomEvent<SandboxLiveMetrics>(SANDBOX_METRICS_EVENT, { detail: metrics }));
  } catch {
    // Ignore non-browser environments
  }
}

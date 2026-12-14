/**
 * Atmospheric Distance Fog Controller
 *
 * Smoothly synchronizes Three.js linear distance fog (`THREE.Fog`) with:
 *   1. Continuous 24-hour sky color (sunrise golden haze, midday clear sky, sunset amber, deep night)
 *   2. Monsoon / flood rain visibility attenuation
 *   3. Player altitude (pushes fog horizon further back during Helicopter flights)
 *   4. ChunkStreamManager unload radius so distant unloaded chunks vanish seamlessly behind horizon fog
 *
 * Zero per-frame heap allocations inside update().
 */

import * as THREE from 'three';

export interface DistanceFogUpdateParams {
  /** Current blended sky/horizon color computed by the lighting cycle */
  horizonColor: THREE.Color;
  /** Normalized night blend [0..1] */
  nightBlend: number;
  /** Whether rain / flood weather is active */
  rainActive: boolean;
  /** Whether dense cool winter mist / fog is active */
  winterFogActive?: boolean;
  /** Player altitude in meters (0 on ground, >10 in helicopter) */
  altitudeM: number;
  /** Frame delta seconds for smooth exponential damping */
  dt: number;
  /** Optional graphics-tier scale for near fog distance (e.g. 0.58 in Low 3D Lite) */
  nearScale?: number;
  /** Optional graphics-tier scale for far fog distance (e.g. 0.56 in Low 3D Lite) */
  farScale?: number;
}

export class DistanceFogController {
  private readonly fog: THREE.Fog;
  private readonly targetColor = new THREE.Color();
  private readonly rainTint = new THREE.Color(0x64748b);
  private readonly winterMistTint = new THREE.Color(0xcbd5e1);
  private readonly nightRainTint = new THREE.Color(0x0f172a);
  private currentNear: number;
  private currentFar: number;

  constructor(scene: THREE.Scene, initialColor = 0x87ceeb, initialNear = 190, initialFar = 580) {
    this.currentNear = initialNear;
    this.currentFar = initialFar;
    if (scene.fog instanceof THREE.Fog) {
      this.fog = scene.fog;
      this.fog.near = initialNear;
      this.fog.far = initialFar;
    } else {
      this.fog = new THREE.Fog(initialColor, initialNear, initialFar);
      scene.fog = this.fog;
    }
  }

  public update(params: DistanceFogUpdateParams): void {
    const {
      horizonColor,
      nightBlend,
      rainActive,
      winterFogActive = false,
      altitudeM,
      dt,
      nearScale = 1.0,
      farScale = 1.0,
    } = params;

    // Blend horizon color with monsoon haze or cool winter mist
    this.targetColor.copy(horizonColor);
    if (rainActive) {
      this.targetColor.lerp(nightBlend > 0.5 ? this.nightRainTint : this.rainTint, 0.32);
    } else if (winterFogActive) {
      this.targetColor.lerp(nightBlend > 0.5 ? this.nightRainTint : this.winterMistTint, 0.48);
    }
    this.fog.color.copy(this.targetColor);

    // GTA San Andreas-style progressive clarity envelope:
    // Crystal-sharp foreground (0..~115m), soft atmospheric horizon blend beyond (~115m..380m),
    // smoothly clearing as the player approaches or ascends in Helicopter flight!
    const altBoost = altitudeM > 10 ? Math.min(280, (altitudeM - 10) * 4.4) : 0;
    const baseNear = winterFogActive ? 38 : rainActive ? 85 : nightBlend > 0.55 ? 105 : 122;
    const baseFar = winterFogActive ? 185 : rainActive ? 310 : nightBlend > 0.55 ? 365 : 430;
    const targetNear = Math.max(26, baseNear * nearScale + altBoost * 0.42 * nearScale);
    const targetFar = Math.max(targetNear + 95, baseFar * farScale + altBoost * farScale);

    this.currentNear = THREE.MathUtils.damp(this.currentNear, targetNear, 2.6, dt);
    this.currentFar = THREE.MathUtils.damp(this.currentFar, targetFar, 2.6, dt);
    this.fog.near = this.currentNear;
    this.fog.far = this.currentFar;
  }

  public getFog(): THREE.Fog {
    return this.fog;
  }

  public getFarDistance(): number {
    return this.currentFar;
  }
}

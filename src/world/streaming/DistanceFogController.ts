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
  /** Player altitude in meters (0 on ground, >10 in helicopter) */
  altitudeM: number;
  /** Frame delta seconds for smooth exponential damping */
  dt: number;
}

export class DistanceFogController {
  private readonly fog: THREE.Fog;
  private readonly targetColor = new THREE.Color();
  private readonly rainTint = new THREE.Color(0x64748b);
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
    const { horizonColor, nightBlend, rainActive, altitudeM, dt } = params;

    // Blend horizon color with subtle monsoon haze when raining
    this.targetColor.copy(horizonColor);
    if (rainActive) {
      this.targetColor.lerp(nightBlend > 0.5 ? this.nightRainTint : this.rainTint, 0.32);
    }
    this.fog.color.copy(this.targetColor);

    // Base ground-level atmospheric envelope tailored for the 560m island & chunk streaming horizon
    const altBoost = altitudeM > 12 ? Math.min(260, (altitudeM - 12) * 3.8) : 0;
    const targetNear = (rainActive ? 130 : nightBlend > 0.55 ? 165 : 210) + altBoost * 0.45;
    const targetFar = (rainActive ? 410 : nightBlend > 0.55 ? 490 : 620) + altBoost;

    this.currentNear = THREE.MathUtils.damp(this.currentNear, targetNear, 2.5, dt);
    this.currentFar = THREE.MathUtils.damp(this.currentFar, targetFar, 2.5, dt);
    this.fog.near = this.currentNear;
    this.fog.far = this.currentFar;
  }

  public getFog(): THREE.Fog {
    return this.fog;
  }
}

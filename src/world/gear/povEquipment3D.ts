import * as THREE from 'three';

export interface PovEquipmentUpdateParams {
  rawDt: number;
  visualElapsed: number;
  absSpeed: number;
  curCamMode: string;
  curPhase: string;
  curGardenMode: boolean;
  curOnFootMode: boolean;
  curGardenHasCan: boolean;
  curGardenAction: 'idle' | 'pouring' | 'refilling';
  curGardenWaterLevel: number;
  curMasjidDrone: boolean;
  azanIntroActive: boolean;
  bayCelActive: boolean;
  flashlightOn: boolean;
  umbrellaOpen: boolean;
  refreshmentPulseUntilMs: number;
  hoseSpraying: boolean;
}

export interface PovEquipmentRig {
  update: (params: PovEquipmentUpdateParams) => void;
}

/**
 * First-person POV handheld & overhead equipment attached to the active camera:
 * - Al-Birr Garden Watering Can (വെള്ളപ്പാത്രം) + animated droplets
 * - On-Foot Flashlight (PointLight + Torch mesh + Beam Cone)
 * - Opening POV Umbrella (مِظَلَّةٌ)
 * - Refreshment Pack (تَنْشِيطٌ) sparkle aura ring
 * - Firefighting / Utility Water Hose spray droplets
 */
export function createPovEquipmentRig(camera: THREE.Camera): PovEquipmentRig {
  // 1. Sculpted First-Person POV 3D Watering Can
  const povWateringCan = new THREE.Group();
  const canPaintMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    metalness: 0.35,
    roughness: 0.32,
  });
  const canBrassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.72,
    roughness: 0.28,
  });
  const canWaterMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
  });
  const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.128, 0.24, 16), canPaintMat);
  povWateringCan.add(canBody);
  const canRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 8, 20), canBrassMat);
  canRim.rotation.x = Math.PI / 2;
  canRim.position.y = 0.118;
  povWateringCan.add(canRim);
  const canWaterDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.014, 14), canWaterMat);
  canWaterDisc.position.y = -0.09;
  povWateringCan.add(canWaterDisc);
  const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.015, 8, 18, Math.PI * 1.15), canPaintMat);
  canHandle.rotation.y = Math.PI / 2;
  canHandle.rotation.z = -0.35;
  canHandle.position.set(0, 0.04, 0.11);
  povWateringCan.add(canHandle);
  const canSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.28, 10), canPaintMat);
  canSpout.rotation.x = -Math.PI * 0.34;
  canSpout.position.set(0, 0.02, -0.19);
  povWateringCan.add(canSpout);
  const canRose = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.024, 0.055, 12), canBrassMat);
  canRose.rotation.x = -Math.PI * 0.34;
  canRose.position.set(0, 0.095, -0.31);
  povWateringCan.add(canRose);

  const povWaterDrops: THREE.Mesh[] = [];
  const dropGeo = new THREE.SphereGeometry(0.016, 6, 6);
  for (let d = 0; d < 6; d++) {
    const dm = new THREE.Mesh(dropGeo, canWaterMat);
    dm.visible = false;
    povWateringCan.add(dm);
    povWaterDrops.push(dm);
  }
  povWateringCan.position.set(0.32, -0.26, -0.72);
  povWateringCan.rotation.set(0.08, 0.18, 0.04);
  povWateringCan.visible = false;
  camera.add(povWateringCan);

  // 2. On-Foot First-Person Flashlight (PointLight + Handheld Torch Mesh & Volumetric Cone Beam)
  const onFootFlashlight = new THREE.PointLight(0xfef3c7, 0, 30, 1.4);
  onFootFlashlight.position.set(0.24, -0.15, -0.45);
  camera.add(onFootFlashlight);

  const povTorchGroup = new THREE.Group();
  const torchHandleMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.024, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 })
  );
  torchHandleMesh.rotation.x = Math.PI * 0.5;
  povTorchGroup.add(torchHandleMesh);
  const torchHeadMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.026, 0.06, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfef08a, emissiveIntensity: 0.65, roughness: 0.25 })
  );
  torchHeadMesh.rotation.x = Math.PI * 0.5;
  torchHeadMesh.position.z = -0.12;
  povTorchGroup.add(torchHeadMesh);
  const torchBeamConeMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const torchBeamCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.2, 14, 1, true), torchBeamConeMat);
  torchBeamCone.rotation.x = Math.PI * 0.5;
  torchBeamCone.position.z = -2.75;
  povTorchGroup.add(torchBeamCone);
  povTorchGroup.position.set(-0.28, -0.22, -0.52);
  povTorchGroup.visible = false;
  camera.add(povTorchGroup);

  // 3. Animated Opening POV Umbrella (مِظَلَّةٌ) overhead when carried on foot
  const povUmbrellaGroup = new THREE.Group();
  const umbrellaShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.65, 8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.3 })
  );
  umbrellaShaft.position.y = 0.05;
  povUmbrellaGroup.add(umbrellaShaft);
  const umbrellaCanopyPivot = new THREE.Group();
  umbrellaCanopyPivot.position.y = 0.34;
  const umbrellaCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.72, 0.22, 8, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.45,
      side: THREE.DoubleSide,
    })
  );
  umbrellaCanopy.position.y = 0.04;
  umbrellaCanopyPivot.add(umbrellaCanopy);
  const umbrellaRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.014, 6, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
  );
  umbrellaRim.rotation.x = Math.PI * 0.5;
  umbrellaRim.position.y = -0.06;
  umbrellaCanopyPivot.add(umbrellaRim);
  povUmbrellaGroup.add(umbrellaCanopyPivot);
  povUmbrellaGroup.position.set(0.02, 0.32, -0.34);
  povUmbrellaGroup.visible = false;
  camera.add(povUmbrellaGroup);
  let smoothUmbrellaOpen = 0;

  // 4. Refreshment Pack (تَنْشِيطٌ) golden energy sparkle ring in POV
  const povRefreshAuraMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const povRefreshAura = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.52, 24), povRefreshAuraMat);
  povRefreshAura.position.set(0, 0, -0.85);
  povRefreshAura.visible = false;
  camera.add(povRefreshAura);

  // 5. Firefighting / Garden Utility Hose Spray
  const povHoseGroup = new THREE.Group();
  const hoseNozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.032, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 })
  );
  hoseNozzle.rotation.x = Math.PI * 0.46;
  hoseNozzle.position.set(0.28, -0.24, -0.56);
  povHoseGroup.add(hoseNozzle);
  const povHoseDrops: THREE.Mesh[] = [];
  for (let d = 0; d < 8; d++) {
    const hm = new THREE.Mesh(dropGeo, canWaterMat);
    povHoseGroup.add(hm);
    povHoseDrops.push(hm);
  }
  povHoseGroup.visible = false;
  camera.add(povHoseGroup);

  return {
    update: ({
      rawDt,
      visualElapsed,
      absSpeed,
      curCamMode,
      curPhase,
      curGardenMode,
      curOnFootMode,
      curGardenHasCan,
      curGardenAction,
      curGardenWaterLevel,
      curMasjidDrone,
      azanIntroActive,
      bayCelActive,
      flashlightOn,
      umbrellaOpen,
      refreshmentPulseUntilMs,
      hoseSpraying,
    }) => {
      const showPovCan =
        curGardenMode &&
        curGardenHasCan &&
        curGardenAction !== 'refilling' &&
        curPhase !== 'done' &&
        !curMasjidDrone &&
        !azanIntroActive &&
        !bayCelActive;
      povWateringCan.visible = showPovCan;
      if (showPovCan) {
        const walkingBob = absSpeed > 0.4 ? Math.sin(visualElapsed * 9.5) * 0.018 : Math.sin(visualElapsed * 2.2) * 0.004;
        const pouring = curGardenAction === 'pouring';
        const targetCanX = pouring ? 0.16 : 0.32;
        const targetCanY = pouring ? -0.18 : -0.26 + walkingBob;
        const targetCanZ = pouring ? -0.64 : -0.72;
        const targetRotX = pouring ? -0.58 : 0.08;
        const targetRotY = pouring ? 0.34 : 0.18;
        const targetRotZ = pouring ? 0.24 : 0.04;
        povWateringCan.position.x = THREE.MathUtils.damp(povWateringCan.position.x, targetCanX, 9, rawDt);
        povWateringCan.position.y = THREE.MathUtils.damp(povWateringCan.position.y, targetCanY, 9, rawDt);
        povWateringCan.position.z = THREE.MathUtils.damp(povWateringCan.position.z, targetCanZ, 9, rawDt);
        povWateringCan.rotation.x = THREE.MathUtils.damp(povWateringCan.rotation.x, targetRotX, 9, rawDt);
        povWateringCan.rotation.y = THREE.MathUtils.damp(povWateringCan.rotation.y, targetRotY, 9, rawDt);
        povWateringCan.rotation.z = THREE.MathUtils.damp(povWateringCan.rotation.z, targetRotZ, 9, rawDt);

        const waterFrac = THREE.MathUtils.clamp(curGardenWaterLevel / 100, 0, 1);
        canWaterDisc.visible = waterFrac > 0.02;
        canWaterDisc.position.y = THREE.MathUtils.lerp(-0.095, 0.095, waterFrac);

        for (let di = 0; di < povWaterDrops.length; di++) {
          const drop = povWaterDrops[di];
          drop.visible = pouring;
          if (pouring) {
            const ph = (visualElapsed * 3.6 + di / povWaterDrops.length) % 1;
            drop.position.set(
              Math.sin(di * 2.1 + visualElapsed * 5) * 0.025,
              0.08 - ph * 0.42,
              -0.33 - ph * 0.28
            );
          }
        }
      }

      const flashOn = (curOnFootMode || curGardenMode) && flashlightOn;
      onFootFlashlight.intensity = flashOn ? 7.5 : 0;
      povTorchGroup.visible = flashOn && curCamMode !== 'top';

      const wantUmbrella = curOnFootMode && umbrellaOpen;
      smoothUmbrellaOpen = THREE.MathUtils.damp(smoothUmbrellaOpen, wantUmbrella ? 1 : 0, 7.5, rawDt);
      const showPovUmbrella = smoothUmbrellaOpen > 0.04 && curCamMode === 'pov';
      povUmbrellaGroup.visible = showPovUmbrella;
      if (showPovUmbrella) {
        const radScale = 0.2 + 0.8 * smoothUmbrellaOpen;
        umbrellaCanopyPivot.scale.set(radScale, 0.7 + 0.3 * smoothUmbrellaOpen, radScale);
        povUmbrellaGroup.rotation.z = Math.sin(visualElapsed * 2.1) * 0.025;
      }

      const refreshActive = refreshmentPulseUntilMs > Date.now();
      povRefreshAura.visible = refreshActive && curOnFootMode;
      if (povRefreshAura.visible) {
        const pulseFrac = (visualElapsed * 2.2) % 1;
        povRefreshAura.scale.setScalar(0.65 + pulseFrac * 0.95);
        povRefreshAuraMat.opacity = (1 - pulseFrac) * 0.55;
      }

      const showPovHose = (curOnFootMode || curGardenMode) && hoseSpraying;
      povHoseGroup.visible = showPovHose;
      if (showPovHose) {
        for (let hi = 0; hi < povHoseDrops.length; hi++) {
          const ph = (visualElapsed * 4.2 + hi / povHoseDrops.length) % 1;
          povHoseDrops[hi].position.set(
            0.28 + Math.sin(hi * 1.9 + visualElapsed * 6) * 0.03,
            -0.22 + ph * 0.14 - ph * ph * 0.62,
            -0.74 - ph * 1.35
          );
        }
      }
    },
  };
}

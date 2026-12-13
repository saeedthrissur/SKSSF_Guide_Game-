/**
 * Composite 3D Elevated Kerala Metro EMU & Straddle Monorail Train Builders (Step 8)
 * Strictly aniconic (one-way glossy black glass), zero human figures, 6-12 sculptural parts per car.
 */
import * as THREE from 'three';

function createSleekTransitGlassMat(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x05080f,
    roughness: 0.08,
    metalness: 0.42,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
}

export interface ElevatedTrainMeshBundle {
  cars: THREE.Group[];
  headlightMats: THREE.MeshStandardMaterial[];
  taillightMats: THREE.MeshStandardMaterial[];
}

/**
 * Builds a 3-car articulated Kerala Elevated Metro EMU (silver/teal/emerald livery)
 */
export function buildElevatedMetroTrain3D(): ElevatedTrainMeshBundle {
  const cars: THREE.Group[] = [];
  const headlightMats: THREE.MeshStandardMaterial[] = [];
  const taillightMats: THREE.MeshStandardMaterial[] = [];

  const bodySilverMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.85,
  });
  const tealBandMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d9488,
    roughness: 0.25,
    metalness: 0.28,
    clearcoat: 0.75,
  });
  const emeraldAccentMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.32,
    metalness: 0.22,
  });
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.35,
  });
  const glassMat = createSleekTransitGlassMat();
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.95,
    roughness: 0.12,
  });
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.85,
    roughness: 0.18,
  });
  headlightMats.push(hlMat);
  taillightMats.push(tlMat);

  for (let idx = 0; idx < 3; idx++) {
    const car = new THREE.Group();
    const isLead = idx === 0;
    const isRear = idx === 2;
    const len = 10.6;

    // 1. Underframe & twin bogie skirts
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.52, len - 0.4), darkFrameMat);
    skirt.position.set(0, 0.44, 0);
    car.add(skirt);

    // 2. Primary lower body shell
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.35, len), bodySilverMat);
    body.position.set(0, 1.82, 0);
    body.castShadow = true;
    car.add(body);

    // 3. Kerala Metro teal livery lower band & emerald roof pin-stripe
    const lowerBand = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.56, len + 0.04), tealBandMat);
    lowerBand.position.set(0, 1.02, 0);
    car.add(lowerBand);

    const roofLine = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.16, len + 0.02), emeraldAccentMat);
    roofLine.position.set(0, 2.86, 0);
    car.add(roofLine);

    // 4. Rounded roof crown & twin HVAC pods
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.24, len - 0.6), bodySilverMat);
    roofCap.position.set(0, 3.08, 0);
    car.add(roofCap);

    for (const hz of [-2.4, 2.4]) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.26, 2.2), darkFrameMat);
      hvac.position.set(0, 3.3, hz);
      car.add(hvac);
    }

    // 5. Continuous panoramic tinted glass band on both flanks + sliding door seams
    for (const sx of [-1, 1] as const) {
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.92, len - 0.9), glassMat);
      winBand.position.set(sx * 1.44, 2.02, 0);
      car.add(winBand);

      for (const dz of [-3.1, 0, 3.1]) {
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.82, 1.24), darkFrameMat);
        doorFrame.position.set(sx * 1.445, 1.65, dz);
        car.add(doorFrame);
        const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 1.04), glassMat);
        doorGlass.position.set(sx * 1.45, 1.98, dz);
        car.add(doorGlass);
      }
    }

    // 6. Aerodynamic sloped cab nose on lead (+Z) and rear (-Z) cars
    if (isLead || isRear) {
      const dir = isLead ? 1 : -1;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(2.74, 1.65, 1.25), tealBandMat);
      nose.position.set(0, 1.48, dir * (len * 0.5 + 0.45));
      nose.rotation.x = dir * 0.14;
      car.add(nose);

      const cabWindshield = new THREE.Mesh(new THREE.BoxGeometry(2.46, 1.15, 0.12), glassMat);
      cabWindshield.position.set(0, 2.18, dir * (len * 0.5 + 0.88));
      cabWindshield.rotation.x = dir * -0.34;
      car.add(cabWindshield);

      const ledDest = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.24, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x34d399,
          emissiveIntensity: 0.9,
        })
      );
      ledDest.position.set(0, 2.74, dir * (len * 0.5 + 0.65));
      car.add(ledDest);

      const lampMat = isLead ? hlMat : tlMat;
      for (const lx of [-0.92, 0.92]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.12), lampMat);
        lamp.position.set(lx, 1.05, dir * (len * 0.5 + 1.06));
        car.add(lamp);
      }
    }

    // 7. Inter-car rubber bellows on inner faces
    if (idx < 2) {
      const bellows = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.05, 0.9), darkFrameMat);
      bellows.position.set(0, 1.75, -(len * 0.5 + 0.45));
      car.add(bellows);
    }

    cars.push(car);
  }

  return { cars, headlightMats, taillightMats };
}

/**
 * Builds a 2-car sleek Straddle Monorail train (pearl-white & golden-amber skyway livery)
 * whose lower skirt straddles the elevated concrete monorail guideway beam!
 */
export function buildStraddleMonorailTrain3D(): ElevatedTrainMeshBundle {
  const cars: THREE.Group[] = [];
  const headlightMats: THREE.MeshStandardMaterial[] = [];
  const taillightMats: THREE.MeshStandardMaterial[] = [];

  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: 0xfefce8,
    roughness: 0.18,
    metalness: 0.24,
    clearcoat: 0.92,
  });
  const amberLiveryMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    roughness: 0.24,
    metalness: 0.34,
    clearcoat: 0.8,
  });
  const slateSkirtMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.42,
  });
  const glassMat = createSleekTransitGlassMat();
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfde047,
    emissiveIntensity: 1.0,
    roughness: 0.1,
  });
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  headlightMats.push(hlMat);
  taillightMats.push(tlMat);

  for (let idx = 0; idx < 2; idx++) {
    const car = new THREE.Group();
    const isLead = idx === 0;
    const len = 9.4;

    // Straddle side skirts wrapping DOWN around the central monorail beam (y = -0.65..+0.45)
    for (const sx of [-1, 1] as const) {
      const straddleSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.18, len - 0.5), slateSkirtMat);
      straddleSkirt.position.set(sx * 0.94, -0.08, 0);
      car.add(straddleSkirt);
    }

    // Sleek upper cabin shell
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.28, len), pearlMat);
    hull.position.set(0, 1.56, 0);
    hull.castShadow = true;
    car.add(hull);

    // Golden-amber aerodynamic stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.48, len + 0.08), amberLiveryMat);
    stripe.position.set(0, 0.88, 0);
    car.add(stripe);

    // Panoramic curved-look black glass flanks
    for (const sx of [-1, 1] as const) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.96, len - 0.9), glassMat);
      sideGlass.position.set(sx * 1.3, 1.84, 0);
      car.add(sideGlass);
    }

    // Rooftop solar fairing
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.28, len - 1.2), slateSkirtMat);
    fairing.position.set(0, 2.82, 0);
    car.add(fairing);

    // Sloped futuristic nose
    const dir = isLead ? 1 : -1;
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.58, 1.35), amberLiveryMat);
    cowl.position.set(0, 1.35, dir * (len * 0.5 + 0.45));
    cowl.rotation.x = dir * 0.18;
    car.add(cowl);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.12, 0.12), glassMat);
    visor.position.set(0, 1.98, dir * (len * 0.5 + 0.92));
    visor.rotation.x = dir * -0.4;
    car.add(visor);

    const lampMat = isLead ? hlMat : tlMat;
    for (const lx of [-0.78, 0.78]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.12), lampMat);
      lamp.position.set(lx, 0.94, dir * (len * 0.5 + 1.12));
      car.add(lamp);
    }

    if (isLead) {
      const coupler = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.88, 0.85), slateSkirtMat);
      coupler.position.set(0, 1.5, -(len * 0.5 + 0.42));
      car.add(coupler);
    }

    cars.push(car);
  }

  return { cars, headlightMats, taillightMats };
}

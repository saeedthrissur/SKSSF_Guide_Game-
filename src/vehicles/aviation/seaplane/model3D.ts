/**
 * Composite 3D Coastal Seaplane Builder (Step 9)
 * Strictly aniconic enclosed-cabin amphibious twin-float seaplane for Water Metro & Coastal Airport takeoffs/landings.
 */
import * as THREE from 'three';
import type { SculptedVehicleBundle, VehicleBuilderContext } from '../../shared/materials';

export function buildSeaplaneModel(ctx: VehicleBuilderContext): SculptedVehicleBundle {
  const root = new THREE.Group();
  const glassMeshes: THREE.Object3D[] = [];

  const fuselageMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.85,
  });
  const marineBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.28,
    metalness: 0.2,
    clearcoat: 0.8,
  });
  const floatMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.34,
    metalness: 0.35,
  });
  const stripeAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.2,
  });

  // 1. Main tapered fuselage raised cleanly above pontoon floats
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.38, 6.2), fuselageMat);
  fuselage.position.set(0, 1.95, 0.2);
  fuselage.castShadow = true;
  root.add(fuselage);

  const noseCone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 1.25, 14), marineBlueMat);
  noseCone.rotation.x = Math.PI / 2;
  noseCone.position.set(0, 1.88, 3.85);
  root.add(noseCone);

  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.62, 3.6, 12), fuselageMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 2.02, -4.35);
  root.add(tailBoom);

  // Side marine-blue + amber cheatlines
  for (const sx of [-1, 1] as const) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 5.9), marineBlueMat);
    stripe.position.set(sx * 0.79, 1.66, 0.2);
    root.add(stripe);
    const goldLine = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 5.8), stripeAmberMat);
    goldLine.position.set(sx * 0.795, 1.84, 0.2);
    root.add(goldLine);
  }

  // 2. Enclosed Aniconic Cockpit Windshield & Cabin Windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.68, 0.14), ctx.glassMat);
  windshield.position.set(0, 2.28, 3.22);
  windshield.rotation.x = -0.45;
  root.add(windshield);
  glassMeshes.push(windshield);

  for (const sx of [-1, 1] as const) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 3.4), ctx.glassMat);
    sideGlass.position.set(sx * 0.79, 2.22, 0.85);
    root.add(sideGlass);
    glassMeshes.push(sideGlass);
  }

  // 3. High-Mounted Wing + Wing Struts + Wingtip Navigation Lights
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.22, 1.85), fuselageMat);
  mainWing.position.set(0, 2.74, 0.85);
  mainWing.castShadow = true;
  root.add(mainWing);

  const wingAccent = new THREE.Mesh(new THREE.BoxGeometry(11.44, 0.08, 0.42), marineBlueMat);
  wingAccent.position.set(0, 2.86, 1.25);
  root.add(wingAccent);

  const leftNav = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  leftNav.position.set(-5.74, 2.75, 1.2);
  root.add(leftNav);
  const rightNav = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  rightNav.position.set(5.74, 2.75, 1.2);
  root.add(rightNav);

  // 4. Tail Fin & Horizontal Stabilizer
  const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.15, 1.45), marineBlueMat);
  vTail.position.set(0, 3.12, -5.65);
  root.add(vTail);

  const hTail = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.14, 0.92), fuselageMat);
  hTail.position.set(0, 2.28, -5.85);
  root.add(hTail);

  // 5. Twin Amphibious Pontoon Floats + Diagonal Struts
  for (const fx of [-1.42, 1.42]) {
    const pontoon = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 6.4), floatMat);
    pontoon.position.set(fx, 0.36, 0.5);
    pontoon.castShadow = true;
    root.add(pontoon);

    const floatBow = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.15, 8), marineBlueMat);
    floatBow.rotation.x = Math.PI / 2;
    floatBow.position.set(fx, 0.36, 4.2);
    root.add(floatBow);

    for (const sz of [-1.2, 1.8]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.55, 8), ctx.darkTrimMat);
      strut.position.set(fx * 0.72, 1.1, sz);
      strut.rotation.z = fx > 0 ? 0.34 : -0.34;
      root.add(strut);
    }
  }

  // 6. Front Nose Propeller (linked as rotating rotor/wheel mesh so it spins smoothly!)
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 1.88, 4.55);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.45, 12), stripeAmberMat);
  spinner.rotation.x = Math.PI / 2;
  propGroup.add(spinner);
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.42, 0.04), ctx.darkTrimMat);
    blade.rotation.z = (b * Math.PI * 2) / 3;
    propGroup.add(blade);
  }
  root.add(propGroup);

  return {
    root,
    bodyGroup: root,
    wheels: [propGroup],
    headlampMat: ctx.headlampMat,
    tailLampMat: ctx.tailLampMat,
    glassMeshes,
  };
}

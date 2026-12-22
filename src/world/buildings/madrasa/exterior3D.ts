import * as THREE from 'three';
import { createUniformSkimvbMadrasaBoardTexture } from '../../infrastructure/textures';
import { attachBuildingSignageSuite3D } from '../shared/buildingSignageSuite3D';
import type { LandmarkBuildContext } from '../buildingContext';

/**
 * Builds the Detailed Two-Story Kerala Sunni Madrasa (അൽബിർ) exterior architecture,
 * pitched terracotta roof, two-story verandah, official SKIMVB uniform board,
 * Al-Birr plaque, and authentic Samastha flagpole.
 */
export function buildMadrasaExterior3D(ctx: LandmarkBuildContext): void {
  const {
    group: g,
    materials,
    nightWindowMats,
    texturesToDispose,
    maxAnisotropy,
    playerLocationLabel,
    lmAlbirrLogoTex,
    lmSamasthaFrontTex,
    lmSamasthaBackTex,
    addLandmarkFlagpole,
  } = ctx;
  const { warmCreamMat, terracottaMat, whiteStuccoMat, rbGoldMat } = materials;

  const madBody = new THREE.Mesh(new THREE.BoxGeometry(15.6, 6.8, 10.2), warmCreamMat);
  madBody.position.set(0, 3.55, -0.8);
  g.add(madBody);

  const skyTrimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.36 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xffd166,
    emissiveIntensity: 0.18,
    roughness: 0.18,
    metalness: 0.25,
  });
  nightWindowMats.push(warmWindowMat);

  const trimBand = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.52, 10.8), skyTrimMat);
  trimBand.position.set(0, 3.45, -0.8);
  g.add(trimBand);
  const topCornice = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.45, 11.0), skyTrimMat);
  topCornice.position.set(0, 6.85, -0.8);
  g.add(topCornice);

  // Traditional pitched Kerala terracotta roof + ornamental ridge
  const madRoof = new THREE.Mesh(new THREE.ConeGeometry(11.6, 3.1, 4), terracottaMat);
  madRoof.position.set(0, 8.5, -0.8);
  madRoof.rotation.y = Math.PI / 4;
  g.add(madRoof);
  const ridgeCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.85, 10), rbGoldMat);
  ridgeCrown.position.set(0, 10.25, -0.8);
  g.add(ridgeCrown);

  // Two-story pillared front verandah (വരാന്ത)
  const verandahFloor = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.35, 2.5), whiteStuccoMat);
  verandahFloor.position.set(0, 0.32, 5.15);
  g.add(verandahFloor);
  const upperBalcony = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.3, 2.4), whiteStuccoMat);
  upperBalcony.position.set(0, 3.45, 5.1);
  g.add(upperBalcony);
  const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.78, 0.14), skyTrimMat);
  balconyRail.position.set(0, 3.98, 6.18);
  g.add(balconyRail);
  for (const cx of [-6.8, -4.1, -1.7, 1.7, 4.1, 6.8]) {
    const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 3.1, 10), whiteStuccoMat);
    col1.position.set(cx, 1.9, 6.0);
    g.add(col1);
    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.2, 10), whiteStuccoMat);
    col2.position.set(cx, 5.2, 6.0);
    g.add(col2);
  }

  for (const wx of [-5.4, -2.9, 2.9, 5.4]) {
    for (const wy of [1.95, 5.15]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.45, 0.2), darkWoodMat);
      frame.position.set(wx, wy, 4.35);
      g.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 0.24), warmWindowMat);
      pane.position.set(wx, wy, 4.37);
      g.add(pane);
    }
  }

  // Central double wooden classroom door + ornamental entrance arch
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.85, 0.25), darkWoodMat);
  doorFrame.position.set(0, 1.65, 4.38);
  g.add(doorFrame);
  const doorArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.18, 8, 20, Math.PI),
    skyTrimMat
  );
  doorArch.position.set(0, 2.75, 6.15);
  g.add(doorArch);

  // Official Uniform SKIMVB Madrasa Board at Al-Birr Madrasa + Al-Birr Plaque + Authentic Samastha Flag
  const madNameTex = createUniformSkimvbMadrasaBoardTexture(
    {
      regNo: '7678',
      arabicName: '',
      malayalamName: 'അൽബിർ പ്രീ-സ്കൂൾ',
      englishName: 'AL-BIRR PRE-SCHOOL',
      locationLine: playerLocationLabel,
    },
    maxAnisotropy
  );
  texturesToDispose.push(madNameTex);
  const madSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 2.36),
    new THREE.MeshStandardMaterial({
      map: madNameTex,
      emissiveMap: madNameTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.32,
      roughness: 0.34,
    })
  );
  madSign.position.set(0.7, 6.25, 6.32);
  g.add(madSign);

  const albirrPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.55),
    new THREE.MeshStandardMaterial({ map: lmAlbirrLogoTex, roughness: 0.3 })
  );
  albirrPlaque.position.set(-4.65, 6.25, 6.33);
  g.add(albirrPlaque);

  addLandmarkFlagpole(g, 7.8, 7.1, lmSamasthaFrontTex, lmSamasthaBackTex, 7.8, 1.8);

  attachBuildingSignageSuite3D({
    group: g,
    texturesToDispose,
    maxAnisotropy,
    nameMl: 'അൽബിർ പ്രീ-സ്കൂൾ · മദ്രസ',
    detailsMl: 'സമസ്ത കേരള ഇസ്‌ലാം മത വിദ്യാഭ്യാസ ബോർഡ്',
    icon: 'madrasa',
    centerZ: -0.8,
    halfWidthX: 7.85,
    halfDepthZ: 5.15,
    sideBoardY: 3.9,
    gateBoardX: -5.4,
    gateBoardZ: 7.4,
  });
}

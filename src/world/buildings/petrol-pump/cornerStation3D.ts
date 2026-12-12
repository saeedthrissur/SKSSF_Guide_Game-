import * as THREE from 'three';
import { createGreenHighwaySignTexture } from '../../infrastructure/textures';
import type { LandmarkBuildContext } from '../buildingContext';
import { buildPetrolPumpDispensers3D } from './dispensers';

/**
 * Open 90-Degree Corner-Lot Fuel Station (IN from cross_west South, OUT to chord_vert_n East).
 * Flush y = 0.04 forecourt (zero raised step), glowing underside LED canopy, back office cabin,
 * SE road-corner price pylon totem, and L-shaped inner N & W boundary walls only.
 */
export function buildPetrolPumpCornerStation3D(ctx: LandmarkBuildContext): void {
  const { group: g, materials, nightWindowMats, texturesToDispose, maxAnisotropy } = ctx;
  const { whiteStuccoMat, glassBlueMat, rbCurbMat } = materials;

  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.3 });
  const amberBandMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28 });
  const forecourtMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const canopyLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  nightWindowMats.push(canopyLightMat);

  // Flush flat corner-lot concrete forecourt (top flush at y = 0.04 matching road asphalt)
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.04, 27.2), forecourtMat);
  forecourt.position.set(0, 0.02, 0);
  forecourt.receiveShadow = true;
  g.add(forecourt);

  // Painted IN (South cross_west edge) & OUT (East chord_vert_n edge) directional lane arrows
  const laneArrowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const inArrowStem = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.015, 3.2), laneArrowMat);
  inArrowStem.position.set(-1.5, 0.048, 10.6);
  g.add(inArrowStem);
  const outArrowStem = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.015, 0.55), laneArrowMat);
  outArrowStem.position.set(10.6, 0.048, 0.5);
  g.add(outArrowStem);

  // Canopy roof + glowing underside LED panel
  const roof = new THREE.Mesh(new THREE.BoxGeometry(17.6, 1.15, 11.4), canopyMat);
  roof.position.set(0, 5.65, -0.5);
  g.add(roof);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.38, 11.6), amberBandMat);
  trim.position.set(0, 5.05, -0.5);
  g.add(trim);
  const underGlow = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 9.8), canopyLightMat);
  underGlow.rotation.x = Math.PI / 2;
  underGlow.position.set(0, 5.04, -0.5);
  g.add(underGlow);

  // Central Support Pillars + Cantilever T-Beams along the central dispenser spine (z = -1.6)
  // Leaves all 4 corners and IN/OUT turning lanes 100% open and unobstructed!
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 });
  for (const cx of [-2.5, 2.5]) {
    // Reinforced central plinth sitting cleanly between dispensers (-5, 0, +5)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.85), rbCurbMat);
    plinth.position.set(cx, 0.28, -1.6);
    g.add(plinth);

    // Heavy central structural column
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.72, 4.75, 0.92), whiteStuccoMat);
    col.position.set(cx, 2.75, -1.6);
    col.castShadow = true;
    g.add(col);

    // Green-and-amber collar sleeve
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.05, 0.98), canopyMat);
    collar.position.set(cx, 1.35, -1.6);
    g.add(collar);

    // Front & rear steel cantilever T-beam arms supporting the overhanging canopy
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 9.6), steelMat);
    beam.position.set(cx, 4.92, -0.5);
    g.add(beam);

    // Angled structural gusset struts bracing the cantilever
    for (const dir of [-1, 1] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 3.1), amberBandMat);
      strut.position.set(cx, 4.25, -1.6 + dir * 1.45);
      strut.rotation.x = dir * 0.42;
      g.add(strut);
    }
  }
  // Longitudinal tie-beam connecting the 2 central columns under the canopy
  const spineBeam = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.38, 0.48), steelMat);
  spineBeam.position.set(0, 4.92, -1.6);
  g.add(spineBeam);

  // 3 Fuel Dispenser Islands + Precision Small Pink Trigger Boxes
  g.add(buildPetrolPumpDispensers3D(ctx, canopyLightMat));

  // Back office cabin tucked cleanly along the inner North wall
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(10.8, 3.8, 3.4), whiteStuccoMat);
  cabin.position.set(-1.5, 1.95, -9.8);
  g.add(cabin);
  const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.65, 0.24), glassBlueMat);
  cabinWin.position.set(-1.5, 2.15, -8.06);
  g.add(cabinWin);

  // Canopy Fascia Signboard facing BOTH open road sides (South & East)
  const pumpSignTex = createGreenHighwaySignTexture(
    '⛽ മഹല്ല് പെട്രോൾ പമ്പ്',
    'IN (തെക്ക്) · OUT (കിഴക്ക്) · 24×7 FUEL',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(pumpSignTex);
  const pumpSignMat = new THREE.MeshStandardMaterial({
    map: pumpSignTex,
    emissiveMap: pumpSignTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.45,
  });
  const pumpSignSouth = new THREE.Mesh(new THREE.BoxGeometry(10.4, 1.5, 0.26), pumpSignMat);
  pumpSignSouth.position.set(0, 5.72, 5.28);
  g.add(pumpSignSouth);
  const pumpSignEast = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.5, 9.2), pumpSignMat);
  pumpSignEast.position.set(8.88, 5.72, -0.5);
  g.add(pumpSignEast);

  // Prominent Price Pylon / Totem Sign at Outer SE Road Corner (+11.3, +11.3)
  const pylonGrp = new THREE.Group();
  pylonGrp.position.set(11.3, 0, 11.3);
  pylonGrp.rotation.y = Math.PI * 0.25;
  const pylonBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 1.3), rbCurbMat);
  pylonBase.position.set(0, 0.3, 0);
  pylonGrp.add(pylonBase);
  const pylonBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8.6, 0.85), canopyMat);
  pylonBody.position.set(0, 4.6, 0);
  pylonBody.castShadow = true;
  pylonGrp.add(pylonBody);
  const pylonCrown = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.6, 1.05), amberBandMat);
  pylonCrown.position.set(0, 9.0, 0);
  pylonGrp.add(pylonCrown);

  const pylonPriceTex = createGreenHighwaySignTexture(
    '⛽ PETROL ₹105 · DIESEL ₹94',
    'മഹല്ല് ഫ്യുവൽ സ്റ്റേഷൻ · IN ⬇ · OUT ➡',
    'parking',
    maxAnisotropy
  );
  texturesToDispose.push(pylonPriceTex);
  const pylonFace = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 5.8, 0.92),
    new THREE.MeshStandardMaterial({
      map: pylonPriceTex,
      emissiveMap: pylonPriceTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.72,
    })
  );
  pylonFace.position.set(0, 5.2, 0);
  pylonGrp.add(pylonFace);
  g.add(pylonGrp);

  // Solid Continuous L-Shaped Inner Back Boundary Walls ONLY (North -Z & West -X)
  const ppNorthWall = new THREE.Mesh(new THREE.BoxGeometry(27.2, 2.3, 0.45), whiteStuccoMat);
  ppNorthWall.position.set(0, 1.15, -13.4);
  g.add(ppNorthWall);
  const ppNorthCap = new THREE.Mesh(new THREE.BoxGeometry(27.4, 0.26, 0.56), canopyMat);
  ppNorthCap.position.set(0, 2.38, -13.4);
  g.add(ppNorthCap);

  const ppWestWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.3, 27.2), whiteStuccoMat);
  ppWestWall.position.set(-13.4, 1.15, 0);
  g.add(ppWestWall);
  const ppWestCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 27.4), canopyMat);
  ppWestCap.position.set(-13.4, 2.38, 0);
  g.add(ppWestCap);

  const nwCornerPil = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.65, 0.85), amberBandMat);
  nwCornerPil.position.set(-13.4, 1.32, -13.4);
  g.add(nwCornerPil);
}

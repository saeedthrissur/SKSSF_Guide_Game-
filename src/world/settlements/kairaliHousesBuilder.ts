import * as THREE from 'three';
import {
  ADVANCE_DIRECTION_SIGNS,
  AIRPORT_WORLD_SPEC,
  CROSS_WEST_ZONES,
  EDGE_IDS,
  MAHALLU_BOUNDS,
  MAHALLU_LANDMARKS,
  PETROL_PUMP_ZONE,
  ROAD_HALF_WIDTH,
  getEdgeLength,
  isNearPetrolCornerOpenFrontage,
  isParkingBayAt,
  minDistanceToAnyRoad,
  minDistanceToRailwayTrack,
  sampleEdgeAtT,
} from '../../utils/mahalluLoopRoute';
import { ELEVATED_TRANSIT_STATIONS } from '../infrastructure/metro/metroSpecs';
import { MALABAR_BUS_STOPS } from '../regions/malabarPlacesRegistry';
import { isNavigableWaterAt } from '../infrastructure/waterways';
import {
  registerVendingMachineSpot,
  resetDynamicVendingMachines,
} from '../props/vendingMachines3D';
import {
  addInstancedBatch,
  inGradeSeparatedCorridor,
  nearAnyRoundabout,
  nearAnyTJunction,
} from '../terrain/terrainGroundBuilder';

export interface KairaliHousesBuildResult {
  placedHouseCoords: Array<{ x: number; z: number }>;
  nightWindowMats: THREE.MeshStandardMaterial[];
}

export function buildKairaliHousesWorld(
  scene: THREE.Scene,
  wallTexs: THREE.CanvasTexture[],
  gateTexs: THREE.CanvasTexture[],
  houseTexs: THREE.CanvasTexture[]
): KairaliHousesBuildResult {
  const wallBuckets: { x: number; y: number; z: number; rotY: number }[][] = [[], [], [], [], [], []];
  const pillarList: { x: number; y: number; z: number; rotY: number }[] = [];
  const pillarCapList: { x: number; y: number; z: number; rotY: number }[] = [];
  const pillarLampList: { x: number; y: number; z: number; rotY: number }[] = [];
  const gateBuckets: { x: number; y: number; z: number; rotY: number }[][] = [[], [], [], [], []];
  const houseBuckets: { x: number; y: number; z: number; rotY: number }[][] = [[], [], []];
  const houseBackList: { x: number; y: number; z: number; rotY: number }[] = [];
  const houseTileRoofList: { x: number; y: number; z: number; rotY: number }[] = [];
  const houseTileRidgeList: { x: number; y: number; z: number; rotY: number }[] = [];
  const houseVillaSlabList: { x: number; y: number; z: number; rotY: number }[] = [];
  const houseShopCanopyList: { x: number; y: number; z: number; rotY: number }[] = [];

  const findClosestLandmark = (x: number, z: number, distM: number) => {
    for (const lm of MAHALLU_LANDMARKS) {
      if (Math.hypot(x - lm.x, z - lm.z) < distM) return lm;
    }
    return null;
  };

  const pushPillarWithCap = (px: number, pz: number, rotY: number, withLamp: boolean) => {
    pillarList.push({ x: px, y: 1.02, z: pz, rotY });
    pillarCapList.push({ x: px, y: 2.22, z: pz, rotY });
    if (withLamp) {
      pillarLampList.push({ x: px, y: 2.42, z: pz, rotY });
    }
  };

  const dirSignPts = ADVANCE_DIRECTION_SIGNS.map((ds) => {
    const sp = sampleEdgeAtT(ds.edgeId, ds.t);
    return { x: sp.x + sp.rx * ds.side * 10.2, z: sp.z + sp.rz * ds.side * 10.2 };
  });
  const nearAnyDirSign = (x: number, z: number, distM: number) =>
    dirSignPts.some((p) => Math.hypot(x - p.x, z - p.z) < distM);

  const placedHouseCoords: Array<{ x: number; z: number }> = [];
  const drivewayList: { x: number; y: number; z: number; rotY: number }[] = [];
  const garagePadList: { x: number; y: number; z: number; rotY: number }[] = [];
  const garageRoofList: { x: number; y: number; z: number; rotY: number }[] = [];
  const garagePostList: { x: number; y: number; z: number; rotY: number }[] = [];
  const garageLineList: { x: number; y: number; z: number; rotY: number }[] = [];
  resetDynamicVendingMachines();

  // Authentic 3D Kairali houses, modern villas & Fresh Mart mini-supermarkets — EACH enclosed by
  // its own 4-sided compound wall (`ചുറ്റുമതിൽ`), twin gate pillars + gate (`ഗേറ്റ്`), and driveway.
  for (const eid of EDGE_IDS) {
    const edgeLen = getEdgeLength(eid);
    const segCount = Math.max(18, Math.ceil(edgeLen / 4.6));

    for (let i = 0; i < segCount; i++) {
      const t = (i + 0.5) / segCount;
      const s = sampleEdgeAtT(eid, t);
      if (eid === 'cross_west' && Math.abs(s.y) > 0.12) continue;
      if (eid === 'lens_left' && Math.abs(s.z) < CROSS_WEST_ZONES.trenchHalfWidthZ + 2.4) continue;

      const cosH = Math.cos(s.headingRad);
      const sinH = Math.sin(s.headingRad);
      const plotGroup = Math.floor(i / 4);

      for (const side of [-1, 1] as const) {
        const bay = isParkingBayAt(eid, t);
        if (bay && bay.side === side) continue;
        if (!(i % 4 === 2 || (i % 6 === 0 && (plotGroup + (side > 0 ? 1 : 0)) % 2 === 1))) continue;

        const gateX = s.x + s.rx * side * 8.6;
        const gateZ = s.z + s.rz * side * 8.6;
        const hx = s.x + s.rx * side * 15.2;
        const hz = s.z + s.rz * side * 15.2;

        const clearOfHouses = placedHouseCoords.every((h) => Math.hypot(hx - h.x, hz - h.z) >= 24.0);
        const clearOfMetroStations = ELEVATED_TRANSIT_STATIONS.every(
          (st) => Math.hypot(hx - st.x, hz - st.z) >= 34.0
        );
        const nearAnyBusStop = MALABAR_BUS_STOPS.some(
          (bs) => Math.hypot(gateX - bs.roadX, gateZ - bs.roadZ) < 13.5
        );
        const nearPetrolPumpFront =
          isNearPetrolCornerOpenFrontage(gateX, gateZ) ||
          Math.hypot(hx - PETROL_PUMP_ZONE.pumpX, hz - PETROL_PUMP_ZONE.pumpZ) < 22.0;
        const nearAirportAccessRoad =
          Math.abs(hx - AIRPORT_WORLD_SPEC.accessRoadX) < 16.0 && hz < MAHALLU_BOUNDS.minZ + 22;
        const nearAlBayanConnector = Math.hypot(hx - 249.6, hz - 80) < 18.0;
        const lm = findClosestLandmark(hx, hz, 30);

        const rearCorner1X = s.x + s.rx * side * 24.2 + 7.8 * sinH;
        const rearCorner1Z = s.z + s.rz * side * 24.2 + 7.8 * cosH;
        const rearCorner2X = s.x + s.rx * side * 24.2 - 7.8 * sinH;
        const rearCorner2Z = s.z + s.rz * side * 24.2 - 7.8 * cosH;
        if (
          lm !== null ||
          nearAnyRoundabout(gateX, gateZ, 5.5) ||
          nearAnyTJunction(gateX, gateZ, 5.5) ||
          nearAnyDirSign(gateX, gateZ, 6.2) ||
          nearAnyBusStop ||
          nearPetrolPumpFront ||
          nearAirportAccessRoad ||
          nearAlBayanConnector ||
          isNavigableWaterAt(hx, hz) ||
          minDistanceToAnyRoad(hx, hz) < 12.8 ||
          minDistanceToAnyRoad(gateX, gateZ) < ROAD_HALF_WIDTH + 3.2 ||
          minDistanceToRailwayTrack(hx, hz) < 28 ||
          inGradeSeparatedCorridor(hx, hz, 20.5) ||
          inGradeSeparatedCorridor(gateX, gateZ, 19.0) ||
          inGradeSeparatedCorridor(rearCorner1X, rearCorner1Z, 19.0) ||
          inGradeSeparatedCorridor(rearCorner2X, rearCorner2Z, 19.0) ||
          !clearOfHouses ||
          !clearOfMetroStations
        ) {
          continue;
        }

        const styleIdx = (plotGroup * 5 + i + (side > 0 ? 2 : 0)) % 3;
        const faceRotY = s.headingRad + (side < 0 ? Math.PI / 2 : -Math.PI / 2);
        const bodyCenterX = hx + s.rx * side * 2.55;
        const bodyCenterZ = hz + s.rz * side * 2.55;
        placedHouseCoords.push({ x: hx, z: hz }, { x: bodyCenterX, z: bodyCenterZ });

        const facadeH = styleIdx === 0 ? 4.4 : styleIdx === 1 ? 5.6 : 4.8;
        houseBuckets[styleIdx].push({
          x: hx,
          y: facadeH * 0.5,
          z: hz,
          rotY: faceRotY,
        });
        houseBackList.push({
          x: bodyCenterX,
          y: facadeH * 0.5,
          z: bodyCenterZ,
          rotY: s.headingRad,
        });
        if (styleIdx === 0) {
          houseTileRoofList.push({
            x: bodyCenterX,
            y: facadeH + 1.28,
            z: bodyCenterZ,
            rotY: s.headingRad,
          });
          houseTileRidgeList.push({
            x: bodyCenterX,
            y: facadeH + 2.52,
            z: bodyCenterZ,
            rotY: s.headingRad,
          });
        } else if (styleIdx === 1) {
          houseVillaSlabList.push({
            x: bodyCenterX,
            y: facadeH + 0.22,
            z: bodyCenterZ,
            rotY: s.headingRad,
          });
        } else {
          houseShopCanopyList.push({
            x: hx - s.rx * side * 0.55,
            y: 3.45,
            z: hz - s.rz * side * 0.55,
            rotY: s.headingRad,
          });
          // Register a 100% Free Interactive Vending Machine beside open Fresh Mart mini-supermarkets
          const vmX = hx - s.rx * side * 1.45 + sinH * 4.15;
          const vmZ = hz - s.rz * side * 1.45 + cosH * 4.15;
          if (minDistanceToAnyRoad(vmX, vmZ) >= ROAD_HALF_WIDTH + 3.0) {
            registerVendingMachineSpot({
              id: `vm_freshmart_${eid}_${i}_${side}`,
              x: vmX,
              y: 0.08,
              z: vmZ,
              rotY: faceRotY,
              locationMl: 'ഫ്രഷ് മാർട്ട് (Fresh Mart)',
              locationAr: '',
              attachGroup: 'world',
            });
          }
        }

        const wallIdx = (plotGroup * 5 + (side > 0 ? 2 : 0) + eid.length) % wallTexs.length;
        const gateIdx = (plotGroup * 3 + (side > 0 ? 1 : 0)) % gateTexs.length;

        // 1) Front gate pillars + gate centered on front wall (keep Fresh Mart open!)
        for (const pz of [-2.35, 2.35]) {
          pushPillarWithCap(gateX + pz * sinH, gateZ + pz * cosH, s.headingRad, true);
        }
        if (styleIdx !== 2) {
          gateBuckets[gateIdx].push({
            x: gateX,
            y: 0.96,
            z: gateZ,
            rotY: faceRotY,
          });
        }

        // 2) Front flanking compound wall segments
        for (const along of [-5.0, 5.0]) {
          const fwx = gateX + along * sinH;
          const fwz = gateZ + along * cosH;
          if (minDistanceToAnyRoad(fwx, fwz) >= ROAD_HALF_WIDTH + 2.8) {
            wallBuckets[wallIdx].push({ x: fwx, y: 0.86, z: fwz, rotY: s.headingRad });
          }
        }
        for (const along of [-7.65, 7.65]) {
          pushPillarWithCap(gateX + along * sinH, gateZ + along * cosH, s.headingRad, false);
        }

        // 3) Left & Right side compound walls
        const perpRotY = s.headingRad + Math.PI / 2;
        for (const along of [-7.65, 7.65]) {
          for (const depthOff of [11.2, 16.4, 21.4]) {
            const swx = s.x + s.rx * side * depthOff + along * sinH;
            const swz = s.z + s.rz * side * depthOff + along * cosH;
            wallBuckets[wallIdx].push({ x: swx, y: 0.86, z: swz, rotY: perpRotY });
          }
          pushPillarWithCap(
            s.x + s.rx * side * 23.8 + along * sinH,
            s.z + s.rz * side * 23.8 + along * cosH,
            s.headingRad,
            false
          );
        }

        // 4) Rear compound wall
        for (const along of [-5.0, 0, 5.0]) {
          const bwx = s.x + s.rx * side * 23.8 + along * sinH;
          const bwz = s.z + s.rz * side * 23.8 + along * cosH;
          wallBuckets[wallIdx].push({ x: bwx, y: 0.86, z: bwz, rotY: s.headingRad });
        }

        // 5) Paved Connecting Driveway
        drivewayList.push({
          x: s.x + s.rx * side * 9.1,
          y: 0.045,
          z: s.z + s.rz * side * 9.1,
          rotY: s.headingRad,
        });

        // 6) Open Doorless Garage Bay / Carport (വാതിലുകളില്ലാത്ത ഗാരേജ്) with aligned parking lines
        // Strictly open on all sides with zero doors, tucked inside compound yard for residential houses.
        if (styleIdx === 0 || styleIdx === 1) {
          const gDepth = 11.75;
          const gAlong = 4.95;
          const gx = s.x + s.rx * side * gDepth + gAlong * sinH;
          const gz = s.z + s.rz * side * gDepth + gAlong * cosH;
          garagePadList.push({ x: gx, y: 0.055, z: gz, rotY: s.headingRad });
          garageRoofList.push({ x: gx, y: 2.58, z: gz, rotY: s.headingRad });
          for (const dOff of [-1.85, 1.85]) {
            const pAlong = 6.35;
            garagePostList.push({
              x: s.x + s.rx * side * (gDepth + dOff) + pAlong * sinH,
              y: 1.29,
              z: s.z + s.rz * side * (gDepth + dOff) + pAlong * cosH,
              rotY: s.headingRad,
            });
          }
          // Left & right crisp white aligned parking bay lines inside open garage
          for (const lOff of [-1.25, 1.25]) {
            garageLineList.push({
              x: s.x + s.rx * side * gDepth + (gAlong + lOff) * sinH,
              y: 0.09,
              z: s.z + s.rz * side * gDepth + (gAlong + lOff) * cosH,
              rotY: s.headingRad,
            });
          }
        }
      }
    }
  }

  if (drivewayList.length > 0) {
    const drivewayGeo = new THREE.BoxGeometry(9.4, 0.06, 4.1);
    const drivewayMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.86,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const dwDummy = new THREE.Object3D();
    const dwInst = new THREE.InstancedMesh(drivewayGeo, drivewayMat, drivewayList.length);
    for (let i = 0; i < drivewayList.length; i++) {
      const it = drivewayList[i];
      dwDummy.position.set(it.x, it.y, it.z);
      dwDummy.rotation.set(0, it.rotY, 0);
      dwDummy.scale.set(1, 1, 1);
      dwDummy.updateMatrix();
      dwInst.setMatrixAt(i, dwDummy.matrix);
    }
    dwInst.instanceMatrix.needsUpdate = true;
    dwInst.receiveShadow = true;
    dwInst.computeBoundingSphere();
    scene.add(dwInst);
  }

  // Instanced Open Doorless Residential Carports / Garages + White Aligned Parking Lines
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(4.4, 0.07, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 }),
    garagePadList
  );
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(4.7, 0.14, 3.3),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.25 }),
    garageRoofList
  );
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(0.14, 2.52, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.45 }),
    garagePostList
  );
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(3.8, 0.025, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }),
    garageLineList
  );

  wallTexs.forEach((tex, idx) =>
    addInstancedBatch(
      scene,
      new THREE.BoxGeometry(0.36, 2.04, 5.35),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }),
      wallBuckets[idx]
    )
  );
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(0.56, 2.36, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62 }),
    pillarList
  );
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(0.72, 0.14, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 }),
    pillarCapList
  );
  const nightWindowMats: THREE.MeshStandardMaterial[] = [];
  const pillarLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  nightWindowMats.push(pillarLampMat);
  addInstancedBatch(scene, new THREE.SphereGeometry(0.16, 10, 8), pillarLampMat, pillarLampList);
  gateTexs.forEach((tex, idx) =>
    addInstancedBatch(
      scene,
      new THREE.PlaneGeometry(4.5, 2.2),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide }),
      gateBuckets[idx]
    )
  );
  houseTexs.forEach((tex, idx) => {
    const hMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffe4a3,
      emissiveIntensity: 0.06,
      roughness: idx === 2 ? 0.22 : 0.65,
      metalness: idx === 2 ? 0.18 : 0.02,
      side: THREE.FrontSide,
    });
    nightWindowMats.push(hMat);
    const facadeH = idx === 0 ? 4.4 : idx === 1 ? 5.6 : 4.8;
    addInstancedBatch(scene, new THREE.PlaneGeometry(8.2, facadeH), hMat, houseBuckets[idx]);
  });
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(5.0, 4.75, 8.22),
    new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.82 }),
    houseBackList
  );
  const tileRoofGeo = new THREE.ConeGeometry(4.8, 2.55, 4);
  tileRoofGeo.rotateY(Math.PI / 4);
  tileRoofGeo.scale(0.92, 1.0, 1.44);
  addInstancedBatch(
    scene,
    tileRoofGeo,
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 }),
    houseTileRoofList
  );
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(0.36, 0.24, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }),
    houseTileRidgeList
  );
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(5.7, 0.42, 8.9),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }),
    houseVillaSlabList
  );
  addInstancedBatch(
    scene,
    new THREE.BoxGeometry(1.45, 0.22, 8.5),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35 }),
    houseShopCanopyList
  );

  return {
    placedHouseCoords,
    nightWindowMats,
  };
}

import * as THREE from 'three';
import {
  AIRPORT_WORLD_SPEC,
  EDGE_IDS,
  MAHALLU_LANDMARKS,
  getEdgeLength,
  isNearPetrolCornerOpenFrontage,
  isParkingBayAt,
  minDistanceToAnyRoad,
  minDistanceToRailwayTrack,
  sampleEdgeAtT,
} from '../../utils/mahalluLoopRoute';
import {
  ELEVATED_TRANSIT_STATIONS,
  METRO_LOOP_SAMPLES,
  MONORAIL_LOOP_SAMPLES,
} from '../infrastructure/metro/metroSpecs';
import { MALABAR_BUS_STOPS } from '../regions/malabarPlacesRegistry';
import { MALABAR_SKYWALKS } from '../infrastructure/roads/skywalksWorld3D';
import { TRANSPORT_STAND_SPECS } from '../stands/transportStandsSpecs';
import { SERVICE_STATION_SPECS } from '../service-stations/stationsRegistry';
import { isNavigableWaterAt } from '../infrastructure/waterways';
import {
  inGradeSeparatedCorridor,
  nearAnyRoundabout,
  nearAnyTJunction,
} from '../terrain/terrainGroundBuilder';

const TAU = Math.PI * 2;
const _treeDummy = new THREE.Object3D();

export interface TreeInstanceGroup {
  mesh: THREE.InstancedMesh;
  seeds: { x: number; y: number; z: number; scale: number; rot: number }[];
}

export interface VillageFoliageScatterResult {
  treeMeshes: TreeInstanceGroup[];
  springBlossomMesh: THREE.InstancedMesh | null;
}

export function createCrossedTreeGeometry(w: number, h: number): THREE.BufferGeometry {
  const p1 = new THREE.PlaneGeometry(w, h);
  p1.translate(0, h * 0.5, 0);
  const p2 = new THREE.PlaneGeometry(w, h);
  p2.rotateY(Math.PI / 2);
  p2.translate(0, h * 0.5, 0);

  const pos1 = p1.attributes.position.array as Float32Array;
  const pos2 = p2.attributes.position.array as Float32Array;
  const uv1 = p1.attributes.uv.array as Float32Array;
  const uv2 = p2.attributes.uv.array as Float32Array;
  const idx1 = p1.index!.array;
  const idx2 = p2.index!.array;

  const mergedPos = new Float32Array(pos1.length + pos2.length);
  mergedPos.set(pos1, 0);
  mergedPos.set(pos2, pos1.length);

  const mergedUv = new Float32Array(uv1.length + uv2.length);
  mergedUv.set(uv1, 0);
  mergedUv.set(uv2, uv1.length);

  const vOff = pos1.length / 3;
  const mergedIdx = new Uint16Array(idx1.length + idx2.length);
  mergedIdx.set(idx1, 0);
  for (let k = 0; k < idx2.length; k++) mergedIdx[idx1.length + k] = idx2[k] + vOff;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  geo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  geo.computeVertexNormals();
  p1.dispose();
  p2.dispose();
  return geo;
}

export function buildVillageFoliageScatter(
  scene: THREE.Scene,
  treeCoconutTex: THREE.CanvasTexture,
  treeMangoTex: THREE.CanvasTexture,
  placedHouseCoords: Array<{ x: number; z: number }>
): VillageFoliageScatterResult {
  const coconutSeeds: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
  const mangoSeeds: { x: number; y: number; z: number; scale: number; rot: number }[] = [];

  const nearAnyLandmark = (x: number, z: number, distM: number) =>
    MAHALLU_LANDMARKS.some((lm) => Math.hypot(x - lm.x, z - lm.z) < distM);

  const nearMetroOrMonorailTrack = (tx: number, tz: number, clearanceM: number): boolean => {
    for (let k = 0; k < METRO_LOOP_SAMPLES.length; k += 2) {
      const p = METRO_LOOP_SAMPLES[k];
      if (Math.hypot(tx - p.x, tz - p.z) < clearanceM) return true;
    }
    for (let k = 0; k < MONORAIL_LOOP_SAMPLES.length; k += 2) {
      const p = MONORAIL_LOOP_SAMPLES[k];
      if (Math.hypot(tx - p.x, tz - p.z) < clearanceM) return true;
    }
    return false;
  };

  for (const eid of EDGE_IDS) {
    const count = Math.max(12, Math.round(getEdgeLength(eid) / 14));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.3) / count;
      const s = sampleEdgeAtT(eid, t);
      if (nearAnyRoundabout(s.x, s.z, 10) || nearAnyTJunction(s.x, s.z, 10)) continue;
      for (const side of [-1, 1] as const) {
        const dist = 16.0 + ((i * 13 + (side > 0 ? 5 : 0)) % 18);
        const tx = s.x + s.rx * side * dist;
        const tz = s.z + s.rz * side * dist;
        const nearParkingBay = isParkingBayAt(eid, t)?.side === side;
        const nearStand = TRANSPORT_STAND_SPECS.some((st) => Math.hypot(tx - st.x, tz - st.z) < 22.0);
        const nearService = SERVICE_STATION_SPECS.some((sv) => Math.hypot(tx - sv.x, tz - sv.z) < 20.0);
        const inAirportZone =
          tx > AIRPORT_WORLD_SPEC.centerX - 195 &&
          tx < AIRPORT_WORLD_SPEC.centerX + 205 &&
          tz > AIRPORT_WORLD_SPEC.runwayZ - 55 &&
          tz < AIRPORT_WORLD_SPEC.terminalZ + 44;
        const nearStation = ELEVATED_TRANSIT_STATIONS.some((st) => Math.hypot(tx - st.x, tz - st.z) < 34.0);
        const nearSkywalk = MALABAR_SKYWALKS.some((sw) => Math.hypot(tx - sw.x, tz - sw.z) < 22.0);
        const nearHouse = placedHouseCoords.some((h) => Math.hypot(tx - h.x, tz - h.z) < 12.5);
        const nearBusStop = MALABAR_BUS_STOPS.some((bs) => Math.hypot(tx - bs.roadX, tz - bs.roadZ) < 13.0);
        if (
          nearParkingBay ||
          nearStand ||
          nearService ||
          inAirportZone ||
          minDistanceToAnyRoad(tx, tz) < 15.5 ||
          minDistanceToRailwayTrack(tx, tz) < 26 ||
          isNavigableWaterAt(tx, tz) ||
          isNearPetrolCornerOpenFrontage(tx, tz) ||
          nearAnyLandmark(tx, tz, 24) ||
          inGradeSeparatedCorridor(tx, tz, 14.0) ||
          nearStation ||
          nearSkywalk ||
          nearHouse ||
          nearBusStop ||
          nearMetroOrMonorailTrack(tx, tz, 14.0)
        ) {
          continue;
        }
        const seed = { x: tx, y: 0, z: tz, scale: 0.88 + ((i * 7) % 4) * 0.14, rot: (i * 1.4) % TAU };
        if ((i + (side > 0 ? 1 : 0)) % 3 === 0) mangoSeeds.push(seed);
        else coconutSeeds.push(seed);
      }
    }
  }

  const treeMeshes: TreeInstanceGroup[] = [];
  const addTreeInst = (
    tex: THREE.CanvasTexture,
    seeds: { x: number; y: number; z: number; scale: number; rot: number }[],
    w: number,
    h: number
  ) => {
    if (seeds.length === 0) return;
    const inst = new THREE.InstancedMesh(
      createCrossedTreeGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.82 }),
      seeds.length
    );
    for (let i = 0; i < seeds.length; i++) {
      _treeDummy.position.set(seeds[i].x, seeds[i].y, seeds[i].z);
      _treeDummy.rotation.set(0, seeds[i].rot, 0);
      _treeDummy.scale.setScalar(seeds[i].scale);
      _treeDummy.updateMatrix();
      inst.setMatrixAt(i, _treeDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
    treeMeshes.push({ mesh: inst, seeds });
  };
  addTreeInst(treeCoconutTex, coconutSeeds, 7.5, 10.0);
  addTreeInst(treeMangoTex, mangoSeeds, 7.2, 8.0);

  let springBlossomMesh: THREE.InstancedMesh | null = null;
  if (mangoSeeds.length > 0) {
    const clustersPerTree = 4;
    const totalBlossoms = mangoSeeds.length * clustersPerTree;
    const blossomGeo = new THREE.IcosahedronGeometry(0.62, 0);
    const blossomMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.02,
      emissive: 0x3b1224,
      emissiveIntensity: 0.25,
    });
    const inst = new THREE.InstancedMesh(blossomGeo, blossomMat, totalBlossoms);
    const blossomPalette = [
      new THREE.Color(0xf472b6),
      new THREE.Color(0xfacc15),
      new THREE.Color(0xfb7185),
      new THREE.Color(0xfde047),
    ];
    let idx = 0;
    for (let ti = 0; ti < mangoSeeds.length; ti++) {
      const s = mangoSeeds[ti];
      const crownY = s.y + 5.2 * s.scale;
      for (let ci = 0; ci < clustersPerTree; ci++) {
        const ang = s.rot + (ci / clustersPerTree) * TAU + (ti % 3) * 0.4;
        const rad = (1.1 + (ci % 2) * 0.75) * s.scale;
        _treeDummy.position.set(
          s.x + Math.cos(ang) * rad,
          crownY + ((ci % 2 === 0 ? 0.55 : -0.35) * s.scale),
          s.z + Math.sin(ang) * rad
        );
        _treeDummy.rotation.set(ci * 0.6, ang, ci * 0.4);
        _treeDummy.scale.setScalar((0.75 + (ci % 3) * 0.22) * s.scale);
        _treeDummy.updateMatrix();
        inst.setMatrixAt(idx, _treeDummy.matrix);
        inst.setColorAt(idx, blossomPalette[(ti + ci) % blossomPalette.length]);
        idx++;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.visible = false;
    scene.add(inst);
    springBlossomMesh = inst;
  }

  return {
    treeMeshes,
    springBlossomMesh,
  };
}

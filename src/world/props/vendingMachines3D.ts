/**
 * Interactive 100% FREE Vending Machines (آلَةُ بَيْعٍ · مَجَّانًا) for Supermarket,
 * Fresh Mart walk-in shops, Railway/Metro stations, Bus Stops & Shaded Parks.
 * Strictly zero alcohol, zero payment/coin gates, full Arabic تَشْكِيلْ.
 */

import * as THREE from 'three';
import { drawCenteredCanvasText } from '../infrastructure/textures/flagTextures';
import {
  MAHALLU_LANDMARKS,
  RAILWAY_WORLD_SPEC,
  minDistanceToAnyRoad,
} from '../../utils/mahalluLoopRoute';
import { ELEVATED_TRANSIT_STATIONS } from '../infrastructure/metro/metroSpecs';

export type VendingCategory = 'drinks' | 'snacks' | 'gear';

export interface VendingMachineItem {
  id: string;
  category: VendingCategory;
  emoji: string;
  arabicName: string;
  malayalamName: string;
  subtitleMl: string;
  colorHex: number;
  gearAction?: 'toggle_umbrella' | 'toggle_flashlight' | 'refresh_boost';
}

export const VENDING_CATEGORY_LABELS: Record<VendingCategory, { ar: string; ml: string }> = {
  drinks: { ar: 'مَشْرُوبَاتٌ حَلَالٌ (٠٪)', ml: 'മദ്യരഹിത പാനീയങ്ങൾ' },
  snacks: { ar: 'وَجَبَاتٌ خَفِيفَةٌ', ml: 'ലഘുഭക്ഷണങ്ങൾ' },
  gear: { ar: 'أَدَوَاتٌ مُفِيدَةٌ', ml: 'ഉപയോഗപ്രദമായ സാധനങ്ങൾ' },
};

export const VENDING_MACHINE_ITEMS: readonly VendingMachineItem[] = [
  // Alcohol-Free Drinks
  {
    id: 'cold_water',
    category: 'drinks',
    emoji: '💧',
    arabicName: 'الْمَاءُ الْبَارِدُ',
    malayalamName: 'തണുത്ത ശുദ്ധജലം',
    subtitleMl: 'ശുദ്ധമായ തണുത്ത കുടിവെള്ളം · 0% ആൽക്കഹോൾ',
    colorHex: 0x38bdf8,
  },
  {
    id: 'fruit_juice',
    category: 'drinks',
    emoji: '🧃',
    arabicName: 'عَصِيرٌ طَازَجٌ',
    malayalamName: 'ഫ്രഷ് ഫ്രൂട്ട് ജ്യൂസ്',
    subtitleMl: 'മാങ്ങ, ഓറഞ്ച് & നാരങ്ങ പ്രകൃതിദത്ത ജ്യൂസ്',
    colorHex: 0xf97316,
  },
  {
    id: 'tea_coffee',
    category: 'drinks',
    emoji: '☕',
    arabicName: 'شَايٌ وَقَهْوَةٌ',
    malayalamName: 'ചൂടുള്ള ചായ & കാപ്പി',
    subtitleMl: 'മധുരമുള്ള സുലൈമാനി, ചായ & കാപ്പി',
    colorHex: 0x92400e,
  },

  // Snacks
  {
    id: 'biscuits',
    category: 'snacks',
    emoji: '🍪',
    arabicName: 'بِسْكُوتٌ مَقْرَمِشٌ',
    malayalamName: 'ബിസ്ക്കറ്റ് പായ്ക്ക്',
    subtitleMl: 'ക്രിസ്പി ബട്ടർ & ഗോതമ്പ് ബിസ്ക്കറ്റുകൾ',
    colorHex: 0xd97706,
  },
  {
    id: 'chocolate_bar',
    category: 'snacks',
    emoji: '🍫',
    arabicName: 'حَلْوَى الشُّوكُولَاتَةِ',
    malayalamName: 'ചോക്ലേറ്റ് ബാർ',
    subtitleMl: 'ഊർജ്ജം നൽകുന്ന കൊക്കോ ചോക്ലേറ്റ്',
    colorHex: 0x78350f,
  },
  {
    id: 'muffins',
    category: 'snacks',
    emoji: '🧁',
    arabicName: 'كَعْكَةٌ طَرِيَّةٌ',
    malayalamName: 'മഫിൻ കേക്ക്',
    subtitleMl: 'സോഫ്റ്റ് വാനില-ഈത്തപ്പഴ മഫിൻ',
    colorHex: 0xec4899,
  },
  {
    id: 'nuts_dried_fruits',
    category: 'snacks',
    emoji: '🥜',
    arabicName: 'فَوَاكِهُ مُجَفَّفَةٌ وَمُكَسَّرَاتٌ',
    malayalamName: 'നട്സ് & ഡ്രൈ ഫ്രൂട്ട്സ്',
    subtitleMl: 'ഈത്തപ്പഴം, ബദാം, കശുവണ്ടി & ഉണക്കമുന്തിരി',
    colorHex: 0xf59e0b,
  },

  // Useful Gear
  {
    id: 'umbrella',
    category: 'gear',
    emoji: '☂️',
    arabicName: 'مِظَلَّةٌ وَاقِيَةٌ',
    malayalamName: 'കുട (Umbrella)',
    subtitleMl: 'വെയിലിലും മഴയിലും തുറന്ന് ഉപയോഗിക്കാം',
    colorHex: 0x10b981,
    gearAction: 'toggle_umbrella',
  },
  {
    id: 'flashlight',
    category: 'gear',
    emoji: '🔦',
    arabicName: 'مِصْبَاحٌ يَدَوِيٌّ',
    malayalamName: 'ടോർച്ച് (Flashlight)',
    subtitleMl: 'രാത്രിയിലും തുരങ്കങ്ങളിലും വെളിച്ചം നൽകുന്നു',
    colorHex: 0xfacc15,
    gearAction: 'toggle_flashlight',
  },
  {
    id: 'refreshment_pack',
    category: 'gear',
    emoji: '✨',
    arabicName: 'تَنْشِيطٌ',
    malayalamName: 'റിഫ്രഷ്മെന്റ് പാക്ക് (تَنْشِيطٌ)',
    subtitleMl: 'വേഗതയും ഉന്മേഷവും വർദ്ധിപ്പിക്കുന്നു',
    colorHex: 0x34d399,
    gearAction: 'refresh_boost',
  },
] as const;

export interface PlacedVendingMachineSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  locationMl: string;
  locationAr: string;
  /** Optional scene group tag; e.g. supermarket interior hides outside */
  attachGroup?: 'world' | 'supermarket_interior';
}

const dynamicVendingMachines: PlacedVendingMachineSpec[] = [];

export function resetDynamicVendingMachines(): void {
  dynamicVendingMachines.length = 0;
}

export function registerVendingMachineSpot(spec: PlacedVendingMachineSpec): void {
  // Avoid duplicating within 4m
  for (const existing of dynamicVendingMachines) {
    if (Math.hypot(existing.x - spec.x, existing.z - spec.z) < 4.0) return;
  }
  dynamicVendingMachines.push(spec);
}

/** Static public transit, station, supermarket, and park vending machine locations */
export function buildFixedPublicVendingSpots(): PlacedVendingMachineSpec[] {
  const spots: PlacedVendingMachineSpec[] = [];

  // 1) Supermarket inside & front porch (derived from MAHALLU_LANDMARKS)
  const sm = MAHALLU_LANDMARKS.find((l) => l.id === 'supermarket');
  if (sm) {
    const cosH = Math.cos(sm.headingRad);
    const sinH = Math.sin(sm.headingRad);
    const toWorld = (lx: number, lz: number) => ({
      x: sm.x + lx * cosH + lz * sinH,
      z: sm.z - lx * sinH + lz * cosH,
    });
    const interiorSpot = toWorld(-6.3, 2.2);
    spots.push({
      id: 'vm_supermarket_inside',
      x: interiorSpot.x,
      y: 0.42,
      z: interiorSpot.z,
      rotY: sm.headingRad + Math.PI * 0.5,
      locationMl: 'സൂപ്പർമാർക്കറ്റ് അകവശം',
      locationAr: 'دَاخِلَ السُّوبَرْمَارْكِتِ',
      attachGroup: 'supermarket_interior',
    });
    const porchSpot = toWorld(-5.2, 5.15);
    spots.push({
      id: 'vm_supermarket_porch',
      x: porchSpot.x,
      y: 0.42,
      z: porchSpot.z,
      rotY: sm.headingRad,
      locationMl: 'സൂപ്പർമാർക്കറ്റ് കവാടം',
      locationAr: 'مَدْخَلُ السُّوبَرْمَارْكِتِ',
      attachGroup: 'world',
    });
  }

  // 2) Railway Stations A & B platform plazas
  for (const st of RAILWAY_WORLD_SPEC.stations) {
    const cosH = Math.cos(st.headingRad);
    const sinH = Math.sin(st.headingRad);
    const wx = st.x + 8.6 * cosH + 14.0 * sinH;
    const wz = st.z - 8.6 * sinH + 14.0 * cosH;
    if (minDistanceToAnyRoad(wx, wz) >= 7.5) {
      spots.push({
        id: `vm_rail_${st.id}`,
        x: wx,
        y: 0.08,
        z: wz,
        rotY: st.headingRad - Math.PI * 0.5,
        locationMl: st.nameMl,
        locationAr: 'مَحَطَّةُ الْقِطَارِ',
        attachGroup: 'world',
      });
    }
  }

  // 3) Metro & Monorail Ground Plazas (beside lift lobbies, strictly clear of roads)
  for (let i = 0; i < Math.min(4, ELEVATED_TRANSIT_STATIONS.length); i++) {
    const ms = ELEVATED_TRANSIT_STATIONS[i];
    const yaw = Math.atan2(ms.x - ms.liftX, ms.z - ms.liftZ);
    const candX = ms.liftX - Math.sin(yaw) * 4.5 + Math.cos(yaw) * 3.4;
    const candZ = ms.liftZ - Math.cos(yaw) * 4.5 - Math.sin(yaw) * 3.4;
    if (minDistanceToAnyRoad(candX, candZ) >= 7.2) {
      spots.push({
        id: `vm_transit_${ms.id}`,
        x: candX,
        y: 0.08,
        z: candZ,
        rotY: yaw,
        locationMl: ms.shortMl,
        locationAr: 'مَحَطَّةُ الْمِتْرُو',
        attachGroup: 'world',
      });
    }
  }

  // 4) Key Public Parks & Bus Stops (strictly clear of roads >= 9.5m)
  const publicSpots: Array<{
    id: string;
    x: number;
    z: number;
    rotY: number;
    ml: string;
    ar: string;
  }> = [
    {
      id: 'vm_bus_north',
      x: -17.8,
      z: -158.2,
      rotY: Math.PI * 0.5,
      ml: 'നോർത്ത് ബസ് സ്റ്റോപ്പ് പ്ലാസ',
      ar: 'مَوْقِفُ الْحَافِلَاتِ الشَّمَالِيُّ',
    },
    {
      id: 'vm_bus_central',
      x: 17.8,
      z: -52.2,
      rotY: -Math.PI * 0.5,
      ml: 'മലബാർ സെൻട്രൽ ബസ് സ്റ്റോപ്പ്',
      ar: 'مَوْقِفُ الْحَافِلَاتِ الْمَرْكَزِيُّ',
    },
    {
      id: 'vm_river_park_west',
      x: -241.5,
      z: 49.5,
      rotY: Math.PI * 0.5,
      ml: 'പുഴയോര പാർക്ക് (വടക്ക്)',
      ar: 'حَدِيقَةُ النَّهْرِ',
    },
    {
      id: 'vm_albayan_plaza',
      x: 470.0,
      z: 19.8,
      rotY: -Math.PI * 0.5,
      ml: 'അൽ-ബയാൻ ടൗൺഷിപ്പ് പ്ലാസ',
      ar: 'سَاحَةُ الْبَيَانِ',
    },
  ];
  for (const ps of publicSpots) {
    if (minDistanceToAnyRoad(ps.x, ps.z) >= 8.5) {
      spots.push({
        id: ps.id,
        x: ps.x,
        y: 0.08,
        z: ps.z,
        rotY: ps.rotY,
        locationMl: ps.ml,
        locationAr: ps.ar,
        attachGroup: 'world',
      });
    }
  }

  return spots;
}

export function getAllVendingMachineSpots(): PlacedVendingMachineSpec[] {
  return [...buildFixedPublicVendingSpots(), ...dynamicVendingMachines];
}

export function findNearbyVendingMachine(
  x: number,
  z: number,
  y: number,
  maxDist = 3.8
): PlacedVendingMachineSpec | null {
  if (y > 3.5) return null;
  let best: PlacedVendingMachineSpec | null = null;
  let bestD = maxDist;
  for (const vm of getAllVendingMachineSpots()) {
    const d = Math.hypot(x - vm.x, z - vm.z);
    if (d < bestD) {
      bestD = d;
      best = vm;
    }
  }
  return best;
}

export interface VendingDispenseAnimHandle {
  triggerDispense: (machineId: string, itemColorHex: number) => void;
  update: (dt: number, elapsed: number) => void;
  texturesToDispose: THREE.Texture[];
}

export function makeVendingFrontTexture(
  texturesToDispose: THREE.Texture[],
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const vc = document.createElement('canvas');
  vc.width = 512;
  vc.height = 768;
  const vctx = vc.getContext('2d')!;
  vctx.fillStyle = '#064e3b';
  vctx.fillRect(0, 0, 512, 768);
  vctx.fillStyle = '#10b981';
  vctx.fillRect(16, 16, 480, 122);
  vctx.strokeStyle = '#fde047';
  vctx.lineWidth = 8;
  vctx.strokeRect(12, 12, 488, 744);
  drawCenteredCanvasText(vctx, 'آلَةُ بَيْعٍ · مَجَّانًا', 26, 486, 56, {
    maxFontSize: 38,
    minFontSize: 20,
    fontWeight: '900',
    fontFamily: '"Amiri", "Noto Naskh Arabic", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });
  drawCenteredCanvasText(vctx, '100% സൗജന്യ വെൻഡിംഗ് · FREE', 26, 486, 108, {
    maxFontSize: 24,
    minFontSize: 14,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#fef08a',
  });

  vctx.fillStyle = '#0f172a';
  vctx.fillRect(36, 156, 440, 424);
  const rows = [
    { y: 210, label: '💧 عَصِيرٌ وَمَاءٌ · പാനീയം (0%)' },
    { y: 310, label: '🍪 حَلْوَى وَفَوَاكِهُ · സ്നാക്സ്' },
    { y: 410, label: '☂️ مِظَلَّةٌ وَمِصْبَاحٌ · കുട & ടോർച്ച്' },
    { y: 510, label: '✨ تَنْشِيطٌ · റിഫ്രഷ് പാക്ക്' },
  ];
  for (const r of rows) {
    vctx.fillStyle = '#1e293b';
    vctx.fillRect(48, r.y - 36, 416, 74);
    drawCenteredCanvasText(vctx, r.label, 58, 454, r.y, {
      maxFontSize: 24,
      minFontSize: 14,
      fontWeight: '800',
      fontFamily: '"Amiri", "Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#e2e8f0',
    });
  }
  vctx.fillStyle = '#fbbf24';
  vctx.fillRect(96, 616, 320, 76);
  drawCenteredCanvasText(vctx, 'مَجَّانًا · 100% സൗജന്യം', 104, 408, 654, {
    maxFontSize: 30,
    minFontSize: 16,
    fontWeight: '900',
    fontFamily: '"Amiri", "Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#0f172a',
  });
  const vTex = new THREE.CanvasTexture(vc);
  vTex.colorSpace = THREE.SRGBColorSpace;
  vTex.anisotropy = maxAnisotropy;
  texturesToDispose.push(vTex);
  return vTex;
}

interface MachineAnimNode {
  id: string;
  flapPivot: THREE.Group;
  dropItem: THREE.Mesh;
  dropMat: THREE.MeshStandardMaterial;
  beaconRing: THREE.Mesh;
  timer: number;
}

/**
 * Builds interactive 3D vending machine groups with motorized dispenser hatch + popping product mesh
 * so picking any item triggers crisp mechanical feedback directly in the 3D scene!
 */
export function attachVendingMachinesToScene(params: {
  worldRoot: THREE.Object3D;
  supermarketInteriorGroup?: THREE.Object3D;
  maxAnisotropy?: number;
}): VendingDispenseAnimHandle {
  const { worldRoot, supermarketInteriorGroup, maxAnisotropy = 4 } = params;
  const texturesToDispose: THREE.Texture[] = [];
  const frontTex = makeVendingFrontTexture(texturesToDispose, maxAnisotropy);

  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.24,
    roughness: 0.25,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x065f46,
    roughness: 0.38,
    metalness: 0.32,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.3,
    metalness: 0.45,
  });
  const chuteMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });

  const bodyGeo = new THREE.BoxGeometry(1.24, 2.18, 0.86);
  const faceGeo = new THREE.PlaneGeometry(1.14, 1.98);
  const sideStripeGeo = new THREE.BoxGeometry(0.06, 2.08, 0.68);
  const flapGeo = new THREE.BoxGeometry(0.62, 0.26, 0.05);
  const dropGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10);
  const ringGeo = new THREE.RingGeometry(0.95, 1.15, 24);

  const nodes = new Map<string, MachineAnimNode>();
  const allSpots = getAllVendingMachineSpots();

  // Compute local transform if attaching into supermarketInteriorGroup
  const sm = MAHALLU_LANDMARKS.find((l) => l.id === 'supermarket');

  for (const spot of allSpots) {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.09;
    grp.add(body);

    const face = new THREE.Mesh(faceGeo, frontMat);
    face.position.set(0, 1.12, 0.44);
    grp.add(face);

    for (const sx of [-0.63, 0.63]) {
      const stripe = new THREE.Mesh(sideStripeGeo, trimMat);
      stripe.position.set(sx, 1.09, 0);
      grp.add(stripe);
    }

    // Motorized dispense flap + glowing chute pocket
    const flapPivot = new THREE.Group();
    flapPivot.position.set(0, 0.34, 0.45);
    const flap = new THREE.Mesh(flapGeo, chuteMat);
    flap.position.set(0, -0.11, 0);
    flapPivot.add(flap);
    grp.add(flapPivot);

    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const dropItem = new THREE.Mesh(dropGeo, dropMat);
    dropItem.position.set(0, 0.25, 0.52);
    dropItem.visible = false;
    grp.add(dropItem);

    const beaconRing = new THREE.Mesh(ringGeo, ringMat);
    beaconRing.rotation.x = -Math.PI * 0.5;
    beaconRing.position.set(0, 0.04, 0.62);
    grp.add(beaconRing);

    if (spot.attachGroup === 'supermarket_interior' && supermarketInteriorGroup && sm) {
      // Transform back to supermarket local space (supermarketInteriorGroup already sits at sm)
      const dx = spot.x - sm.x;
      const dz = spot.z - sm.z;
      const cosH = Math.cos(sm.headingRad);
      const sinH = Math.sin(sm.headingRad);
      const lx = dx * cosH - dz * sinH;
      const lz = dx * sinH + dz * cosH;
      grp.position.set(lx, spot.y, lz);
      grp.rotation.y = spot.rotY - sm.headingRad;
      supermarketInteriorGroup.add(grp);
    } else {
      grp.position.set(spot.x, spot.y, spot.z);
      grp.rotation.y = spot.rotY;
      worldRoot.add(grp);
    }

    nodes.set(spot.id, {
      id: spot.id,
      flapPivot,
      dropItem,
      dropMat,
      beaconRing,
      timer: 0,
    });
  }

  return {
    texturesToDispose,
    triggerDispense: (machineId: string, itemColorHex: number) => {
      const n = nodes.get(machineId);
      if (!n) return;
      n.timer = 2.2;
      n.dropMat.color.setHex(itemColorHex);
      n.dropMat.emissive.setHex(itemColorHex);
      n.dropItem.visible = true;
    },
    update: (dt: number, elapsed: number) => {
      const pulse = 0.96 + Math.sin(elapsed * 3.5) * 0.08;
      for (const n of nodes.values()) {
        n.beaconRing.scale.setScalar(pulse);
        if (n.timer > 0) {
          n.timer = Math.max(0, n.timer - dt);
          const p = 1 - n.timer / 2.2;
          // Open dispenser flap smoothly then close
          const flapOpen = p < 0.7 ? Math.sin((p / 0.7) * Math.PI) : 0;
          n.flapPivot.rotation.x = -flapOpen * 1.15;
          // Dispensed item drops & rises cleanly toward pickup hand
          n.dropItem.position.set(0, 0.22 + Math.sin(p * Math.PI) * 0.28, 0.54 + Math.min(0.24, p * 0.45));
          n.dropItem.rotation.y = elapsed * 4.5;
          n.dropItem.visible = n.timer > 0.05;
        } else {
          n.flapPivot.rotation.x = 0;
          n.dropItem.visible = false;
        }
      }
    },
  };
}

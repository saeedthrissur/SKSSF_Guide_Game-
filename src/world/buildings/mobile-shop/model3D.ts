import * as THREE from 'three';
import { MOBILE_SHOP_LANDMARK_SPEC } from './manifest';

function createShopBannerTexture(
  primaryText: string,
  secondaryText: string,
  bgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(primaryText, canvas.width / 2, 58);

    ctx.fillStyle = accentHex;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(secondaryText, canvas.width / 2, 112);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Bright Modern Exterior 3D Mobile Shop & Outdoor Solar Fast-Charging Kiosk
 * Strictly uses MeshStandardMaterial & MeshLambertMaterial ONLY (ZERO MeshPhysicalMaterial).
 * Solid enclosed storefront facade — NO empty enterable interior boxes.
 */
export function createMobileShopMesh(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'mobile_shop_kiosk';

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.15,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    metalness: 0.08,
  });
  const trimBlueMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.42,
    metalness: 0.35,
  });
  const showcaseGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.25,
  });
  const batteryGlowMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.85,
    roughness: 0.3,
    metalness: 0.2,
  });
  const solarPanelMat = new THREE.MeshLambertMaterial({
    color: 0x1e3a8a,
  });
  const bayFloorMat = new THREE.MeshLambertMaterial({
    color: 0x064e3b,
  });

  // Base concrete pad
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.36, 7.6), plinthMat);
  plinth.position.y = 0.18;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Main solid retail kiosk body (no empty hollow interior)
  const body = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.1, 5.4), wallMat);
  body.position.set(0, 2.41, -0.4);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Architectural facade blue framing & overhang canopy
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.45, 6.8), trimBlueMat);
  roofCap.position.set(0, 4.68, 0.05);
  roofCap.castShadow = true;
  group.add(roofCap);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.24, 2.3), trimBlueMat);
  canopy.position.set(0, 3.25, 3.1);
  canopy.castShadow = true;
  group.add(canopy);

  // Illuminated retail storefront glass display panel (solid facade backing)
  const showcase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.15, 0.22), showcaseGlassMat);
  showcase.position.set(0, 1.82, 2.35);
  group.add(showcase);

  // Roof solar energy array
  const solar = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.12, 3.8), solarPanelMat);
  solar.position.set(0, 4.98, -0.2);
  solar.rotation.x = 0.12;
  group.add(solar);

  // Facade fascia signboard ("മൊബൈൽ ഷോപ്പ് · مَحَلُّ الْهَوَاتِفِ")
  const signTex = createShopBannerTexture(
    'മൊബൈൽ ഷോപ്പ് · مَحَلُّ الْهَوَاتِفِ',
    '⚡ 100% ചാർജിംഗ് · شَحْنٌ سَرِيعٌ',
    '#0f172a',
    '#34d399'
  );
  const signMat = new THREE.MeshLambertMaterial({ map: signTex });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.05, 0.18), signMat);
  signBoard.position.set(0, 3.95, 3.55);
  group.add(signBoard);

  // Outdoor Solar Fast-Charging Kiosk Pillar + Green Battery Emblem
  const chargePad = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 3.2), bayFloorMat);
  chargePad.position.set(5.4, 0.05, 2.6);
  chargePad.receiveShadow = true;
  group.add(chargePad);

  const chargerPillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.45, 0.72), plinthMat);
  chargerPillar.position.set(5.4, 1.25, 1.15);
  chargerPillar.castShadow = true;
  group.add(chargerPillar);

  const batteryScreen = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.15, 0.1), batteryGlowMat);
  batteryScreen.position.set(5.4, 1.5, 1.52);
  group.add(batteryScreen);

  const batteryCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.1), batteryGlowMat);
  batteryCap.position.set(5.4, 2.15, 1.52);
  group.add(batteryCap);

  const chargerSignTex = createShopBannerTexture(
    '⚡ 100% ചാർജ്',
    'شَحْنٌ سَرِيعٌ',
    '#064e3b',
    '#a7f3d0'
  );
  const chargerTopSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.52, 0.16),
    new THREE.MeshLambertMaterial({ map: chargerSignTex })
  );
  chargerTopSign.position.set(5.4, 2.75, 1.22);
  group.add(chargerTopSign);

  group.position.set(MOBILE_SHOP_LANDMARK_SPEC.x, 0, MOBILE_SHOP_LANDMARK_SPEC.z);
  group.rotation.y = MOBILE_SHOP_LANDMARK_SPEC.headingRad;
  return group;
}

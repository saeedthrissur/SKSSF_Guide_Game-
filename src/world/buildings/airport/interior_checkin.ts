import * as THREE from 'three';
import { makeCrispBoardTexture } from '../../infrastructure/textures/crispBoardTexture';

/**
 * Modular Walkable International Terminal Concourse, Waiting Lounge, Baggage Carousel,
 * Flight Information Display & Prayer Hall Portal (strictly aniconic & made-up destinations).
 */
export function buildAirportCheckInInterior3D(texturesToDispose?: THREE.Texture[]): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'airport_interior_checkin';

  const deskMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25 });
  const seatTealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
  const emeraldMusallaMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.48 });

  // 1. Central Flight Departure Information LED Display (strictly made-up destinations & full Tashkeel!)
  const flightTex = makeCrispBoardTexture(
    'ഫ്ലൈറ്റുകൾ: അൽ-മഷ്‌രിഖ് · മർജാൻ എമിറേറ്റ് · ദക്ഷിണ/നോർത്ത് ഭാരതം',
    'الْمَشْرِقُ · إِمَارَةُ الْمَرْجَانِ · جَنُوبُ وَشَمَالُ بَهَارَتَ',
    '#0f172a',
    '#38bdf8'
  );
  texturesToDispose?.push(flightTex);
  const flightBoard = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 2.2, 0.22),
    new THREE.MeshStandardMaterial({
      map: flightTex,
      emissiveMap: flightTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.48,
      roughness: 0.28,
    })
  );
  flightBoard.position.set(0, 6.2, -9.8);
  grp.add(flightBoard);

  // 2. Waiting Lounge Bench Rows on Left & Right Concourse Wing (aniconic seating!)
  for (const sideX of [-24, 24]) {
    for (let row = 0; row < 2; row++) {
      const benchZ = 4.2 + row * 2.4;
      const benchBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.48, 0.78), seatTealMat);
      benchBase.position.set(sideX, 0.48, benchZ);
      grp.add(benchBase);
      const backRest = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.56, 0.14), deskMat);
      backRest.position.set(sideX, 0.92, benchZ - 0.34);
      grp.add(backRest);
    }
  }

  // 3. Automated Baggage Claim Carousel Oval + Non-Violent Travel Luggage Crates
  const carouselBase = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.48, 3.2), beltMat);
  carouselBase.position.set(-25, 0.32, -8.2);
  grp.add(carouselBase);
  const bagColors = [0x0284c7, 0xd97706, 0x059669, 0xbe123c];
  for (let b = 0; b < 4; b++) {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.55, 0.68),
      new THREE.MeshStandardMaterial({ color: bagColors[b], roughness: 0.52 })
    );
    bag.position.set(-28.4 + b * 2.2, 0.82, -8.2);
    grp.add(bag);
  }

  // 4. Dedicated Tranquil Airport Prayer Room (مُصَلَّى) Archway Portal on East Wing
  const prayerPortal = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.6, 0.6), emeraldMusallaMat);
  prayerPortal.position.set(36, 1.9, -9.8);
  grp.add(prayerPortal);
  const prayerTex = makeCrispBoardTexture(
    'പ്രാർത്ഥനാ ഹാൾ · مُصَلَّى الْمَطَارِ',
    'QUIET PRAYER & WUDU LOUNGE',
    '#064e3b',
    '#fde68a'
  );
  texturesToDispose?.push(prayerTex);
  const prayerSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.95, 0.16),
    new THREE.MeshStandardMaterial({
      map: prayerTex,
      emissiveMap: prayerTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
    })
  );
  prayerSign.position.set(36, 4.1, -9.5);
  grp.add(prayerSign);

  // Side accent kiosks along central concourse corridor
  for (const kx of [-12.5, 12.5]) {
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 0.95), deskMat);
    kiosk.position.set(kx, 0.62, 6.2);
    grp.add(kiosk);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 0.99), accentMat);
    trim.position.set(kx, 1.22, 6.2);
    grp.add(trim);
  }

  return grp;
}

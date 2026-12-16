/**
 * Shared registry of sit-able park, promenade, bus-stop, masjid courtyard, and waterfront benches
 * placed across Malabar & Al-Bayan Township.
 * Both the 3D world builder and the on-foot interaction controller read this single source of truth.
 */

export interface InteractiveBenchSpec {
  id: string;
  x: number;
  z: number;
  y: number;
  /** Direction the seated player faces (radians, 0 = +Z) */
  facingRad: number;
  labelMl: string;
  material: 'teak_wood' | 'granite_stone';
}

export const INTERACTIVE_WORLD_BENCHES: InteractiveBenchSpec[] = [
  // Bus Stop Shelter Benches (strictly inside bus shelters, >= 16m from carriageway)
  { id: 'bench_bus_north', x: -16.85, z: -154, y: 0, facingRad: Math.PI * 0.5, labelMl: 'നോർത്ത് ബസ് സ്റ്റോപ്പ് ബെഞ്ച്', material: 'granite_stone' },
  { id: 'bench_bus_central', x: 16.85, z: -48, y: 0, facingRad: -Math.PI * 0.5, labelMl: 'മലബാർ സെൻട്രൽ ബസ് സ്റ്റോപ്പ് ബെഞ്ച്', material: 'granite_stone' },
  { id: 'bench_bus_south', x: 16.85, z: 158, y: 0, facingRad: -Math.PI * 0.5, labelMl: 'സൗത്ത് അവന്യൂ ബസ് സ്റ്റോപ്പ് ബെഞ്ച്', material: 'granite_stone' },
  // Masjid & Madrasa Courtyard Gardens (inside open scenic courtyards, well clear of roads & walls)
  { id: 'bench_masjid_garden_1', x: -24, z: 26, y: 0, facingRad: Math.PI * 0.25, labelMl: 'മസ്ജിദ് മുറ്റം വിശ്രമ ബെഞ്ച്', material: 'granite_stone' },
  { id: 'bench_madrasa_yard', x: 24, z: -20, y: 0, facingRad: -Math.PI * 0.5, labelMl: 'മദ്രസ പൂന്തോട്ട ബെഞ്ച്', material: 'teak_wood' },
  // Dedicated Scenic Riverbank Parks (പുഴയോര പാർക്കുകൾ — aligned with WATERWAY_SPECS.riverbankParks!)
  { id: 'bench_river_park_west_n', x: -244, z: 46, y: 0, facingRad: Math.PI * 0.5, labelMl: 'പുഴയോര പാർക്ക് ബെഞ്ച് (വടക്ക്)', material: 'granite_stone' },
  { id: 'bench_river_park_west_s', x: -216, z: 150, y: 0, facingRad: Math.PI * 0.5, labelMl: 'കുളിർതീരം പാർക്ക് ബെഞ്ച്', material: 'teak_wood' },
  { id: 'bench_river_park_east', x: 118, z: 124, y: 0, facingRad: -Math.PI * 0.5, labelMl: 'കനാൽതീരം പാർക്ക് ബെഞ്ച്', material: 'teak_wood' },
  // Coastal Promenade Benches (open waterfront viewpoints)
  { id: 'bench_beach_promenade_1', x: 24, z: 534, y: 0, facingRad: 0, labelMl: 'കടൽത്തീര ബെഞ്ച് (തെക്ക്)', material: 'teak_wood' },
  { id: 'bench_beach_promenade_2', x: -72, z: 528, y: 0, facingRad: 0, labelMl: 'കടൽത്തീര ബെഞ്ച് (പടിഞ്ഞാറ്)', material: 'teak_wood' },
  // Railway Station Plaza Bench
  { id: 'bench_rail_platform', x: 256, z: -26, y: 0, facingRad: Math.PI * 0.5, labelMl: 'റെയിൽവേ സ്റ്റേഷൻ ബെഞ്ച്', material: 'granite_stone' },
  // Al-Bayan Township East Plateau & Bus Shelter Bench
  { id: 'bench_albayan_masjid', x: 472, z: -96, y: 0, facingRad: 0, labelMl: 'അൽ-ബയാൻ മസ്ജിദ് പാർക്ക് ബെഞ്ച്', material: 'granite_stone' },
  { id: 'bench_albayan_plaza', x: 468.35, z: 24, y: 0, facingRad: -Math.PI * 0.5, labelMl: 'അൽ-ബയാൻ ബസ് സ്റ്റോപ്പ് ബെഞ്ച്', material: 'teak_wood' },
  // Mountain Viewpoint & Summit Bamboo Village Bench
  { id: 'bench_hill_viewpoint', x: -455, z: 245, y: 24, facingRad: Math.PI * 0.25, labelMl: 'മലമുകളിലെ കാഴ്ച ബെഞ്ച്', material: 'teak_wood' },
];

export function findNearbyInteractiveBench(
  x: number,
  z: number,
  y: number,
  maxDist = 3.2
): InteractiveBenchSpec | null {
  let best: InteractiveBenchSpec | null = null;
  let bestD = maxDist;
  for (const b of INTERACTIVE_WORLD_BENCHES) {
    if (Math.abs((b.y ?? 0) - y) > 2.4) continue;
    const d = Math.hypot(x - b.x, z - b.z);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

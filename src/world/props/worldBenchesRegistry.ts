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
  // Main Avenue & Malabar Town Bus Stops (spaced cleanly along footpaths, never on carriageway)
  { id: 'bench_town_park_1', x: -12.5, z: -22, y: 0, facingRad: Math.PI * 0.5, labelMl: 'മലബാർ ടൗൺ പാർക്ക് ബെഞ്ച്', material: 'teak_wood' },
  { id: 'bench_town_park_2', x: 12.5, z: -48, y: 0, facingRad: -Math.PI * 0.5, labelMl: 'ബസ് സ്റ്റോപ്പ് വിശ്രമ ബെഞ്ച്', material: 'teak_wood' },
  { id: 'bench_masjid_garden_1', x: -24, z: 26, y: 0, facingRad: Math.PI * 0.25, labelMl: 'മസ്ജിദ് മുറ്റം വിശ്രമ ബെഞ്ച്', material: 'granite_stone' },
  { id: 'bench_madrasa_yard', x: 22, z: -18, y: 0, facingRad: -Math.PI * 0.5, labelMl: 'മദ്രസ പൂന്തോട്ട ബെഞ്ച്', material: 'teak_wood' },
  // Coastal Promenade & Riverfront Bund (തിണ്ട്) Benches
  { id: 'bench_riverfront_1', x: 138, z: -64, y: 0, facingRad: Math.PI * 0.5, labelMl: 'പുഴയോര കാഴ്ച ബെഞ്ച്', material: 'granite_stone' },
  { id: 'bench_riverfront_2', x: 138, z: 42, y: 0, facingRad: Math.PI * 0.5, labelMl: 'തിണ്ട് വിശ്രമ ബെഞ്ച്', material: 'granite_stone' },
  { id: 'bench_beach_promenade_1', x: 214, z: 165, y: 0, facingRad: Math.PI * 0.5, labelMl: 'കടൽത്തീര ബെഞ്ച് (തെക്ക്)', material: 'teak_wood' },
  { id: 'bench_beach_promenade_2', x: 214, z: -140, y: 0, facingRad: Math.PI * 0.5, labelMl: 'കടൽത്തീര ബെഞ്ച് (വടക്ക്)', material: 'teak_wood' },
  // Railway Station & Bus Corridor Benches
  { id: 'bench_rail_platform', x: -168, z: 16, y: 0, facingRad: Math.PI * 0.5, labelMl: 'റെയിൽവേ സ്റ്റേഷൻ ബെഞ്ച്', material: 'granite_stone' },
  { id: 'bench_bus_corridor_n', x: -12.5, z: -185, y: 0, facingRad: Math.PI * 0.5, labelMl: 'നോർത്ത് ബസ് സ്റ്റോപ്പ് ബെഞ്ച്', material: 'teak_wood' },
  { id: 'bench_bus_corridor_s', x: 12.5, z: 192, y: 0, facingRad: -Math.PI * 0.5, labelMl: 'സൗത്ത് ബസ് സ്റ്റോപ്പ് ബെഞ്ച്', material: 'teak_wood' },
  // Al-Bayan Township & Masjid Park Benches
  { id: 'bench_albayan_masjid', x: -342, z: -268, y: 0, facingRad: 0, labelMl: 'അൽ-ബയാൻ മസ്ജിദ് പാർക്ക് ബെഞ്ച്', material: 'granite_stone' },
  { id: 'bench_albayan_plaza', x: -310, z: -225, y: 0, facingRad: -Math.PI * 0.5, labelMl: 'അൽ-ബയാൻ ടൗൺഷിപ്പ് ബെഞ്ച്', material: 'teak_wood' },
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

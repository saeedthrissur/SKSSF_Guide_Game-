import type { EntityPluginManifest } from '../../../types/pluginEntityContract';

export const ORGANIZATION_OFFICES_MANIFEST: EntityPluginManifest = {
  id: 'building_organization_wing_offices',
  category: 'building',
  version: '1.0.0',
  titleMl: 'സംഘടനാ & വിംഗ് ഓഫീസുകൾ (SYS, വിഖായ, ട്രെൻഡ്, ത്വലബ, ഇബാദ്)',
  titleAr: 'مَكَاتِبُ الْمُنَظَّمَةِ وَالْأَجْنِحَةِ',
  titleEn: 'Dedicated Organization & Wing Offices with Walkable Portico',
  aniconicVerified: true,
  zeroWeaponsVerified: true,
  entryModule: 'src/world/buildings/organization-offices/organizationOffices3D.ts',
};

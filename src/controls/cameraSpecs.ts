import type { Jeep3DCameraMode } from "../components/AnnouncementJeep3DScene";

export const CAMERA_OPTIONS: { id: Jeep3DCameraMode; label: string; shortLabel: string }[] = [
  { id: 'chase', label: 'പിൻകാഴ്ച (ഉയർന്ന്)', shortLabel: 'പിന്നിൽ' },
  { id: 'hood', label: 'ബോണറ്റ് / ഫ്രണ്ട് ക്യാമറ (സ്റ്റിയറിംഗ് ഇല്ലാതെ)', shortLabel: 'ബോണറ്റ്' },
  { id: 'pov', label: 'ഡ്രൈവിംഗ് സീറ്റ് / കോക്ക്പിറ്റ് POV', shortLabel: 'സീറ്റ് POV' },
  { id: 'cinematic', label: 'സിനിമാറ്റിക് വ്യൂ (ഓട്ടോ ആംഗിൾ & സൂം)', shortLabel: 'സിനിമാറ്റിക്' },
  { id: 'top', label: 'മുകളിൽ (എല്ലാ വശവും)', shortLabel: 'മുകളിൽ' },
  { id: 'side', label: 'സൈഡ് വ്യൂ', shortLabel: 'സൈഡ്' },
  { id: 'front', label: 'മുൻഭാഗം → പുറകിലേക്ക്', shortLabel: 'മുന്നിൽ' },
];

export const CORNER_CAMERA_OPTIONS: { id: Jeep3DCameraMode; label: string; shortLabel: string }[] = [
  { id: 'corner_fl', label: 'മുൻ-ഇടത് മൂല', shortLabel: '↖ മുൻ-ഇടത്' },
  { id: 'corner_fr', label: 'മുൻ-വലത് മൂല', shortLabel: '↗ മുൻ-വലത്' },
  { id: 'corner_rl', label: 'പിൻ-ഇടത് മൂല', shortLabel: '↙ പിൻ-ഇടത്' },
  { id: 'corner_rr', label: 'പിൻ-വലത് മൂല', shortLabel: '↘ പിൻ-വലത്' },
];

export const ALL_CAMERA_CYCLE: Jeep3DCameraMode[] = [
  'chase',
  'hood',
  'pov',
  'cinematic',
  'top',
  'side',
  'front',
];

export const MIN_CAMERA_ZOOM = 0.55;
export const MAX_CAMERA_ZOOM = 1.85;
export const CAMERA_ZOOM_STEP = 0.15;

const LEGACY_AVATAR_IDS = [
  'photo-1534528741775-53994a69daeb',
  'photo-1507003211169-0a1dd7228f2d',
  'photo-1573496359142-b8d87734a5a2',
  'photo-1500648767791-00dcc994a43e',
  'photo-1580489944761-15a19d654956',
  'photo-1519085360753-af0119f7cbe7'
];

export const AVATAR_PRESETS = LEGACY_AVATAR_IDS.map((_, index) => `/avatars/corporativo-${index + 1}.svg`);

export function normalizeProfilePhoto(photo) {
  if (typeof photo !== 'string' || !photo.trim()) return null;

  const legacyIndex = LEGACY_AVATAR_IDS.findIndex((id) => photo.includes(id));
  return legacyIndex >= 0 ? AVATAR_PRESETS[legacyIndex] : photo;
}

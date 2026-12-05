// Shared geometry for the future day and night scenes. Dimensions are world units.
export const poolLayout = {
  halfWidth: 2.0,
  halfLength: 0.95,
  depth: 0.65,
  cornerRadius: 0.09,
  rimWidth: 0.065,
  rimY: 2 / 12,
  pitch: -89,
  yaw: 0,
  background: 0xf0f0eb,
  rim: 0xf8f7f0,
  tile: '#e6eef0',
  grout: '#cbd3d2',
  tileRepeat: 8,
  deck: '#f1f0eb',
  deckGrout: '#d9dbd6',
} as const;

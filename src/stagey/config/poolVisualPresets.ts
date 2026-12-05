// Shared geometry for the future day and night scenes. Dimensions are world units.
export const poolLayout = {
  halfWidth: 2.0,
  halfLength: 0.95,
  depth: 0.65,
  cornerRadius: 0.09,
  rimWidth: 0.012,
  rimY: 2 / 12,
  pitch: -89,
  yaw: 0,
  background: 0xf0f0eb,
  rim: 0xf1f0eb,
  tile: '#e6eef0',
  grout: '#cbd3d2',
  tileRepeat: 8,
  deck: '#f1f0eb',
  deckGrout: '#d9dbd6',
} as const;

// Initial daylight tuning; shared physical simulation remains unchanged.
export const daylightOptics = {
  sunDirection: [0.28, 0.94, 0.19] as const,
  ambientDropInterval: 0.38,
  ambientDropRadius: 0.055,
  ambientDropStrength: 0.0018,
} as const;

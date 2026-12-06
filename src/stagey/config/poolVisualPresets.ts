// Shared geometry for the future day and night scenes. Dimensions are world units.
export const poolLayout = {
  halfWidth: 2.0,
  halfLength: 0.95,
  depth: 0.65,
  cornerRadius: 0.09,
  rimWidth: 0.012,
  rimY: 0.018,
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
  sunDirection: [0.48, 0.84, 0.25] as const,
  // Continuous directional micro-waves are evaluated in the visual shaders.
} as const;

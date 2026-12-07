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
  background: 0xf6f3eb,
  rim: 0xf7f4ec,
  tile: '#f1ede4',
  grout: '#e5dfd4',
  tileRepeat: 8,
  deck: '#f6f2e9',
  deckGrout: '#e4ded2',
} as const;

// Initial daylight tuning; shared physical simulation remains unchanged.
export const daylightOptics = {
  sunDirection: [0.48, 0.84, 0.25] as const,
  // Continuous directional micro-waves are evaluated in the visual shaders.
} as const;

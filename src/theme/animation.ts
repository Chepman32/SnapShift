export const timing = {
  micro: 150,
  quick: 250,
  standard: 350,
  emphasized: 500,
  dramatic: 700,
} as const;

export const spring = {
  gentle: {
    damping: 20,
    stiffness: 150,
    mass: 1,
  },
  standard: {
    damping: 18,
    stiffness: 200,
    mass: 1,
  },
  snappy: {
    damping: 15,
    stiffness: 250,
    mass: 1,
  },
  bouncy: {
    damping: 12,
    stiffness: 180,
    mass: 1,
  },
} as const;

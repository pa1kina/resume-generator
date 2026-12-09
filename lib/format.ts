export const FONTS = {
  default: {
    label: "Default serif",
    css: 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
  },
  helvetica: {
    label: "Helvetica",
    css: 'Helvetica, "Helvetica Neue", Arial, sans-serif',
  },
  times: {
    label: "Times New Roman",
    css: '"Times New Roman", Times, serif',
  },
} as const;

export type FontKey = keyof typeof FONTS;
export type BulletKey = "disc" | "star";
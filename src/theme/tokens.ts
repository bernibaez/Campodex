export interface ThemePalette {
  /** 60% — Fondos y superficies */
  bg: string;
  surface: string;
  surface2: string;
  /** 25% — Color primario (#102C36) */
  primary: string;
  primaryInk: string;
  primarySoft: string;
  /** 10% — Elementos secundarios (#173D32) */
  secondary: string;
  secondaryInk: string;
  secondarySoft: string;
  /** 5% — Acentos y reconocimientos (#EFC43B) */
  accent: string;
  accentInk: string;
  accentSoft: string;
  /** Tipografía y separadores */
  ink: string;
  muted: string;
  line: string;
  /** Estados semánticos */
  danger: string;
  dangerSoft: string;
  amber: string;
  amberSoft: string;
  /** Alias heredados para compatibilidad */
  forest: string;
  forestInk: string;
  natural: string;
  lime: string;
  limeInk: string;
  isDark: boolean;
}

export const lightPalette: ThemePalette = {
  bg: "#F7F8F5",
  surface: "#FFFFFF",
  surface2: "#EEF1EC",
  primary: "#102C36",
  primaryInk: "#F7F8F5",
  primarySoft: "#E7EEF0",
  secondary: "#173D32",
  secondaryInk: "#F7F8F5",
  secondarySoft: "#E8F0ED",
  accent: "#EFC43B",
  accentInk: "#102C36",
  accentSoft: "#FBF3D5",
  ink: "#102C36",
  muted: "#5F7177",
  line: "#E4E8E1",
  danger: "#C93B3B",
  dangerSoft: "#FBECEC",
  amber: "#99720F",
  amberSoft: "#FBF3D5",
  forest: "#102C36",
  forestInk: "#F7F8F5",
  natural: "#173D32",
  lime: "#E8F0ED",
  limeInk: "#173D32",
  isDark: false,
};

export const darkPalette: ThemePalette = {
  bg: "#0B191F",
  surface: "#10242C",
  surface2: "#16303A",
  primary: "#F7F8F5",
  primaryInk: "#102C36",
  primarySoft: "#1A3742",
  secondary: "#4D947E",
  secondaryInk: "#0B191F",
  secondarySoft: "#143028",
  accent: "#EFC43B",
  accentInk: "#102C36",
  accentSoft: "#2D2814",
  ink: "#F2F5F2",
  muted: "#8FA3A8",
  line: "#1E3740",
  danger: "#E66060",
  dangerSoft: "#361A1E",
  amber: "#EFC43B",
  amberSoft: "#2D2814",
  forest: "#102C36",
  forestInk: "#F7F8F5",
  natural: "#4D947E",
  lime: "#143028",
  limeInk: "#B7DACB",
  isDark: true,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export interface ThemePalette {
  /** Fondos y superficies (#F7F8F5 / #FFFFFF) */
  bg: string;
  surface: string;
  surface2: string;
  /** Primario (#102C36) */
  primary: string;
  primaryInk: string;
  primarySoft: string;
  /** Secundario (#173D32) */
  secondary: string;
  secondaryInk: string;
  secondarySoft: string;
  /** Acento y reconocimientos (#EFC43B) */
  accent: string;
  accentInk: string;
  accentSoft: string;
  /** Tipografía y separadores (#182522 / #68776E) */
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
  bg: "#FFFFFF",
  surface: "#FFFFFF",
  surface2: "#F4F6F5",
  primary: "#0E242B",
  primaryInk: "#FFFFFF",
  primarySoft: "#EDF2F3",
  secondary: "#174235",
  secondaryInk: "#FFFFFF",
  secondarySoft: "#ECF4F0",
  accent: "#EFC43B",
  accentInk: "#0E242B",
  accentSoft: "#FCF4D9",
  ink: "#111B18",
  muted: "#7A8580",
  line: "#ECEFEA",
  danger: "#C93B3B",
  dangerSoft: "#FBECEC",
  amber: "#99720F",
  amberSoft: "#FCF4D9",
  forest: "#0E242B",
  forestInk: "#FFFFFF",
  natural: "#174235",
  lime: "#ECF4F0",
  limeInk: "#174235",
  isDark: false,
};

export const darkPalette: ThemePalette = {
  bg: "#091419",
  surface: "#102028",
  surface2: "#182D37",
  primary: "#F8F9F7",
  primaryInk: "#0F2933",
  primarySoft: "#1A333E",
  secondary: "#52A088",
  secondaryInk: "#091419",
  secondarySoft: "#143028",
  accent: "#EFC43B",
  accentInk: "#0F2933",
  accentSoft: "#2D2814",
  ink: "#F3F6F4",
  muted: "#8FA39B",
  line: "#1E3540",
  danger: "#E66060",
  dangerSoft: "#361A1E",
  amber: "#EFC43B",
  amberSoft: "#2D2814",
  forest: "#0F2933",
  forestInk: "#F8F9F7",
  natural: "#52A088",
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

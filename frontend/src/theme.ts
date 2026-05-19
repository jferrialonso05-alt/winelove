export const colors = {
  surface: "#FDFBF7",
  onSurface: "#2D2826",
  surfaceSecondary: "#F5F2EA",
  onSurfaceSecondary: "#4A4341",
  surfaceTertiary: "#EBE5D9",
  onSurfaceTertiary: "#5C5451",
  surfaceInverse: "#2D2826",
  onSurfaceInverse: "#FDFBF7",
  brand: "#7A282E",
  brandPrimary: "#7A282E",
  onBrandPrimary: "#FDFBF7",
  brandSecondary: "#984047",
  brandTertiary: "#F0E5E6",
  onBrandTertiary: "#7A282E",
  success: "#425E49",
  onSuccess: "#FDFBF7",
  warning: "#B48248",
  onWarning: "#FDFBF7",
  error: "#B03D3D",
  onError: "#FDFBF7",
  info: "#567382",
  onInfo: "#FDFBF7",
  border: "#EBE5D9",
  borderStrong: "#C8BFAF",
  divider: "#EBE5D9",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
};

export const font = {
  display: "CormorantGaramond_500Medium",
  text: "Inter_400Regular",
  textMedium: "Inter_500Medium",
  textBold: "Inter_700Bold",
};

export const estatColors: Record<string, string> = {
  fermentacio: colors.warning,
  malolactica: colors.info,
  "criança": colors.brandSecondary,
  llest: colors.success,
};

export const estatLabels: Record<string, string> = {
  fermentacio: "Fermentació",
  malolactica: "Malolàctica",
  "criança": "Criança",
  llest: "Llest",
};

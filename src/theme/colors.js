export const lightColors = {
  background: "#F4F6F8",
  surface: "#FFFFFF",
  surfaceAlt: "#E8EDF2",
  primary: "#265B75",
  primaryDark: "#193F52",
  accent: "#C56A3D",
  textPrimary: "#17212B",
  textSecondary: "#5B6874",
  border: "#D2DCE4",
  success: "#2E7D5B",
  danger: "#B94A48",
  overlay: "rgba(17,29,38,0.55)",
  moon: "#E7B85C",
};

export const darkColors = {
  background: "#0F1B24",
  surface: "#172833",
  surfaceAlt: "#213743",
  primary: "#5FA8C2",
  primaryDark: "#36758F",
  accent: "#D98A5D",
  textPrimary: "#EDF4F6",
  textSecondary: "#A9BBC4",
  border: "#304957",
  success: "#65B58B",
  danger: "#E17B72",
  overlay: "rgba(0,0,0,0.7)",
  moon: "#E7B85C",
};

export const themePalettes = {
  light: lightColors,
  darkBlue: darkColors,
  dark: {
    ...darkColors,
    background: "#07090B",
    surface: "#111519",
    surfaceAlt: "#1B2227",
    primary: "#B7C8D0",
    primaryDark: "#8399A4",
    border: "#303A40",
  },
  beige: {
    ...lightColors,
    background: "#F5EFE5",
    surface: "#FFFDF8",
    surfaceAlt: "#EDE2D1",
    primary: "#765B3F",
    primaryDark: "#59442F",
    border: "#DCCBB4",
    textPrimary: "#30271F",
  },
  gray: {
    ...lightColors,
    background: "#ECEDEF",
    surface: "#FFFFFF",
    surfaceAlt: "#E1E3E6",
    primary: "#4F5963",
    primaryDark: "#38414A",
    border: "#CBD0D5",
  },
  darkGreen: {
    ...darkColors,
    background: "#0E1C18",
    surface: "#162A23",
    surfaceAlt: "#203B31",
    primary: "#6BA889",
    primaryDark: "#46765E",
    border: "#315343",
  },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radii = { sm: 8, md: 12, lg: 16, pill: 999 };
export const typography = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: "800" },
  section: { fontSize: 15, lineHeight: 20, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 23, fontWeight: "400" },
  helper: { fontSize: 13, lineHeight: 19, fontWeight: "500" },
};

// ---------------------------------------------------------------------------
// The Illuminated Storybook — Single Source of Truth for Design Tokens
//
// Pure JavaScript module (no React Native runtime dependencies) so tokens and
// WCAG AA contrast pairs can be verified directly in Node unit tests.
// Downstream components MUST consume tokens from here (via useTheme()) and
// never hard-code hex values, raw spacing, radii, or animation durations.
// ---------------------------------------------------------------------------

export const STORYBOOK_MODES = Object.freeze({
  DAY: "day",
  NIGHT: "night",
});

export const THEME_PREFERENCES = Object.freeze({
  AUTO: "auto",
  DAY: "day",
  NIGHT: "night",
});

export const STORYBOOK_DAY_COLORS = Object.freeze({
  mode: "day",
  canvas: "#F4EAD5",
  surface: "#FBF5E8",
  surfaceElevated: "#FFFBF2",
  surfaceSunken: "#E9DCC2",
  surfacePressed: "#EFE3CA",

  inkPrimary: "#2A1E15",
  inkSecondary: "#564232",
  inkMuted: "#66513F",
  inkDisabled: "#8F7B68",

  border: "#D4C2A1",
  borderStrong: "#A6895B",
  divider: "#DFD0B4",

  goldInk: "#7B5310",
  goldLeaf: "#C4922E",
  goldSurface: "#F2E4BE",
  goldOnSurface: "#704B0D",

  waxPrimary: "#8E2323",
  waxPressed: "#6D1919",
  waxBorder: "#681616",
  onWax: "#FBF5E8",

  secondaryCta: "#FBF5E8",
  secondaryCtaPressed: "#EFE3CA",
  secondaryCtaBorder: "#A6895B",
  onSecondaryCta: "#2A1E15",

  ribbonBg: "#E9DCC2",
  ribbonActiveBg: "#8E2323",
  ribbonActiveText: "#FBF5E8",
  ribbonCompletedBg: "#DCECE0",
  ribbonCompletedText: "#225336",

  sceneryPrimary: "#4A3A2C",
  scenerySecondary: "#7A624B",
  sceneryAccent: "#D49E35",
  sceneryMoon: "#C4922E",
  sceneryWindow: "#E6A835",

  scrim: "rgba(30, 20, 12, 0.58)",
  vignetteEdge: "rgba(94, 71, 46, 0.14)",
  cardMat: "#FBF5E8",
  cardPlateBg: "#F4EAD5",

  factions: Object.freeze({
    village: Object.freeze({
      text: "#744D0E",
      bg: "#F3E5C2",
      border: "#B9872B",
      accent: "#9C6D1A",
      onAccent: "#FFFDF8",
    }),
    werewolf: Object.freeze({
      text: "#244D33",
      bg: "#DFEAE0",
      border: "#4A7A58",
      accent: "#2D5E3F",
      onAccent: "#FFFDF8",
    }),
    werewolfDanger: Object.freeze({
      text: "#8C1F1F",
      bg: "#F6DFDC",
      border: "#B83A3A",
      accent: "#8E2323",
      onAccent: "#FBF5E8",
    }),
    neutral: Object.freeze({
      text: "#5F3263",
      bg: "#ECE0EE",
      border: "#8B578F",
      accent: "#6B3A70",
      onAccent: "#FFFDF8",
    }),
  }),

  semantic: Object.freeze({
    error: Object.freeze({
      text: "#8C1F1F",
      bg: "#F6DFDC",
      border: "#B83A3A",
      icon: "#8C1F1F",
    }),
    warning: Object.freeze({
      text: "#754407",
      bg: "#F7E8CC",
      border: "#C48322",
      icon: "#8A520B",
    }),
    info: Object.freeze({
      text: "#244D68",
      bg: "#DFEAEE",
      border: "#527F9C",
      icon: "#244D68",
    }),
    success: Object.freeze({
      text: "#225336",
      bg: "#DCECE0",
      border: "#488561",
      icon: "#225336",
    }),
  }),
});

export const STORYBOOK_NIGHT_COLORS = Object.freeze({
  mode: "night",
  canvas: "#12182B",
  surface: "#1B233D",
  surfaceElevated: "#242E4F",
  surfaceSunken: "#0E1322",
  surfacePressed: "#212B4A",

  inkPrimary: "#F2ECE0",
  inkSecondary: "#C8C2B4",
  inkMuted: "#A3ACC2",
  inkDisabled: "#636E87",

  border: "#2E3A5E",
  borderStrong: "#6E5B3B",
  divider: "#242F4D",

  goldInk: "#E4BA5E",
  goldLeaf: "#D4A545",
  goldSurface: "#2B251B",
  goldOnSurface: "#E8C36E",

  waxPrimary: "#A62B2B",
  waxPressed: "#821F1F",
  waxBorder: "#C85A5A",
  onWax: "#FBF5E8",

  secondaryCta: "#1B233D",
  secondaryCtaPressed: "#242E4F",
  secondaryCtaBorder: "#8C7143",
  onSecondaryCta: "#F2ECE0",

  ribbonBg: "#1B233D",
  ribbonActiveBg: "#D9AC4A",
  ribbonActiveText: "#191206",
  ribbonCompletedBg: "#172E26",
  ribbonCompletedText: "#88D1A3",

  sceneryPrimary: "#0A0E1B",
  scenerySecondary: "#1D2745",
  sceneryAccent: "#D4A545",
  sceneryMoon: "#F2ECE0",
  sceneryWindow: "#F0C362",

  scrim: "rgba(6, 9, 18, 0.78)",
  vignetteEdge: "rgba(4, 6, 14, 0.34)",
  cardMat: "#1F2845",
  cardPlateBg: "#141B30",

  factions: Object.freeze({
    village: Object.freeze({
      text: "#E8C36E",
      bg: "#2B251B",
      border: "#B88E38",
      accent: "#D9AC4A",
      onAccent: "#191206",
    }),
    werewolf: Object.freeze({
      text: "#86CCA0",
      bg: "#182C25",
      border: "#4D8C63",
      accent: "#6AB587",
      onAccent: "#0E1D16",
    }),
    werewolfDanger: Object.freeze({
      text: "#F49A98",
      bg: "#331A22",
      border: "#B84242",
      accent: "#A62B2B",
      onAccent: "#FBF5E8",
    }),
    neutral: Object.freeze({
      text: "#D2ACE0",
      bg: "#291E36",
      border: "#8B6096",
      accent: "#A877B5",
      onAccent: "#1A1024",
    }),
  }),

  semantic: Object.freeze({
    error: Object.freeze({
      text: "#F49A98",
      bg: "#331A22",
      border: "#B84242",
      icon: "#F49A98",
    }),
    warning: Object.freeze({
      text: "#F2C46F",
      bg: "#302618",
      border: "#B88635",
      icon: "#F2C46F",
    }),
    info: Object.freeze({
      text: "#95C9E6",
      bg: "#19293D",
      border: "#4B7FA3",
      icon: "#95C9E6",
    }),
    success: Object.freeze({
      text: "#88D1A3",
      bg: "#172E26",
      border: "#458A62",
      icon: "#88D1A3",
    }),
  }),
});

export const STORYBOOK_SPACING = Object.freeze({
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  touchMin: 44,
});

export const STORYBOOK_RADII = Object.freeze({
  xs: 4,
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
});

export const STORYBOOK_BORDERS = Object.freeze({
  hairline: 1,
  medium: 1.5,
  strong: 2,
});

export const STORYBOOK_ELEVATION = Object.freeze({
  day: Object.freeze({
    none: Object.freeze({ elevation: 0 }),
    card: Object.freeze({
      elevation: 1,
      shadowColor: "#2A1E15",
      shadowOpacity: 0.08,
      shadowRadius: 4,
      shadowOffset: Object.freeze({ width: 0, height: 2 }),
    }),
    seal: Object.freeze({
      elevation: 3,
      shadowColor: "#2A1E15",
      shadowOpacity: 0.2,
      shadowRadius: 6,
      shadowOffset: Object.freeze({ width: 0, height: 3 }),
    }),
    floating: Object.freeze({
      elevation: 4,
      shadowColor: "#2A1E15",
      shadowOpacity: 0.16,
      shadowRadius: 10,
      shadowOffset: Object.freeze({ width: 0, height: 4 }),
    }),
  }),
  night: Object.freeze({
    none: Object.freeze({ elevation: 0 }),
    card: Object.freeze({
      elevation: 1,
      shadowColor: "#04060E",
      shadowOpacity: 0.24,
      shadowRadius: 5,
      shadowOffset: Object.freeze({ width: 0, height: 2 }),
    }),
    seal: Object.freeze({
      elevation: 3,
      shadowColor: "#04060E",
      shadowOpacity: 0.34,
      shadowRadius: 7,
      shadowOffset: Object.freeze({ width: 0, height: 3 }),
    }),
    floating: Object.freeze({
      elevation: 5,
      shadowColor: "#04060E",
      shadowOpacity: 0.42,
      shadowRadius: 12,
      shadowOffset: Object.freeze({ width: 0, height: 5 }),
    }),
  }),
});

export const STORYBOOK_FONT_FAMILIES = Object.freeze({
  latinDisplaySemiBold: "Cinzel_600SemiBold",
  latinDisplayBold: "Cinzel_700Bold",
  latinBodyRegular: "SourceSans3_400Regular",
  latinBodySemiBold: "SourceSans3_600SemiBold",
  latinBodyBold: "SourceSans3_700Bold",
  arabicDisplayBold: "Amiri_700Bold",
  arabicBodyRegular: "IBMPlexSansArabic_400Regular",
  arabicBodySemiBold: "IBMPlexSansArabic_600SemiBold",
  arabicBodyBold: "IBMPlexSansArabic_700Bold",
  fallbackSerif: "serif",
  fallbackSans: undefined,
});

function buildTypographyTable(isRTL, fontsLoaded) {
  const displaySemiBold = fontsLoaded
    ? isRTL
      ? STORYBOOK_FONT_FAMILIES.arabicDisplayBold
      : STORYBOOK_FONT_FAMILIES.latinDisplaySemiBold
    : isRTL
    ? undefined
    : STORYBOOK_FONT_FAMILIES.fallbackSerif;

  const displayBold = fontsLoaded
    ? isRTL
      ? STORYBOOK_FONT_FAMILIES.arabicDisplayBold
      : STORYBOOK_FONT_FAMILIES.latinDisplayBold
    : isRTL
    ? undefined
    : STORYBOOK_FONT_FAMILIES.fallbackSerif;

  const bodyRegular = fontsLoaded
    ? isRTL
      ? STORYBOOK_FONT_FAMILIES.arabicBodyRegular
      : STORYBOOK_FONT_FAMILIES.latinBodyRegular
    : undefined;

  const bodySemiBold = fontsLoaded
    ? isRTL
      ? STORYBOOK_FONT_FAMILIES.arabicBodySemiBold
      : STORYBOOK_FONT_FAMILIES.latinBodySemiBold
    : undefined;

  const bodyBold = fontsLoaded
    ? isRTL
      ? STORYBOOK_FONT_FAMILIES.arabicBodyBold
      : STORYBOOK_FONT_FAMILIES.latinBodyBold
    : undefined;

  const rtlExtras = isRTL ? { includeFontPadding: true } : {};

  return Object.freeze({
    hero: Object.freeze({
      fontSize: isRTL ? 32 : 34,
      lineHeight: isRTL ? 46 : 42,
      fontWeight: "700",
      letterSpacing: isRTL ? 0 : 1.5,
      fontFamily: displayBold,
      ...rtlExtras,
    }),
    chapter: Object.freeze({
      fontSize: 24,
      lineHeight: isRTL ? 36 : 31,
      fontWeight: "700",
      letterSpacing: isRTL ? 0 : 0.8,
      fontFamily: displayBold,
      ...rtlExtras,
    }),
    section: Object.freeze({
      fontSize: 18,
      lineHeight: isRTL ? 28 : 24,
      fontWeight: "600",
      letterSpacing: isRTL ? 0 : 0.6,
      fontFamily: displaySemiBold,
      ...rtlExtras,
    }),
    cardTitle: Object.freeze({
      fontSize: 16,
      lineHeight: isRTL ? 26 : 22,
      fontWeight: "700",
      letterSpacing: isRTL ? 0 : 0.2,
      fontFamily: bodyBold,
      ...rtlExtras,
    }),
    body: Object.freeze({
      fontSize: 15,
      lineHeight: isRTL ? 26 : 22,
      fontWeight: "400",
      letterSpacing: 0,
      fontFamily: bodyRegular,
      ...rtlExtras,
    }),
    bodyStrong: Object.freeze({
      fontSize: 15,
      lineHeight: isRTL ? 26 : 22,
      fontWeight: "600",
      letterSpacing: 0,
      fontFamily: bodySemiBold,
      ...rtlExtras,
    }),
    helper: Object.freeze({
      fontSize: 13,
      lineHeight: isRTL ? 22 : 19,
      fontWeight: "400",
      letterSpacing: 0,
      fontFamily: bodyRegular,
      ...rtlExtras,
    }),
    caption: Object.freeze({
      fontSize: 12,
      lineHeight: isRTL ? 20 : 16,
      fontWeight: "600",
      letterSpacing: isRTL ? 0 : 0.5,
      fontFamily: bodySemiBold,
      ...rtlExtras,
    }),
    kicker: Object.freeze({
      fontSize: 12,
      lineHeight: isRTL ? 20 : 16,
      fontWeight: "700",
      letterSpacing: isRTL ? 0 : 1.4,
      fontFamily: displaySemiBold,
      ...rtlExtras,
    }),
    button: Object.freeze({
      fontSize: 15,
      lineHeight: isRTL ? 24 : 20,
      fontWeight: "700",
      letterSpacing: isRTL ? 0 : 0.7,
      fontFamily: bodyBold,
      ...rtlExtras,
    }),
    timer: Object.freeze({
      fontSize: 44,
      lineHeight: 52,
      fontWeight: "700",
      letterSpacing: 0,
      fontVariant: ["tabular-nums"],
      fontFamily: displayBold,
      ...rtlExtras,
    }),
  });
}

// Precomputed frozen typography tables so hot components get referentially stable styles
const TYPOGRAPHY_CACHE = Object.freeze({
  ltrFallback: buildTypographyTable(false, false),
  rtlFallback: buildTypographyTable(true, false),
  ltrLoaded: buildTypographyTable(false, true),
  rtlLoaded: buildTypographyTable(true, true),
});

export function getStorybookTypography(isRTL = false, fontsLoaded = false) {
  if (fontsLoaded) {
    return isRTL ? TYPOGRAPHY_CACHE.rtlLoaded : TYPOGRAPHY_CACHE.ltrLoaded;
  }
  return isRTL ? TYPOGRAPHY_CACHE.rtlFallback : TYPOGRAPHY_CACHE.ltrFallback;
}

export const STORYBOOK_MOTION = Object.freeze({
  durations: Object.freeze({
    press: 90,
    fast: 160,
    pageTurn: 260,
    cardFlip: 340,
    toastHold: 2800,
  }),
  scales: Object.freeze({
    pressed: 0.975,
    sealPressed: 0.965,
  }),
});

export const STORYBOOK_TOKENS = Object.freeze({
  day: Object.freeze({
    mode: STORYBOOK_MODES.DAY,
    isNight: false,
    colors: STORYBOOK_DAY_COLORS,
    spacing: STORYBOOK_SPACING,
    radii: STORYBOOK_RADII,
    borders: STORYBOOK_BORDERS,
    elevation: STORYBOOK_ELEVATION.day,
    motion: STORYBOOK_MOTION,
  }),
  night: Object.freeze({
    mode: STORYBOOK_MODES.NIGHT,
    isNight: true,
    colors: STORYBOOK_NIGHT_COLORS,
    spacing: STORYBOOK_SPACING,
    radii: STORYBOOK_RADII,
    borders: STORYBOOK_BORDERS,
    elevation: STORYBOOK_ELEVATION.night,
    motion: STORYBOOK_MOTION,
  }),
});

export function getStorybookTokens(mode = STORYBOOK_MODES.DAY) {
  return mode === STORYBOOK_MODES.NIGHT
    ? STORYBOOK_TOKENS.night
    : STORYBOOK_TOKENS.day;
}

// Pure WCAG 2.1 contrast calculation helper (for tests and tooling)
export function getRelativeLuminance(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-fA-F]{6}$/.test(hex)) {
    throw new Error(`Expected 6-digit hex color, received: ${hex}`);
  }
  const clean = hex.slice(1);
  const channels = [0, 2, 4].map((offset) => {
    const normalized = parseInt(clean.slice(offset, offset + 2), 16) / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : Math.pow((normalized + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function computeContrastRatio(foregroundHex, backgroundHex) {
  const lumA = getRelativeLuminance(foregroundHex);
  const lumB = getRelativeLuminance(backgroundHex);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

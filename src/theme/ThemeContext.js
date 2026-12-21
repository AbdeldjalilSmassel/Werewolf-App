import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { themePalettes } from "./colors";
import {
  STORYBOOK_MODES,
  THEME_PREFERENCES,
  STORYBOOK_TOKENS,
  getStorybookTokens,
  getStorybookTypography,
} from "./tokens";
import { useI18n } from "../i18n";

const THEME_KEY = "@werewolf/theme";
const STORYBOOK_PREF_KEY = "@werewolf/storybookThemePref";
const DEFAULT_THEME = "gothicHollow";
const VALID_PREFERENCES = new Set([
  THEME_PREFERENCES.AUTO,
  THEME_PREFERENCES.DAY,
  THEME_PREFERENCES.NIGHT,
]);

const ThemeContext = createContext(null);

export function ThemeProvider({ children, fontsLoaded = false }) {
  const [theme, setThemeState] = useState(DEFAULT_THEME);
  const [themePreference, setThemePreferenceState] = useState(
    THEME_PREFERENCES.NIGHT,
  );

  useEffect(() => {
    (async () => {
      try {
        const [savedTheme, savedPref] = await Promise.all([
          AsyncStorage.getItem(THEME_KEY),
          AsyncStorage.getItem(STORYBOOK_PREF_KEY),
        ]);
        if (savedTheme && themePalettes[savedTheme]) {
          setThemeState(savedTheme);
        }
        if (savedPref && VALID_PREFERENCES.has(savedPref)) {
          setThemePreferenceState(savedPref);
        }
      } catch {
        // Storage unavailable; fall back to default theme silently.
      }
    })();
  }, []);

  const setTheme = useCallback((value) => {
    if (!themePalettes[value]) return;
    setThemeState(value);
    AsyncStorage.setItem(THEME_KEY, value).catch(() => {});
  }, []);

  const setThemePreference = useCallback((value) => {
    if (!VALID_PREFERENCES.has(value)) return;
    setThemePreferenceState(value);
    AsyncStorage.setItem(STORYBOOK_PREF_KEY, value).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next = current === "midnightInk" ? "obsidianCrimson" : "midnightInk";
      AsyncStorage.setItem(THEME_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const resolveMode = useCallback(
    (pageMode = STORYBOOK_MODES.DAY) => {
      if (themePreference === THEME_PREFERENCES.DAY) {
        return STORYBOOK_MODES.DAY;
      }
      if (themePreference === THEME_PREFERENCES.NIGHT) {
        return STORYBOOK_MODES.NIGHT;
      }
      return pageMode === STORYBOOK_MODES.NIGHT
        ? STORYBOOK_MODES.NIGHT
        : STORYBOOK_MODES.DAY;
    },
    [themePreference],
  );

  const colors = useMemo(
    () => themePalettes[theme] || themePalettes[DEFAULT_THEME],
    [theme],
  );

  const mode =
    themePreference === THEME_PREFERENCES.NIGHT
      ? STORYBOOK_MODES.NIGHT
      : STORYBOOK_MODES.DAY;
  const isNight = mode === STORYBOOK_MODES.NIGHT;
  const tokens = useMemo(() => getStorybookTokens(mode), [mode]);

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      colors,
      themePreference,
      setThemePreference,
      mode,
      isNight,
      tokens,
      dayTokens: STORYBOOK_TOKENS.day,
      nightTokens: STORYBOOK_TOKENS.night,
      fontsLoaded: Boolean(fontsLoaded),
      resolveMode,
    }),
    [
      theme,
      setTheme,
      toggleTheme,
      colors,
      themePreference,
      setThemePreference,
      mode,
      isNight,
      tokens,
      fontsLoaded,
      resolveMode,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}

/**
 * Storybook theme & RTL helper hook for migrated components and screens.
 * Pass `pageMode` ("day" | "night") for automatic phase-aware theming, or
 * `explicitMode` ("day" | "night") to force a mode (e.g., in StyleGuideScreen).
 */
export function useStorybookTheme(
  pageMode = STORYBOOK_MODES.DAY,
  explicitMode = null,
  explicitIsRTL = null,
) {
  const { resolveMode, fontsLoaded } = useTheme();
  const { isRTL: contextIsRTL } = useI18n();
  const isRTL = typeof explicitIsRTL === "boolean" ? explicitIsRTL : contextIsRTL;

  const resolvedMode =
    explicitMode === STORYBOOK_MODES.DAY || explicitMode === STORYBOOK_MODES.NIGHT
      ? explicitMode
      : resolveMode(pageMode);

  return useMemo(() => {
    const activeTokens = getStorybookTokens(resolvedMode);
    const type = getStorybookTypography(isRTL, fontsLoaded);
    return {
      mode: resolvedMode,
      isNight: resolvedMode === STORYBOOK_MODES.NIGHT,
      tokens: activeTokens,
      colors: activeTokens.colors,
      spacing: activeTokens.spacing,
      radii: activeTokens.radii,
      borders: activeTokens.borders,
      elevation: activeTokens.elevation,
      motion: activeTokens.motion,
      type,
      isRTL,
      rowDirection: isRTL ? "row-reverse" : "row",
      textAlign: isRTL ? "right" : "left",
      oppositeAlign: isRTL ? "left" : "right",
      rtlScaleX: isRTL ? -1 : 1,
    };
  }, [resolvedMode, isRTL, fontsLoaded]);
}

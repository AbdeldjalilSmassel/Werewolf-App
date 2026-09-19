import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { themePalettes } from "./colors";

const THEME_KEY = "@werewolf/theme";
const DEFAULT_THEME = "obsidianCrimson";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(DEFAULT_THEME);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_KEY);
        if (saved && themePalettes[saved]) {
          setThemeState(saved);
        }
      } catch (e) {
        // Storage unavailable; fall back to default theme silently.
      }
    })();
  }, []);

  const setTheme = (value) => {
    if (!themePalettes[value]) return;
    setThemeState(value);
    AsyncStorage.setItem(THEME_KEY, value).catch(() => {});
  };

  const toggleTheme = () =>
    setTheme(theme === "midnightInk" ? "obsidianCrimson" : "midnightInk");

  const colors = useMemo(
    () => themePalettes[theme] || themePalettes[DEFAULT_THEME],
    [theme],
  );

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, colors }),
    [theme, colors],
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

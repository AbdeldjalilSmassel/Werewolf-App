import React, { useEffect, useMemo } from "react";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";
import { Asset } from "expo-asset";

import { I18nProvider } from "./src/i18n";
import {
  ThemeProvider,
  themeMetadata,
  useTheme,
  useStorybookTheme,
  STORYBOOK_NIGHT_COLORS,
} from "./src/theme";
import { useStorybookFonts } from "./src/theme/fonts";
import { GameProvider } from "./src/context/GameContext";
import RootNavigator from "./src/navigation/RootNavigator";
import { ROLE_CARD_THUMBS } from "./src/data/roleCards";
import { CREST_ASSET } from "./src/assets";

const PRELOAD_ASSETS = Array.from(
  new Set([
    ...Object.values(ROLE_CARD_THUMBS),
    CREST_ASSET,
  ]),
);

function Root() {
  const { theme } = useTheme();
  const { colors, isNight } = useStorybookTheme();
  const navTheme = useMemo(
    () => ({
      ...DefaultTheme,
      dark: isNight,
      colors: {
        ...DefaultTheme.colors,
        background: colors.canvas,
        card: colors.canvas,
      },
    }),
    [isNight, colors.canvas],
  );

  return (
    <>
      <StatusBar
        style={isNight || themeMetadata[theme]?.mode === "dark" ? "light" : "dark"}
      />
      <NavigationContainer theme={navTheme}>
        <RootNavigator />
      </NavigationContainer>
    </>
  );
}

export default function App() {
  const fontsLoaded = useStorybookFonts();

  useEffect(() => {
    const timer = setTimeout(() => {
      Asset.loadAsync(PRELOAD_ASSETS).catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaProvider
      initialMetrics={initialWindowMetrics}
      style={{ flex: 1, backgroundColor: STORYBOOK_NIGHT_COLORS.canvas }}
    >
      <ThemeProvider fontsLoaded={fontsLoaded}>
        <I18nProvider>
          <GameProvider>
            <Root />
          </GameProvider>
        </I18nProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

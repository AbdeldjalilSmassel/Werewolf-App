import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Asset } from "expo-asset";

import { I18nProvider } from "./src/i18n";
import {
  ThemeProvider,
  themeMetadata,
  useTheme,
} from "./src/theme";
import { useStorybookFonts } from "./src/theme/fonts";
import { GameProvider } from "./src/context/GameContext";
import RootNavigator from "./src/navigation/RootNavigator";
import { ROLE_CARD_THUMBS } from "./src/data/roleCards";
import { PAPER_TEXTURES, CREST_ASSET } from "./src/assets";

const PRELOAD_ASSETS = Array.from(
  new Set([
    ...Object.values(ROLE_CARD_THUMBS),
    PAPER_TEXTURES.day,
    PAPER_TEXTURES.night,
    CREST_ASSET,
  ]),
);

function Root() {
  const { theme } = useTheme();
  return (
    <>
      <StatusBar
        style={themeMetadata[theme]?.mode === "dark" ? "light" : "dark"}
      />
      <NavigationContainer>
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
    <SafeAreaProvider>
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

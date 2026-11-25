import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { I18nProvider } from "./src/i18n";
import {
  ThemeProvider,
  themeMetadata,
  useTheme,
} from "./src/theme";
import { useStorybookFonts } from "./src/theme/fonts";
import { GameProvider } from "./src/context/GameContext";
import RootNavigator from "./src/navigation/RootNavigator";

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

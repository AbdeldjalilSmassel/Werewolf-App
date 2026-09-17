import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { I18nProvider } from "./src/i18n";
import { ThemeProvider, useTheme } from "./src/theme";
import { GameProvider } from "./src/context/GameContext";
import RootNavigator from "./src/navigation/RootNavigator";

function Root() {
  const { theme } = useTheme();
  return (
    <>
      <StatusBar
        style={
          ["darkBlue", "dark", "darkGreen"].includes(theme) ? "light" : "dark"
        }
      />
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <I18nProvider>
          <GameProvider>
            <Root />
          </GameProvider>
        </I18nProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

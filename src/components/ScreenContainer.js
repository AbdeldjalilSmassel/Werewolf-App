import React from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme, spacing } from "../theme";
import { useI18n } from "../i18n";
import AtmosphericBackdrop from "./AtmosphericBackdrop";

export default function ScreenContainer({
  children,
  style,
  phase = "twilight",
  variant = "auto",
  withBackdrop = true,
}) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      {withBackdrop && <AtmosphericBackdrop phase={phase} variant={variant} />}
      <View
        style={[styles.container, { direction: isRTL ? "rtl" : "ltr" }, style]}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: spacing.lg },
});

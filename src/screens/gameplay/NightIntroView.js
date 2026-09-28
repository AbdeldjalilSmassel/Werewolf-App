import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, radii, getTypography, elevation } from "../../theme";
import { useI18n } from "../../i18n";
import PrimaryButton from "../../components/PrimaryButton";

export default function NightIntroView({ nightNumber, onProceed }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={styles.icon}>🌙</Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("nightFalls")}
        </Text>
        <Text
          style={[
            styles.subtitle,
            type.card,
            { color: colors.accent, textAlign: "center" },
          ]}
        >
          {t("playerOf", { current: nightNumber, total: nightNumber }).replace(
            /Player.*of.*/,
            `Night ${nightNumber}`,
          )}
        </Text>
        <Text
          style={[
            styles.prompt,
            type.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {t("nightIntroPrompt", { number: nightNumber })}
        </Text>
      </View>

      <PrimaryButton
        label={t("beginNightActions")}
        onPress={onProceed}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
  },
  card: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
    ...elevation.low,
  },
  icon: {
    fontSize: 54,
  },
  title: {
    fontWeight: "900",
  },
  subtitle: {
    fontWeight: "700",
  },
  prompt: {
    lineHeight: 24,
  },
  button: {
    width: "100%",
  },
});

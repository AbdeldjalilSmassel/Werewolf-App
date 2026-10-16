import React from "react";
import { View, Text, StyleSheet } from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";

export default function NightIntroView({ nightNumber, onProceed }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  return (
    <View style={styles.container}>
      <GothicCard variant="dark" elevated style={styles.card}>
        {/* Celestial Moon Sigil */}
        <View style={styles.moonCrest}>
          <Text style={styles.moonIcon}>☾</Text>
        </View>

        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.textSecondary },
          ]}
        >
          ◈ {t("playerOf", { current: nightNumber, total: nightNumber })
            .replace(/Player.*of.*/, `NIGHT ${nightNumber}`)
            .toUpperCase()} ◈
        </Text>

        <Text
          style={[
            styles.title,
            type.display,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("nightFalls").toUpperCase()}
        </Text>

        <View style={styles.divider} />

        <Text
          style={[
            styles.prompt,
            type.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {t("nightIntroPrompt", { number: nightNumber })}
        </Text>

        <View style={styles.ritualHint}>
          <Text style={[styles.ritualHintText, type.caption, { color: colors.gothicGold || colors.primary }]}>
            ✦ Silence falls over the village. Keep your screen hidden. ✦
          </Text>
        </View>
      </GothicCard>

      <GameButton
        label={t("beginNightActions")}
        onPress={onProceed}
        variant="gold"
        size="large"
        hasOrnaments
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    gap: spacing.xl,
  },
  card: {
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    alignItems: "center",
    gap: spacing.sm,
  },
  moonCrest: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "rgba(10, 14, 26, 0.75)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.goldGlow,
  },
  moonIcon: {
    fontSize: 38,
    color: "#FDE68A",
    textAlign: "center",
    marginTop: -2,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  divider: {
    width: "50%",
    height: 1,
    backgroundColor: "rgba(212, 175, 55, 0.35)",
    marginVertical: spacing.xs,
  },
  prompt: {
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
  ritualHint: {
    marginTop: spacing.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    backgroundColor: "rgba(212, 175, 55, 0.08)",
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.2)",
  },
  ritualHintText: {
    textAlign: "center",
    fontWeight: "600",
  },
  button: {
    width: "100%",
  },
});

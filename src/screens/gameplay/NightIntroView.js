import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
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
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <GothicCard variant="dark" elevated style={styles.card}>
        {/* Mystical Hourglass Relic in Celestial Aura */}
        <View style={styles.hourglassAura}>
          <View style={styles.hourglassRing}>
            <Text style={styles.hourglassIcon}>⏳</Text>
          </View>
        </View>

        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.primary },
          ]}
        >
          ◈ {`NIGHT ${nightNumber}`} ◈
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
            ✦ The village sleeps... Only the shadows awaken. Keep screen hidden. ✦
          </Text>
        </View>
      </GothicCard>

      <GameButton
        label={`⚔️  ${t("beginNightActions").toUpperCase()}`}
        onPress={onProceed}
        variant="crimson"
        size="large"
        hasOrnaments
        style={styles.button}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing.xl,
  },
  card: {
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    alignItems: "center",
    gap: spacing.sm,
  },
  hourglassAura: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(100, 140, 185, 0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  hourglassRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: "#E5B869",
    backgroundColor: "rgba(10, 14, 26, 0.85)",
    alignItems: "center",
    justifyContent: "center",
    ...gothicElevation.goldGlow,
  },
  hourglassIcon: {
    fontSize: 34,
    textAlign: "center",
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

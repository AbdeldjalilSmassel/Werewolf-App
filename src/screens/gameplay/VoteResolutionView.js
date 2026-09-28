import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  elevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import PrimaryButton from "../../components/PrimaryButton";

export default function VoteResolutionView({
  gameState,
  onProceedToNextNight,
}) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { dayResults, nightNumber } = gameState;
  const eliminatedPlayer = gameState.players.find(
    (p) => p.id === dayResults?.eliminatedPlayerId,
  );
  const deaths = dayResults?.deaths || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.headerCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={styles.icon}>⚖️</Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          Vote Resolution
        </Text>
      </View>

      <View
        style={[
          styles.resultCard,
          {
            backgroundColor: eliminatedPlayer
              ? colors.danger + "18"
              : colors.surfaceVariant,
            borderColor: eliminatedPlayer ? colors.danger : colors.border,
          },
        ]}
      >
        <Text
          style={[
            styles.resultText,
            type.card,
            {
              color: eliminatedPlayer ? colors.danger : colors.textPrimary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {eliminatedPlayer
            ? t("eliminatedByVillage", { name: eliminatedPlayer.name })
            : dayResults?.message || t("voteEndedInTie")}
        </Text>

        {deaths.length > 0 && (
          <View style={styles.deathList}>
            {deaths.map((death) => (
              <View
                key={death.playerId}
                style={[
                  styles.deathRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <Text style={{ fontSize: 24 }}>⚰️</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.deadName,
                      { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {death.playerName}
                  </Text>
                  <Text
                    style={[
                      type.caption,
                      { color: colors.danger, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {death.reason === "heartbreak"
                      ? t("diedOfHeartbreak", { name: death.playerName })
                      : death.reason === "hunter_shot"
                      ? t("diedOfHunter", { name: death.playerName })
                      : t("eliminatedByVillage", { name: death.playerName })}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <PrimaryButton
        label={t("proceedToNextNight", { number: (nightNumber || 1) + 1 })}
        onPress={onProceedToNextNight}
        style={styles.proceedButton}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: spacing.md,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
    ...elevation.low,
  },
  icon: { fontSize: 44, marginBottom: spacing.xs },
  title: { fontWeight: "900" },
  resultCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  resultText: { fontSize: 18, fontWeight: "900", lineHeight: 26 },
  deathList: { gap: spacing.sm, marginTop: spacing.xs },
  deathRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  deadName: { fontSize: 16, fontWeight: "800" },
  proceedButton: { width: "100%", marginTop: spacing.md },
});

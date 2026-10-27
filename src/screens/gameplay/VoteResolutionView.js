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
import GothicIcon from "../../components/GothicIcon";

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
      <GothicCard variant="dark" elevated style={styles.headerCard}>
        <View style={styles.verdictCrest}>
          <GothicIcon name="scales" size={30} color={colors.primary} />
        </View>
        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.textSecondary },
          ]}
        >
          ◈ TRIBUNAL VERDICT ◈
        </Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("voteResolutionTitle") || "VOTE RESOLUTION"}
        </Text>
      </GothicCard>

      <GothicCard
        variant={eliminatedPlayer ? "crimson" : "gold"}
        elevated
        style={styles.resultCard}
      >
        <View
          style={{
            flexDirection: isRTL ? "row-reverse" : "row",
            alignItems: "center",
            gap: spacing.sm,
            marginBottom: spacing.xs,
          }}
        >
          <GothicIcon
            name={eliminatedPlayer ? "skull" : "village"}
            size={20}
            color={eliminatedPlayer ? colors.danger : colors.primary}
            medallion
            variant={eliminatedPlayer ? "crimson" : "gold"}
          />
          <Text
            style={[
              styles.resultText,
              type.card,
              {
                color: eliminatedPlayer ? colors.danger : colors.primary,
                textAlign: isRTL ? "right" : "left",
                flex: 1,
              },
            ]}
          >
            {eliminatedPlayer
              ? t("eliminatedByVillage", { name: eliminatedPlayer.name }).toUpperCase()
              : (dayResults?.message || t("voteEndedInTie")).toUpperCase()}
          </Text>
        </View>

        {deaths.length > 0 && (
          <View style={styles.deathList}>
            {deaths.map((death) => (
              <View
                key={death.playerId}
                style={[
                  styles.deathRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <View style={styles.tombstoneIconBox}>
                  <GothicIcon name="skull" size={18} color={colors.danger} />
                </View>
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
                      { color: colors.danger, textAlign: isRTL ? "right" : "left", fontWeight: "700" },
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
      </GothicCard>

      <GameButton
        label={t("proceedToNextNight", { number: (nightNumber || 1) + 1 })}
        icon="moon"
        onPress={onProceedToNextNight}
        variant="gold"
        size="large"
        hasOrnaments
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
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
  },
  verdictCrest: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "#221D15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.goldGlow,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
  },
  title: {
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  resultCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  resultText: { fontSize: 17, fontWeight: "900", lineHeight: 24, letterSpacing: 0.8 },
  deathList: { gap: spacing.sm, marginTop: spacing.xs },
  deathRow: {
    alignItems: "center",
    gap: spacing.md,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
  },
  tombstoneIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E63946",
    backgroundColor: "#281519",
    alignItems: "center",
    justifyContent: "center",
  },
  deadName: { fontSize: 16, fontWeight: "800", letterSpacing: 0.5 },
  proceedButton: { width: "100%", marginTop: spacing.md },
});

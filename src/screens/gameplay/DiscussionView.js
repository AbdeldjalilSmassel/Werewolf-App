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
import NarratorTimer from "../../components/NarratorTimer";

export default function DiscussionView({ gameState, onProceedToVoting }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const livingPlayers = gameState.players.filter((p) => p.alive);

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
        <Text style={styles.icon}>🗣️</Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("discussionTitle")}
        </Text>
        <Text
          style={[
            styles.subtitle,
            type.card,
            { color: colors.accent, textAlign: "center" },
          ]}
        >
          Day {gameState.dayNumber || gameState.nightNumber || 1}
        </Text>
        <Text
          style={[
            styles.hint,
            type.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {t("discussionHint")}
        </Text>
      </View>

      {/* Discussion Timer */}
      <View style={styles.timerWrapper}>
        <NarratorTimer />
      </View>

      {/* Living participants roster */}
      <View style={styles.rosterSection}>
        <Text
          style={[
            styles.rosterTitle,
            type.card,
            { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {t("alivePlayers")} ({livingPlayers.length})
        </Text>
        <View style={styles.rosterGrid}>
          {livingPlayers.map((player) => (
            <View
              key={player.id}
              style={[
                styles.playerChip,
                {
                  backgroundColor: colors.surfaceVariant,
                  borderColor: colors.border,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <Text style={{ fontSize: 16 }}>
                {player.id === (gameState.mayorPlayerId || gameState.mayorId) ? "🎖️" : "👤"}
              </Text>
              <Text
                style={[
                  styles.chipName,
                  { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                ]}
              >
                {player.name}
                {player.id === (gameState.mayorPlayerId || gameState.mayorId) ? ` • ${t("mayorBadge") || "Mayor"}` : ""}
                {player.id === gameState.silencedPlayerId ? " • 🤐 Silenced" : ""}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <PrimaryButton
        label={t("proceedToVoting")}
        onPress={onProceedToVoting}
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
    padding: spacing.lg,
    alignItems: "center",
    gap: spacing.xs,
    ...elevation.low,
  },
  icon: { fontSize: 44, marginBottom: spacing.xs },
  title: { fontWeight: "900" },
  subtitle: { fontWeight: "800" },
  hint: { marginTop: spacing.xs, lineHeight: 22 },
  timerWrapper: { width: "100%" },
  rosterSection: { gap: spacing.sm },
  rosterTitle: { fontWeight: "800", fontSize: 16 },
  rosterGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  playerChip: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.xs,
  },
  chipName: { fontWeight: "700" },
  proceedButton: { width: "100%", marginTop: spacing.md },
});

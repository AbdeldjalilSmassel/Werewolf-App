import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import NarratorTimer from "../../components/NarratorTimer";

export default function DiscussionView({ gameState, onProceedToVoting }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const livingPlayers = gameState.players.filter((p) => p.alive);
  const dayNumber = gameState.dayNumber || gameState.nightNumber || 1;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <GothicCard variant="gold" elevated style={styles.headerCard}>
        <View style={styles.bellCrest}>
          <Text style={styles.bellIcon}>🔔</Text>
        </View>

        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.textSecondary },
          ]}
        >
          ◈ VILLAGE TRIBUNAL ASSEMBLY ◈
        </Text>

        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("discussionTitle").toUpperCase()}
        </Text>

        <Text
          style={[
            styles.subtitle,
            type.card,
            { color: colors.primary, textAlign: "center" },
          ]}
        >
          DAY {dayNumber} • DELIBERATE BEFORE THE TRIBUNAL
        </Text>

        <View style={styles.divider} />

        <Text
          style={[
            styles.hint,
            type.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {t("discussionHint")}
        </Text>
      </GothicCard>

      {/* Discussion Radial Timer */}
      <View style={styles.timerWrapper}>
        <NarratorTimer variant="radial" />
      </View>

      {/* Living participants roster */}
      <View style={styles.rosterSection}>
        <View style={[styles.manifestHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <Text
            style={[
              styles.rosterTitle,
              type.card,
              {
                color: colors.primary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            ◈ {t("alivePlayers").toUpperCase()} ({livingPlayers.length}) ◈
          </Text>
          <View style={[styles.manifestStatusBadge, { backgroundColor: "rgba(52, 211, 153, 0.12)", borderColor: "rgba(52, 211, 153, 0.35)" }]}>
            <View style={styles.greenDot} />
            <Text style={[styles.manifestStatusText, { color: "#34D399" }]}>
              {livingPlayers.length} {t("allAssembled") || "ACTIVE"}
            </Text>
          </View>
        </View>

        <View style={styles.rosterGrid}>
          {livingPlayers.map((player, idx) => {
            const isMayor = player.id === (gameState.mayorPlayerId || gameState.mayorId);
            const isSilenced = player.id === gameState.silencedPlayerId;
            const initial = (player.name || "P")[0].toUpperCase();
            return (
              <View
                key={player.id}
                style={[
                  styles.playerCard,
                  {
                    backgroundColor: isMayor
                      ? "rgba(212, 175, 55, 0.15)"
                      : isSilenced
                      ? "rgba(158, 42, 43, 0.18)"
                      : "rgba(15, 23, 42, 0.75)",
                    borderColor: isMayor
                      ? colors.primary
                      : isSilenced
                      ? colors.danger
                      : "rgba(212, 175, 55, 0.22)",
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                  isMayor && gothicElevation.goldGlow,
                ]}
              >
                <View
                  style={[
                    styles.playerAvatar,
                    {
                      backgroundColor: isMayor
                        ? colors.primary
                        : isSilenced
                        ? "rgba(158, 42, 43, 0.4)"
                        : "rgba(30, 41, 59, 0.8)",
                      borderColor: isMayor ? "#FFE8A3" : "rgba(212, 175, 55, 0.3)",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.avatarInitial,
                      { color: isMayor ? "#120B02" : colors.textPrimary },
                    ]}
                  >
                    {isMayor ? "🎖️" : isSilenced ? "🤐" : initial}
                  </Text>
                </View>

                <View style={styles.playerInfo}>
                  <Text
                    style={[
                      styles.playerName,
                      {
                        color: isMayor
                          ? colors.primary
                          : isSilenced
                          ? colors.danger
                          : colors.textPrimary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {player.name}
                  </Text>
                  <Text
                    style={[
                      styles.playerSeat,
                      type.caption,
                      { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
                    ]}
                    numberOfLines={1}
                  >
                    {isMayor
                      ? t("mayorBadge") || "Mayor"
                      : isSilenced
                      ? "Silenced"
                      : `Seat ${idx + 1}`}
                  </Text>
                </View>

                <View style={styles.activeDot} />
              </View>
            );
          })}
        </View>
      </View>

      <GameButton
        label={`⚔️  ${t("proceedToVoting").toUpperCase()}`}
        onPress={onProceedToVoting}
        variant="crimson"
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
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  headerCard: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
  },
  bellCrest: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "rgba(212, 175, 55, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.goldGlow,
  },
  bellIcon: { fontSize: 32 },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
  },
  title: {
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  subtitle: {
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 2,
  },
  divider: {
    width: "45%",
    height: 1,
    backgroundColor: "rgba(212, 175, 55, 0.35)",
    marginVertical: spacing.xs,
  },
  hint: {
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
  timerWrapper: { width: "100%" },
  rosterSection: { gap: spacing.sm },
  manifestHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  rosterTitle: {
    fontWeight: "900",
    fontSize: 14,
    letterSpacing: 1.2,
  },
  manifestStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#34D399",
  },
  manifestStatusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  rosterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.xs,
  },
  playerCard: {
    width: "48.5%",
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    alignItems: "center",
    gap: 6,
    minHeight: 46,
  },
  playerAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontSize: 11,
    fontWeight: "900",
  },
  playerInfo: {
    flex: 1,
    minWidth: 0,
  },
  playerName: {
    fontWeight: "800",
    fontSize: 12,
    lineHeight: 15,
  },
  playerSeat: {
    fontSize: 9,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#34D399",
  },
  proceedButton: { width: "100%", marginTop: spacing.md },
});

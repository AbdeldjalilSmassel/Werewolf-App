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
import NarratorTimer from "../../components/NarratorTimer";
import GothicIcon from "../../components/GothicIcon";
import { getPublicStatusesForPlayer, PLAYER_STATUS } from "../../game/engine/PlayerStatusSystem";

export default function DiscussionView({ gameState, onProceedToVoting, onRevealMayor = null }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const livingPlayers = gameState.players.filter((p) => p.alive);
  const dayNumber = gameState.dayNumber || gameState.nightNumber || 1;
  const canRevealOption2Mayor = Boolean(
    onRevealMayor &&
      (gameState?.mayorOption || "elected") === "role" &&
      !gameState?.revealedMayorId &&
      livingPlayers.some((p) => p.roleId === "mayor"),
  );
  const revealedMayorPlayer =
    (gameState?.mayorOption || "elected") === "role" && gameState?.revealedMayorId
      ? gameState.players.find((p) => p.id === gameState.revealedMayorId)
      : null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <GothicCard variant="gold" elevated style={styles.headerCard}>
        <View style={styles.bellCrest}>
          <GothicIcon name="bell" size={30} color={colors.primary} />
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

        <View style={styles.rosterGrid}>
          {livingPlayers.map((player) => {
            const publicStatuses = getPublicStatusesForPlayer(player, gameState);
            const isRevealedMayor = publicStatuses.includes(PLAYER_STATUS.REVEALED_MAYOR);
            const isElectedMayor = publicStatuses.includes(PLAYER_STATUS.ELECTED_MAYOR);
            const isMayor = isRevealedMayor || isElectedMayor;
            const isSilenced = publicStatuses.includes(PLAYER_STATUS.SILENCED);
            const isMarked = publicStatuses.includes(PLAYER_STATUS.MARKED);
            const mayorLabel = isRevealedMayor
              ? t("statusRevealedMayor") || "Revealed Mayor (3x)"
              : isElectedMayor
                ? t("statusElectedMayor") || "Elected Mayor (2x)"
                : "";
            return (
              <View
                key={player.id}
                style={[
                  styles.playerChip,
                  {
                    backgroundColor: isMayor
                      ? colors.selectedSurface || colors.surfaceElevated
                      : isSilenced
                      ? colors.selectedCrimsonSurface || colors.surfaceElevated
                      : colors.surface,
                    borderColor: isMayor
                      ? colors.primary
                      : isSilenced || isMarked
                      ? colors.danger
                      : colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <GothicIcon
                  name={isMayor ? "crown" : isSilenced ? "mute" : "user"}
                  size={15}
                  color={
                    isMayor
                      ? colors.primary
                      : isSilenced || isMarked
                      ? colors.danger
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.chipName,
                    {
                      color: isMayor
                        ? colors.primary
                        : isSilenced
                        ? colors.danger
                        : colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {player.name}
                  {mayorLabel ? ` • ${mayorLabel}` : ""}
                  {isSilenced ? ` • ${t("silence") || "Silenced"}` : ""}
                  {isMarked ? ` • ${t("statusMarked") || "Marked (+2)"}` : ""}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {revealedMayorPlayer && (
        <GothicCard variant="gold" elevated={false} style={styles.mayorBannerCard}>
          <Text style={[type.body, { color: colors.primary, fontWeight: "800", textAlign: "center" }]}>
            👑 {t("mayorRevealedNotice", { name: revealedMayorPlayer.name }) || `${revealedMayorPlayer.name} revealed as Mayor (3 votes)!`}
          </Text>
        </GothicCard>
      )}

      {canRevealOption2Mayor && (
        <GameButton
          label={t("revealMayorAction") || "Reveal Mayor (3 Votes)"}
          icon="crown"
          onPress={() => onRevealMayor()}
          variant="gold"
          size="regular"
        />
      )}

      <GameButton
        label={t("proceedToVoting").toUpperCase()}
        icon="scales"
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
  rosterTitle: {
    fontWeight: "900",
    fontSize: 15,
    letterSpacing: 1.2,
  },
  rosterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  playerChip: {
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.xs,
  },
  chipName: { fontWeight: "700", letterSpacing: 0.5 },
  mayorBannerCard: { padding: spacing.md },
  proceedButton: { width: "100%", marginTop: spacing.md },
});

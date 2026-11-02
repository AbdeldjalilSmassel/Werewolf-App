import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import gameStorageService from "../services/GameStorageService";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import ConfirmDialog from "../components/ConfirmDialog";

function formatGameTimestamp(timestamp) {
  if (!timestamp) return "";
  try {
    const d = new Date(timestamp);
    return d.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function PreviousGamesScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { resumeGameSession, resetSetup } = useGame();

  const [games, setGames] = useState(null);
  const [gameToDelete, setGameToDelete] = useState(null);

  const loadGames = useCallback(async () => {
    try {
      const list = await gameStorageService.getRecentGames();
      setGames(list || []);
    } catch {
      setGames([]);
    }
  }, []);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const handleResumeGame = (game) => {
    if (!game) return;
    resumeGameSession(game);
    // Return directly to Narrator Hall with all state restored
    navigation.navigate("Completion");
  };

  const handleConfirmDelete = async () => {
    if (!gameToDelete) return;
    await gameStorageService.deleteGame(gameToDelete);
    setGameToDelete(null);
    await loadGames();
  };

  const renderEmptyState = () => (
    <GothicCard variant="iron" style={styles.emptyCard}>
      <View style={styles.emptyIconContainer}>
        <GothicIcon name="scroll" size={44} medallion variant="gold" />
      </View>
      <Text
        style={[
          styles.emptyTitle,
          type.title,
          { color: colors.primary, textAlign: "center" },
        ]}
      >
        {t("noRecentGames")}
      </Text>
      <Text
        style={[
          styles.emptyDescription,
          type.body,
          { color: colors.textSecondary, textAlign: "center" },
        ]}
      >
        {t("recentGamesSubtitle")}
      </Text>
      <GameButton
        label={t("newGame").toUpperCase()}
        icon="swords"
        onPress={() => {
          resetSetup();
          navigation.navigate("GameSetup");
        }}
        variant="crimson"
        size="medium"
        style={styles.emptyButton}
      />
    </GothicCard>
  );

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Atmospheric Screen Header */}
        <View style={styles.header}>
          <View
            style={[
              styles.kickerRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View style={styles.kickerDiamond} />
            <Text
              style={[
                styles.kickerText,
                type.caption,
                { color: colors.primary, letterSpacing: 2 },
              ]}
            >
              VILLAGE CHRONICLES
            </Text>
            <View style={styles.kickerDiamond} />
          </View>

          <Text
            style={[
              styles.screenTitle,
              type.gothicTitle,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {(t("previousGames") || t("recentGamesTitle") || "PREVIOUS GAMES").toUpperCase()}
          </Text>

          <Text
            style={[
              styles.subtitle,
              type.caption,
              { color: colors.textSecondary, textAlign: "center" },
            ]}
          >
            {t("recentGamesSubtitle")}
          </Text>
        </View>

        {/* List of saved games (up to 3) */}
        {games && games.length > 0 ? (
          games.map((game) => {
            const isCompleted = game.status === "completed";
            const summary = game.summary || {};
            const phaseLabel = isCompleted
              ? summary.winner === "village"
                ? `🕊️ ${t("villageWins")}`
                : summary.winner === "werewolf"
                ? `🐺 ${t("werewolvesWin")}`
                : t("statusCompleted")
              : summary.phase === "night-actions" || summary.phase === "night-intro"
              ? t("nightPhaseLabel", { number: summary.nightNumber || 1 })
              : summary.phase === "discussion" || summary.phase === "voting"
              ? t("dayPhaseLabel", { number: summary.dayNumber || 1 })
              : t("setupPhaseLabel");

            return (
              <GothicCard
                key={game.id}
                variant="iron"
                style={styles.gameCard}
              >
                {/* Status, Timestamp & Delete Header */}
                <View
                  style={[
                    styles.cardTopRow,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor: isCompleted
                          ? "rgba(64, 145, 108, 0.22)"
                          : "rgba(212, 175, 55, 0.22)",
                        borderColor: isCompleted
                          ? colors.success
                          : colors.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        type.caption,
                        { color: isCompleted ? "#52B788" : "#FDE68A" },
                      ]}
                    >
                      {isCompleted
                        ? t("statusCompleted").toUpperCase()
                        : t("statusInProgress").toUpperCase()}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.timestampText,
                      type.caption,
                      {
                        color: colors.textTertiary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {formatGameTimestamp(game.updatedAt || game.createdAt)}
                  </Text>

                  <Pressable
                    onPress={() => setGameToDelete(game.id)}
                    accessibilityRole="button"
                    accessibilityLabel={t("deleteGameSession")}
                    style={styles.deleteButton}
                    hitSlop={8}
                  >
                    <GothicIcon name="skull" size={14} color="#F08C89" />
                  </Pressable>
                </View>

                {/* Game Info & Action Button */}
                <View
                  style={[
                    styles.cardBodyRow,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <View style={styles.cardInfo}>
                    <Text
                      style={[
                        styles.metaText,
                        type.card,
                        {
                          color: colors.textPrimary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {summary.playerCount || 8} {t("players")} •{" "}
                      {summary.gameMode === "narrator"
                        ? t("modeNarrator")
                        : t("modePassAndPlay")}
                    </Text>
                    <Text
                      style={[
                        styles.phaseText,
                        type.caption,
                        {
                          color: isCompleted ? "#52B788" : "#D4AF37",
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {phaseLabel}
                    </Text>
                  </View>

                  <GameButton
                    label={isCompleted ? t("reviewGame") : t("resumeGame")}
                    icon={isCompleted ? "scroll" : "play"}
                    onPress={() => handleResumeGame(game)}
                    variant={isCompleted ? "iron" : "gold"}
                    size="compact"
                    style={styles.actionButton}
                  />
                </View>
              </GothicCard>
            );
          })
        ) : games && games.length === 0 ? (
          renderEmptyState()
        ) : null}
      </ScrollView>

      {/* Footer Return Action */}
      <View style={styles.footer}>
        <GameButton
          label={t("backToMain") || "Return to Main Menu"}
          icon="castle"
          onPress={() => navigation.navigate("Main")}
          variant="iron"
          size="medium"
          style={{ width: "100%" }}
        />
      </View>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        visible={Boolean(gameToDelete)}
        title={t("deleteGameConfirmTitle")}
        message={t("deleteGameConfirmBody")}
        confirmLabel={t("deleteGameSession")}
        cancelLabel={t("cancel")}
        onConfirm={handleConfirmDelete}
        onCancel={() => setGameToDelete(null)}
        isDestructive
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    marginBottom: spacing.lg,
    alignItems: "center",
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  kickerDiamond: {
    width: 5,
    height: 5,
    backgroundColor: "#D4AF37",
    transform: [{ rotate: "45deg" }],
  },
  kickerText: {
    fontWeight: "900",
  },
  screenTitle: {
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
    marginTop: 2,
  },
  subtitle: {
    marginTop: spacing.xs,
    textAlign: "center",
  },
  gameCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusText: {
    fontWeight: "800",
    letterSpacing: 0.8,
    fontSize: 10,
  },
  timestampText: {
    fontSize: 11,
    flex: 1,
    marginHorizontal: spacing.sm,
  },
  deleteButton: {
    padding: 6,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBodyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  cardInfo: {
    flex: 1,
  },
  metaText: {
    fontWeight: "800",
    fontSize: 14,
    marginBottom: 2,
  },
  phaseText: {
    fontWeight: "600",
    fontSize: 12,
  },
  actionButton: {
    minWidth: 110,
  },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    marginTop: spacing.xl,
  },
  emptyIconContainer: {
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontWeight: "800",
    marginBottom: spacing.sm,
  },
  emptyDescription: {
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  emptyButton: {
    width: "100%",
  },
  footer: {
    padding: spacing.md,
    paddingTop: 0,
  },
});

import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGameActions } from "../context/GameContext";
import { GAME_MODES } from "../game/engine/constants";
import gameStorageService from "../services/GameStorageService";
import { ORNAMENTS, SCENERY, StorybookIcon } from "../assets";
import {
  Page,
  ScreenHeader,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
  Dialog,
  Toast,
} from "../components/storybook";

const { CornerFlourish } = ORNAMENTS;
const { EmptyVillageVignette } = SCENERY;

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
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t } = useI18n();
  const { resumeGameSession, resetSetup } = useGameActions();

  const [games, setGames] = useState(null);
  const [gameToDelete, setGameToDelete] = useState(null);
  const [deletedToastVisible, setDeletedToastVisible] = useState(false);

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
    const isPassPlaySession =
      (game.setup?.gameMode || game.gameState?.gameMode) === GAME_MODES.PASS_AND_PLAY;
    if (isPassPlaySession) {
      const isComplete =
        game.assignments &&
        typeof game.currentPlayerIndex === "number" &&
        game.currentPlayerIndex >= game.assignments.length;
      navigation.navigate(game.gameState || isComplete ? "Gameplay" : "RoleReveal");
      return;
    }
    // Return directly to Narrator Hall with all state restored
    navigation.navigate("Completion");
  };

  const handleConfirmDelete = async () => {
    if (!gameToDelete) return;
    await gameStorageService.deleteGame(gameToDelete);
    setGameToDelete(null);
    await loadGames();
    setDeletedToastVisible(true);
  };

  const renderEmptyState = () => (
    <View
      style={[
        styles.emptyCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.borderStrong,
          borderWidth: borders.hairline,
          borderRadius: radii.lg,
          padding: spacing.xl,
          gap: spacing.md,
        },
      ]}
    >
      <CornerFlourish position="tl" color={colors.goldLeaf} size={16} />
      <CornerFlourish position="tr" color={colors.goldLeaf} size={16} />
      <CornerFlourish position="bl" color={colors.goldLeaf} size={16} />
      <CornerFlourish position="br" color={colors.goldLeaf} size={16} />

      <EmptyVillageVignette
        primaryColor={colors.sceneryPrimary}
        secondaryColor={colors.scenerySecondary}
        windowColor={colors.sceneryWindow}
        moonColor={colors.sceneryMoon}
        width={196}
        height={104}
      />

      <ChapterTitle
        title={t("noRecentGames")}
        subtitle={t("recentGamesSubtitle")}
        align="center"
        size="section"
      />

      <SealButton
        label={t("newGame")}
        icon="swords"
        onPress={() => {
          resetSetup();
          navigation.navigate("GameSetup");
        }}
        variant="primary" showSeal
      />
    </View>
  );

  return (
    <Page pageMode={STORYBOOK_MODES.DAY}>
      <ScreenHeader
        backLabel={t("back")}
        onBack={() => navigation.navigate("Main")}
        scenery="village"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { gap: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Plate */}
        <View style={[styles.header, { gap: spacing.xs }]}>
          <ChapterTitle
            kicker={t("villageChroniclesKicker")}
            title={t("previousGames")}
            subtitle={t("recentGamesSubtitle")}
            align="center"
            size="chapter"
          />
          <OrnamentDivider variant="vines" />
        </View>

        {/* List of saved games (up to 3) */}
        {games && games.length > 0 ? (
          games.map((game) => {
            const isCompleted = game.status === "completed";
            const summary = game.summary || {};
            const isWolfWin = isCompleted && summary.winner === "werewolf";
            const isVillageWin = isCompleted && summary.winner === "village";
            const phaseLabel = isCompleted
              ? isVillageWin
                ? t("villageWins")
                : isWolfWin
                ? t("werewolvesWin")
                : t("statusCompleted")
              : summary.phase === "night-actions" || summary.phase === "night-intro"
              ? t("nightPhaseLabel", { number: summary.nightNumber || 1 })
              : summary.phase === "discussion" || summary.phase === "voting"
              ? t("dayPhaseLabel", { number: summary.dayNumber || 1 })
              : t("setupPhaseLabel");

            const phaseIcon = isWolfWin
              ? "wolf"
              : isVillageWin
              ? "sun"
              : summary.phase === "night-actions" || summary.phase === "night-intro"
              ? "moon"
              : "scroll";

            const phaseColor = isWolfWin
              ? colors.factions.werewolf.text
              : isCompleted
              ? colors.semantic.success.text
              : colors.goldOnSurface;

            return (
              <View
                key={game.id}
                style={[
                  styles.gameCard,
                  elevation.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isCompleted ? colors.borderStrong : colors.goldLeaf,
                    borderWidth: isCompleted ? borders.hairline : borders.medium,
                    borderRadius: radii.lg,
                    padding: spacing.md,
                    gap: spacing.sm,
                  },
                ]}
              >
                {/* Status, Timestamp & Delete Header */}
                <View
                  style={[
                    styles.cardTopRow,
                    { flexDirection: rowDirection, gap: spacing.sm },
                  ]}
                >
                  <StatusChip
                    label={
                      isCompleted ? t("statusCompleted") : t("statusInProgress")
                    }
                    tone={isCompleted ? "success" : "village"}
                    icon={isCompleted ? "check" : "book"}
                    compact
                  />

                  <Text
                    style={[
                      styles.timestampText,
                      type.caption,
                      {
                        color: colors.inkMuted,
                        textAlign,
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
                    style={({ pressed }) => [
                      styles.deleteButton,
                      {
                        minWidth: spacing.touchMin,
                        minHeight: spacing.touchMin,
                        backgroundColor: colors.semantic.error.bg,
                        borderColor: colors.semantic.error.border,
                        borderWidth: borders.hairline,
                        borderRadius: radii.sm,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <StorybookIcon
                      name="trash"
                      size={16}
                      color={colors.semantic.error.icon}
                    />
                  </Pressable>
                </View>

                <OrnamentDivider variant="rule" />

                {/* Game Info & Action Button */}
                <View
                  style={[
                    styles.cardBodyRow,
                    { flexDirection: rowDirection, gap: spacing.sm },
                  ]}
                >
                  <View style={[styles.cardInfo, { gap: 4 }]}>
                    <Text
                      style={[
                        type.bodyStrong,
                        {
                          color: colors.inkPrimary,
                          textAlign,
                        },
                      ]}
                    >
                      {summary.playerCount || 8} {t("players")} ·{" "}
                      {summary.gameMode === "narrator"
                        ? t("modeNarrator")
                        : t("modePassAndPlay")}
                    </Text>
                    <View
                      style={[
                        styles.phaseRow,
                        { flexDirection: rowDirection, gap: spacing.xs },
                      ]}
                    >
                      <StorybookIcon
                        name={phaseIcon}
                        size={14}
                        color={phaseColor}
                      />
                      <Text
                        style={[
                          type.caption,
                          {
                            color: phaseColor,
                            fontWeight: "700",
                            textAlign,
                            flex: 1,
                          },
                        ]}
                      >
                        {phaseLabel}
                      </Text>
                    </View>
                  </View>

                  <SealButton
                    label={isCompleted ? t("reviewGame") : t("resumeGame")}
                    icon={isCompleted ? "scroll" : "swords"}
                    onPress={() => handleResumeGame(game)}
                    variant={isCompleted ? "secondary" : "primary"}
                    size="compact"
                  />
                </View>
              </View>
            );
          })
        ) : games && games.length === 0 ? (
          renderEmptyState()
        ) : null}
      </ScrollView>

      {/* Footer Return Action */}
      <View
        style={[
          styles.footer,
          {
            paddingTop: spacing.sm,
            paddingBottom: spacing.xs,
            borderTopColor: colors.border,
            borderTopWidth: borders.hairline,
          },
        ]}
      >
        <SealButton
          label={t("backToMain")}
          icon="compass"
          onPress={() => navigation.navigate("Main")}
          variant="secondary"
        />
      </View>

      {/* Delete Confirmation Dialog */}
      <Dialog
        visible={Boolean(gameToDelete)}
        title={t("deleteGameConfirmTitle")}
        body={t("deleteGameConfirmBody")}
        confirmLabel={t("deleteGameSession")}
        cancelLabel={t("cancel")}
        onConfirm={handleConfirmDelete}
        onCancel={() => setGameToDelete(null)}
        destructive
      />

      {/* Deletion Feedback Toast */}
      <Toast
        visible={deletedToastVisible}
        message={t("gameDeletedToast")}
        variant="info"
        dismissLabel={t("close")}
        onDismiss={() => setDeletedToastVisible(false)}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    width: "100%",
  },
  header: {
    alignItems: "center",
    width: "100%",
  },
  gameCard: {
    width: "100%",
  },
  cardTopRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  timestampText: {
    flex: 1,
  },
  deleteButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  cardBodyRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardInfo: {
    flex: 1,
    minWidth: 0,
  },
  phaseRow: {
    alignItems: "center",
  },
  emptyCard: {
    position: "relative",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  footer: {
    width: "100%",
  },
});

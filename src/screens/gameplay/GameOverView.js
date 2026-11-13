import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
} from "../../theme";
import { useI18n } from "../../i18n";
import { WINNERS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import RoleCard from "../../components/RoleCard";

export default function GameOverView({
  gameState,
  onPlayAgain,
  onPlayAgainRandomize,
  onPlayAgainManual,
  onViewRoster,
  onReturnHome,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { winner, winReason, players } = gameState;

  let victoryTitle = t("gameOverTitle");
  let victoryRole = "werewolf";
  let victoryVariant = "gold";
  let victoryKicker = "THE CURTAIN FALLS";

  if (winner === WINNERS.VILLAGE) {
    victoryTitle = t("villageWins");
    victoryRole = "villager";
    victoryVariant = "gold";
    victoryKicker = "VICTORY FOR MILLERS HOLLOW";
  } else if (winner === WINNERS.WEREWOLF) {
    victoryTitle = t("werewolvesWin");
    victoryRole = "werewolf";
    victoryVariant = "crimson";
    victoryKicker = "BLOOD MOON OVER THE VILLAGE";
  } else if (winner === WINNERS.LOVERS) {
    victoryTitle = t("loversWins");
    victoryRole = "cupid";
    victoryVariant = "gold";
    victoryKicker = "LOVE TRIUMPHS OVER DEATH";
  } else if (winner === WINNERS.DRAW) {
    victoryTitle = t("drawGame");
    victoryRole = "threeFaced";
    victoryVariant = "dark";
    victoryKicker = "NO SURVIVORS REMAIN";
  }

  const livingPlayers = players.filter((p) => p.alive);
  const deadPlayers = players.filter((p) => !p.alive);

  const renderPlayerCard = (player, isAlive) => {
    const role = getRoleById(player.roleId);
    const isWerewolf =
      role?.category === "werewolf" || role?.category === "werewolves";

    return (
      <View
        key={player.id}
        style={[
          styles.playerRow,
          {
            backgroundColor: isAlive ? colors.surface : colors.surfaceVariant,
            borderColor: isAlive
              ? isWerewolf
                ? "rgba(230, 57, 70, 0.45)"
                : colors.borderStrong
              : colors.border,
            opacity: isAlive ? 1 : 0.8,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <RoleCard
          role={role}
          width={80}
          selected={isAlive}
          disabled={!isAlive}
          showName={false}
        />
        <View style={styles.playerInfo}>
          <Text
            style={[
              styles.playerName,
              type.card,
              {
                color: isAlive ? colors.textPrimary : colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {player.name}
          </Text>
          <Text
            style={[
              styles.roleName,
              type.caption,
              {
                color: isWerewolf ? colors.danger : colors.primary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            ◈ {role ? localize(role.names).toUpperCase() : player.roleId} ◈
          </Text>
          <Text
            style={[
              styles.statusText,
              type.caption,
              {
                color: isAlive ? colors.success : colors.danger,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {isAlive
              ? t("statusAlive").toUpperCase()
              : t("statusDead").toUpperCase()}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <GothicCard
        variant={victoryVariant}
        elevated
        style={styles.victoryCard}
      >
        <RoleCard
          role={victoryRole}
          size="medium"
          selected
          showName={false}
          style={{ marginBottom: spacing.xs }}
        />

        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.textSecondary },
          ]}
        >
          ◈ {victoryKicker} ◈
        </Text>

        <Text
          style={[
            styles.victoryTitle,
            type.display,
            {
              color:
                victoryVariant === "crimson" ? colors.danger : colors.primary,
              textAlign: "center",
            },
          ]}
        >
          {victoryTitle.toUpperCase()}
        </Text>

        <View
          style={[
            styles.divider,
            {
              backgroundColor:
                victoryVariant === "crimson"
                  ? "rgba(230, 57, 70, 0.35)"
                  : "rgba(212, 175, 55, 0.35)",
            },
          ]}
        />

        <Text
          style={[
            styles.winReason,
            type.body,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {winReason}
        </Text>
      </GothicCard>

      {/* Surviving Players */}
      <View style={styles.section}>
        <Text
          style={[
            styles.sectionTitle,
            type.card,
            {
              color: colors.primary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          ◈ SURVIVING HEROES ({livingPlayers.length}) ◈
        </Text>
        <View style={styles.playerList}>
          {livingPlayers.map((player) => renderPlayerCard(player, true))}
        </View>
      </View>

      {/* Fallen Players */}
      {deadPlayers.length > 0 && (
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              type.card,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            ◈ THE FALLEN MARTYRS ({deadPlayers.length}) ◈
          </Text>
          <View style={styles.playerList}>
            {deadPlayers.map((player) => renderPlayerCard(player, false))}
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actions}>
        <GameButton
          label={(t("playAgainRandomize") || t("playAgain")).toUpperCase()}
          icon="swords"
          onPress={onPlayAgainRandomize || onPlayAgain}
          variant="crimson"
          size="large"
          hasOrnaments
        />
        {onPlayAgainManual && (
          <GameButton
            label={(t("playAgainManual") || "Play Again (Assign Roles Manually)").toUpperCase()}
            icon="scroll"
            onPress={onPlayAgainManual}
            variant="gold"
            size="large"
            hasOrnaments
          />
        )}
        <GameButton
          label={t("exitToRoster").toUpperCase()}
          icon="scroll"
          variant="iron"
          size="regular"
          onPress={onViewRoster}
        />
        <GameButton
          label={t("returnToMainMenu").toUpperCase()}
          icon="village"
          variant="iron"
          size="regular"
          onPress={onReturnHome}
        />
      </View>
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
  victoryCard: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 2,
  },
  victoryTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  divider: {
    width: "45%",
    height: 1,
    marginVertical: spacing.xs,
  },
  winReason: {
    lineHeight: 22,
    fontWeight: "600",
    paddingHorizontal: spacing.sm,
  },
  section: { gap: spacing.sm },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  playerList: { gap: spacing.sm },
  playerRow: {
    alignItems: "center",
    gap: spacing.md,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.card,
    padding: spacing.sm,
  },
  playerInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  playerName: {
    fontSize: 17,
    fontWeight: "800",
  },
  roleName: {
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  statusText: {
    fontWeight: "800",
    letterSpacing: 0.6,
    fontSize: 11,
  },
  actions: { gap: spacing.sm, marginTop: spacing.md },
});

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
import { WINNERS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import RoleIcon from "../../components/RoleIcon";

export default function GameOverView({
  gameState,
  onPlayAgain,
  onViewRoster,
  onReturnHome,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { winner, winReason, players } = gameState;

  let victoryTitle = t("gameOverTitle");
  let victoryColor = colors.primary;
  let victoryIcon = "🏆";
  let victoryVariant = "gold";
  let victoryKicker = "THE CURTAIN FALLS";

  if (winner === WINNERS.VILLAGE) {
    victoryTitle = t("villageWins");
    victoryColor = colors.success;
    victoryIcon = "👑";
    victoryVariant = "gold";
    victoryKicker = "VICTORY FOR MILLERS HOLLOW";
  } else if (winner === WINNERS.WEREWOLF) {
    victoryTitle = t("werewolvesWin");
    victoryColor = colors.danger;
    victoryIcon = "🐺";
    victoryVariant = "crimson";
    victoryKicker = "BLOOD MOON OVER THE VILLAGE";
  } else if (winner === WINNERS.LOVERS) {
    victoryTitle = t("loversWins");
    victoryColor = colors.accent;
    victoryIcon = "💘";
    victoryVariant = "gold";
    victoryKicker = "LOVE TRIUMPHS OVER DEATH";
  } else if (winner === WINNERS.DRAW) {
    victoryTitle = t("drawGame");
    victoryColor = colors.textSecondary;
    victoryIcon = "⚔️";
    victoryVariant = "dark";
    victoryKicker = "NO SURVIVORS REMAIN";
  }

  const livingPlayers = players.filter((p) => p.alive);
  const deadPlayers = players.filter((p) => !p.alive);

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
        <View
          style={[
            styles.victoryCrest,
            {
              borderColor: victoryVariant === "crimson" ? colors.danger : "#D4AF37",
              backgroundColor:
                victoryVariant === "crimson"
                  ? "rgba(158, 42, 43, 0.25)"
                  : "rgba(212, 175, 55, 0.15)",
            },
            victoryVariant === "crimson"
              ? gothicElevation.crimsonGlow
              : gothicElevation.goldGlow,
          ]}
        >
          <Text style={styles.victoryIcon}>{victoryIcon}</Text>
        </View>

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
              color: victoryVariant === "crimson" ? colors.danger : colors.primary,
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
          {livingPlayers.map((player) => {
            const role = getRoleById(player.roleId);
            return (
              <View
                key={player.id}
                style={[
                  styles.playerRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <Text style={{ fontSize: 20 }}>👤</Text>
                <Text
                  style={[
                    styles.playerName,
                    type.body,
                    { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  {player.name}
                </Text>
                <RoleIcon role={role} size={28} />
                <Text
                  style={[
                    styles.roleName,
                    type.caption,
                    {
                      color:
                        role?.faction === "werewolves"
                          ? colors.danger
                          : colors.primary,
                    },
                  ]}
                >
                  {role ? localize(role.names) : player.roleId}
                </Text>
              </View>
            );
          })}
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
            {deadPlayers.map((player) => {
              const role = getRoleById(player.roleId);
              return (
                <View
                  key={player.id}
                  style={[
                    styles.playerRow,
                    {
                      backgroundColor: colors.surfaceVariant,
                      borderColor: colors.border,
                      opacity: 0.75,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <Text style={{ fontSize: 20 }}>⚰️</Text>
                  <Text
                    style={[
                      styles.playerName,
                      type.body,
                      { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {player.name}
                  </Text>
                  <RoleIcon role={role} size={24} />
                  <Text
                    style={[
                      styles.roleName,
                      type.caption,
                      { color: colors.textTertiary },
                    ]}
                  >
                    {role ? localize(role.names) : player.roleId}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actions}>
        <GameButton
          label={`⚔️  ${t("playAgain").toUpperCase()}`}
          onPress={onPlayAgain}
          variant="crimson"
          size="large"
          hasOrnaments
        />
        <GameButton
          label={`📜  ${t("exitToRoster").toUpperCase()}`}
          variant="iron"
          size="regular"
          onPress={onViewRoster}
        />
        <GameButton
          label={`🏠  ${t("returnToMainMenu").toUpperCase()}`}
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
  victoryCrest: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  victoryIcon: { fontSize: 38 },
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
  winReason: { lineHeight: 22, fontWeight: "600", paddingHorizontal: spacing.sm },
  section: { gap: spacing.sm },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  playerList: { gap: spacing.xs },
  playerRow: {
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  playerName: { flex: 1, fontWeight: "700" },
  roleName: { fontWeight: "800", letterSpacing: 0.5 },
  actions: { gap: spacing.sm, marginTop: spacing.md },
});

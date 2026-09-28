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
import { WINNERS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";
import PrimaryButton from "../../components/PrimaryButton";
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

  if (winner === WINNERS.VILLAGE) {
    victoryTitle = t("villageWins");
    victoryColor = colors.success;
    victoryIcon = "🌾";
  } else if (winner === WINNERS.WEREWOLF) {
    victoryTitle = t("werewolvesWin");
    victoryColor = colors.danger;
    victoryIcon = "🐺";
  } else if (winner === WINNERS.LOVERS) {
    victoryTitle = t("loversWins");
    victoryColor = colors.accent;
    victoryIcon = "💘";
  } else if (winner === WINNERS.DRAW) {
    victoryTitle = t("drawGame");
    victoryColor = colors.textSecondary;
    victoryIcon = "💀";
  }

  const livingPlayers = players.filter((p) => p.alive);
  const deadPlayers = players.filter((p) => !p.alive);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.victoryCard,
          {
            backgroundColor: victoryColor + "18",
            borderColor: victoryColor,
          },
        ]}
      >
        <Text style={styles.victoryIcon}>{victoryIcon}</Text>
        <Text
          style={[
            styles.victoryTitle,
            type.screen,
            { color: victoryColor, textAlign: "center" },
          ]}
        >
          {victoryTitle}
        </Text>
        <Text
          style={[
            styles.winReason,
            type.body,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {winReason}
        </Text>
      </View>

      {/* Surviving Players */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Surviving Heroes ({livingPlayers.length})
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
                    borderColor: colors.border,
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
                <RoleIcon role={role} size={24} />
                <Text
                  style={[
                    styles.roleName,
                    type.caption,
                    { color: colors.textSecondary },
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
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Fallen Players ({deadPlayers.length})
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
                      opacity: 0.8,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <Text style={{ fontSize: 20 }}>⚰️</Text>
                  <Text
                    style={[
                      styles.playerName,
                      type.body,
                      { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {player.name}
                  </Text>
                  <RoleIcon role={role} size={24} />
                  <Text
                    style={[
                      styles.roleName,
                      type.caption,
                      { color: colors.textSecondary },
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
        <PrimaryButton
          label={t("playAgain")}
          onPress={onPlayAgain}
        />
        <PrimaryButton
          label={t("exitToRoster")}
          variant="outline"
          onPress={onViewRoster}
        />
        <PrimaryButton
          label={t("returnToMainMenu")}
          variant="outline"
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
    borderWidth: 2,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.sm,
    ...elevation.medium,
  },
  victoryIcon: { fontSize: 56 },
  victoryTitle: { fontWeight: "900" },
  winReason: { lineHeight: 22, fontWeight: "600" },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: "800" },
  playerList: { gap: spacing.xs },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  playerName: { flex: 1, fontWeight: "700" },
  roleName: { fontWeight: "600" },
  actions: { gap: spacing.sm, marginTop: spacing.md },
});

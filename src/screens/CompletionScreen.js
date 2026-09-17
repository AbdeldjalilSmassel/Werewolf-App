import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useTheme, radii, spacing } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import AbilityCounter from "../components/AbilityCounter";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";
import ConfirmDialog from "../components/ConfirmDialog";

export default function CompletionScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const [newDistributionVisible, setNewDistributionVisible] = useState(false);
  const [mainMenuVisible, setMainMenuVisible] = useState(false);
  const {
    totalPlayers,
    assignments,
    abilityState,
    adjustAbilityRemaining,
    resetSetup,
    resetGame,
  } = useGame();

  const confirmMainMenu = () => {
    setMainMenuVisible(false);
    resetSetup();
    navigation.reset({ index: 0, routes: [{ name: "Main" }] });
  };

  const confirmNewDistribution = () => {
    setNewDistributionVisible(false);
    resetGame();
    navigation.reset({ index: 0, routes: [{ name: "GameSetup" }] });
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.center}>
        <Text style={styles.icon}>🌙</Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {t("rosterTitle")}
        </Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          {t("allPlayersReceived", { count: totalPlayers })}
        </Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          {t("gameReadyToBegin")}
        </Text>
      </View>

      <ScrollView
        style={styles.roster}
        contentContainerStyle={styles.rosterContent}
        showsVerticalScrollIndicator={false}
      >
        {assignments.map((assignment, index) => {
          const role = getRoleById(assignment.roleId);
          return (
            <View
              key={`${assignment.roleId}-${index}`}
              style={[
                styles.playerRow,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <Text style={styles.avatar}>👤</Text>
              <Text style={[styles.playerName, { color: colors.textPrimary }]}>
                {assignment.playerName}
              </Text>
              <Text style={styles.roleIcon}>{role?.icon}</Text>
              <Text
                style={[styles.assignedRole, { color: colors.textSecondary }]}
              >
                {role ? localize(role.names) : ""}
              </Text>
              {role?.abilities?.some((ability) => ability.limited) && (
                <View
                  style={[styles.abilities, { borderTopColor: colors.border }]}
                >
                  <Text
                    style={[styles.abilityTitle, { color: colors.textPrimary }]}
                  >
                    {t("abilities")}
                  </Text>
                  {role.abilities
                    .filter((ability) => ability.limited)
                    .map((ability) => {
                      const current = abilityState?.[index]?.[ability.id] || 0;
                      return (
                        <AbilityCounter
                          key={ability.id}
                          ability={ability}
                          value={current}
                          onChange={(value) =>
                            adjustAbilityRemaining(
                              index,
                              ability.id,
                              value - current,
                            )
                          }
                        />
                      );
                    })}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: colors.background, borderTopColor: colors.border },
        ]}
      >
        <PrimaryButton
          label={`🔐  ${t("secretWord")}`}
          onPress={() => navigation.navigate("SecretWord")}
          variant="outline"
        />
        <PrimaryButton
          label={t("returnToMainMenu")}
          onPress={() => setMainMenuVisible(true)}
        />
        <PrimaryButton
          label={t("startNewDistribution")}
          onPress={() => setNewDistributionVisible(true)}
          variant="outline"
        />
      </View>

      <ConfirmDialog
        visible={newDistributionVisible}
        title={t("newDistributionConfirmTitle")}
        body={t("newDistributionConfirmBody")}
        confirmLabel={t("startNewDistribution")}
        cancelLabel={t("cancel")}
        onConfirm={confirmNewDistribution}
        onCancel={() => setNewDistributionVisible(false)}
      />

      <ConfirmDialog
        visible={mainMenuVisible}
        title={t("mainMenuConfirmTitle")}
        body={t("mainMenuConfirmBody")}
        confirmLabel={t("returnToMainMenu")}
        cancelLabel={t("cancel")}
        onConfirm={confirmMainMenu}
        onCancel={() => setMainMenuVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: spacing.lg },
  center: { alignItems: "center", paddingTop: spacing.lg },
  icon: { fontSize: 40, marginBottom: spacing.sm },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  body: {
    fontSize: 14,
    marginBottom: spacing.xs,
    lineHeight: 20,
    textAlign: "center",
  },
  roster: { flex: 1, minHeight: 0, marginTop: spacing.lg },
  rosterContent: { gap: spacing.sm, paddingBottom: spacing.lg },
  playerRow: {
    minHeight: 58,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  avatar: { fontSize: 22 },
  playerName: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
  },
  roleIcon: { fontSize: 22 },
  assignedRole: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: 14,
    fontWeight: "600",
    textAlign: "right",
  },
  abilities: {
    width: "100%",
    borderTopWidth: 1,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  abilityTitle: { fontSize: 13, lineHeight: 18, fontWeight: "800" },
  footer: {
    flexShrink: 0,
    gap: spacing.sm,
    borderTopWidth: 1,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
});

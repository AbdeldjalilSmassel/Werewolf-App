import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  radii,
  spacing,
  typography,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import AbilityCounter from "../components/AbilityCounter";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import ConfirmDialog from "../components/ConfirmDialog";
import NarratorTimer from "../components/NarratorTimer";
import NightOrderTimeline from "../components/NightOrderTimeline";
import RoleIcon from "../components/RoleIcon";

export default function CompletionScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const [newDistributionVisible, setNewDistributionVisible] = useState(false);
  const [mainMenuVisible, setMainMenuVisible] = useState(false);
  const {
    totalPlayers,
    assignments,
    abilityState,
    adjustAbilityRemaining,
    setPlayerAlive,
    resetSetup,
    resetGame,
    initGameplay,
    engineStartNight,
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

  const renderAssignment = (assignment, index) => {
    const role = getRoleById(assignment.roleId);
    const isWerewolf = role?.faction === "werewolves";

    return (
      <Pressable
        key={assignment.playerId}
        onPress={() =>
          navigation.navigate("NarratorRoleReveal", {
            playerId: assignment.playerId,
          })
        }
        style={({ pressed }) => [
          styles.playerRow,
          {
            backgroundColor: assignment.alive
              ? colors.surface
              : colors.surfaceVariant,
            borderColor: assignment.alive
              ? isWerewolf
                ? "rgba(230, 57, 70, 0.4)"
                : colors.borderStrong
              : colors.border,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
          pressed && styles.playerRowPressed,
          !assignment.alive && styles.deadPlayerRow,
        ]}
      >
        <Text style={styles.avatar}>{assignment.alive ? "👤" : "⚰️"}</Text>
        <Text
          style={[
            styles.playerName,
            type.card,
            {
              color: colors.textPrimary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {assignment.playerName}
        </Text>
        <RoleIcon role={role} size={32} style={styles.roleIcon} />
        <Text
          style={[
            styles.assignedRole,
            type.caption,
            {
              color: isWerewolf ? colors.danger : colors.primary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {role ? localize(role.names).toUpperCase() : ""}
        </Text>
        <View
          style={styles.playerActions}
          onStartShouldSetResponder={() => true}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text
              style={[
                styles.status,
                type.caption,
                { color: assignment.alive ? colors.success : colors.danger },
              ]}
            >
              ◈ {assignment.alive ? t("statusAlive").toUpperCase() : t("statusDead").toUpperCase()} ◈
            </Text>
            <GameButton
              label={assignment.alive ? t("markDead") : t("markAlive")}
              onPress={() =>
                setPlayerAlive(assignment.playerId, !assignment.alive)
              }
              variant={assignment.alive ? "crimson" : "gold"}
              size="compact"
              style={styles.actionButton}
            />
          </View>
        </View>
        {role?.abilities?.some((ability) => ability.limited) && (
          <View style={[styles.abilities, { borderTopColor: colors.border }]}>
            <Text style={[styles.abilityTitle, { color: colors.textPrimary }]}>
              {t("abilities").toUpperCase()}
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
                      adjustAbilityRemaining(index, ability.id, value - current)
                    }
                  />
                );
              })}
          </View>
        )}
      </Pressable>
    );
  };

  const aliveAssignments = assignments.filter((assignment) => assignment.alive);
  const deadAssignments = assignments.filter((assignment) => !assignment.alive);

  return (
    <ScreenContainer style={styles.container} phase="twilight">
      <ScrollView
        style={styles.roster}
        contentContainerStyle={styles.rosterContent}
        showsVerticalScrollIndicator={false}
      >
        <GothicCard variant="dark" elevated style={styles.headerCard}>
          <View style={styles.rosterCrest}>
            <Text style={styles.rosterIcon}>📜</Text>
          </View>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ VILLAGE ARCHIVES & GRIMOIRE ◈
          </Text>
          <Text
            style={[styles.title, type.screen, { color: colors.textPrimary }]}
          >
            {t("rosterTitle").toUpperCase()}
          </Text>
          <Text
            style={[styles.body, type.helper, { color: colors.textSecondary }]}
          >
            {t("allPlayersReceived", { count: totalPlayers })}
          </Text>
          <Text
            style={[styles.body, type.helper, { color: colors.textSecondary }]}
          >
            {t("gameReadyToBegin")}
          </Text>
          <GameButton
            label={`🌙  ${t("beginNightOne")}`}
            onPress={() => {
              initGameplay();
              engineStartNight();
              navigation.navigate("Gameplay");
            }}
            variant="gold"
            size="large"
            hasOrnaments
            style={{ width: "100%", marginTop: spacing.md, marginBottom: spacing.xs }}
          />
          <NarratorTimer />
        </GothicCard>

        <NightOrderTimeline assignments={assignments} />

        <Text style={[styles.sectionTitle, { color: colors.primary }]}>
          ◈ {t("alivePlayers").toUpperCase()} ({aliveAssignments.length}) ◈
        </Text>
        {aliveAssignments.length > 0 ? (
          aliveAssignments.map((assignment) =>
            renderAssignment(assignment, assignments.indexOf(assignment)),
          )
        ) : (
          <Text style={[styles.emptySection, { color: colors.textSecondary }]}>
            {t("noLivingPlayers")}
          </Text>
        )}

        {deadAssignments.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.danger, marginTop: spacing.md }]}>
              ◈ {t("deadPlayers").toUpperCase()} ({deadAssignments.length}) ◈
            </Text>
            {deadAssignments.map((assignment) =>
              renderAssignment(assignment, assignments.indexOf(assignment)),
            )}
          </>
        )}
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: "transparent" },
        ]}
      >
        <GameButton
          label={`🔐  ${t("secretWord")}`}
          onPress={() => navigation.navigate("SecretWord")}
          variant="iron"
          size="regular"
        />
        <GameButton
          label={t("returnToMainMenu")}
          onPress={() => setMainMenuVisible(true)}
          variant="iron"
          size="regular"
        />
        <GameButton
          label={t("startNewDistribution")}
          onPress={() => setNewDistributionVisible(true)}
          variant="gold"
          size="regular"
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
  container: { paddingVertical: spacing.sm },
  headerCard: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  rosterCrest: {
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
  rosterIcon: { fontSize: 32 },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 2,
  },
  title: {
    ...typography.screen,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginBottom: 0,
    textAlign: "center",
  },
  body: {
    ...typography.helper,
    marginBottom: 0,
    textAlign: "center",
  },
  roster: { flex: 1, minHeight: 0 },
  rosterContent: { gap: spacing.sm, paddingBottom: spacing.lg },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  emptySection: { ...typography.helper, paddingVertical: spacing.sm },
  playerRow: {
    minHeight: 64,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: gothicBorders.beveled,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
    ...gothicElevation.low,
  },
  playerRowPressed: { opacity: 0.8 },
  deadPlayerRow: { opacity: 0.72 },
  avatar: { fontSize: 20 },
  playerName: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    fontWeight: "700",
    fontSize: 16,
  },
  roleIcon: { width: 32, height: 32 },
  assignedRole: {
    flexShrink: 1,
    minWidth: 0,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  abilities: {
    width: "100%",
    borderTopWidth: 1,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  playerActions: {
    width: "100%",
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: "rgba(212, 175, 55, 0.15)",
  },
  status: { fontWeight: "800", letterSpacing: 1 },
  actionButton: { minWidth: 110 },
  abilityTitle: { fontSize: 13, lineHeight: 18, fontWeight: "800", letterSpacing: 0.8 },
  footer: {
    flexShrink: 0,
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
});

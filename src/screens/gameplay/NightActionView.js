import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
} from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  elevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { ACTION_TYPES, TEAMS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";
import { getInvestigativeTeam } from "../../game/engine/roleRegistry";
import PrimaryButton from "../../components/PrimaryButton";
import RoleIcon from "../../components/RoleIcon";

export default function NightActionView({
  gameState,
  currentActionDef,
  onSubmitAction,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { roleId, actionType } = currentActionDef;
  const role = getRoleById(roleId);

  const livingPlayers = gameState.players.filter((p) => p.alive);
  const wolfTargetId = gameState.pendingNightActions?.werewolfTarget;
  const wolfVictim = gameState.players.find((p) => p.id === wolfTargetId);

  // Local interaction states
  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [cupidSelection, setCupidSelection] = useState([]); // [id1, id2]
  const [witchHeal, setWitchHeal] = useState(false);
  const [witchPoisonId, setWitchPoisonId] = useState(null);
  const [seerPrivateResult, setSeerPrivateResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Role prompt determination
  let promptText = "";
  if (roleId === "werewolf") promptText = t("werewolfWakePrompt");
  else if (roleId === "seer") promptText = t("seerWakePrompt");
  else if (roleId === "doctor") promptText = t("doctorWakePrompt");
  else if (roleId === "witch") promptText = t("witchWakePrompt");
  else if (roleId === "cupid") promptText = t("cupidWakePrompt");
  else promptText = t("wakeRole", { role: role ? localize(role.names) : roleId });

  // Handle Cupid multi-selection
  const toggleCupidPlayer = (playerId) => {
    setErrorMsg(null);
    if (cupidSelection.includes(playerId)) {
      setCupidSelection(cupidSelection.filter((id) => id !== playerId));
    } else {
      if (cupidSelection.length < 2) {
        setCupidSelection([...cupidSelection, playerId]);
      } else {
        setCupidSelection([cupidSelection[1], playerId]);
      }
    }
  };

  // Seer investigation submit
  const handleSeerInvestigate = () => {
    if (!selectedTargetId) {
      setErrorMsg(t("investigatePlayer"));
      return;
    }
    const targetPlayer = gameState.players.find((p) => p.id === selectedTargetId);
    if (!targetPlayer) return;

    const team = getInvestigativeTeam(targetPlayer);
    setSeerPrivateResult({
      name: targetPlayer.name,
      team: team === TEAMS.WEREWOLF ? t("teamWerewolf") : t("teamVillage"),
    });
  };

  const handleSeerFinish = () => {
    setSeerPrivateResult(null);
    onSubmitAction({
      actionType: ACTION_TYPES.SEER_INVESTIGATE,
      targetId: selectedTargetId,
    });
  };

  // General Submit
  const handleConfirm = () => {
    setErrorMsg(null);

    switch (actionType) {
      case ACTION_TYPES.WEREWOLF_KILL: {
        if (!selectedTargetId) {
          setErrorMsg(t("chooseVictim"));
          return;
        }
        const res = onSubmitAction({
          actionType: ACTION_TYPES.WEREWOLF_KILL,
          targetId: selectedTargetId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.DOCTOR_PROTECT: {
        if (!selectedTargetId) {
          setErrorMsg(t("protectPlayer"));
          return;
        }
        const res = onSubmitAction({
          actionType: ACTION_TYPES.DOCTOR_PROTECT,
          targetId: selectedTargetId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.CUPID_LINK: {
        if (cupidSelection.length !== 2) {
          setErrorMsg("Please select 2 players to become lovers.");
          return;
        }
        const res = onSubmitAction({
          actionType: ACTION_TYPES.CUPID_LINK,
          targetA: cupidSelection[0],
          targetB: cupidSelection[1],
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.WITCH_ACT: {
        const res = onSubmitAction({
          actionType: ACTION_TYPES.WITCH_ACT,
          heal: witchHeal,
          poisonTargetId: witchPoisonId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      default: {
        onSubmitAction({ actionType: ACTION_TYPES.PASS });
        break;
      }
    }
  };

  const handlePass = () => {
    onSubmitAction({ actionType: ACTION_TYPES.PASS });
  };

  const lastProtectedId = gameState.roleState?.doctor?.lastProtectedId;
  const witchHealingLeft = gameState.roleState?.witch?.healingPotions ?? 1;
  const witchPoisonLeft = gameState.roleState?.witch?.poisonPotions ?? 1;

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Role Banner */}
      <View
        style={[
          styles.roleBanner,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <RoleIcon role={role} size={36} />
        <View style={styles.roleTextContainer}>
          <Text
            style={[
              styles.roleName,
              type.card,
              { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {role ? localize(role.names) : roleId}
          </Text>
          <Text
            style={[
              styles.stepIndicator,
              type.caption,
              { color: colors.accent, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("playerOf", {
              current: gameState.currentNightActionIndex + 1,
              total: gameState.currentNightActions.length,
            }).replace(/Player/, "Role")}
          </Text>
        </View>
      </View>

      {/* Narrator Prompt */}
      <View
        style={[
          styles.promptCard,
          { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
        ]}
      >
        <Text style={styles.promptIcon}>📣</Text>
        <Text
          style={[
            styles.promptText,
            type.body,
            { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {promptText}
        </Text>
      </View>

      {errorMsg && (
        <Text style={[styles.errorText, { color: colors.danger }]}>
          {errorMsg}
        </Text>
      )}

      {/* WEREWOLF TEAM VIEW */}
      {actionType === ACTION_TYPES.WEREWOLF_KILL && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t("livingWerewolves")}
          </Text>
          <View style={styles.badgeRow}>
            {livingPlayers
              .filter((p) => p.roleId === "werewolf")
              .map((p) => (
                <View
                  key={p.id}
                  style={[
                    styles.playerBadge,
                    { backgroundColor: colors.surfaceVariant },
                  ]}
                >
                  <Text style={{ color: colors.textPrimary, fontWeight: "700" }}>
                    🐺 {p.name}
                  </Text>
                </View>
              ))}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t("chooseVictim")}
          </Text>
          <View style={styles.playerList}>
            {livingPlayers.map((player) => {
              const isSelected = selectedTargetId === player.id;
              return (
                <Pressable
                  key={player.id}
                  onPress={() => setSelectedTargetId(player.id)}
                  style={[
                    styles.playerCard,
                    {
                      backgroundColor: isSelected
                        ? colors.danger + "22"
                        : colors.surface,
                      borderColor: isSelected ? colors.danger : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <Text style={styles.playerAvatar}>👤</Text>
                  <Text
                    style={[
                      styles.playerName,
                      type.body,
                      { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {player.name}
                  </Text>
                  {isSelected && (
                    <Text style={{ color: colors.danger, fontWeight: "800" }}>
                      🎯 {t("targetChosen")}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* SEER VIEW */}
      {actionType === ACTION_TYPES.SEER_INVESTIGATE && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t("investigatePlayer")}
          </Text>
          <View style={styles.playerList}>
            {livingPlayers.map((player) => {
              const isSelected = selectedTargetId === player.id;
              return (
                <Pressable
                  key={player.id}
                  onPress={() => setSelectedTargetId(player.id)}
                  style={[
                    styles.playerCard,
                    {
                      backgroundColor: isSelected
                        ? colors.primary + "22"
                        : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <Text style={styles.playerAvatar}>👤</Text>
                  <Text
                    style={[
                      styles.playerName,
                      type.body,
                      { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {player.name}
                  </Text>
                  {isSelected && (
                    <Text style={{ color: colors.primary, fontWeight: "800" }}>
                      🔮 {t("targetChosen")}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* DOCTOR VIEW */}
      {actionType === ACTION_TYPES.DOCTOR_PROTECT && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {t("protectPlayer")}
          </Text>
          <View style={styles.playerList}>
            {livingPlayers.map((player) => {
              const isSelected = selectedTargetId === player.id;
              const isConsecutiveRestricted = lastProtectedId === player.id;
              return (
                <Pressable
                  key={player.id}
                  disabled={isConsecutiveRestricted}
                  onPress={() => setSelectedTargetId(player.id)}
                  style={[
                    styles.playerCard,
                    {
                      backgroundColor: isSelected
                        ? colors.success + "22"
                        : isConsecutiveRestricted
                        ? colors.surfaceVariant
                        : colors.surface,
                      borderColor: isSelected ? colors.success : colors.border,
                      opacity: isConsecutiveRestricted ? 0.6 : 1,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <Text style={styles.playerAvatar}>🛡️</Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.playerName,
                        type.body,
                        { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                      ]}
                    >
                      {player.name}
                    </Text>
                    {isConsecutiveRestricted && (
                      <Text
                        style={[
                          type.caption,
                          { color: colors.textTertiary, textAlign: isRTL ? "right" : "left" },
                        ]}
                      >
                        {t("cannotProtectConsecutive")}
                      </Text>
                    )}
                  </View>
                  {isSelected && (
                    <Text style={{ color: colors.success, fontWeight: "800" }}>
                      ✓ Protected
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* WITCH VIEW */}
      {actionType === ACTION_TYPES.WITCH_ACT && (
        <View style={styles.section}>
          {/* Werewolf Victim Banner */}
          <View
            style={[
              styles.infoBox,
              {
                backgroundColor: wolfVictim
                  ? colors.danger + "18"
                  : colors.surfaceVariant,
                borderColor: wolfVictim ? colors.danger : colors.border,
              },
            ]}
          >
            <Text style={{ fontSize: 24 }}>🩸</Text>
            <Text
              style={[
                styles.infoBoxText,
                type.body,
                { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {wolfVictim
                ? t("witchVictimNotification", { name: wolfVictim.name })
                : t("witchNoVictim")}
            </Text>
          </View>

          {/* Healing Potion Control */}
          <View
            style={[
              styles.potionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.potionIcon}>🧪</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.potionTitle, { color: colors.textPrimary }]}>
                {t("healingPotions")} ({witchHealingLeft} {t("remaining")})
              </Text>
              {witchHealingLeft > 0 && wolfVictim ? (
                <Pressable
                  onPress={() => setWitchHeal(!witchHeal)}
                  style={[
                    styles.toggleBtn,
                    {
                      backgroundColor: witchHeal
                        ? colors.success
                        : colors.surfaceVariant,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: witchHeal ? colors.onPrimary : colors.textPrimary,
                      fontWeight: "700",
                    }}
                  >
                    {witchHeal ? "✓ Healing active" : "Tap to save victim"}
                  </Text>
                </Pressable>
              ) : (
                <Text style={[type.caption, { color: colors.textTertiary }]}>
                  {witchHealingLeft <= 0
                    ? "Potion exhausted."
                    : "No victim to heal."}
                </Text>
              )}
            </View>
          </View>

          {/* Poison Potion Control */}
          <View
            style={[
              styles.potionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.potionIcon}>☠️</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.potionTitle, { color: colors.textPrimary }]}>
                {t("poisonPotions")} ({witchPoisonLeft} {t("remaining")})
              </Text>
              {witchPoisonLeft > 0 ? (
                <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                  <Text style={[type.caption, { color: colors.textSecondary }]}>
                    {t("selectPoisonTarget")}:
                  </Text>
                  {livingPlayers.map((player) => {
                    const isPoisoned = witchPoisonId === player.id;
                    return (
                      <Pressable
                        key={player.id}
                        onPress={() =>
                          setWitchPoisonId(isPoisoned ? null : player.id)
                        }
                        style={[
                          styles.smallPlayerRow,
                          {
                            backgroundColor: isPoisoned
                              ? colors.danger + "22"
                              : colors.surfaceVariant,
                            borderColor: isPoisoned
                              ? colors.danger
                              : "transparent",
                          },
                        ]}
                      >
                        <Text style={{ color: colors.textPrimary, flex: 1 }}>
                          {player.name}
                        </Text>
                        {isPoisoned && (
                          <Text style={{ color: colors.danger, fontWeight: "700" }}>
                            ☠️ Poison
                          </Text>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <Text style={[type.caption, { color: colors.textTertiary }]}>
                  Potion exhausted.
                </Text>
              )}
            </View>
          </View>
        </View>
      )}

      {/* CUPID VIEW */}
      {actionType === ACTION_TYPES.CUPID_LINK && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Choose 2 Lovers ({cupidSelection.length}/2)
          </Text>
          <View style={styles.playerList}>
            {livingPlayers.map((player) => {
              const isSelected = cupidSelection.includes(player.id);
              return (
                <Pressable
                  key={player.id}
                  onPress={() => toggleCupidPlayer(player.id)}
                  style={[
                    styles.playerCard,
                    {
                      backgroundColor: isSelected
                        ? colors.accent + "22"
                        : colors.surface,
                      borderColor: isSelected ? colors.accent : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <Text style={styles.playerAvatar}>💘</Text>
                  <Text
                    style={[
                      styles.playerName,
                      type.body,
                      { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {player.name}
                  </Text>
                  {isSelected && (
                    <Text style={{ color: colors.accent, fontWeight: "800" }}>
                      ❤️ Lover
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.footerButtons}>
        {actionType === ACTION_TYPES.SEER_INVESTIGATE ? (
          <PrimaryButton
            label={t("investigatePlayer")}
            onPress={handleSeerInvestigate}
          />
        ) : (
          <PrimaryButton
            label={t("confirmAction")}
            onPress={handleConfirm}
          />
        )}
        {(actionType === ACTION_TYPES.WITCH_ACT ||
          actionType === ACTION_TYPES.DOCTOR_PROTECT) && (
          <PrimaryButton
            label={t("passAction")}
            variant="outline"
            onPress={handlePass}
          />
        )}
      </View>

      {/* PRIVATE SEER REVEAL MODAL */}
      <Modal
        visible={!!seerPrivateResult}
        transparent
        animationType="fade"
        onRequestClose={handleSeerFinish}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={{ fontSize: 50, textAlign: "center" }}>🔮</Text>
            <Text
              style={[
                styles.modalTitle,
                type.card,
                { color: colors.primary, textAlign: "center" },
              ]}
            >
              {t("privateResult")}
            </Text>
            <Text
              style={[
                styles.modalBody,
                type.body,
                { color: colors.textPrimary, textAlign: "center" },
              ]}
            >
              {seerPrivateResult
                ? t("investigationResultTeam", {
                    name: seerPrivateResult.name,
                    team: seerPrivateResult.team,
                  })
                : ""}
            </Text>
            <PrimaryButton
              label={t("closePrivateResult")}
              onPress={handleSeerFinish}
              style={{ marginTop: spacing.md }}
            />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  scrollContent: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },
  roleBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    ...elevation.low,
  },
  roleTextContainer: { flex: 1 },
  roleName: { fontSize: 20, fontWeight: "900" },
  stepIndicator: { fontWeight: "700", marginTop: 2 },
  promptCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  promptIcon: { fontSize: 28 },
  promptText: { flex: 1, lineHeight: 22, fontWeight: "600" },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginTop: spacing.xs },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  playerBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
  },
  playerList: { gap: spacing.xs },
  playerCard: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
  },
  playerAvatar: { fontSize: 20 },
  playerName: { flex: 1, fontWeight: "700" },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  infoBoxText: { flex: 1, fontWeight: "700" },
  potionCard: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  potionIcon: { fontSize: 28 },
  potionTitle: { fontSize: 16, fontWeight: "800" },
  toggleBtn: {
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    alignItems: "center",
  },
  smallPlayerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  footerButtons: { gap: spacing.sm, marginTop: spacing.md },
  errorText: { fontWeight: "700", textAlign: "center" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
    ...elevation.high,
  },
  modalTitle: { fontSize: 18, fontWeight: "900" },
  modalBody: { fontSize: 18, fontWeight: "700", lineHeight: 26 },
});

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
  gothicBorders,
  gothicElevation,
  gothicTokens,
} from "../../theme";
import { useI18n } from "../../i18n";
import { ACTION_TYPES, TEAMS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";
import { getInvestigativeTeam } from "../../game/engine/roleRegistry";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import RoleIcon from "../../components/RoleIcon";

export default function NightActionView({
  gameState,
  currentActionDef,
  onSubmitAction,
}) {
  const { colors } = useTheme();
  const { t, localize, language, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { roleId, actionType } = currentActionDef;
  const role = getRoleById(roleId);
  const isWerewolfRole = role?.faction === "werewolves" || roleId === "werewolf";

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
  let roleRitualTitle = "";
  if (roleId === "werewolf") {
    promptText = t("werewolfWakePrompt");
    roleRitualTitle = language === "ar" ? "افتراس المستذئبين" : language === "fr" ? "Attaque des Loups-garous" : "Werewolves' Slaughter";
  } else if (roleId === "seer") {
    promptText = t("seerWakePrompt");
    roleRitualTitle = language === "ar" ? "بصيرة العرّافة" : language === "fr" ? "Clairvoyance de la Voyante" : "Seer's Clairvoyance";
  } else if (roleId === "doctor") {
    promptText = t("doctorWakePrompt");
    roleRitualTitle = language === "ar" ? "ترياق الطبيب" : language === "fr" ? "Remède du Docteur" : "Doctor's Salve";
  } else if (roleId === "witch") {
    promptText = t("witchWakePrompt");
    roleRitualTitle = language === "ar" ? "جرعات الساحرة" : language === "fr" ? "Sortilèges de la Sorcière" : "Witch's Apothecary";
  } else if (roleId === "cupid") {
    promptText = t("cupidWakePrompt");
    roleRitualTitle = language === "ar" ? "سهام كيوبيد" : language === "fr" ? "Flèches de Cupidon" : "Cupid's Destiny";
  } else {
    promptText = t("wakeRole", { role: role ? localize(role.names) : roleId });
    roleRitualTitle = role ? localize(role.names) : roleId;
  }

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

  // Selected target player object
  const selectedPlayer = gameState.players.find((p) => p.id === selectedTargetId);

  // Determine CTA label based on role
  let ctaLabel = t("confirmAction");
  if (actionType === ACTION_TYPES.WEREWOLF_KILL) {
    ctaLabel = t("confirmMauling");
  } else if (actionType === ACTION_TYPES.DOCTOR_PROTECT) {
    ctaLabel = t("confirmProtection");
  } else if (actionType === ACTION_TYPES.SEER_INVESTIGATE) {
    ctaLabel = t("confirmInvestigation");
  }

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Night Turn Header Banner */}
      <View
        style={[
          styles.turnHeaderBar,
          {
            backgroundColor: isWerewolfRole
              ? "rgba(158, 42, 43, 0.25)"
              : "rgba(212, 175, 55, 0.15)",
            borderColor: isWerewolfRole ? colors.danger : colors.primary,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <View style={[styles.turnHeaderLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <Text style={styles.turnMoonGlyph}>🌙</Text>
          <Text
            style={[
              styles.turnKicker,
              type.caption,
              { color: isWerewolfRole ? colors.danger : colors.primary },
            ]}
          >
            {`NIGHT ${gameState.nightNumber || 1} • ${t("roleTurn").toUpperCase()}`}
          </Text>
        </View>

        <View style={styles.roleIndexBadge}>
          <Text style={[styles.roleIndexText, type.caption, { color: colors.textSecondary }]}>
            {gameState.currentNightActionIndex + 1} / {gameState.currentNightActions.length}
          </Text>
        </View>
      </View>

      {/* Ritual Incantation Card */}
      <GothicCard
        variant={isWerewolfRole ? "crimson" : "gold"}
        elevated
        style={styles.ritualCard}
      >
        <View
          style={[
            styles.ritualHeaderRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <RoleIcon role={role} size={38} />
          <View style={[styles.ritualTitleCol, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
            <Text
              style={[
                styles.ritualMainTitle,
                type.card,
                {
                  color: isWerewolfRole ? colors.danger : colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {roleRitualTitle.toUpperCase()}
            </Text>
            <Text style={[styles.ritualSubtitle, type.caption, { color: colors.textSecondary }]}>
              {role ? localize(role.names) : roleId}
            </Text>
          </View>
        </View>

        {/* Narrator Incantation Text */}
        <View
          style={[
            styles.incantationBox,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.incantationText,
              type.body,
              { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            “{promptText}”
          </Text>

          {/* Non-speaking gestures guidance */}
          <View
            style={[
              styles.stealthNotice,
              {
                backgroundColor: "rgba(14, 20, 29, 0.7)",
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <Text style={styles.stealthIcon}>🤫</Text>
            <Text
              style={[
                styles.stealthText,
                type.caption,
                { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {t("ensureGestures")}
            </Text>
          </View>
        </View>
      </GothicCard>

      {/* Error Banner */}
      {errorMsg && (
        <View style={[styles.errorBanner, { borderColor: colors.danger }]}>
          <Text style={[styles.errorText, type.caption, { color: colors.danger }]}>
            ⚠ {errorMsg}
          </Text>
        </View>
      )}

      {/* WITCH POTIONS INTERFACE (If Witch Action) */}
      {actionType === ACTION_TYPES.WITCH_ACT && (
        <View style={styles.witchPotionContainer}>
          {/* Healing Potion Card */}
          <View
            style={[
              styles.witchPotionCard,
              {
                backgroundColor: colors.surface,
                borderColor: witchHeal ? colors.success : colors.border,
              },
              witchHeal && gothicElevation.goldGlow,
            ]}
          >
            <View style={[styles.potionCardRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <Text style={styles.potionIcon}>🧪</Text>
              <View style={styles.potionInfo}>
                <Text style={[styles.potionTitle, type.card, { color: colors.primary }]}>
                  {t("healingPotions").toUpperCase()} ({witchHealingLeft} {t("remaining")})
                </Text>
                {wolfVictim ? (
                  <Text style={[styles.victimNotice, type.caption, { color: colors.danger }]}>
                    🩸 {t("witchHealPrompt", { name: wolfVictim.name })}
                  </Text>
                ) : (
                  <Text style={[styles.noVictimNotice, type.caption, { color: colors.textSecondary }]}>
                    {witchHealingLeft <= 0 ? "Potion exhausted" : "No fallen victim tonight"}
                  </Text>
                )}
              </View>
            </View>

            {witchHealingLeft > 0 && wolfVictim && (
              <Pressable
                onPress={() => setWitchHeal(!witchHeal)}
                style={[
                  styles.witchToggleBtn,
                  {
                    backgroundColor: witchHeal ? colors.success : colors.surfaceElevated,
                    borderColor: witchHeal ? colors.success : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.witchToggleText,
                    type.caption,
                    { color: witchHeal ? gothicTokens.void : colors.textPrimary },
                  ]}
                >
                  {witchHeal ? `✓ ${t("witchHealAction", { name: wolfVictim.name }).toUpperCase()}` : `TAP TO HEAL ${wolfVictim.name.toUpperCase()}`}
                </Text>
              </Pressable>
            )}
          </View>

          {/* Poison Potion Notice */}
          <View
            style={[
              styles.witchPotionCard,
              {
                backgroundColor: colors.surface,
                borderColor: witchPoisonId ? colors.danger : colors.border,
              },
            ]}
          >
            <View style={[styles.potionCardRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <Text style={styles.potionIcon}>☠️</Text>
              <View style={styles.potionInfo}>
                <Text style={[styles.potionTitle, type.card, { color: colors.danger }]}>
                  {t("poisonPotions").toUpperCase()} ({witchPoisonLeft} {t("remaining")})
                </Text>
                <Text style={[type.caption, { color: colors.textSecondary }]}>
                  {witchPoisonLeft > 0
                    ? witchPoisonId
                      ? `Target poisoned: ${gameState.players.find((p) => p.id === witchPoisonId)?.name}`
                      : "Tap a soul in the matrix below to poison"
                    : "Poison exhausted"}
                </Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Sanctuary Inhabitants Section Header */}
      <View
        style={[
          styles.inhabitantsHeaderRow,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <View style={[styles.inhabitantsLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <Text style={styles.inhabitantsIcon}>👥</Text>
          <Text style={[styles.inhabitantsTitle, type.card, { color: colors.textPrimary }]}>
            {t("sanctuaryInhabitants")}
          </Text>
          <View style={[styles.aliveCountPill, { backgroundColor: colors.surfaceElevated }]}>
            <Text style={[styles.aliveCountText, type.caption, { color: colors.primary }]}>
              {livingPlayers.length} {t("alivePlayers")}
            </Text>
          </View>
        </View>

        <View style={[styles.targetReqPill, { borderColor: colors.primary }]}>
          <Text style={[styles.targetReqText, type.caption, { color: colors.primary }]}>
            {actionType === ACTION_TYPES.CUPID_LINK ? "2 TARGETS" : "1 TARGET"}
          </Text>
        </View>
      </View>

      {/* 2-Column Sanctuary Inhabitants Matrix Grid */}
      <View style={styles.inhabitantsGrid}>
        {livingPlayers.map((player, idx) => {
          const isSelected =
            actionType === ACTION_TYPES.CUPID_LINK
              ? cupidSelection.includes(player.id)
              : actionType === ACTION_TYPES.WITCH_ACT
              ? witchPoisonId === player.id
              : selectedTargetId === player.id;

          const isDoctorBlocked =
            actionType === ACTION_TYPES.DOCTOR_PROTECT &&
            player.id === lastProtectedId;

          const isWolfAlly =
            isWerewolfRole &&
            player.roleId === "werewolf" &&
            actionType === ACTION_TYPES.WEREWOLF_KILL;

          const handleCardPress = () => {
            setErrorMsg(null);
            if (isDoctorBlocked) {
              setErrorMsg(t("doctorCannotRepeat"));
              return;
            }
            if (actionType === ACTION_TYPES.CUPID_LINK) {
              toggleCupidPlayer(player.id);
            } else if (actionType === ACTION_TYPES.WITCH_ACT) {
              setWitchPoisonId(witchPoisonId === player.id ? null : player.id);
            } else {
              setSelectedTargetId(isSelected ? null : player.id);
            }
          };

          return (
            <Pressable
              key={player.id}
              onPress={handleCardPress}
              style={[
                styles.inhabitantCard,
                {
                  backgroundColor: isSelected
                    ? isWerewolfRole
                      ? "rgba(158, 42, 43, 0.3)"
                      : "rgba(212, 175, 55, 0.22)"
                    : colors.surface,
                  borderColor: isSelected
                    ? isWerewolfRole
                      ? colors.danger
                      : colors.primary
                    : isDoctorBlocked
                    ? "rgba(255, 255, 255, 0.1)"
                    : colors.border,
                  opacity: isDoctorBlocked ? 0.45 : 1,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
                isSelected && (isWerewolfRole ? gothicElevation.crimsonGlow : gothicElevation.goldGlow),
              ]}
            >
              {/* Player Initial Avatar Circle */}
              <View
                style={[
                  styles.avatarCircle,
                  {
                    backgroundColor: isSelected
                      ? isWerewolfRole
                        ? colors.danger
                        : colors.primary
                      : colors.surfaceElevated,
                    borderColor: isSelected
                      ? isWerewolfRole
                        ? colors.danger
                        : colors.primary
                      : colors.borderStrong,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.avatarInitial,
                    {
                      color: isSelected ? gothicTokens.void : colors.textPrimary,
                    },
                  ]}
                >
                  {player.name ? player.name.charAt(0).toUpperCase() : "?"}
                </Text>
              </View>

              {/* Player Details */}
              <View style={[styles.playerCol, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.playerCardName,
                    type.body,
                    {
                      color: isSelected
                        ? isWerewolfRole
                          ? colors.danger
                          : colors.primary
                        : colors.textPrimary,
                    },
                  ]}
                >
                  {player.name}
                </Text>

                <Text style={[styles.seatText, type.caption, { color: colors.textSecondary }]}>
                  {t("seatNumber", { seat: idx + 1 < 10 ? `0${idx + 1}` : idx + 1 })}
                </Text>

                {/* Marked or Ally Status Pill */}
                {isSelected ? (
                  <View
                    style={[
                      styles.markedBadge,
                      {
                        backgroundColor: isWerewolfRole ? colors.danger : colors.primary,
                        flexDirection: isRTL ? "row-reverse" : "row",
                      },
                    ]}
                  >
                    <Text style={styles.markedGlyph}>🎯</Text>
                    <Text style={[styles.markedText, type.caption, { color: gothicTokens.void }]}>
                      {t("targetChosenLabel").toUpperCase()}
                    </Text>
                  </View>
                ) : isWolfAlly ? (
                  <Text style={[styles.allyTag, type.caption, { color: colors.primary }]}>
                    🐺 ALLY
                  </Text>
                ) : isDoctorBlocked ? (
                  <Text style={[styles.blockedTag, type.caption, { color: colors.danger }]}>
                    🚫 BLOCKED
                  </Text>
                ) : (
                  <Text style={[styles.mortalTag, type.caption, { color: colors.textSecondary }]}>
                    MORTAL
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Bottom Sticky Confirmation Dock */}
      <View
        style={[
          styles.actionDock,
          {
            backgroundColor: "rgba(9, 12, 16, 0.95)",
            borderTopColor: colors.border,
          },
        ]}
      >
        {/* Selected Target Summary Line */}
        {selectedPlayer && actionType !== ACTION_TYPES.WITCH_ACT ? (
          <View
            style={[
              styles.targetSummaryRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Text style={styles.summaryCrosshair}>🎯</Text>
            <Text style={[styles.targetSummaryText, type.caption, { color: colors.primary }]}>
              {`${t("targetChosenLabel").toUpperCase()}: ${selectedPlayer.name}`}
            </Text>
          </View>
        ) : null}

        {/* Action Submit Button */}
        {actionType === ACTION_TYPES.SEER_INVESTIGATE ? (
          <GameButton
            label={`🔮  ${t("investigatePlayer").toUpperCase()}`}
            onPress={handleSeerInvestigate}
            disabled={!selectedTargetId}
            variant="gold"
            size="large"
            hasOrnaments
            style={styles.actionBtn}
          />
        ) : (
          <GameButton
            label={ctaLabel.toUpperCase()}
            onPress={handleConfirm}
            variant={isWerewolfRole ? "crimson" : "gold"}
            size="large"
            hasOrnaments
            style={styles.actionBtn}
          />
        )}

        {/* Pass Action Button (for optional turns) */}
        {(actionType === ACTION_TYPES.WITCH_ACT ||
          actionType === ACTION_TYPES.DOCTOR_PROTECT) && (
          <GameButton
            label={t("skipTurn").toUpperCase()}
            variant="iron"
            size="regular"
            onPress={handlePass}
            style={styles.skipBtn}
          />
        )}
      </View>

      {/* Seer Private Result Modal */}
      <Modal
        visible={!!seerPrivateResult}
        transparent
        animationType="fade"
        onRequestClose={handleSeerFinish}
      >
        <View style={styles.modalOverlay}>
          <GothicCard variant="gold" elevated style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Text style={{ fontSize: 44, textAlign: "center" }}>🔮</Text>
            </View>
            <Text
              style={[
                styles.modalTitle,
                type.card,
                { color: colors.primary, textAlign: "center" },
              ]}
            >
              ◈ {t("privateResult").toUpperCase()} ◈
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
            <GameButton
              label={t("closePrivateResult")}
              onPress={handleSeerFinish}
              variant="gold"
              size="large"
              hasOrnaments
              style={{ marginTop: spacing.md }}
            />
          </GothicCard>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xxl + 40,
  },
  turnHeaderBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "space-between",
  },
  turnHeaderLeft: {
    alignItems: "center",
    gap: 6,
  },
  turnMoonGlyph: {
    fontSize: 14,
  },
  turnKicker: {
    fontWeight: "900",
    letterSpacing: 1.2,
    fontSize: 11,
  },
  roleIndexBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: "rgba(14, 20, 29, 0.7)",
  },
  roleIndexText: {
    fontSize: 11,
    fontWeight: "800",
  },
  ritualCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  ritualHeaderRow: {
    alignItems: "center",
    gap: spacing.md,
  },
  ritualTitleCol: {
    flex: 1,
  },
  ritualMainTitle: {
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1,
  },
  ritualSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  incantationBox: {
    borderRadius: radii.sm,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  incantationText: {
    fontStyle: "italic",
    lineHeight: 20,
    fontSize: 13,
  },
  stealthNotice: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  stealthIcon: {
    fontSize: 12,
  },
  stealthText: {
    fontSize: 11,
    flex: 1,
  },
  errorBanner: {
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    backgroundColor: "rgba(158, 42, 43, 0.15)",
  },
  errorText: {
    fontWeight: "700",
    textAlign: "center",
  },
  witchPotionContainer: {
    gap: spacing.sm,
  },
  witchPotionCard: {
    borderRadius: radii.sm,
    borderWidth: 1,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  potionCardRow: {
    alignItems: "center",
    gap: spacing.sm,
  },
  potionIcon: {
    fontSize: 24,
  },
  potionInfo: {
    flex: 1,
  },
  potionTitle: {
    fontWeight: "800",
    letterSpacing: 0.8,
    fontSize: 13,
  },
  victimNotice: {
    fontWeight: "700",
    marginTop: 2,
  },
  noVictimNotice: {
    marginTop: 2,
  },
  witchToggleBtn: {
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingVertical: 6,
    alignItems: "center",
    marginTop: 4,
  },
  witchToggleText: {
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  inhabitantsHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  inhabitantsLeft: {
    alignItems: "center",
    gap: 6,
  },
  inhabitantsIcon: {
    fontSize: 16,
  },
  inhabitantsTitle: {
    fontWeight: "800",
    letterSpacing: 0.8,
    fontSize: 14,
  },
  aliveCountPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  aliveCountText: {
    fontSize: 10,
    fontWeight: "700",
  },
  targetReqPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  targetReqText: {
    fontWeight: "900",
    letterSpacing: 1,
    fontSize: 10,
  },
  inhabitantsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
  },
  inhabitantCard: {
    width: "48.5%",
    borderRadius: radii.sm,
    borderWidth: 1,
    padding: spacing.sm,
    alignItems: "center",
    gap: spacing.xs,
    minHeight: 64,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontWeight: "900",
    fontSize: 13,
  },
  playerCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  playerCardName: {
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 16,
  },
  seatText: {
    fontSize: 10,
    marginTop: 1,
  },
  markedBadge: {
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: radii.pill,
    marginTop: 2,
  },
  markedGlyph: {
    fontSize: 9,
  },
  markedText: {
    fontWeight: "900",
    fontSize: 9,
    letterSpacing: 0.8,
  },
  allyTag: {
    fontWeight: "800",
    fontSize: 9,
    letterSpacing: 0.8,
    marginTop: 2,
  },
  blockedTag: {
    fontWeight: "800",
    fontSize: 9,
    letterSpacing: 0.8,
    marginTop: 2,
  },
  mortalTag: {
    fontSize: 9,
    marginTop: 2,
  },
  actionDock: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  targetSummaryRow: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 4,
  },
  summaryCrosshair: {
    fontSize: 14,
  },
  targetSummaryText: {
    fontWeight: "900",
    letterSpacing: 1,
  },
  actionBtn: {
    width: "100%",
  },
  skipBtn: {
    width: "100%",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalIconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  modalBody: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 24,
  },
});

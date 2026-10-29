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
  getTypography,
  gothicBorders,
} from "../../theme";
import { useI18n } from "../../i18n";
import { ACTION_TYPES, TEAMS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";
import { getInvestigativeTeam } from "../../game/engine/roleRegistry";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import RoleCard from "../../components/RoleCard";
import GothicIcon from "../../components/GothicIcon";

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
  const isWerewolfRole =
    role?.category === "werewolf" ||
    role?.category === "werewolves" ||
    role?.faction === "werewolves" ||
    roleId === "werewolf";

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
  else if (roleId === "priest") promptText = t("priestWakePrompt");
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
      case ACTION_TYPES.PRIEST_HOLY_WATER: {
        if (!selectedTargetId) {
          setErrorMsg(t("priestTarget"));
          return;
        }
        const res = onSubmitAction({
          actionType: ACTION_TYPES.PRIEST_HOLY_WATER,
          targetId: selectedTargetId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }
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
      <GothicCard
        variant={isWerewolfRole ? "crimson" : "gold"}
        elevated
        style={styles.roleBanner}
      >
        <View style={[styles.roleBannerRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <RoleCard role={role} size="roster" selected showName={true} showFaction={false} />
          <View style={styles.roleTextContainer}>
            <Text
              style={[
                styles.roleName,
                type.card,
                {
                  color: isWerewolfRole ? colors.danger : colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {role ? localize(role.names).toUpperCase() : roleId.toUpperCase()}
            </Text>
            <Text
              style={[
                styles.stepIndicator,
                type.caption,
                { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              ◈ {t("playerOf", {
                current: gameState.currentNightActionIndex + 1,
                total: gameState.currentNightActions.length,
              }).replace(/Player/, "Role").toUpperCase()} ◈
            </Text>
            {currentActionDef.phase && (
              <Text
                style={[
                  styles.phaseIndicator,
                  type.caption,
                  { color: colors.primary, textAlign: isRTL ? "right" : "left" },
                ]}
              >
                {currentActionDef.phase === 1
                  ? t("phaseOneFirstNight")
                  : t("phaseTwoEveryNight")}
              </Text>
            )}
          </View>
        </View>
      </GothicCard>

      {/* Narrator Prompt */}
      <View
        style={[
          styles.promptCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <GothicIcon name="scroll" size={20} color={colors.primary} medallion variant="gold" />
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
        <View style={styles.errorBanner}>
          <View style={styles.errorRow}>
            <GothicIcon name="warning" size={16} color={colors.danger} />
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {errorMsg}
            </Text>
          </View>
        </View>
      )}

      {/* WEREWOLF TEAM VIEW */}
      {actionType === ACTION_TYPES.WEREWOLF_KILL && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="blood" size={16} color={colors.danger} />
            <Text style={[styles.sectionTitle, { color: colors.danger }]}>
              {t("livingWerewolves").toUpperCase()}
            </Text>
          </View>
          <View style={[styles.badgeRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            {livingPlayers
              .filter((p) => p.roleId === "werewolf")
              .map((p) => (
                <View
                  key={p.id}
                  style={[
                    styles.playerBadge,
                    {
                      backgroundColor: colors.selectedCrimsonSurface || colors.surfaceElevated,
                      borderColor: colors.danger,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <GothicIcon name="wolf" size={14} color="#FDE68A" />
                  <Text style={{ color: "#FDE68A", fontWeight: "800", fontSize: 13 }}>
                    {p.name}
                  </Text>
                </View>
              ))}
          </View>

          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row", marginTop: spacing.md }]}>
            <GothicIcon name="swords" size={16} color={colors.textPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {t("chooseVictim").toUpperCase()}
            </Text>
          </View>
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
                        ? colors.selectedCrimsonSurface || colors.surfaceElevated
                        : colors.surface,
                      borderColor: isSelected ? colors.danger : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <GothicIcon
                    name="user"
                    size={16}
                    color={isSelected ? colors.danger : colors.textSecondary}
                  />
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
                    <View style={styles.selectedIndicatorRow}>
                      <GothicIcon name="bow" size={14} color={colors.danger} />
                      <Text style={{ color: colors.danger, fontWeight: "900", letterSpacing: 1, fontSize: 12 }}>
                        {t("targetChosen").toUpperCase()}
                      </Text>
                    </View>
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
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="eye" size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {t("investigatePlayer").toUpperCase()}
            </Text>
          </View>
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
                        ? colors.selectedSurface || colors.surfaceElevated
                        : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <GothicIcon
                    name="user"
                    size={16}
                    color={isSelected ? colors.primary : colors.textSecondary}
                  />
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
                    <View style={styles.selectedIndicatorRow}>
                      <GothicIcon name="eye" size={14} color={colors.primary} />
                      <Text style={{ color: colors.primary, fontWeight: "900", letterSpacing: 1, fontSize: 12 }}>
                        {t("targetChosen").toUpperCase()}
                      </Text>
                    </View>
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
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="shield" size={16} color={colors.success} />
            <Text style={[styles.sectionTitle, { color: colors.success }]}>
              {t("protectPlayer").toUpperCase()}
            </Text>
          </View>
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
                        ? "rgba(46, 125, 50, 0.25)"
                        : isConsecutiveRestricted
                        ? colors.surfaceVariant
                        : colors.surface,
                      borderColor: isSelected ? colors.success : colors.border,
                      opacity: isConsecutiveRestricted ? 0.45 : 1,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <GothicIcon
                    name="shield"
                    size={16}
                    color={isSelected ? colors.success : colors.textSecondary}
                  />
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
                    <Text style={{ color: colors.success, fontWeight: "800", fontSize: 12 }}>
                      ✓ PROTECTED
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
                  ? colors.selectedCrimsonSurface || colors.surfaceElevated
                  : colors.surfaceVariant,
                borderColor: wolfVictim ? colors.danger : colors.border,
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <GothicIcon
              name="blood"
              size={22}
              color={wolfVictim ? colors.danger : colors.textSecondary}
              medallion
              variant={wolfVictim ? "crimson" : "stone"}
            />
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
          <GothicCard
            variant="gold"
            elevated={false}
            style={styles.potionCard}
          >
            <View style={[styles.potionRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <GothicIcon name="potion" size={24} color={colors.success} medallion variant="emerald" />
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
                        borderWidth: 1,
                        borderColor: witchHeal ? colors.success : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: witchHeal ? colors.onPrimary : colors.textPrimary,
                        fontWeight: "800",
                        letterSpacing: 0.8,
                      }}
                    >
                      {witchHeal ? "✓ HEALING ACTIVE" : "TAP TO SAVE VICTIM"}
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={[type.caption, { color: colors.textTertiary, marginTop: 4 }]}>
                    {witchHealingLeft <= 0
                      ? "Potion exhausted."
                      : "No victim to heal."}
                  </Text>
                )}
              </View>
            </View>
          </GothicCard>

          {/* Poison Potion Control */}
          <GothicCard
            variant="crimson"
            elevated={false}
            style={styles.potionCard}
          >
            <View style={[styles.potionRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <GothicIcon name="skull" size={24} color={colors.danger} medallion variant="crimson" />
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
                                ? colors.selectedCrimsonSurface || colors.surfaceElevated
                                : colors.surfaceVariant,
                              borderColor: isPoisoned
                                ? colors.danger
                                : "transparent",
                              flexDirection: isRTL ? "row-reverse" : "row",
                            },
                          ]}
                        >
                          <Text style={{ color: colors.textPrimary, flex: 1, fontWeight: "600" }}>
                            {player.name}
                          </Text>
                          {isPoisoned && (
                            <View style={styles.selectedIndicatorRow}>
                              <GothicIcon name="skull" size={14} color={colors.danger} />
                              <Text style={{ color: colors.danger, fontWeight: "800", fontSize: 12 }}>
                                POISON TARGET
                              </Text>
                            </View>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={[type.caption, { color: colors.textTertiary, marginTop: 4 }]}>
                    Potion exhausted.
                  </Text>
                )}
              </View>
            </View>
          </GothicCard>
        </View>
      )}

      {/* CUPID VIEW */}
      {actionType === ACTION_TYPES.CUPID_LINK && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="heart" size={16} color={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.accent }]}>
              CHOOSE 2 LOVERS ({cupidSelection.length}/2)
            </Text>
          </View>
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
                        ? colors.selectedSurface || colors.surfaceElevated
                        : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <GothicIcon
                    name="heart"
                    size={16}
                    color={isSelected ? colors.primary : colors.textSecondary}
                  />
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
                    <View style={styles.selectedIndicatorRow}>
                      <GothicIcon name="heart" size={14} color={colors.primary} />
                      <Text style={{ color: colors.primary, fontWeight: "800", fontSize: 12 }}>
                        LOVER
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      
      {/* PRIEST HOLY WATER VIEW */}
      {actionType === ACTION_TYPES.PRIEST_HOLY_WATER && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="sparkles" size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {t("priestAction").toUpperCase()}
            </Text>
          </View>
          <Text
            style={[
              type.caption,
              { color: colors.textSecondary, marginBottom: spacing.xs, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("priestTarget")}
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
                        ? colors.selectedSurface || colors.surfaceElevated
                        : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <GothicIcon
                    name="sparkles"
                    size={16}
                    color={isSelected ? colors.primary : colors.textSecondary}
                  />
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
                    <View style={styles.selectedIndicatorRow}>
                      <GothicIcon name="sparkles" size={14} color={colors.primary} />
                      <Text style={{ color: colors.primary, fontWeight: "800", fontSize: 12 }}>
                        TARGET
                      </Text>
                    </View>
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
          <GameButton
            label={t("investigatePlayer")}
            icon="eye"
            onPress={handleSeerInvestigate}
            variant="gold"
            size="large"
            hasOrnaments
          />
        ) : (
          <GameButton
            label={t("confirmAction")}
            onPress={handleConfirm}
            variant={isWerewolfRole ? "crimson" : "gold"}
            size="large"
            hasOrnaments
          />
        )}
        {(actionType === ACTION_TYPES.WITCH_ACT ||
          actionType === ACTION_TYPES.DOCTOR_PROTECT || actionType === ACTION_TYPES.PRIEST_HOLY_WATER) && (
          <GameButton
            label={t("passAction")}
            variant="iron"
            size="regular"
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
          <GothicCard variant="gold" elevated style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <RoleCard role="seer" size="compact" selected showName={false} />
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
  phaseIndicator: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 2,
  },
  scrollView: { flex: 1 },
  scrollContent: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },
  roleBanner: {
    padding: spacing.md,
  },
  roleBannerRow: {
    alignItems: "center",
    gap: spacing.md,
  },
  roleTextContainer: { flex: 1 },
  roleName: { fontSize: 20, fontWeight: "900", letterSpacing: 1 },
  stepIndicator: { fontWeight: "700", marginTop: 2, letterSpacing: 1 },
  promptCard: {
    alignItems: "center",
    gap: spacing.md,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
  },
  promptText: { flex: 1, lineHeight: 22, fontWeight: "600" },
  errorBanner: {
    padding: spacing.sm,
    backgroundColor: "#281519",
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    borderColor: "#E63946",
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  section: { gap: spacing.sm },
  sectionHeaderRow: {
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  sectionTitle: { fontSize: 15, fontWeight: "900", letterSpacing: 1.2 },
  badgeRow: { flexWrap: "wrap", gap: spacing.xs },
  playerBadge: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  playerList: { gap: spacing.xs },
  playerCard: {
    minHeight: 52,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
  },
  playerName: { flex: 1, fontWeight: "700" },
  selectedIndicatorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  infoBox: {
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
  },
  infoBoxText: { flex: 1, fontWeight: "700" },
  potionCard: {
    padding: spacing.md,
  },
  potionRow: {
    alignItems: "flex-start",
    gap: spacing.md,
  },
  potionTitle: { fontSize: 16, fontWeight: "800" },
  toggleBtn: {
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: gothicBorders.radii.subtle,
    alignItems: "center",
  },
  smallPlayerRow: {
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  footerButtons: { gap: spacing.sm, marginTop: spacing.md },
  errorText: { fontWeight: "700", textAlign: "center" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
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
  modalTitle: { fontSize: 20, fontWeight: "900", letterSpacing: 1.2 },
  modalBody: { fontSize: 17, fontWeight: "700", lineHeight: 26 },
});

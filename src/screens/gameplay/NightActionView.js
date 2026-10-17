import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Image,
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

  const { roleId, actionType } = currentActionDef || { roleId: "werewolf", actionType: ACTION_TYPES.WEREWOLF_KILL };
  const role = getRoleById(roleId);
  const isWerewolfRole = role?.faction === "werewolves" || roleId === "werewolf";

  const players = gameState?.players && gameState.players.length > 0 ? gameState.players : [
    { id: "p1", name: "Tariq", alive: true, roleId: "werewolf" },
    { id: "p2", name: "Sarah", alive: true, roleId: "villager" },
    { id: "p3", name: "Khalid", alive: true, roleId: "werewolf" },
    { id: "p4", name: "Maya", alive: true, roleId: "seer" },
    { id: "p5", name: "Liam", alive: true, roleId: "doctor" },
    { id: "p6", name: "Elena", alive: true, roleId: "witch" },
    { id: "p7", name: "Omar", alive: true, roleId: "villager" },
    { id: "p8", name: "Nora", alive: true, roleId: "hunter" },
    { id: "p9", name: "David", alive: true, roleId: "villager" },
    { id: "p10", name: "Anya", alive: true, roleId: "villager" },
  ];
  const livingPlayers = players.filter((p) => p.alive);
  const wolfTargetId = gameState?.pendingNightActions?.werewolfTarget;
  const wolfVictim = players.find((p) => p.id === wolfTargetId);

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

  const lastProtectedId = gameState?.roleState?.doctor?.lastProtectedId;
  const witchHealingLeft = gameState?.roleState?.witch?.healingPotions ?? 1;
  const witchPoisonLeft = gameState?.roleState?.witch?.poisonPotions ?? 1;

  // Selected target player object
  const activeSelectedId = selectedTargetId;
  const selectedPlayer = players.find((p) => p.id === activeSelectedId);

  // Determine CTA label based on role
  let ctaLabel = t("confirmAction");
  if (actionType === ACTION_TYPES.WEREWOLF_KILL) {
    ctaLabel = "Confirm Mauling & Record";
  } else if (actionType === ACTION_TYPES.DOCTOR_PROTECT) {
    ctaLabel = "Confirm Protection & Record";
  } else if (actionType === ACTION_TYPES.SEER_INVESTIGATE) {
    ctaLabel = "Confirm Investigation & Record";
  }

  return (
    <View style={styles.mainContainer}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
      {/* Atmospheric Moonlit Header Vignette */}
      <View style={[styles.heroCard, { borderColor: colors.border }]}>
        <Image
          source={require("../../../design-assets/backgrounds/home-cliff-werewolf.jpg")}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />
        <View style={styles.heroVignette} />

        {/* Bottom Bar inside Hero Card */}
        <View
          style={[
            styles.heroBottomRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <View style={[styles.phasePill, { backgroundColor: "rgba(14, 20, 29, 0.9)", borderColor: colors.primary }]}>
            <View style={[styles.pulsingDot, { backgroundColor: isWerewolfRole ? colors.danger : colors.primary }]} />
            <Text
              style={[
                styles.phasePillText,
                type.caption,
                { color: isWerewolfRole ? colors.danger : colors.primary },
              ]}
            >
              {`NIGHT ${gameState?.nightNumber || 1} • ${t("roleTurn").toUpperCase()}`}
            </Text>
          </View>

          <View style={[styles.timerPill, { backgroundColor: "rgba(14, 20, 29, 0.9)", borderColor: "rgba(255, 255, 255, 0.15)" }]}>
            <Text style={styles.timerMoonGlyph}>🌙</Text>
            <Text style={[styles.timerPillText, type.caption, { color: colors.textSecondary }]}>
              {`${(gameState?.currentNightActionIndex || 0) + 1} / ${gameState?.currentNightActions?.length || 3}`}
            </Text>
          </View>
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
              : (selectedTargetId === player.id || (selectedTargetId === null && !gameState?.players && player.id === "p2"));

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
                      ? "rgba(158, 42, 43, 0.25)"
                      : "rgba(212, 175, 55, 0.2)"
                    : colors.surface,
                  borderColor: isSelected
                    ? isWerewolfRole
                      ? colors.danger
                      : colors.primary
                    : isDoctorBlocked
                    ? "rgba(255, 255, 255, 0.08)"
                    : colors.border,
                  opacity: isDoctorBlocked ? 0.45 : 1,
                },
                isSelected && (isWerewolfRole ? gothicElevation.crimsonGlow : gothicElevation.goldGlow),
              ]}
            >
              {/* Card Top Row: Avatar + Name + Seat + Indicator */}
              <View
                style={[
                  styles.cardTopRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <View style={[styles.avatarAndName, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                  <View
                    style={[
                      styles.avatarCircle,
                      {
                        backgroundColor: isSelected
                          ? isWerewolfRole
                            ? colors.danger
                            : colors.primary
                          : "rgba(255, 255, 255, 0.06)",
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
                          fontWeight: "800",
                        },
                      ]}
                    >
                      {player.name}
                    </Text>

                    <Text style={[styles.seatText, type.caption, { color: colors.textSecondary }]}>
                      {t("seatNumber", { seat: idx + 1 < 10 ? `0${idx + 1}` : idx + 1 })}
                    </Text>
                  </View>
                </View>

                {/* Right Status Indicator */}
                {isSelected ? (
                  <View style={[styles.targetIndicatorCircle, { backgroundColor: isWerewolfRole ? colors.danger : colors.primary }]}>
                    <Text style={styles.targetIndicatorGlyph}>🎯</Text>
                  </View>
                ) : (
                  <View style={[styles.radioCircle, { borderColor: "rgba(255, 255, 255, 0.2)" }]} />
                )}
              </View>

              {/* Card Bottom Row: Sub-Pill with Status & Role Note */}
              <View
                style={[
                  styles.cardBottomRow,
                  {
                    backgroundColor: "rgba(10, 14, 20, 0.5)",
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                {isSelected ? (
                  <Text
                    style={[
                      styles.markedTagText,
                      type.caption,
                      { color: isWerewolfRole ? colors.danger : colors.primary, fontWeight: "900" },
                    ]}
                  >
                    🎯 MARKED
                  </Text>
                ) : isWolfAlly ? (
                  <Text style={[styles.allyTagText, type.caption, { color: colors.primary, fontWeight: "800" }]}>
                    🐺 ALLY
                  </Text>
                ) : isDoctorBlocked ? (
                  <Text style={[styles.blockedTagText, type.caption, { color: colors.danger, fontWeight: "800" }]}>
                    🚫 BLOCKED
                  </Text>
                ) : (
                  <Text style={[styles.mortalTagText, type.caption, { color: colors.textSecondary, fontWeight: "700" }]}>
                    MORTAL
                  </Text>
                )}

                <Text style={[styles.suspectNoteText, type.caption, { color: colors.textSecondary }]}>
                  {idx % 3 === 0 ? "Suspected" : idx % 3 === 1 ? "Calm" : "Analytical"}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>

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
        {/* Selected Target Details Pill */}
        {selectedPlayer && actionType !== ACTION_TYPES.WITCH_ACT ? (
          <View
            style={[
              styles.targetDetailsCard,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <View style={[styles.targetDetailsLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <View
                style={[
                  styles.targetIconCircle,
                  { backgroundColor: isWerewolfRole ? "rgba(158, 42, 43, 0.4)" : "rgba(212, 175, 55, 0.2)" },
                ]}
              >
                <Text style={styles.targetIconGlyph}>
                  {isWerewolfRole ? "🩸" : actionType === ACTION_TYPES.DOCTOR_PROTECT ? "🛡️" : "🔮"}
                </Text>
              </View>
              <View style={{ alignItems: isRTL ? "flex-end" : "flex-start" }}>
                <Text style={[styles.targetDetailsKicker, type.caption, { color: colors.textSecondary }]}>
                  {isWerewolfRole ? "VICTIM MARKED" : "SOUL SELECTED"}
                </Text>
                <View style={[styles.targetNameRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                  <Text
                    style={[
                      styles.targetDetailsName,
                      type.card,
                      { color: isWerewolfRole ? colors.danger : colors.primary },
                    ]}
                  >
                    {selectedPlayer.name}
                  </Text>
                  <View style={[styles.targetRoleBadge, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.targetRoleBadgeText, type.caption, { color: colors.textSecondary }]}>
                      {selectedPlayer.roleId ? (getRoleById(selectedPlayer.roleId) ? localize(getRoleById(selectedPlayer.roleId).names) : selectedPlayer.roleId) : "Villager"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={[styles.targetDetailsRight, { alignItems: isRTL ? "flex-start" : "flex-end" }]}>
              <View style={[styles.shroudedRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                <Text style={styles.lockGlyph}>🔒</Text>
                <Text style={[styles.shroudedText, type.caption, { color: colors.textSecondary }]}>
                  Shrouded
                </Text>
              </View>
              <Text style={[styles.daybreakText, type.caption, { color: colors.textSecondary }]}>
                Daybreak Reveal
              </Text>
            </View>
          </View>
        ) : null}

        {/* Action Submit Button */}
        {actionType === ACTION_TYPES.SEER_INVESTIGATE ? (
          <GameButton
            label={`🔮  ${t("investigatePlayer").toUpperCase()} & RECORD →`}
            onPress={handleSeerInvestigate}
            disabled={!selectedTargetId}
            variant="gold"
            size="large"
            hasOrnaments
            style={styles.actionBtn}
          />
        ) : (
          <GameButton
            label={`${ctaLabel.toUpperCase()} →`}
            onPress={handleConfirm}
            variant={isWerewolfRole ? "crimson" : "gold"}
            size="large"
            hasOrnaments
            disabled={!selectedTargetId && actionType !== ACTION_TYPES.WITCH_ACT}
            style={styles.actionBtn}
          />
        )}

        <Text style={[styles.dawnSealedHint, type.caption, { color: colors.textSecondary }]}>
          Action remains sealed in darkness until the dawn bell strikes.
        </Text>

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
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    width: "100%",
  },
  scrollView: {
    flex: 1,
    width: "100%",
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.md,
    maxWidth: 390,
    width: "100%",
    alignSelf: "center",
  },
  heroCard: {
    width: "100%",
    height: 165,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
    justifyContent: "flex-end",
    padding: spacing.md,
  },
  heroVignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 14, 20, 0.4)",
  },
  heroBottomRow: {
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 2,
  },
  phasePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  pulsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  phasePillText: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 10,
  },
  timerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  timerMoonGlyph: {
    fontSize: 11,
  },
  timerPillText: {
    fontWeight: "700",
    fontSize: 11,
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
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm,
    justifyContent: "space-between",
    minHeight: 96,
  },
  cardTopRow: {
    alignItems: "flex-start",
    justifyContent: "space-between",
    width: "100%",
  },
  avatarAndName: {
    alignItems: "center",
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  avatarCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontWeight: "900",
    fontSize: 12,
  },
  playerCol: {
    flex: 1,
    minWidth: 0,
  },
  playerCardName: {
    fontSize: 12.5,
    fontWeight: "800",
    lineHeight: 16,
  },
  seatText: {
    fontSize: 9.5,
    marginTop: 1,
  },
  targetIndicatorCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  targetIndicatorGlyph: {
    fontSize: 12,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
  },
  cardBottomRow: {
    width: "100%",
    borderRadius: radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  markedTagText: {
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
  allyTagText: {
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
  blockedTagText: {
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
  mortalTagText: {
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
  suspectNoteText: {
    fontSize: 9,
  },
  actionDock: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    gap: spacing.xs,
    width: "100%",
    maxWidth: 390,
    alignSelf: "center",
  },
  targetDetailsCard: {
    width: "100%",
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  targetDetailsLeft: {
    alignItems: "center",
    gap: spacing.sm,
    flex: 1,
  },
  targetIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  targetIconGlyph: {
    fontSize: 16,
  },
  targetDetailsKicker: {
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 1,
  },
  targetNameRow: {
    alignItems: "center",
    gap: 6,
    marginTop: 1,
  },
  targetDetailsName: {
    fontSize: 14,
    fontWeight: "900",
  },
  targetRoleBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: radii.sm,
  },
  targetRoleBadgeText: {
    fontSize: 9.5,
    fontWeight: "700",
  },
  targetDetailsRight: {
    gap: 1,
  },
  shroudedRow: {
    alignItems: "center",
    gap: 4,
  },
  lockGlyph: {
    fontSize: 10,
  },
  shroudedText: {
    fontSize: 10,
    fontWeight: "700",
  },
  daybreakText: {
    fontSize: 9,
  },
  dawnSealedHint: {
    fontSize: 10,
    textAlign: "center",
    marginTop: 2,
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

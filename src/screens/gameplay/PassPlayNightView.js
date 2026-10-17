import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
} from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  elevation,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { HANDOFF_STAGES, TEAMS } from "../../game/engine/constants";
import {
  getPlayerTeam,
  getFoxVisibleTeam,
  getSeerVisibleTeam,
  getMysticVisibleRole,
} from "../../game/engine/roleRegistry";
import { getRoleById } from "../../data/roles";
import { getScopedPlayerView } from "../../game/engine/PlayerViewFilter";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import RoleIcon from "../../components/RoleIcon";

export default function PassPlayNightView({
  gameState,
  onSetStage,
  onSubmitNightAction,
  onInvestigate,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { passPlay, players } = gameState;
  const currentHandoffPlayerId = passPlay?.handoffQueue?.[passPlay?.handoffIndex];
  const currentPlayer = players.find((p) => p.id === currentHandoffPlayerId);
  const stage = passPlay?.handoffStage || HANDOFF_STAGES.HANDOFF;

  // Local private interaction states (cleared per player)
  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [witchHeal, setWitchHeal] = useState(false);
  const [witchPoisonTargetId, setWitchPoisonTargetId] = useState(null);
  const [cupidSelection, setCupidSelection] = useState([]);
  const [investigationCard, setInvestigationCard] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [wolfMessage, setWolfMessage] = useState("");
  const [wolfStep, setWolfStep] = useState("select");

  // Role-specific local interaction states
  const [fatherWolfAction, setFatherWolfAction] = useState("kill"); // "kill" | "infect"
  const [infectTargetId, setInfectTargetId] = useState(null);
  const [blackWolfSilenceId, setBlackWolfSilenceId] = useState(null);
  const [mysticTargetId, setMysticTargetId] = useState(null);
  const [mysticResult, setMysticResult] = useState(null);
  const [wildChildFatherId, setWildChildFatherId] = useState(null);
  const [foxTargets, setFoxTargets] = useState([]);
  const [foxResult, setFoxResult] = useState(null);
  const [ravenTargetId, setRavenTargetId] = useState(null);

  // Screen 07 Stitch Hold-to-Reveal State
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = React.useRef(null);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    };
  }, []);

  const handleHoldStart = () => {
    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    let p = 0;
    holdTimerRef.current = setInterval(() => {
      p += 0.08;
      if (p >= 1) {
        clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        setHoldProgress(1);
        onSetStage(HANDOFF_STAGES.CONFIRM);
      } else {
        setHoldProgress(p);
      }
    }, 50);
  };

  const handleHoldCancel = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  // Reset local state whenever player changes
  useEffect(() => {
    setSelectedTargetId(null);
    setWitchHeal(false);
    setWitchPoisonTargetId(null);
    setCupidSelection([]);
    setInvestigationCard(null);
    setErrorMsg(null);
    setWolfMessage("");
    setWolfStep("select");
    setFatherWolfAction("kill");
    setInfectTargetId(null);
    setBlackWolfSilenceId(null);
    setMysticTargetId(null);
    setMysticResult(null);
    setWildChildFatherId(null);
    setFoxTargets([]);
    setFoxResult(null);
    setRavenTargetId(null);
    setHoldProgress(0);
  }, [currentHandoffPlayerId]);

  if (!currentPlayer) {
    return null;
  }

  // Scoped view ONLY accessible in ACTIVE stage
  const scopedView =
    stage === HANDOFF_STAGES.ACTIVE
      ? getScopedPlayerView(gameState, currentPlayer.id)
      : null;

  // Role metadata
  const roleDef = scopedView ? getRoleById(scopedView.roleId) : null;
  const roleDisplayName = roleDef ? localize(roleDef.names) : scopedView?.roleId || "";

  // Wolf identity based on centralized team definition
  const isWolf =
    getPlayerTeam(currentPlayer) === TEAMS.WEREWOLF ||
    scopedView?.team === TEAMS.WEREWOLF ||
    Boolean(scopedView?.hasWolfAction);

  // ---------------------------------------------------------------------------
  // Hand-off Screen (Neutral, Zero Leaks — Screen 07 Stitch Design)
  // ---------------------------------------------------------------------------
  const handoffIndex = passPlay?.handoffIndex || 0;
  const prevPlayerId = handoffIndex > 0 ? passPlay?.handoffQueue?.[handoffIndex - 1] : null;
  const prevPlayer = prevPlayerId ? players.find((p) => p.id === prevPlayerId) : null;
  const prevPlayerName = prevPlayer?.name || null;

  const playerSeat = players.findIndex((p) => p.id === currentPlayer.id) + 1;
  const currentNum = handoffIndex + 1;
  const totalNum = passPlay?.handoffQueue?.length || players.length;

  if (stage === HANDOFF_STAGES.HANDOFF) {
    return (
      <ScrollView
        contentContainerStyle={styles.centeredContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        {/* Top Header Bar: The Witching Hour / Locked Gate */}
        <View
          style={[
            styles.witchingHourBar,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <View style={[styles.witchingHourLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <Text style={styles.witchingHourMoon}>🌙</Text>
            <Text style={[styles.witchingHourTitle, type.caption, { color: colors.primary }]}>
              {t("witchingHour").toUpperCase()}
            </Text>
          </View>
          <View style={[styles.lockedGateBadge, { borderColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <Text style={styles.lockedGateIcon}>🔒</Text>
            <Text style={[styles.lockedGateText, type.caption, { color: colors.textSecondary }]}>
              {t("lockedGate").toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Handoff In Progress Pill */}
        <View style={[styles.handoffStatusPill, { borderColor: colors.primary, flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <Text style={styles.handoffSyncIcon}>⇄</Text>
          <Text style={[styles.handoffStatusText, type.caption, { color: colors.primary }]}>
            {t("handoffInProgress").toUpperCase()}
          </Text>
        </View>

        {/* Padlock Emblem & Phone Pass Card */}
        <GothicCard variant="dark" elevated style={styles.handoffCard}>
          <View style={[styles.padlockAuraRing, { borderColor: colors.primary }]}>
            <View style={styles.padlockCenter}>
              <Text style={styles.padlockGlyph}>🔒</Text>
            </View>
          </View>

          <Text style={[styles.handoffKicker, type.caption, { color: colors.primary }]}>
            ◈ {t("passPhoneToNextSoul").toUpperCase()} ◈
          </Text>

          <Text style={[styles.handoffName, type.display, { color: colors.textPrimary, textAlign: "center" }]}>
            {currentPlayer.name}
          </Text>

          <View style={[styles.playerSeatBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <Text style={[styles.playerSeatText, type.caption, { color: colors.textSecondary }]}>
              {`${t("players").replace(/s$/, "")} ${currentNum} of ${totalNum} • ${t("seatNumber", { seat: playerSeat < 10 ? `0${playerSeat}` : playerSeat })}`}
            </Text>
          </View>

          {/* Shield Screen Warning Box */}
          <View
            style={[
              styles.shieldWarningBox,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: "rgba(214, 40, 40, 0.35)",
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <Text style={styles.shieldWarningIcon}>👁‍🗨</Text>
            <View style={[styles.shieldWarningTexts, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
              <Text style={[styles.shieldWarningTitle, type.caption, { color: colors.danger }]}>
                {t("shieldScreenEyes").toUpperCase()}
              </Text>
              <Text style={[styles.shieldWarningDesc, type.body, { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" }]}>
                {t("shieldScreenDesc", { name: currentPlayer.name })}
              </Text>
            </View>
          </View>

          {/* Press and Hold Radial/Fill Progress Button */}
          <Pressable
            onPressIn={handleHoldStart}
            onPressOut={handleHoldCancel}
            style={[
              styles.holdToRevealBtn,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: holdProgress > 0 ? colors.primary : colors.borderStrong,
              },
              holdProgress > 0 && gothicElevation.goldGlow,
            ]}
          >
            <View
              style={[
                styles.holdFillOverlay,
                {
                  width: `${Math.min(100, Math.round(holdProgress * 100))}%`,
                  backgroundColor: "rgba(212, 175, 55, 0.35)",
                },
              ]}
            />
            <View style={styles.holdBtnContent}>
              <Text style={styles.holdGlyph}>👆</Text>
              <Text style={[styles.holdBtnTitle, type.card, { color: colors.primary }]}>
                {holdProgress > 0 ? `${Math.round(holdProgress * 100)}% UNLOCKING...` : t("holdToReveal").toUpperCase()}
              </Text>
              <Text style={[styles.holdBtnSubtitle, type.caption, { color: colors.textSecondary }]}>
                {t("pressAndHold15s")}
              </Text>
            </View>
          </Pressable>

          <Text style={[styles.sealedAntiTapText, type.caption, { color: colors.textSecondary }]}>
            🛡️ {t("sealedAgainstTaps")}
          </Text>

          {/* Previous Player Receipt */}
          {prevPlayerName && (
            <View
              style={[
                styles.prevPlayerReceipt,
                {
                  backgroundColor: "rgba(46, 125, 50, 0.12)",
                  borderColor: colors.success,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <Text style={styles.prevCheckIcon}>✓</Text>
              <View style={[styles.prevTexts, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
                <Text style={[styles.prevPlayerTitle, type.caption, { color: colors.success }]}>
                  {t("playerHasConcluded", { name: prevPlayerName })}
                </Text>
                <Text style={[styles.prevPlayerDesc, type.caption, { color: colors.textSecondary }]}>
                  {t("actionCommittedSealed")}
                </Text>
              </View>
            </View>
          )}

          {/* Direct Ready Button Fallback */}
          <GameButton
            label={`👉  ${t("imReady").toUpperCase()}`}
            onPress={() => onSetStage(HANDOFF_STAGES.CONFIRM)}
            variant="gold"
            size="large"
            hasOrnaments
            style={styles.actionBtn}
          />
        </GothicCard>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Privacy Confirmation Gate (Unlocked identity)
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.CONFIRM) {
    return (
      <ScrollView
        contentContainerStyle={styles.centeredContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <GothicCard variant="gold" elevated style={styles.handoffCard}>
          <View style={[styles.padlockAuraRing, { borderColor: colors.primary }]}>
            <View style={styles.padlockCenter}>
              <Text style={styles.padlockGlyph}>🤫</Text>
            </View>
          </View>

          <Text style={[styles.handoffKicker, type.caption, { color: colors.primary }]}>
            ◈ {t("confidentialIdentity").toUpperCase()} ◈
          </Text>

          <Text style={[styles.handoffName, type.display, { color: colors.textPrimary, textAlign: "center" }]}>
            {t("welcomePlayer", { name: currentPlayer.name })}
          </Text>

          <View
            style={[
              styles.shieldWarningBox,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <Text style={styles.shieldWarningIcon}>👁</Text>
            <Text style={[styles.shieldWarningDesc, type.body, { color: colors.textSecondary, textAlign: isRTL ? "right" : "left", flex: 1 }]}>
              {t("shroudParts")}
            </Text>
          </View>

          <GameButton
            label={`✨  ${t("viewNightAction").toUpperCase()}  →`}
            onPress={() => onSetStage(HANDOFF_STAGES.ACTIVE)}
            variant="gold"
            size="large"
            hasOrnaments
            style={styles.actionBtn}
          />
        </GothicCard>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Active Scoped Interaction Screen
  // ---------------------------------------------------------------------------
  const handleSelectTarget = (targetId) => {
    setErrorMsg(null);
    setSelectedTargetId(targetId);

    // If Seer, perform live investigation
    if (scopedView?.roleId === "seer") {
      const res = onInvestigate(currentPlayer.id, targetId);
      if (res.success && res.investigation) {
        setInvestigationCard(res.investigation);
      }
    }
  };

  const toggleCupidTarget = (targetId) => {
    setErrorMsg(null);
    if (cupidSelection.includes(targetId)) {
      setCupidSelection(cupidSelection.filter((id) => id !== targetId));
    } else {
      if (cupidSelection.length < 2) {
        setCupidSelection([...cupidSelection, targetId]);
      } else {
        setCupidSelection([cupidSelection[1], targetId]);
      }
    }
  };

  const handleFinishTurn = () => {
    if (scopedView?.roleId === "cupid" && scopedView.hasCupidAction) {
      if (cupidSelection.length !== 2) {
        setErrorMsg(t("cupidSelectTwoPrompt"));
        return;
      }
    }
    if (scopedView?.isFatherWolf && scopedView.canInfect && fatherWolfAction === "infect") {
      if (!infectTargetId) {
        setErrorMsg("Please select a player to infect.");
        return;
      }
    }
    if (scopedView?.roleId === "wildChild" && scopedView.hasWildChildAction) {
      if (!wildChildFatherId) {
        setErrorMsg("Please choose your role model (father).");
        return;
      }
    }
    if (scopedView?.roleId === "fox" && scopedView.hasFoxAction && foxTargets.length > 0) {
      if (foxTargets.length !== 3) {
        setErrorMsg("Fox must choose 3 consecutive players.");
        return;
      }
    }

    const payload = {};
    if (isWolf) {
      if (scopedView?.isFatherWolf) {
        payload.fatherWolfAction = fatherWolfAction;
        if (fatherWolfAction === "infect") {
          payload.infectTargetId = infectTargetId;
        } else {
          payload.targetId = selectedTargetId || scopedView.currentWolfTarget;
          payload.message = wolfMessage;
        }
      } else if (!scopedView?.fatherWolfInfected) {
        payload.targetId = selectedTargetId || scopedView.currentWolfTarget;
        payload.message = wolfMessage;
      }

      if (scopedView?.hasBlackWolfAction && blackWolfSilenceId) {
        payload.silenceTargetId = blackWolfSilenceId;
      }

      if (scopedView?.hasMysticWolfAction && mysticTargetId) {
        payload.mysticTargetId = mysticTargetId;
      }
    } else if (scopedView?.roleId === "doctor") {
      payload.targetId = selectedTargetId;
    } else if (scopedView?.roleId === "seer") {
      payload.targetId = selectedTargetId;
    } else if (scopedView?.roleId === "witch") {
      payload.heal = witchHeal;
      payload.poisonTargetId = witchPoisonTargetId;
    } else if (scopedView?.roleId === "cupid" && scopedView.hasCupidAction) {
      payload.targetA = cupidSelection[0];
      payload.targetB = cupidSelection[1];
    } else if (scopedView?.roleId === "wildChild" && scopedView.hasWildChildAction) {
      payload.fatherId = wildChildFatherId;
    } else if (scopedView?.roleId === "fox" && scopedView.hasFoxAction) {
      if (foxTargets.length === 3) {
        payload.foxTargets = foxTargets;
      }
    } else if (scopedView?.roleId === "raven" && scopedView.hasRavenAction) {
      payload.ravenTargetId = ravenTargetId;
    } else if (scopedView?.roleId === "threeFaced") {
      if (scopedView.threeFacedPersona === "doctor") {
        payload.targetId = selectedTargetId;
      } else if (scopedView.threeFacedPersona === "seer") {
        payload.targetId = selectedTargetId;
      } else if (scopedView.threeFacedPersona === "witch") {
        payload.heal = witchHeal;
        payload.poisonTargetId = witchPoisonTargetId;
      }
    }

    // Submit private action & wipe local state
    setSelectedTargetId(null);
    setWitchHeal(false);
    setWitchPoisonTargetId(null);
    setCupidSelection([]);
    setInvestigationCard(null);
    setWolfMessage("");
    setWolfStep("select");
    setFatherWolfAction("kill");
    setInfectTargetId(null);
    setBlackWolfSilenceId(null);
    setMysticTargetId(null);
    setMysticResult(null);
    setWildChildFatherId(null);
    setFoxTargets([]);
    setFoxResult(null);
    setRavenTargetId(null);
    onSubmitNightAction(currentPlayer.id, payload);
  };

  // Teammates text for Werewolf
  const wolfTeammatesText =
    scopedView?.wolfTeammates && scopedView.wolfTeammates.length > 0
      ? t("werewolfTeammates", {
          names: scopedView.wolfTeammates.map((w) => w.name).join(", "),
        })
      : t("loneWerewolf");

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      {/* Player & Role Header */}
      <View
        style={[
          styles.roleCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.headerRow}>
          <RoleIcon roleId={scopedView?.roleId} size={48} />
          <View style={styles.headerInfo}>
            <Text style={[styles.playerBadge, type.caption, { color: colors.textSecondary }]}>
              {currentPlayer.name}
            </Text>
            <Text style={[styles.roleName, type.h2, { color: colors.textPrimary }]}>
              {roleDisplayName}
            </Text>
            <Text
              style={[
                styles.teamBadge,
                type.caption,
                {
                  color:
                    scopedView?.team === TEAMS.WEREWOLF ? colors.error : colors.accent,
                },
              ]}
            >
              {scopedView?.team === TEAMS.WEREWOLF ? t("teamWerewolf") : t("teamVillage")}
            </Text>
          </View>
        </View>

        {/* Lover Notice (zero identity leaks) */}
        {scopedView?.isLover && (
          <View
            style={[
              styles.loverBanner,
              { backgroundColor: colors.surfaceHover, borderColor: colors.primary, marginTop: spacing.sm },
            ]}
          >
            <Text style={[styles.loverText, type.body, { color: colors.primary, textAlign: "center" }]}>
              💘 You are in love! If your lover dies, you will perish of heartbreak.
            </Text>
          </View>
        )}
      </View>

      {/* Role-Specific Private Sections */}
      {/* 1. Villager / Plain Role */}
      {scopedView?.roleId === "villager" && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.villagerSleepText, type.body, { color: colors.textSecondary }]}>
            {t("noNightActionVillager")}
          </Text>
        </View>
      )}

      {/* 2. Werewolf Pack */}
      {isWolf && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionSubtitle, type.body, { color: colors.textSecondary }]}>
            {wolfTeammatesText}
          </Text>

          {/* Father Wolf Infection Option */}
          {scopedView.isFatherWolf && scopedView.canInfect && (
            <View style={{ marginBottom: spacing.md }}>
              <Text style={[type.card, { color: colors.error, marginBottom: spacing.xs }]}>
                Father Wolf Choice:
              </Text>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <Pressable
                  onPress={() => setFatherWolfAction("kill")}
                  style={[
                    styles.potionToggle,
                    {
                      flex: 1,
                      backgroundColor: fatherWolfAction === "kill" ? colors.error : colors.surface,
                      borderColor: fatherWolfAction === "kill" ? colors.error : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.card,
                      { color: fatherWolfAction === "kill" ? "#ffffff" : colors.textPrimary, textAlign: "center" },
                    ]}
                  >
                    🐺 Normal Kill
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setFatherWolfAction("infect")}
                  style={[
                    styles.potionToggle,
                    {
                      flex: 1,
                      backgroundColor: fatherWolfAction === "infect" ? colors.accent : colors.surface,
                      borderColor: fatherWolfAction === "infect" ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.card,
                      { color: fatherWolfAction === "infect" ? "#ffffff" : colors.textPrimary, textAlign: "center" },
                    ]}
                  >
                    💉 Infect
                  </Text>
                </Pressable>
              </View>
              {fatherWolfAction === "infect" && (
                <View style={{ marginTop: spacing.sm }}>
                  <Text style={[type.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
                    Choose a player to turn into a Werewolf instead of killing tonight:
                  </Text>
                  <View style={styles.targetsList}>
                    {scopedView.livingTargets
                      .filter(
                        (t) =>
                          !scopedView.wolfTeammates?.some((w) => w.id === t.id) &&
                          t.id !== currentPlayer.id,
                      )
                      .map((target) => {
                        const isSelected = infectTargetId === target.id;
                        return (
                          <Pressable
                            key={target.id}
                            onPress={() => setInfectTargetId(target.id)}
                            style={[
                              styles.targetRow,
                              {
                                backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                                borderColor: isSelected ? colors.accent : colors.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.targetName,
                                type.body,
                                {
                                  color: isSelected ? colors.accent : colors.textPrimary,
                                  fontWeight: isSelected ? "700" : "500",
                                },
                              ]}
                            >
                              {target.name}
                            </Text>
                            {isSelected && <Text style={styles.checkIcon}>💉</Text>}
                          </Pressable>
                        );
                      })}
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Father Wolf Chosen Infection Notice */}
          {scopedView.fatherWolfInfected && (
            <View style={[styles.firstWolfNoticeBox, { marginBottom: spacing.md }]}>
              <Text style={[type.body, { color: colors.accent, fontWeight: "700" }]}>
                💉 Father Wolf chose to infect tonight!
              </Text>
              <Text style={[type.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                The werewolf pack will not hunt tonight. The infected target will join your pack!
              </Text>
            </View>
          )}

          {/* Normal Wolf Pack Kill Vote (Only if NOT infecting) */}
          {!scopedView.fatherWolfInfected && (fatherWolfAction === "kill" || !scopedView.isFatherWolf) && (
            wolfStep === "select" ? (
              <>
                {/* Previous Wolf Choices and Messages */}
                {scopedView.previousWolfVotes && scopedView.previousWolfVotes.length > 0 ? (
                  <View style={styles.packDiscussionBox}>
                    <Text style={[styles.packDiscussionTitle, type.card, { color: colors.error }]}>
                      {t("packDiscussionTitle")}
                    </Text>
                    {scopedView.previousWolfVotes.map((vote, idx) => (
                      <View
                        key={vote.wolfId + "_" + idx}
                        style={[
                          styles.wolfVoteCard,
                          { borderColor: colors.border, backgroundColor: colors.background },
                        ]}
                      >
                        <Text style={[type.body, { color: colors.textPrimary, fontWeight: "700" }]}>
                          🐺 {t("packVoteEntry", { wolf: vote.wolfName, target: vote.targetName })}
                        </Text>
                        <Text
                          style={[
                            type.caption,
                            {
                              color: vote.message ? colors.textPrimary : colors.textSecondary,
                              fontStyle: "italic",
                              marginTop: 4,
                            },
                          ]}
                        >
                          💬 {vote.message ? t("packMessageEntry", { message: vote.message }) : t("noPackMessage")}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.firstWolfNoticeBox}>
                    <Text style={[type.caption, { color: colors.textSecondary }]}>
                      {t("firstWolfNotice")}
                    </Text>
                  </View>
                )}

                <Text
                  style={[
                    styles.pickerTitle,
                    type.card,
                    { color: colors.textPrimary, marginTop: spacing.md },
                  ]}
                >
                  {t("chooseWolfTarget")}
                </Text>

                <View style={styles.targetsList}>
                  {scopedView.livingTargets
                    .filter(
                      (target) =>
                        !scopedView.wolfTeammates?.some((w) => w.id === target.id) &&
                        target.id !== currentPlayer.id,
                    )
                    .map((target) => {
                      const isSelected =
                        selectedTargetId === target.id ||
                        (!selectedTargetId && scopedView.currentWolfTarget === target.id);
                      return (
                        <Pressable
                          key={target.id}
                          onPress={() => handleSelectTarget(target.id)}
                          style={[
                            styles.targetRow,
                            {
                              backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                              borderColor: isSelected ? colors.error : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.targetName,
                              type.body,
                              {
                                color: isSelected ? colors.error : colors.textPrimary,
                                fontWeight: isSelected ? "700" : "500",
                              },
                            ]}
                          >
                            {target.name}
                          </Text>
                          {isSelected && <Text style={styles.checkIcon}>🐺</Text>}
                        </Pressable>
                      );
                    })}
                </View>
              </>
            ) : (
              /* wolfStep === "message" */
              <View style={styles.wolfMessageSection}>
                {(() => {
                  const targetId = selectedTargetId || scopedView.currentWolfTarget;
                  const chosenTarget = scopedView.livingTargets.find((t) => t.id === targetId);
                  return (
                    <View style={styles.wolfTargetHighlight}>
                      <Text style={[type.body, { color: colors.error, fontWeight: "700" }]}>
                        🎯 {t("selectedWolfTargetLabel", { name: chosenTarget?.name || "" })}
                      </Text>
                    </View>
                  );
                })()}

                <Text
                  style={[
                    styles.pickerTitle,
                    type.card,
                    { color: colors.textPrimary, marginTop: spacing.sm },
                  ]}
                >
                  {t("writeWolfMessageTitle")}
                </Text>
                <Text style={[type.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
                  {t("writeWolfMessageSubtitle")}
                </Text>

                <TextInput
                  value={wolfMessage}
                  onChangeText={setWolfMessage}
                  placeholder={t("writeWolfMessagePlaceholder")}
                  placeholderTextColor={colors.textSecondary}
                  multiline
                  numberOfLines={3}
                  style={[
                    styles.messageInput,
                    {
                      color: colors.textPrimary,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                />
              </View>
            )
          )}

          {/* Black Wolf Silence Option */}
          {scopedView.hasBlackWolfAction && (
            <View style={{ marginTop: spacing.md, borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.md }}>
              <Text style={[type.card, { color: colors.textPrimary, marginBottom: spacing.xs }]}>
                🤐 Black Wolf Silence (Optional)
              </Text>
              <Text style={[type.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
                Silence one player during tomorrow's discussion. They can still vote.
              </Text>
              <View style={styles.targetsList}>
                {scopedView.livingTargets.map((target) => {
                  const isRestricted = target.id === scopedView.lastSilencedId;
                  const isSelected = blackWolfSilenceId === target.id;
                  return (
                    <Pressable
                      key={target.id}
                      disabled={isRestricted}
                      onPress={() => setBlackWolfSilenceId(isSelected ? null : target.id)}
                      style={[
                        styles.targetRow,
                        {
                          backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                          borderColor: isSelected ? colors.warning || "#f59e0b" : colors.border,
                          opacity: isRestricted ? 0.4 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.targetName,
                          type.body,
                          {
                            color: isSelected ? colors.warning || "#f59e0b" : colors.textPrimary,
                            fontWeight: isSelected ? "700" : "500",
                          },
                        ]}
                      >
                        {target.name} {isRestricted ? "(Cannot repeat)" : ""}
                      </Text>
                      {isSelected && <Text style={styles.checkIcon}>🤐</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Mystic Wolf Investigation */}
          {scopedView.hasMysticWolfAction && (
            <View style={{ marginTop: spacing.md, borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.md }}>
              <Text style={[type.card, { color: colors.textPrimary, marginBottom: spacing.xs }]}>
                🔮 Mystic Wolf Investigation
              </Text>
              <Text style={[type.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
                Discover the EXACT role of one player.
              </Text>
              {mysticResult && (
                <View
                  style={[
                    styles.investigationResultBox,
                    {
                      backgroundColor: "rgba(168, 85, 247, 0.15)",
                      borderColor: "#a855f7",
                      marginBottom: spacing.sm,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.body,
                      { color: "#a855f7", fontWeight: "700", textAlign: "center" },
                    ]}
                  >
                    Target: {mysticResult.targetName} • Exact Role: {mysticResult.roleName}
                  </Text>
                </View>
              )}
              <View style={styles.targetsList}>
                {scopedView.livingTargets
                  .filter((target) => target.id !== currentPlayer.id)
                  .map((target) => {
                    const isSelected = mysticTargetId === target.id;
                    return (
                      <Pressable
                        key={target.id}
                        onPress={() => {
                          setMysticTargetId(target.id);
                          const targetPlayer = gameState.players.find((p) => p.id === target.id);
                          const exactRole = getMysticVisibleRole(targetPlayer);
                          const rDef = getRoleById(exactRole);
                          setMysticResult({
                            targetName: target.name,
                            roleName: rDef ? localize(rDef.names) : exactRole,
                          });
                        }}
                        style={[
                          styles.targetRow,
                          {
                            backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                            borderColor: isSelected ? "#a855f7" : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.targetName,
                            type.body,
                            {
                              color: isSelected ? "#a855f7" : colors.textPrimary,
                              fontWeight: isSelected ? "700" : "500",
                            },
                          ]}
                        >
                          {target.name}
                        </Text>
                        {isSelected && <Text style={styles.checkIcon}>🔮</Text>}
                      </Pressable>
                    );
                  })}
              </View>
            </View>
          )}
        </View>
      )}

      {/* 3. Seer Investigation */}
      {scopedView?.roleId === "seer" && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
            {t("seerWakePrompt")}
          </Text>

          {investigationCard && (
            <View
              style={[
                styles.investigationResultBox,
                {
                  backgroundColor:
                    investigationCard.resultTeam === TEAMS.WEREWOLF
                      ? "rgba(239, 68, 68, 0.15)"
                      : "rgba(16, 185, 129, 0.15)",
                  borderColor:
                    investigationCard.resultTeam === TEAMS.WEREWOLF
                      ? colors.error
                      : colors.accent,
                },
              ]}
            >
              <Text
                style={[
                  styles.investigationText,
                  type.body,
                  {
                    color:
                      investigationCard.resultTeam === TEAMS.WEREWOLF
                        ? colors.error
                        : colors.accent,
                    fontWeight: "700",
                    textAlign: "center",
                  },
                ]}
              >
                {t("seerInvestigationResult", {
                  name: investigationCard.targetName,
                  team:
                    investigationCard.resultTeam === TEAMS.WEREWOLF
                      ? t("teamWerewolf")
                      : t("teamVillage"),
                })}
              </Text>
            </View>
          )}

          <View style={styles.targetsList}>
            {scopedView.livingTargets
              .filter((target) => target.id !== currentPlayer.id)
              .map((target) => {
                const isSelected = selectedTargetId === target.id;
                return (
                  <Pressable
                    key={target.id}
                    onPress={() => handleSelectTarget(target.id)}
                    style={[
                      styles.targetRow,
                      {
                        backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.targetName,
                        type.body,
                        {
                          color: isSelected ? colors.primary : colors.textPrimary,
                          fontWeight: isSelected ? "700" : "500",
                        },
                      ]}
                    >
                      {target.name}
                    </Text>
                    {isSelected && <Text style={styles.checkIcon}>🔮</Text>}
                  </Pressable>
                );
              })}
          </View>
        </View>
      )}

      {/* 4. Doctor Protection */}
      {scopedView?.roleId === "doctor" && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
            {t("doctorProtectPrompt")}
          </Text>

          {scopedView.lastProtectedId && (
            <Text style={[type.caption, { color: colors.warning, marginBottom: spacing.xs }]}>
              {t("doctorCannotRepeat")}
            </Text>
          )}

          <View style={styles.targetsList}>
            {scopedView.livingTargets.map((target) => {
              const isRestricted = target.id === scopedView.lastProtectedId;
              const isSelected = selectedTargetId === target.id;
              return (
                <Pressable
                  key={target.id}
                  disabled={isRestricted}
                  onPress={() => handleSelectTarget(target.id)}
                  style={[
                    styles.targetRow,
                    {
                      backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      opacity: isRestricted ? 0.4 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.targetName,
                      type.body,
                      {
                        color: isSelected ? colors.primary : colors.textPrimary,
                        fontWeight: isSelected ? "700" : "500",
                      },
                    ]}
                  >
                    {target.name}
                  </Text>
                  {isSelected && <Text style={styles.checkIcon}>🛡️</Text>}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* 5. Witch Potions */}
      {scopedView?.roleId === "witch" && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {/* Healing Potion (zero victim identity leak) */}
          {(scopedView.healingPotions ?? 1) > 0 ? (
            <View style={styles.potionSection}>
              <Text style={[type.body, { color: colors.textSecondary }]}>
                {scopedView.hasSuccessfulWolfKill
                  ? "A player was mortally wounded by the wolves tonight."
                  : "No player was killed by the wolves tonight."}
              </Text>
              {scopedView.hasSuccessfulWolfKill && (
                <Pressable
                  onPress={() => setWitchHeal(!witchHeal)}
                  style={[
                    styles.potionToggle,
                    {
                      backgroundColor: witchHeal ? colors.accent : colors.surface,
                      borderColor: witchHeal ? colors.accent : colors.border,
                      marginTop: spacing.xs,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.card,
                      { color: witchHeal ? "#ffffff" : colors.textPrimary },
                    ]}
                  >
                    🧪 {witchHeal ? "Revival Potion Selected" : "Use Healing Potion to Revive"}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <Text style={[type.caption, { color: colors.textSecondary }]}>
              No healing potions remaining.
            </Text>
          )}

          {/* Poison Potion */}
          {(scopedView.poisonPotions ?? 1) > 0 ? (
            <View style={[styles.potionSection, { marginTop: spacing.md }]}>
              <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
                {t("witchPoisonPrompt")}
              </Text>
              <View style={styles.targetsList}>
                {scopedView.livingTargets.map((target) => {
                  const isSelected = witchPoisonTargetId === target.id;
                  return (
                    <Pressable
                      key={target.id}
                      onPress={() =>
                        setWitchPoisonTargetId(isSelected ? null : target.id)
                      }
                      style={[
                        styles.targetRow,
                        {
                          backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                          borderColor: isSelected ? colors.error : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.targetName,
                          type.body,
                          {
                            color: isSelected ? colors.error : colors.textPrimary,
                            fontWeight: isSelected ? "700" : "500",
                          },
                        ]}
                      >
                        {target.name}
                      </Text>
                      {isSelected && <Text style={styles.checkIcon}>☠️</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : (
            <Text style={[type.caption, { color: colors.textSecondary, marginTop: spacing.xs }]}>
              No poison potions remaining.
            </Text>
          )}
        </View>
      )}

      {/* 6. Cupid Selection (Night 1 only) */}
      {scopedView?.roleId === "cupid" && scopedView.hasCupidAction && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
            {t("cupidSelectTwoPrompt")}
          </Text>

          <View style={styles.targetsList}>
            {scopedView.livingTargets.map((target) => {
              const isSelected = cupidSelection.includes(target.id);
              return (
                <Pressable
                  key={target.id}
                  onPress={() => toggleCupidTarget(target.id)}
                  style={[
                    styles.targetRow,
                    {
                      backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.targetName,
                      type.body,
                      {
                        color: isSelected ? colors.primary : colors.textPrimary,
                        fontWeight: isSelected ? "700" : "500",
                      },
                    ]}
                  >
                    {target.name}
                  </Text>
                  {isSelected && <Text style={styles.checkIcon}>💘</Text>}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* 7. Bear Danger Warning (Night 1 only) */}
      {scopedView?.roleId === "bear" && scopedView.hasBearAction && (
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor:
                scopedView.bearResult === "danger"
                  ? "rgba(239, 68, 68, 0.15)"
                  : "rgba(16, 185, 129, 0.15)",
              borderColor:
                scopedView.bearResult === "danger" ? colors.error : colors.accent,
            },
          ]}
        >
          <Text
            style={[
              type.h2,
              {
                color:
                  scopedView.bearResult === "danger" ? colors.error : colors.accent,
                textAlign: "center",
              },
            ]}
          >
            {scopedView.bearResult === "danger" ? "⚠️ You are in danger!" : "🛡️ You are safe."}
          </Text>
          <Text
            style={[
              type.body,
              {
                color: colors.textPrimary,
                textAlign: "center",
                marginTop: spacing.xs,
              },
            ]}
          >
            {scopedView.bearResult === "danger"
              ? "At least one of the players sitting directly beside you is a Werewolf!"
              : "Neither of the players sitting directly beside you is a Werewolf."}
          </Text>
        </View>
      )}

      {/* 8. Wild Child (Night 1 father choice) */}
      {scopedView?.roleId === "wildChild" && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {scopedView.hasWildChildAction ? (
            <>
              <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
                Choose your Role Model (Father)
              </Text>
              <Text style={[type.caption, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
                Choose a living Village player. If they die during the game, you will transform into a Werewolf!
              </Text>
              <View style={styles.targetsList}>
                {scopedView.eligibleFathers?.map((target) => {
                  const isSelected = wildChildFatherId === target.id;
                  return (
                    <Pressable
                      key={target.id}
                      onPress={() => setWildChildFatherId(target.id)}
                      style={[
                        styles.targetRow,
                        {
                          backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.targetName,
                          type.body,
                          {
                            color: isSelected ? colors.primary : colors.textPrimary,
                            fontWeight: isSelected ? "700" : "500",
                          },
                        ]}
                      >
                        {target.name}
                      </Text>
                      {isSelected && <Text style={styles.checkIcon}>👨</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : (
            <Text style={[type.body, { color: colors.textSecondary, textAlign: "center" }]}>
              {scopedView.isTransformed
                ? "🐺 Your role model has fallen! You have transformed into a Werewolf!"
                : "You have chosen your role model. Protect them to preserve your humanity."}
            </Text>
          )}
        </View>
      )}

      {/* 9. Fox Investigation */}
      {scopedView?.roleId === "fox" && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
            Fox Sniff (Uses remaining: {scopedView.foxUsesRemaining})
          </Text>
          {scopedView.hasFoxAction ? (
            <>
              <Text style={[type.caption, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
                Select the center player to investigate them and their two physical neighbors in the circle.
              </Text>
              <View style={styles.targetsList}>
                {scopedView.livingTargets?.map((target) => {
                  const N = gameState.players.length;
                  const idx = gameState.players.findIndex((p) => p.id === target.id);
                  const left = gameState.players[(idx - 1 + N) % N];
                  const right = gameState.players[(idx + 1) % N];
                  const isSelected =
                    foxTargets.length === 3 &&
                    foxTargets[0] === left.id &&
                    foxTargets[1] === target.id &&
                    foxTargets[2] === right.id;

                  return (
                    <Pressable
                      key={target.id}
                      onPress={() => {
                        const newTargets = [left.id, target.id, right.id];
                        setFoxTargets(newTargets);
                        const hasWolf = newTargets.some((tid) => {
                          const p = gameState.players.find((pl) => pl.id === tid);
                          return p && getFoxVisibleTeam(p) === TEAMS.WEREWOLF;
                        });
                        setFoxResult(hasWolf ? "wolf_detected" : "all_innocent");
                      }}
                      style={[
                        styles.targetRow,
                        {
                          backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.targetName,
                          type.body,
                          {
                            color: isSelected ? colors.primary : colors.textPrimary,
                            fontWeight: isSelected ? "700" : "500",
                          },
                        ]}
                      >
                        {target.name} ({left.name}, {target.name}, {right.name})
                      </Text>
                      {isSelected && <Text style={styles.checkIcon}>🦊</Text>}
                    </Pressable>
                  );
                })}
              </View>
              {foxResult && (
                <View
                  style={[
                    styles.investigationResultBox,
                    {
                      backgroundColor:
                        foxResult === "wolf_detected"
                          ? "rgba(239, 68, 68, 0.15)"
                          : "rgba(16, 185, 129, 0.15)",
                      borderColor:
                        foxResult === "wolf_detected" ? colors.error : colors.accent,
                      marginTop: spacing.md,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.body,
                      {
                        color:
                          foxResult === "wolf_detected" ? colors.error : colors.accent,
                        fontWeight: "700",
                        textAlign: "center",
                      },
                    ]}
                  >
                    {foxResult === "wolf_detected"
                      ? "🐺 At least one of these three players is a Werewolf! (Power lost)"
                      : "🌿 None of these three players is a Werewolf."}
                  </Text>
                </View>
              )}
            </>
          ) : (
            <Text style={[type.body, { color: colors.textSecondary, textAlign: "center" }]}>
              The Fox has depleted their sniffing power.
            </Text>
          )}
        </View>
      )}

      {/* 10. Raven Curse */}
      {scopedView?.roleId === "raven" && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
            Raven Curse
          </Text>
          <Text style={[type.caption, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
            Secretly curse a player. During tomorrow's vote, they will receive +2 additional votes!
          </Text>
          <View style={styles.targetsList}>
            {scopedView.livingTargets?.map((target) => {
              const isSelected = ravenTargetId === target.id;
              return (
                <Pressable
                  key={target.id}
                  onPress={() => setRavenTargetId(isSelected ? null : target.id)}
                  style={[
                    styles.targetRow,
                    {
                      backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.targetName,
                      type.body,
                      {
                        color: isSelected ? colors.primary : colors.textPrimary,
                        fontWeight: isSelected ? "700" : "500",
                      },
                    ]}
                  >
                    {target.name}
                  </Text>
                  {isSelected && <Text style={styles.checkIcon}>🦅</Text>}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* 11. Three-Faced Cycle */}
      {scopedView?.roleId === "threeFaced" && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.loverBanner,
              { backgroundColor: colors.surfaceHover, borderColor: colors.primary, marginBottom: spacing.md },
            ]}
          >
            <Text style={[styles.loverText, type.card, { color: colors.primary, textAlign: "center" }]}>
              🎭 Tonight you assume the role of the {scopedView.threeFacedPersona?.toUpperCase()}!
            </Text>
          </View>

          {/* Persona: Doctor */}
          {scopedView.threeFacedPersona === "doctor" && (
            <>
              <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
                {t("doctorProtectPrompt")}
              </Text>
              {scopedView.lastProtectedId && (
                <Text style={[type.caption, { color: colors.warning, marginBottom: spacing.xs }]}>
                  {t("doctorCannotRepeat")}
                </Text>
              )}
              <View style={styles.targetsList}>
                {scopedView.livingTargets?.map((target) => {
                  const isRestricted = target.id === scopedView.lastProtectedId;
                  const isSelected = selectedTargetId === target.id;
                  return (
                    <Pressable
                      key={target.id}
                      disabled={isRestricted}
                      onPress={() => handleSelectTarget(target.id)}
                      style={[
                        styles.targetRow,
                        {
                          backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                          borderColor: isSelected ? colors.primary : colors.border,
                          opacity: isRestricted ? 0.4 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.targetName,
                          type.body,
                          {
                            color: isSelected ? colors.primary : colors.textPrimary,
                            fontWeight: isSelected ? "700" : "500",
                          },
                        ]}
                      >
                        {target.name}
                      </Text>
                      {isSelected && <Text style={styles.checkIcon}>🛡️</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}

          {/* Persona: Seer */}
          {scopedView.threeFacedPersona === "seer" && (
            <>
              <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
                {t("seerWakePrompt")}
              </Text>
              {investigationCard && (
                <View
                  style={[
                    styles.investigationResultBox,
                    {
                      backgroundColor:
                        investigationCard.resultTeam === TEAMS.WEREWOLF
                          ? "rgba(239, 68, 68, 0.15)"
                          : "rgba(16, 185, 129, 0.15)",
                      borderColor:
                        investigationCard.resultTeam === TEAMS.WEREWOLF
                          ? colors.error
                          : colors.accent,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.investigationText,
                      type.body,
                      {
                        color:
                          investigationCard.resultTeam === TEAMS.WEREWOLF
                            ? colors.error
                            : colors.accent,
                        fontWeight: "700",
                        textAlign: "center",
                      },
                    ]}
                  >
                    {t("seerInvestigationResult", {
                      name: investigationCard.targetName,
                      team:
                        investigationCard.resultTeam === TEAMS.WEREWOLF
                          ? t("teamWerewolf")
                          : t("teamVillage"),
                    })}
                  </Text>
                </View>
              )}
              <View style={styles.targetsList}>
                {scopedView.livingTargets?.filter((target) => target.id !== currentPlayer.id).map((target) => {
                  const isSelected = selectedTargetId === target.id;
                  return (
                    <Pressable
                      key={target.id}
                      onPress={() => {
                        setSelectedTargetId(target.id);
                        const resultTeam = getSeerVisibleTeam(target);
                        setInvestigationCard({
                          targetName: target.name,
                          resultTeam,
                        });
                      }}
                      style={[
                        styles.targetRow,
                        {
                          backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                          borderColor: isSelected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.targetName,
                          type.body,
                          {
                            color: isSelected ? colors.primary : colors.textPrimary,
                            fontWeight: isSelected ? "700" : "500",
                          },
                        ]}
                      >
                        {target.name}
                      </Text>
                      {isSelected && <Text style={styles.checkIcon}>🔮</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}

          {/* Persona: Witch */}
          {scopedView.threeFacedPersona === "witch" && (
            <>
              {(scopedView.healingPotions ?? 1) > 0 && scopedView.hasSuccessfulWolfKill && (
                <View style={styles.potionSection}>
                  <Text style={[type.body, { color: colors.textSecondary }]}>
                    A player was mortally wounded by the wolves tonight.
                  </Text>
                  <Pressable
                    onPress={() => setWitchHeal(!witchHeal)}
                    style={[
                      styles.potionToggle,
                      {
                        backgroundColor: witchHeal ? colors.accent : colors.surface,
                        borderColor: witchHeal ? colors.accent : colors.border,
                        marginTop: spacing.xs,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.card,
                        { color: witchHeal ? "#ffffff" : colors.textPrimary },
                      ]}
                    >
                      🧪 {witchHeal ? "Revival Potion Selected" : "Use Healing Potion to Revive"}
                    </Text>
                  </Pressable>
                </View>
              )}
              {(scopedView.poisonPotions ?? 1) > 0 && (
                <View style={[styles.potionSection, { marginTop: spacing.md }]}>
                  <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary }]}>
                    {t("witchPoisonPrompt")}
                  </Text>
                  <View style={styles.targetsList}>
                    {scopedView.livingTargets?.map((target) => {
                      const isSelected = witchPoisonTargetId === target.id;
                      return (
                        <Pressable
                          key={target.id}
                          onPress={() =>
                            setWitchPoisonTargetId(isSelected ? null : target.id)
                          }
                          style={[
                            styles.targetRow,
                            {
                              backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                              borderColor: isSelected ? colors.error : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.targetName,
                              type.body,
                              {
                                color: isSelected ? colors.error : colors.textPrimary,
                                fontWeight: isSelected ? "700" : "500",
                              },
                            ]}
                          >
                            {target.name}
                          </Text>
                          {isSelected && <Text style={styles.checkIcon}>☠️</Text>}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      )}

      {/* 12. Little Girl */}
      {scopedView?.isLittleGirl && (
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.pickerTitle, type.card, { color: colors.textPrimary, textAlign: "center" }]}>
            👀 Little Girl's Secret
          </Text>
          <Text style={[type.body, { color: colors.textSecondary, textAlign: "center", marginTop: spacing.xs }]}>
            During the werewolf night phase, you may secretly peek through your fingers to identify the werewolves.
            Beware: if the wolves catch you looking, you will be immediately eliminated!
          </Text>
        </View>
      )}

      {errorMsg && (
        <Text style={[styles.errorText, type.caption, { color: colors.error }]}>
          {errorMsg}
        </Text>
      )}

      {/* Action / Done buttons */}
      {isWolf ? (
        wolfStep === "select" ? (
          <GameButton
            label={t("nextPackMessageButton")}
            onPress={() => {
              const currentTarget =
                selectedTargetId || scopedView?.currentWolfTarget;
              if (!currentTarget) {
                setErrorMsg(t("chooseWolfTarget"));
              } else {
                setErrorMsg(null);
                setWolfStep("message");
              }
            }}
            variant="crimson"
            size="large"
            hasOrnaments
            style={styles.doneBtn}
          />
        ) : (
          <View style={styles.wolfButtonGroup}>
            <Pressable
              onPress={() => setWolfStep("select")}
              style={[
                styles.wolfBackBtn,
                { borderColor: colors.borderStrong, backgroundColor: colors.surface },
              ]}
            >
              <Text style={[type.body, { color: colors.textSecondary, fontWeight: "600" }]}>
                ← {t("backToTargetSelection")}
              </Text>
            </Pressable>
            <View style={{ flex: 2 }}>
              <GameButton
                label={t("confirmAndPassWolf")}
                onPress={handleFinishTurn}
                variant="crimson"
                size="large"
                hasOrnaments
                style={{ width: "100%" }}
              />
            </View>
          </View>
        )
      ) : (
        <GameButton
          label={t("hideAndPass")}
          onPress={handleFinishTurn}
          variant="gold"
          size="large"
          hasOrnaments
          style={styles.doneBtn}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: spacing.md, paddingBottom: spacing.xxl },
  centeredContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  handoffCard: {
    width: "100%",
    maxWidth: 420,
    padding: spacing.xl,
    alignItems: "center",
  },
  shroudSeal: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "rgba(212, 175, 55, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  shroudGlyph: {
    fontSize: 32,
    textAlign: "center",
  },
  handoffKicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: spacing.xs,
  },
  handoffName: { fontSize: 26, fontWeight: "900", marginBottom: spacing.sm, letterSpacing: 1 },
  handoffNotice: { fontSize: 14, marginBottom: spacing.xl, lineHeight: 20 },
  privacyWarning: { fontSize: 16, marginBottom: spacing.xl, lineHeight: 22 },
  actionBtn: { width: "100%" },
  roleCard: {
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.card,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...gothicElevation.low,
  },
  headerRow: { flexDirection: "row", alignItems: "center" },
  headerInfo: { marginLeft: spacing.md, flex: 1 },
  playerBadge: { fontSize: 13, fontWeight: "700", letterSpacing: 0.5 },
  roleName: { fontSize: 20, fontWeight: "900", letterSpacing: 0.8 },
  teamBadge: { fontSize: 12, fontWeight: "800", marginTop: 2, letterSpacing: 1 },
  loverBanner: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  loverText: { fontSize: 13, fontWeight: "700" },
  infoCard: {
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.card,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...gothicElevation.low,
  },
  villagerSleepText: { fontSize: 15, lineHeight: 22, textAlign: "center", paddingVertical: spacing.md },
  sectionSubtitle: { fontSize: 14, marginBottom: spacing.xs },
  wolfCurrentTargetNotice: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: gothicBorders.radii.subtle,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    marginVertical: spacing.xs,
  },
  pickerTitle: { fontSize: 15, fontWeight: "700", marginBottom: spacing.xs },
  targetsList: { marginTop: spacing.xs },
  targetRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  targetName: { fontSize: 15 },
  checkIcon: { fontSize: 18 },
  investigationResultBox: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    marginVertical: spacing.sm,
  },
  investigationText: { fontSize: 16 },
  potionSection: { marginVertical: spacing.xs },
  potionToggle: {
    marginTop: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: "center",
  },
  errorText: { textAlign: "center", marginBottom: spacing.sm, fontWeight: "600" },
  doneBtn: { marginTop: spacing.sm, minHeight: 52 },
  packDiscussionBox: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  packDiscussionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: spacing.xs,
  },
  wolfVoteCard: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: 4,
  },
  firstWolfNoticeBox: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    marginVertical: spacing.xs,
  },
  wolfMessageSection: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  wolfTargetHighlight: {
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  messageInput: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    minHeight: 90,
    textAlignVertical: "top",
    fontSize: 15,
  },
  wolfButtonGroup: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
    alignItems: "center",
  },
  wolfBackBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  witchingHourBar: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  witchingHourLeft: {
    alignItems: "center",
    gap: 6,
  },
  witchingHourMoon: {
    fontSize: 14,
  },
  witchingHourTitle: {
    fontWeight: "900",
    letterSpacing: 1.5,
    fontSize: 11,
  },
  lockedGateBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    backgroundColor: "rgba(14, 20, 29, 0.7)",
  },
  lockedGateIcon: {
    fontSize: 11,
  },
  lockedGateText: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 10,
  },
  handoffStatusPill: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginBottom: spacing.sm,
    backgroundColor: "rgba(212, 175, 55, 0.1)",
  },
  handoffSyncIcon: {
    fontSize: 13,
    color: "#D4AF37",
  },
  handoffStatusText: {
    fontWeight: "900",
    letterSpacing: 1.2,
    fontSize: 11,
  },
  padlockAuraRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  padlockCenter: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(212, 175, 55, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  padlockGlyph: {
    fontSize: 24,
  },
  playerSeatBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  playerSeatText: {
    fontSize: 11,
    fontWeight: "700",
  },
  shieldWarningBox: {
    width: "100%",
    padding: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    gap: spacing.sm,
    marginBottom: spacing.md,
    alignItems: "flex-start",
  },
  shieldWarningIcon: {
    fontSize: 18,
    marginTop: 1,
  },
  shieldWarningTexts: {
    flex: 1,
    gap: 2,
  },
  shieldWarningTitle: {
    fontWeight: "900",
    letterSpacing: 1,
    fontSize: 11,
  },
  shieldWarningDesc: {
    fontSize: 12,
    lineHeight: 18,
  },
  holdToRevealBtn: {
    width: "100%",
    borderRadius: radii.sm,
    borderWidth: 1.5,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xs,
    overflow: "hidden",
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  holdFillOverlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
  },
  holdBtnContent: {
    alignItems: "center",
    gap: 3,
    zIndex: 2,
  },
  holdGlyph: {
    fontSize: 20,
  },
  holdBtnTitle: {
    fontWeight: "900",
    letterSpacing: 1.2,
    fontSize: 13,
  },
  holdBtnSubtitle: {
    fontSize: 11,
  },
  sealedAntiTapText: {
    fontSize: 11,
    textAlign: "center",
    marginBottom: spacing.md,
  },
  prevPlayerReceipt: {
    width: "100%",
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  prevCheckIcon: {
    fontSize: 16,
    fontWeight: "900",
    color: "#34D399",
  },
  prevTexts: {
    flex: 1,
  },
  prevPlayerTitle: {
    fontWeight: "800",
    fontSize: 11,
  },
  prevPlayerDesc: {
    fontSize: 10,
    marginTop: 1,
  },
});

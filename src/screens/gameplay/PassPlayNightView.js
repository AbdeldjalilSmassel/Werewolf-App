import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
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
import { ORNAMENTS, SCENERY, StorybookIcon } from "../../assets";
import {
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
  Banner,
} from "../../components/storybook";
import RoleCard from "../../components/RoleCard";
import SeerResultCard from "../../components/SeerResultCard";

const { CornerFlourish } = ORNAMENTS;
const { CrescentMoonScene } = SCENERY;

export default function PassPlayNightView({
  gameState,
  onSetStage,
  onSubmitNightAction,
  onInvestigate,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.NIGHT);
  const { t, localize } = useI18n();

  const { passPlay, players } = gameState;
  const currentHandoffPlayerId =
    passPlay?.handoffQueue?.[passPlay?.handoffIndex];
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
  }, [currentHandoffPlayerId]);

  // Scoped view ONLY accessible in ACTIVE stage (memoized so local target taps don't recompute)
  const scopedView = useMemo(
    () =>
      currentPlayer && stage === HANDOFF_STAGES.ACTIVE
        ? getScopedPlayerView(gameState, currentPlayer.id)
        : null,
    [gameState, currentPlayer, stage],
  );

  if (!currentPlayer) {
    return null;
  }

  const roleDef = scopedView ? getRoleById(scopedView.roleId) : null;
  const roleDisplayName = roleDef
    ? localize(roleDef.names)
    : scopedView?.roleId || "";

  const isWolf =
    getPlayerTeam(currentPlayer) === TEAMS.WEREWOLF ||
    scopedView?.team === TEAMS.WEREWOLF ||
    Boolean(scopedView?.hasWolfAction);

  // Shared helper for 44pt+ storybook target option rows
  const renderTargetRow = ({
    key,
    label,
    isSelected,
    disabled = false,
    tone = "gold", // "gold" | "danger" | "warning" | "neutral"
    icon = "check",
    onPress,
  }) => {
    const activePalette =
      tone === "danger"
        ? colors.factions.werewolfDanger
        : tone === "warning"
        ? colors.semantic.warning
        : tone === "neutral"
        ? colors.factions.neutral
        : colors.factions.village;

    return (
      <Pressable
        key={key}
        disabled={disabled}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected, disabled }}
        style={({ pressed }) => [
          styles.targetRow,
          {
            flexDirection: rowDirection,
            minHeight: spacing.touchMin + 4,
            backgroundColor: isSelected
              ? activePalette.bg
              : pressed
              ? colors.surfacePressed
              : colors.surfaceElevated,
            borderColor: isSelected ? activePalette.border : colors.border,
            borderWidth: isSelected ? borders.medium : borders.hairline,
            borderRadius: radii.md,
            paddingVertical: spacing.sm + 2,
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
            opacity: disabled ? 0.42 : 1,
          },
        ]}
      >
        <Text
          style={[
            isSelected ? type.cardTitle : type.bodyStrong,
            styles.flexOne,
            {
              color: isSelected ? activePalette.text : colors.inkPrimary,
              textAlign,
            },
          ]}
        >
          {label}
        </Text>
        {isSelected && (
          <StorybookIcon name={icon} size={16} color={activePalette.text} />
        )}
      </Pressable>
    );
  };

  // ---------------------------------------------------------------------------
  // Hand-off Screen (Neutral, Zero Leaks)
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.HANDOFF) {
    return (
      <ScrollView
        contentContainerStyle={[
          styles.centeredContainer,
          { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
        style={styles.container}
      >
        <View
          style={[
            styles.handoffCard,            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <View pointerEvents="none" style={styles.cornerTL}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
          </View>
          <View pointerEvents="none" style={styles.cornerTR}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
          </View>

          <CrescentMoonScene
            moonColor={colors.sceneryMoon}
            accentColor={colors.goldLeaf}
            width={104}
            height={44}
          />

          <View
            style={[
              styles.shroudSeal,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name="scroll"
              size={24}
              color={colors.goldOnSurface}
            />
          </View>

          <ChapterTitle
            kicker={t("passThePhoneTitle")}
            title={t("givePhoneTo", { name: currentPlayer.name })}
            subtitle={t("ensurePrivate")}
            size="chapter"
            align="center"
            pageMode={STORYBOOK_MODES.NIGHT}
          />

          <OrnamentDivider variant="moon" pageMode={STORYBOOK_MODES.NIGHT} />

          <SealButton
            label={t("imReady")}
            icon="check"
            showSeal
            onPress={() => onSetStage(HANDOFF_STAGES.CONFIRM)}
            variant="primary"
            size="large"
            pageMode={STORYBOOK_MODES.NIGHT}
            style={styles.actionBtn}
          />
        </View>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Privacy Confirmation Gate
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.CONFIRM) {
    return (
      <ScrollView
        contentContainerStyle={[
          styles.centeredContainer,
          { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
        style={styles.container}
      >
        <View
          style={[
            styles.handoffCard,            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <View pointerEvents="none" style={styles.cornerTL}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
          </View>
          <View pointerEvents="none" style={styles.cornerTR}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
          </View>

          <View
            style={[
              styles.shroudSeal,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name="lock"
              size={24}
              color={colors.goldOnSurface}
            />
          </View>

          <ChapterTitle
            kicker={t("privateBallotKicker")}
            title={currentPlayer.name}
            subtitle={t("ensurePrivate")}
            size="chapter"
            align="center"
            pageMode={STORYBOOK_MODES.NIGHT}
          />

          <OrnamentDivider variant="moon" pageMode={STORYBOOK_MODES.NIGHT} />

          <SealButton
            label={t("revealMyRoleAndActions")}
            icon="eye"
            showSeal
            onPress={() => onSetStage(HANDOFF_STAGES.ACTIVE)}
            variant="primary"
            size="large"
            pageMode={STORYBOOK_MODES.NIGHT}
            style={styles.actionBtn}
          />
        </View>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Active Scoped Interaction Screen
  // ---------------------------------------------------------------------------
  const handleSelectTarget = (targetId) => {
    setErrorMsg(null);
    setSelectedTargetId(targetId);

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
    if (
      scopedView?.isFatherWolf &&
      scopedView.canInfect &&
      fatherWolfAction === "infect"
    ) {
      if (!infectTargetId) {
        setErrorMsg(t("chooseInfectTarget") || "Please select a player to infect.");
        return;
      }
    }
    if (scopedView?.roleId === "wildChild" && scopedView.hasWildChildAction) {
      if (!wildChildFatherId) {
        setErrorMsg(
          t("wildChildSelectRoleModel") ||
            "Please choose your role model (father).",
        );
        return;
      }
    }
    if (
      scopedView?.roleId === "fox" &&
      scopedView.hasFoxAction &&
      foxTargets.length > 0
    ) {
      if (foxTargets.length !== 3) {
        setErrorMsg(
          t("foxSelectThree") || "Fox must choose 3 consecutive players.",
        );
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
    } else if (
      scopedView?.roleId === "wildChild" &&
      scopedView.hasWildChildAction
    ) {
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

  const wolfTeammatesText =
    scopedView?.wolfTeammates && scopedView.wolfTeammates.length > 0
      ? t("werewolfTeammates", {
          names: scopedView.wolfTeammates.map((w) => w.name).join(", "),
        })
      : t("loneWerewolf");

  const cardSurfaceStyle = [
    styles.infoCard,    {
      backgroundColor: colors.surface,
      borderColor: colors.borderStrong,
      borderWidth: borders.hairline,
      borderRadius: radii.lg,
      padding: spacing.md,
      gap: spacing.sm,
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xxl,
        gap: spacing.md,
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Player & Role Header Plate */}
      <View style={cardSurfaceStyle}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: rowDirection, gap: spacing.md },
          ]}
        >
          <RoleCard
            role={scopedView?.roleId}
            size="roster"
            selected
            showName={true}
            showFaction={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />
          <View style={styles.flexOne}>
            <Text style={[type.kicker, { color: colors.inkSecondary, textAlign }]}>
              {currentPlayer.name}
            </Text>
            <Text
              style={[
                type.section,
                { color: colors.inkPrimary, textAlign, marginTop: 2 },
              ]}
            >
              {roleDisplayName}
            </Text>
            <View style={{ marginTop: spacing.xs }}>
              <StatusChip
                label={
                  scopedView?.team === TEAMS.WEREWOLF
                    ? t("teamWerewolf")
                    : t("teamVillage")
                }
                tone={scopedView?.team === TEAMS.WEREWOLF ? "danger" : "village"}
                icon={scopedView?.team === TEAMS.WEREWOLF ? "wolf" : "shield"}
                pageMode={STORYBOOK_MODES.NIGHT}
              />
            </View>
          </View>
        </View>

        {/* Lover Notice (zero identity leaks) */}
        {scopedView?.isLover && (
          <Banner
            variant="info"
            message="You are in love! If your lover dies, you will perish of heartbreak."
            tornEdge={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />
        )}
      </View>

      {/* 1. Villager / Plain Role */}
      {scopedView?.roleId === "villager" && (
        <View style={cardSurfaceStyle}>
          <Text
            style={[
              type.body,
              styles.centered,
              { color: colors.inkSecondary, paddingVertical: spacing.md },
            ]}
          >
            {t("noNightActionVillager")}
          </Text>
        </View>
      )}

      {/* 2. Werewolf Pack */}
      {isWolf && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.bodyStrong, { color: colors.inkSecondary, textAlign }]}>
            {wolfTeammatesText}
          </Text>

          {/* Father Wolf Infection Option */}
          {scopedView.isFatherWolf && scopedView.canInfect && (
            <View style={{ gap: spacing.xs }}>
              <Text
                style={[
                  type.kicker,
                  { color: colors.factions.werewolfDanger.text, textAlign },
                ]}
              >
                {t("packDecision") || "Alpha Wolf Choice"}
              </Text>
              <View
                style={[
                  styles.inlineRow,
                  { flexDirection: rowDirection, gap: spacing.sm },
                ]}
              >
                <Pressable
                  onPress={() => setFatherWolfAction("kill")}
                  style={[
                    styles.modeBtn,
                    {
                      flexDirection: rowDirection,
                      minHeight: spacing.touchMin,
                      borderRadius: radii.md,
                      borderWidth:
                        fatherWolfAction === "kill"
                          ? borders.medium
                          : borders.hairline,
                      borderColor:
                        fatherWolfAction === "kill"
                          ? colors.waxBorder
                          : colors.borderStrong,
                      backgroundColor:
                        fatherWolfAction === "kill"
                          ? colors.waxPrimary
                          : colors.surfaceElevated,
                      gap: spacing.xs,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="wolf"
                    size={15}
                    color={
                      fatherWolfAction === "kill"
                        ? colors.onWax
                        : colors.inkPrimary
                    }
                  />
                  <Text
                    style={[
                      type.button,
                      {
                        color:
                          fatherWolfAction === "kill"
                            ? colors.onWax
                            : colors.inkPrimary,
                      },
                    ]}
                  >
                    {t("killAttack") || "Normal Kill"}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setFatherWolfAction("infect")}
                  style={[
                    styles.modeBtn,
                    {
                      flexDirection: rowDirection,
                      minHeight: spacing.touchMin,
                      borderRadius: radii.md,
                      borderWidth:
                        fatherWolfAction === "infect"
                          ? borders.medium
                          : borders.hairline,
                      borderColor:
                        fatherWolfAction === "infect"
                          ? colors.waxBorder
                          : colors.borderStrong,
                      backgroundColor:
                        fatherWolfAction === "infect"
                          ? colors.waxPrimary
                          : colors.surfaceElevated,
                      gap: spacing.xs,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="paw"
                    size={15}
                    color={
                      fatherWolfAction === "infect"
                        ? colors.onWax
                        : colors.inkPrimary
                    }
                  />
                  <Text
                    style={[
                      type.button,
                      {
                        color:
                          fatherWolfAction === "infect"
                            ? colors.onWax
                            : colors.inkPrimary,
                      },
                    ]}
                  >
                    {t("infect") || "Infect"}
                  </Text>
                </Pressable>
              </View>

              {fatherWolfAction === "infect" && (
                <View style={{ gap: spacing.xs + 2, marginTop: spacing.xs }}>
                  <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
                    {t("selectInfectionTarget") ||
                      "Choose a player to turn into a Werewolf instead of killing tonight:"}
                  </Text>
                  {scopedView.livingTargets
                    .filter(
                      (target) =>
                        !scopedView.wolfTeammates?.some(
                          (w) => w.id === target.id,
                        ) && target.id !== currentPlayer.id,
                    )
                    .map((target) =>
                      renderTargetRow({
                        key: target.id,
                        label: target.name,
                        isSelected: infectTargetId === target.id,
                        tone: "danger",
                        icon: "paw",
                        onPress: () => setInfectTargetId(target.id),
                      }),
                    )}
                </View>
              )}
            </View>
          )}

          {/* Father Wolf Chosen Infection Notice */}
          {scopedView.fatherWolfInfected && (
            <Banner
              variant="warning"
              title="Alpha Wolf chose to infect tonight!"
              message="The werewolf pack will not hunt tonight. The infected target will join your pack."
              tornEdge={false}
              pageMode={STORYBOOK_MODES.NIGHT}
            />
          )}

          {/* Normal Wolf Pack Kill Vote */}
          {!scopedView.fatherWolfInfected &&
            (fatherWolfAction === "kill" || !scopedView.isFatherWolf) &&
            (wolfStep === "select" ? (
              <View style={{ gap: spacing.sm }}>
                {scopedView.previousWolfVotes &&
                scopedView.previousWolfVotes.length > 0 ? (
                  <View style={{ gap: spacing.xs }}>
                    <Text
                      style={[
                        type.kicker,
                        { color: colors.factions.werewolfDanger.text, textAlign },
                      ]}
                    >
                      {t("packDiscussionTitle")}
                    </Text>
                    {scopedView.previousWolfVotes.map((vote, idx) => (
                      <View
                        key={vote.wolfId + "_" + idx}
                        style={[
                          styles.wolfVoteCard,
                          {
                            borderColor: colors.border,
                            borderWidth: borders.hairline,
                            borderRadius: radii.md,
                            backgroundColor: colors.surfaceElevated,
                            padding: spacing.sm + 2,
                            gap: spacing.xs,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.inlineRow,
                            { flexDirection: rowDirection, gap: spacing.xs },
                          ]}
                        >
                          <StorybookIcon
                            name="wolf"
                            size={14}
                            color={colors.factions.werewolfDanger.text}
                          />
                          <Text
                            style={[
                              type.bodyStrong,
                              styles.flexOne,
                              { color: colors.inkPrimary, textAlign },
                            ]}
                          >
                            {t("packVoteEntry", {
                              wolf: vote.wolfName,
                              target: vote.targetName,
                            })}
                          </Text>
                        </View>
                        <Text
                          style={[
                            type.caption,
                            styles.italicText,
                            {
                              color: vote.message
                                ? colors.inkPrimary
                                : colors.inkSecondary,
                              textAlign,
                            },
                          ]}
                        >
                          {vote.message
                            ? t("packMessageEntry", { message: vote.message })
                            : t("noPackMessage")}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Banner
                    variant="info"
                    message={t("firstWolfNotice")}
                    tornEdge={false}
                    pageMode={STORYBOOK_MODES.NIGHT}
                  />
                )}

                <Text
                  style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}
                >
                  {t("chooseWolfTarget")}
                </Text>

                <View style={{ gap: spacing.xs + 2 }}>
                  {scopedView.livingTargets
                    .filter(
                      (target) =>
                        !scopedView.wolfTeammates?.some(
                          (w) => w.id === target.id,
                        ) && target.id !== currentPlayer.id,
                    )
                    .map((target) => {
                      const isSelected =
                        selectedTargetId === target.id ||
                        (!selectedTargetId &&
                          scopedView.currentWolfTarget === target.id);
                      return renderTargetRow({
                        key: target.id,
                        label: target.name,
                        isSelected,
                        tone: "danger",
                        icon: "wolf",
                        onPress: () => handleSelectTarget(target.id),
                      });
                    })}
                </View>
              </View>
            ) : (
              /* wolfStep === "message" */
              <View style={{ gap: spacing.sm }}>
                {(() => {
                  const targetId =
                    selectedTargetId || scopedView.currentWolfTarget;
                  const chosenTarget = scopedView.livingTargets.find(
                    (tItem) => tItem.id === targetId,
                  );
                  return (
                    <Banner
                      variant="error"
                      message={t("selectedWolfTargetLabel", {
                        name: chosenTarget?.name || "",
                      })}
                      tornEdge={false}
                      pageMode={STORYBOOK_MODES.NIGHT}
                    />
                  );
                })()}

                <Text
                  style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}
                >
                  {t("writeWolfMessageTitle")}
                </Text>
                <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
                  {t("writeWolfMessageSubtitle")}
                </Text>

                <TextInput
                  value={wolfMessage}
                  onChangeText={setWolfMessage}
                  placeholder={t("writeWolfMessagePlaceholder")}
                  placeholderTextColor={colors.inkMuted}
                  multiline
                  numberOfLines={3}
                  style={[
                    styles.messageInput,
                    type.body,
                    {
                      color: colors.inkPrimary,
                      borderColor: colors.borderStrong,
                      borderWidth: borders.hairline,
                      borderRadius: radii.md,
                      backgroundColor: colors.surfaceElevated,
                      padding: spacing.md,
                      textAlign,
                    },
                  ]}
                />
              </View>
            ))}

          {/* Black Wolf Silence Option */}
          {scopedView.hasBlackWolfAction && (
            <View
              style={{
                marginTop: spacing.sm,
                borderTopWidth: borders.hairline,
                borderTopColor: colors.divider,
                paddingTop: spacing.md,
                gap: spacing.xs + 2,
              }}
            >
              <View
                style={[
                  styles.inlineRow,
                  { flexDirection: rowDirection, gap: spacing.xs },
                ]}
              >
                <StorybookIcon
                  name="lock"
                  size={16}
                  color={colors.semantic.warning.icon}
                />
                <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
                  {t("chooseSilenceTarget") || "Black Wolf Silence (Optional)"}
                </Text>
              </View>
              <View style={{ gap: spacing.xs + 2 }}>
                {scopedView.livingTargets.map((target) => {
                  const isRestricted = target.id === scopedView.lastSilencedId;
                  const isSelected = blackWolfSilenceId === target.id;
                  return renderTargetRow({
                    key: target.id,
                    label: `${target.name}${isRestricted ? ` (${t("silencedLastNight") || "Cannot repeat"})` : ""}`,
                    isSelected,
                    disabled: isRestricted,
                    tone: "warning",
                    icon: "lock",
                    onPress: () =>
                      setBlackWolfSilenceId(isSelected ? null : target.id),
                  });
                })}
              </View>
            </View>
          )}

          {/* Mystic Wolf Investigation */}
          {scopedView.hasMysticWolfAction && (
            <View
              style={{
                marginTop: spacing.sm,
                borderTopWidth: borders.hairline,
                borderTopColor: colors.divider,
                paddingTop: spacing.md,
                gap: spacing.xs + 2,
              }}
            >
              <View
                style={[
                  styles.inlineRow,
                  { flexDirection: rowDirection, gap: spacing.xs },
                ]}
              >
                <StorybookIcon
                  name="eye"
                  size={16}
                  color={colors.factions.neutral.text}
                />
                <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
                  {t("mysticVision") || "Mystic Wolf Investigation"}
                </Text>
              </View>
              {mysticResult && (
                <Banner
                  variant="info"
                  message={`${mysticResult.targetName} — ${mysticResult.roleName}`}
                  tornEdge={false}
                  pageMode={STORYBOOK_MODES.NIGHT}
                />
              )}
              <View style={{ gap: spacing.xs + 2 }}>
                {scopedView.livingTargets
                  .filter((target) => target.id !== currentPlayer.id)
                  .map((target) =>
                    renderTargetRow({
                      key: target.id,
                      label: target.name,
                      isSelected: mysticTargetId === target.id,
                      tone: "neutral",
                      icon: "eye",
                      onPress: () => {
                        setMysticTargetId(target.id);
                        const targetPlayer = gameState.players.find(
                          (p) => p.id === target.id,
                        );
                        const exactRole = getMysticVisibleRole(targetPlayer);
                        const rDef = getRoleById(exactRole);
                        setMysticResult({
                          targetName: target.name,
                          roleName: rDef ? localize(rDef.names) : exactRole,
                        });
                      },
                    }),
                  )}
              </View>
            </View>
          )}
        </View>
      )}

      {/* 3. Seer Investigation */}
      {scopedView?.roleId === "seer" && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
            {t("seerWakePrompt")}
          </Text>

          {investigationCard && (
            <SeerResultCard
              compact
              targetName={investigationCard.targetName}
              resultTeam={investigationCard.resultTeam}
              pageMode={STORYBOOK_MODES.NIGHT}
            />
          )}

          <View style={{ gap: spacing.xs + 2 }}>
            {scopedView.livingTargets
              .filter((target) => target.id !== currentPlayer.id)
              .map((target) =>
                renderTargetRow({
                  key: target.id,
                  label: target.name,
                  isSelected: selectedTargetId === target.id,
                  tone: "gold",
                  icon: "eye",
                  onPress: () => handleSelectTarget(target.id),
                }),
              )}
          </View>
        </View>
      )}

      {/* 4. Doctor Protection */}
      {scopedView?.roleId === "doctor" && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
            {t("doctorProtectPrompt")}
          </Text>

          {scopedView.lastProtectedId && (
            <Text style={[type.caption, { color: colors.semantic.warning.text, textAlign }]}>
              {t("doctorCannotRepeat")}
            </Text>
          )}

          <View style={{ gap: spacing.xs + 2 }}>
            {scopedView.livingTargets.map((target) => {
              const isRestricted = target.id === scopedView.lastProtectedId;
              return renderTargetRow({
                key: target.id,
                label: target.name,
                isSelected: selectedTargetId === target.id,
                disabled: isRestricted,
                tone: "gold",
                icon: "shield",
                onPress: () => handleSelectTarget(target.id),
              });
            })}
          </View>
        </View>
      )}

      {/* 5. Witch Potions */}
      {scopedView?.roleId === "witch" && (
        <View style={cardSurfaceStyle}>
          {(scopedView.healingPotions ?? 1) > 0 ? (
            <View style={{ gap: spacing.xs }}>
              <Banner
                variant={scopedView.hasSuccessfulWolfKill ? "error" : "info"}
                message={
                  scopedView.hasSuccessfulWolfKill
                    ? t("witchVictimPartialNotification") ||
                      "A player was mortally wounded by the wolves tonight."
                    : t("witchNoVictim") ||
                      "No player was killed by the wolves tonight."
                }
                tornEdge={false}
                pageMode={STORYBOOK_MODES.NIGHT}
              />
              {scopedView.hasSuccessfulWolfKill && (
                <SealButton
                  label={
                    witchHeal
                      ? t("savingVictimAnonymous") || "Revival Potion Selected"
                      : t("saveVictimAnonymous") || "Use Healing Potion to Revive"
                  }
                  icon={witchHeal ? "check" : "potion"}
                  onPress={() => setWitchHeal(!witchHeal)}
                  variant={witchHeal ? "primary" : "secondary"}
                  size="regular"
                  pageMode={STORYBOOK_MODES.NIGHT}
                />
              )}
            </View>
          ) : (
            <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
              {t("noHealingPotions") || "No healing potions remaining."}
            </Text>
          )}

          {(scopedView.poisonPotions ?? 1) > 0 ? (
            <View style={{ gap: spacing.xs + 2, marginTop: spacing.sm }}>
              <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
                {t("witchPoisonPrompt")}
              </Text>
              {scopedView.livingTargets.map((target) => {
                const isSelected = witchPoisonTargetId === target.id;
                return renderTargetRow({
                  key: target.id,
                  label: target.name,
                  isSelected,
                  tone: "danger",
                  icon: "potion",
                  onPress: () =>
                    setWitchPoisonTargetId(isSelected ? null : target.id),
                });
              })}
            </View>
          ) : (
            <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
              {t("noPoisonPotions") || "No poison potions remaining."}
            </Text>
          )}
        </View>
      )}

      {/* 6. Cupid Selection (Night 1 only) */}
      {scopedView?.roleId === "cupid" && scopedView.hasCupidAction && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
            {t("cupidSelectTwoPrompt")}
          </Text>
          <View style={{ gap: spacing.xs + 2 }}>
            {scopedView.livingTargets.map((target) =>
              renderTargetRow({
                key: target.id,
                label: target.name,
                isSelected: cupidSelection.includes(target.id),
                tone: "gold",
                icon: "heart",
                onPress: () => toggleCupidTarget(target.id),
              }),
            )}
          </View>
        </View>
      )}

      {/* 7. Bear Danger Warning (Night 1 only) */}
      {scopedView?.roleId === "bear" && scopedView.hasBearAction && (
        <Banner
          variant={scopedView.bearResult === "danger" ? "error" : "success"}
          title={
            scopedView.bearResult === "danger"
              ? t("bearGrowls") || "You are in danger!"
              : t("bearCalm") || "You are safe."
          }
          message={
            scopedView.bearResult === "danger"
              ? "At least one of the players sitting directly beside you is a Werewolf!"
              : "Neither of the players sitting directly beside you is a Werewolf."
          }
          tornEdge={false}
          pageMode={STORYBOOK_MODES.NIGHT}
        />
      )}

      {/* 8. Wild Child */}
      {scopedView?.roleId === "wildChild" && (
        <View style={cardSurfaceStyle}>
          {scopedView.hasWildChildAction ? (
            <>
              <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
                {t("chooseRoleModel") || "Choose your Role Model"}
              </Text>
              <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
                {t("wildChildWakePrompt") ||
                  "Choose a living Village player. If they die, you will transform into a Werewolf."}
              </Text>
              <View style={{ gap: spacing.xs + 2 }}>
                {scopedView.eligibleFathers?.map((target) =>
                  renderTargetRow({
                    key: target.id,
                    label: target.name,
                    isSelected: wildChildFatherId === target.id,
                    tone: "gold",
                    icon: "heart",
                    onPress: () => setWildChildFatherId(target.id),
                  }),
                )}
              </View>
            </>
          ) : (
            <Banner
              variant={scopedView.isTransformed ? "error" : "info"}
              message={
                scopedView.isTransformed
                  ? "Your role model has fallen! You have transformed into a Werewolf!"
                  : "You have chosen your role model. Protect them to preserve your humanity."
              }
              tornEdge={false}
              pageMode={STORYBOOK_MODES.NIGHT}
            />
          )}
        </View>
      )}

      {/* 9. Fox Investigation */}
      {scopedView?.roleId === "fox" && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
            {t("foxSelectThree") || "Fox Sniff"} ({scopedView.foxUsesRemaining}{" "}
            {t("usesRemaining") || "left"})
          </Text>
          {scopedView.hasFoxAction ? (
            <>
              <View style={{ gap: spacing.xs + 2 }}>
                {scopedView.livingTargets?.map((target) => {
                  const N = gameState.players.length;
                  const idx = gameState.players.findIndex(
                    (p) => p.id === target.id,
                  );
                  const left = gameState.players[(idx - 1 + N) % N];
                  const right = gameState.players[(idx + 1) % N];
                  const isSelected =
                    foxTargets.length === 3 &&
                    foxTargets[0] === left.id &&
                    foxTargets[1] === target.id &&
                    foxTargets[2] === right.id;

                  return renderTargetRow({
                    key: target.id,
                    label: `${target.name} (${left.name}, ${target.name}, ${right.name})`,
                    isSelected,
                    tone: "gold",
                    icon: "eye",
                    onPress: () => {
                      const newTargets = [left.id, target.id, right.id];
                      setFoxTargets(newTargets);
                      const hasWolf = newTargets.some((tid) => {
                        const p = gameState.players.find((pl) => pl.id === tid);
                        return p && getFoxVisibleTeam(p) === TEAMS.WEREWOLF;
                      });
                      setFoxResult(hasWolf ? "wolf_detected" : "all_innocent");
                    },
                  });
                })}
              </View>
              {foxResult && (
                <Banner
                  variant={foxResult === "wolf_detected" ? "error" : "success"}
                  message={
                    foxResult === "wolf_detected"
                      ? t("foxScentDetected") ||
                        "At least one of these three players is a Werewolf!"
                      : t("foxNoScent") ||
                        "None of these three players is a Werewolf."
                  }
                  tornEdge={false}
                  pageMode={STORYBOOK_MODES.NIGHT}
                />
              )}
            </>
          ) : (
            <Text style={[type.body, styles.centered, { color: colors.inkSecondary }]}>
              {t("foxNoScent") || "The Fox has depleted their sniffing power."}
            </Text>
          )}
        </View>
      )}

      {/* 10. Raven Curse */}
      {scopedView?.roleId === "raven" && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
            {t("ravenNote") || "Raven Curse (+2 votes tomorrow)"}
          </Text>
          <View style={{ gap: spacing.xs + 2 }}>
            {scopedView.livingTargets?.map((target) => {
              const isSelected = ravenTargetId === target.id;
              return renderTargetRow({
                key: target.id,
                label: target.name,
                isSelected,
                tone: "gold",
                icon: "feather",
                onPress: () => setRavenTargetId(isSelected ? null : target.id),
              });
            })}
          </View>
        </View>
      )}

      {/* 11. Three-Faced Cycle */}
      {scopedView?.roleId === "threeFaced" && (
        <View style={cardSurfaceStyle}>
          <Banner
            variant="info"
            message={
              t("threeFacedTurn", {
                persona: scopedView.threeFacedPersona || "",
              }) ||
              `Tonight you assume the role of the ${scopedView.threeFacedPersona}!`
            }
            tornEdge={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />

          {scopedView.threeFacedPersona === "doctor" && (
            <View style={{ gap: spacing.xs + 2 }}>
              <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
                {t("doctorProtectPrompt")}
              </Text>
              {scopedView.lastProtectedId && (
                <Text style={[type.caption, { color: colors.semantic.warning.text, textAlign }]}>
                  {t("doctorCannotRepeat")}
                </Text>
              )}
              {scopedView.livingTargets?.map((target) => {
                const isRestricted = target.id === scopedView.lastProtectedId;
                return renderTargetRow({
                  key: target.id,
                  label: target.name,
                  isSelected: selectedTargetId === target.id,
                  disabled: isRestricted,
                  tone: "gold",
                  icon: "shield",
                  onPress: () => handleSelectTarget(target.id),
                });
              })}
            </View>
          )}

          {scopedView.threeFacedPersona === "seer" && (
            <View style={{ gap: spacing.xs + 2 }}>
              <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
                {t("seerWakePrompt")}
              </Text>
              {investigationCard && (
                <SeerResultCard
                  compact
                  targetName={investigationCard.targetName}
                  resultTeam={investigationCard.resultTeam}
                  pageMode={STORYBOOK_MODES.NIGHT}
                />
              )}
              {scopedView.livingTargets
                ?.filter((target) => target.id !== currentPlayer.id)
                .map((target) =>
                  renderTargetRow({
                    key: target.id,
                    label: target.name,
                    isSelected: selectedTargetId === target.id,
                    tone: "gold",
                    icon: "eye",
                    onPress: () => {
                      setSelectedTargetId(target.id);
                      const resultTeam = getSeerVisibleTeam(target);
                      setInvestigationCard({
                        targetName: target.name,
                        resultTeam,
                      });
                    },
                  }),
                )}
            </View>
          )}

          {scopedView.threeFacedPersona === "witch" && (
            <View style={{ gap: spacing.sm }}>
              {(scopedView.healingPotions ?? 1) > 0 &&
                scopedView.hasSuccessfulWolfKill && (
                  <View style={{ gap: spacing.xs }}>
                    <Banner
                      variant="error"
                      message={
                        t("witchVictimPartialNotification") ||
                        "A player was mortally wounded by the wolves tonight."
                      }
                      tornEdge={false}
                      pageMode={STORYBOOK_MODES.NIGHT}
                    />
                    <SealButton
                      label={
                        witchHeal
                          ? t("savingVictimAnonymous") ||
                            "Revival Potion Selected"
                          : t("saveVictimAnonymous") ||
                            "Use Healing Potion to Revive"
                      }
                      icon={witchHeal ? "check" : "potion"}
                      onPress={() => setWitchHeal(!witchHeal)}
                      variant={witchHeal ? "primary" : "secondary"}
                      size="regular"
                      pageMode={STORYBOOK_MODES.NIGHT}
                    />
                  </View>
                )}
              {(scopedView.poisonPotions ?? 1) > 0 && (
                <View style={{ gap: spacing.xs + 2 }}>
                  <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
                    {t("witchPoisonPrompt")}
                  </Text>
                  {scopedView.livingTargets?.map((target) => {
                    const isSelected = witchPoisonTargetId === target.id;
                    return renderTargetRow({
                      key: target.id,
                      label: target.name,
                      isSelected,
                      tone: "danger",
                      icon: "potion",
                      onPress: () =>
                        setWitchPoisonTargetId(isSelected ? null : target.id),
                    });
                  })}
                </View>
              )}
            </View>
          )}
        </View>
      )}

      {/* 12. Little Girl */}
      {scopedView?.isLittleGirl && (
        <Banner
          variant="info"
          title={t("littleGirlNote") || "Little Girl's Secret"}
          message="During the werewolf night phase, you may secretly peek through your fingers to identify the werewolves."
          tornEdge={false}
          pageMode={STORYBOOK_MODES.NIGHT}
        />
      )}

      {Boolean(errorMsg) && (
        <Banner
          variant="error"
          message={errorMsg}
          tornEdge={false}
          pageMode={STORYBOOK_MODES.NIGHT}
        />
      )}

      {/* Action / Done buttons */}
      {isWolf ? (
        wolfStep === "select" ? (
          <SealButton
            label={t("nextPackMessageButton")}
            icon="arrowForward"
            showSeal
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
            variant="danger"
            size="large"
            pageMode={STORYBOOK_MODES.NIGHT}
            style={styles.actionBtn}
          />
        ) : (
          <View
            style={[
              styles.wolfButtonGroup,
              { flexDirection: rowDirection, gap: spacing.sm },
            ]}
          >
            <SealButton
              label={t("backToTargetSelection")}
              icon="arrowBack"
              variant="secondary"
              size="regular"
              pageMode={STORYBOOK_MODES.NIGHT}
              onPress={() => setWolfStep("select")}
              style={styles.flexOne}
            />
            <View style={{ flex: 1.5 }}>
              <SealButton
                label={t("confirmAndPassWolf")}
                icon="lock"
                showSeal
                onPress={handleFinishTurn}
                variant="danger"
                size="large"
                pageMode={STORYBOOK_MODES.NIGHT}
                style={styles.actionBtn}
              />
            </View>
          </View>
        )
      ) : (
        <SealButton
          label={t("hideAndPass")}
          icon="lock"
          showSeal
          onPress={handleFinishTurn}
          variant="primary"
          size="large"
          pageMode={STORYBOOK_MODES.NIGHT}
          style={styles.actionBtn}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centeredContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  handoffCard: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 8,
    left: 8,
  },
  cornerTR: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  shroudSeal: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtn: {
    width: "100%",
  },
  infoCard: {
    width: "100%",
  },
  headerRow: {
    alignItems: "center",
  },
  flexOne: {
    flex: 1,
    minWidth: 0,
  },
  centered: {
    textAlign: "center",
  },
  inlineRow: {
    alignItems: "center",
  },
  modeBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  targetRow: {
    justifyContent: "space-between",
    alignItems: "center",
  },
  wolfVoteCard: {
    width: "100%",
  },
  italicText: {
    fontStyle: "italic",
  },
  messageInput: {
    minHeight: 90,
    textAlignVertical: "top",
  },
  wolfButtonGroup: {
    alignItems: "center",
  },
});

import React, { memo, useCallback, useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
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

const WOLF_INTENT_CHIPS = [
  { key: "kill", labelKey: "wolfChipKill", icon: "wolf" },
  { key: "trust", labelKey: "wolfChipTrust", icon: "shield" },
  { key: "dangerous", labelKey: "wolfChipDangerous", icon: "warning" },
  { key: "save", labelKey: "wolfChipSave", icon: "moon" },
  { key: "infect", labelKey: "wolfChipInfect", icon: "paw" },
];

const PassPlayTargetRow = memo(function PassPlayTargetRow({
  label,
  isSelected,
  disabled = false,
  tone = "gold",
  icon = "check",
  onPress,
  colors,
  spacing,
  radii,
  borders,
  type,
  rowDirection,
  textAlign,
}) {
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
});

export default function PassPlayNightView({
  gameState,
  onSetStage,
  onSubmitNightAction,
  onInvestigate,
  onCompareDetective,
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
  const [specialTargetId, setSpecialTargetId] = useState(null);
  const [witchHeal, setWitchHeal] = useState(false);
  const [witchPoisonTargetId, setWitchPoisonTargetId] = useState(null);
  const [cupidSelection, setCupidSelection] = useState([]);
  const [investigationCard, setInvestigationCard] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [wolfIntentChip, setWolfIntentChip] = useState(null);
  const [wolfStep, setWolfStep] = useState("select");
  const [decoyChoice, setDecoyChoice] = useState(null);

  // Role-specific local interaction states
  const [fatherWolfAction, setFatherWolfAction] = useState("kill"); // "kill" | "infect"
  const [fatherWolfInfectMode, setFatherWolfInfectMode] = useState("pack"); // "pack" | "specific"
  const [infectTargetId, setInfectTargetId] = useState(null);
  const [blackWolfSilenceId, setBlackWolfSilenceId] = useState(null);
  const [mysticTargetId, setMysticTargetId] = useState(null);
  const [mysticResult, setMysticResult] = useState(null);
  const [wildChildFatherId, setWildChildFatherId] = useState(null);
  const [foxTargets, setFoxTargets] = useState([]);
  const [foxResult, setFoxResult] = useState(null);
  const [ravenTargetId, setRavenTargetId] = useState(null);
  const [detectiveTargets, setDetectiveTargets] = useState([]);
  const [detectiveResult, setDetectiveResult] = useState(null);
  const [guardianAngelTargetId, setGuardianAngelTargetId] = useState(null);
  const [fallenAngelTargetId, setFallenAngelTargetId] = useState(null);
  const [whiteWolfTargetId, setWhiteWolfTargetId] = useState(null);

  useEffect(() => {
    setSelectedTargetId(null);
    setSpecialTargetId(null);
    setWitchHeal(false);
    setWitchPoisonTargetId(null);
    setCupidSelection([]);
    setInvestigationCard(null);
    setErrorMsg(null);
    setWolfIntentChip(null);
    setWolfStep("select");
    setDecoyChoice(null);
    setFatherWolfAction("kill");
    setFatherWolfInfectMode("pack");
    setInfectTargetId(null);
    setBlackWolfSilenceId(null);
    setMysticTargetId(null);
    setMysticResult(null);
    setWildChildFatherId(null);
    setFoxTargets([]);
    setFoxResult(null);
    setRavenTargetId(null);
    setDetectiveTargets([]);
    setDetectiveResult(null);
    setGuardianAngelTargetId(null);
    setFallenAngelTargetId(null);
    setWhiteWolfTargetId(null);
  }, [currentHandoffPlayerId]);

  // Scoped view ONLY accessible in ACTIVE stage (memoized so local target taps don't recompute)
  const scopedView = useMemo(
    () =>
      currentPlayer && stage === HANDOFF_STAGES.ACTIVE
        ? getScopedPlayerView(gameState, currentPlayer.id)
        : null,
    [gameState, currentPlayer, stage],
  );

  // Shared helper for 44pt+ memoized storybook target option rows
  const renderTargetRow = useCallback(
    ({
      key,
      label,
      isSelected,
      disabled = false,
      tone = "gold",
      icon = "check",
      onPress,
    }) => (
      <PassPlayTargetRow
        key={key}
        label={label}
        isSelected={isSelected}
        disabled={disabled}
        tone={tone}
        icon={icon}
        onPress={onPress}
        colors={colors}
        spacing={spacing}
        radii={radii}
        borders={borders}
        type={type}
        rowDirection={rowDirection}
        textAlign={textAlign}
      />
    ),
    [colors, spacing, radii, borders, type, rowDirection, textAlign],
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
  const isLoneWolf =
    isWolf && (!scopedView?.wolfTeammates || scopedView.wolfTeammates.length === 0);
  const turnCurrent = (passPlay?.handoffIndex || 0) + 1;
  const turnTotal = passPlay?.handoffQueue?.length || 1;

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
            styles.handoffCard,
            {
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

          <StatusChip
            label={t("turnProgressLabel", {
              current: turnCurrent,
              total: turnTotal,
            })}
            tone="village"
            icon="scroll"
            pageMode={STORYBOOK_MODES.NIGHT}
          />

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
            styles.handoffCard,
            {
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
    if (scopedView?.roleId === "seer" && investigationCard) {
      return;
    }
    setSelectedTargetId(targetId);
  };

  const handleConfirmSeerInspect = () => {
    if (!selectedTargetId || investigationCard) return;
    setErrorMsg(null);
    const res = onInvestigate(currentPlayer.id, selectedTargetId);
    if (res?.success && res.investigation) {
      setInvestigationCard(res.investigation);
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
      fatherWolfAction === "infect" &&
      fatherWolfInfectMode === "specific"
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

    const activeChip = WOLF_INTENT_CHIPS.find((c) => c.key === wolfIntentChip);
    const chipMessage = activeChip ? t(activeChip.labelKey) : "";

    const payload = {};
    if (isWolf) {
      if (scopedView?.isFatherWolf) {
        payload.fatherWolfAction = fatherWolfAction;
        if (fatherWolfAction === "infect") {
          if (fatherWolfInfectMode === "specific") {
            payload.infectTargetId = infectTargetId;
          } else {
            payload.infectPackTarget = true;
            if (selectedTargetId || scopedView.currentWolfTarget) {
              payload.targetId = selectedTargetId || scopedView.currentWolfTarget;
            }
            payload.intentChip = wolfIntentChip || "infect";
            payload.message = chipMessage || t("wolfChipInfect");
          }
        } else {
          payload.targetId = selectedTargetId || scopedView.currentWolfTarget;
          payload.intentChip = wolfIntentChip || null;
          payload.message = chipMessage;
        }
      } else if (!scopedView?.fatherWolfInfected) {
        payload.targetId = selectedTargetId || scopedView.currentWolfTarget;
        payload.intentChip = wolfIntentChip || null;
        payload.message = chipMessage;
      }

      if (scopedView?.hasBlackWolfAction && blackWolfSilenceId) {
        payload.silenceTargetId = blackWolfSilenceId;
      }

      if (scopedView?.hasMysticWolfAction && mysticTargetId) {
        payload.mysticTargetId = mysticTargetId;
      }

      if (scopedView?.hasFallenAngelAction && fallenAngelTargetId) {
        payload.fallenAngelTargetId = fallenAngelTargetId;
      }

      if (scopedView?.hasWhiteWolfAction && whiteWolfTargetId) {
        payload.whiteWolfTargetId = whiteWolfTargetId;
      }
    }
    // Preserve original special-role actions even when the player was infected (isWolf === true)
    if (scopedView?.roleId === "detective" && detectiveTargets.length === 2) {
      payload.detectiveTargets = detectiveTargets;
    } else if (scopedView?.roleId === "guardianAngel" && guardianAngelTargetId) {
      payload.guardianAngelTargetId = guardianAngelTargetId;
    } else if (scopedView?.roleId === "doctor") {
      if (isWolf && specialTargetId) payload.doctorTargetId = specialTargetId;
      else if (!isWolf) payload.targetId = selectedTargetId;
    } else if (scopedView?.roleId === "seer") {
      if (isWolf && specialTargetId) payload.seerTargetId = specialTargetId;
      else if (!isWolf) payload.targetId = selectedTargetId;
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
    } else if (scopedView?.roleId === "priest" && scopedView.hasPriestAction) {
      if (isWolf && specialTargetId) payload.priestTargetId = specialTargetId;
      else if (!isWolf && selectedTargetId) payload.targetId = selectedTargetId;
    } else if (scopedView?.roleId === "threeFaced") {
      if (scopedView.threeFacedPersona === "doctor") {
        payload.targetId = isWolf ? specialTargetId : selectedTargetId;
      } else if (scopedView.threeFacedPersona === "seer") {
        payload.targetId = isWolf ? specialTargetId : selectedTargetId;
      } else if (scopedView.threeFacedPersona === "witch") {
        payload.heal = witchHeal;
        payload.poisonTargetId = witchPoisonTargetId;
      }
    }

    setSelectedTargetId(null);
    setSpecialTargetId(null);
    setWitchHeal(false);
    setWitchPoisonTargetId(null);
    setCupidSelection([]);
    setInvestigationCard(null);
    setWolfIntentChip(null);
    setWolfStep("select");
    setDecoyChoice(null);
    setFatherWolfAction("kill");
    setFatherWolfInfectMode("pack");
    setInfectTargetId(null);
    setBlackWolfSilenceId(null);
    setMysticTargetId(null);
    setMysticResult(null);
    setWildChildFatherId(null);
    setFoxTargets([]);
    setFoxResult(null);
    setRavenTargetId(null);
    setDetectiveTargets([]);
    setDetectiveResult(null);
    setGuardianAngelTargetId(null);
    setFallenAngelTargetId(null);
    setWhiteWolfTargetId(null);
    onSubmitNightAction(currentPlayer.id, payload);
  };

  const wolfTeammatesText =
    scopedView?.wolfTeammates && scopedView.wolfTeammates.length > 0
      ? t("werewolfTeammates", {
          names: scopedView.wolfTeammates.map((w) => w.name).join(", "),
        })
      : t("loneWerewolf");

  const cardSurfaceStyle = [
    styles.infoCard,
    {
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
            message={t("loverNoticeMsg")}
            tornEdge={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />
        )}
      </View>

      {/* 1. Passive & Exhausted Roles (Anti-Tell Night Watch Decoy) */}
      {(scopedView?.roleId === "villager" ||
        scopedView?.roleId === "hunter" ||
        scopedView?.roleId === "lycan" ||
        scopedView?.roleId === "mayor" ||
        scopedView?.roleId === "fool" ||
        scopedView?.roleId === "jester" ||
        scopedView?.roleId === "hangman" ||
        scopedView?.roleId === "noble" ||
        (scopedView?.roleId === "priest" && !scopedView?.hasPriestAction) ||
        (scopedView?.roleId === "cupid" && !scopedView?.hasCupidAction) ||
        (scopedView?.roleId === "bear" && !scopedView?.hasBearAction) ||
        (scopedView?.roleId === "raven" && !scopedView?.hasRavenAction)) && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
            {t("villagerWatchTitle")}
          </Text>
          <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
            {t("villagerWatchPrompt")}
          </Text>
          <View style={{ gap: spacing.xs + 2 }}>
            {renderTargetRow({
              key: "decoy-rest",
              label: t("villagerWatchOptionRest"),
              isSelected: decoyChoice === "rest",
              tone: "gold",
              icon: "moon",
              onPress: () => setDecoyChoice("rest"),
            })}
            {renderTargetRow({
              key: "decoy-listen",
              label: t("villagerWatchOptionListen"),
              isSelected: decoyChoice === "listen",
              tone: "gold",
              icon: "eye",
              onPress: () => setDecoyChoice("listen"),
            })}
          </View>
          {decoyChoice && (
            <Text style={[type.caption, { color: colors.goldOnSurface, textAlign }]}>
              {t("villagerWatchDone")}
            </Text>
          )}
        </View>
      )}

      {/* 2. Werewolf Pack */}
      {isWolf && (
        <View style={cardSurfaceStyle}>
          <View
            style={{
              gap: spacing.xs,
              padding: spacing.sm + 2,
              borderRadius: radii.md,
              borderWidth: borders.hairline,
              borderColor: colors.factions.werewolfDanger.border,
              backgroundColor: colors.factions.werewolfDanger.bg,
            }}
          >
            <View
              style={[
                styles.inlineRow,
                { flexDirection: rowDirection, gap: spacing.xs },
              ]}
            >
              <StorybookIcon
                name="wolf"
                size={16}
                color={colors.factions.werewolfDanger.text}
              />
              <Text
                style={[
                  type.kicker,
                  { color: colors.factions.werewolfDanger.text, textAlign },
                ]}
              >
                {t("packmatesSectionTitle")}
              </Text>
            </View>
            {scopedView?.wolfTeammates && scopedView.wolfTeammates.length > 0 ? (
              <View
                style={[
                  styles.chipWrap,
                  { flexDirection: rowDirection, gap: spacing.xs },
                ]}
              >
                {scopedView.wolfTeammates.map((mate) => (
                  <StatusChip
                    key={mate.id}
                    label={mate.name}
                    tone="danger"
                    icon="wolf"
                    pageMode={STORYBOOK_MODES.NIGHT}
                  />
                ))}
              </View>
            ) : (
              <Text
                style={[
                  type.bodyStrong,
                  { color: colors.factions.werewolfDanger.text, textAlign },
                ]}
              >
                {t("loneWerewolf")}
              </Text>
            )}
          </View>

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
                  <View
                    style={[
                      styles.inlineRow,
                      { flexDirection: rowDirection, gap: spacing.xs },
                    ]}
                  >
                    <Pressable
                      onPress={() => setFatherWolfInfectMode("pack")}
                      style={[
                        styles.modeBtn,
                        {
                          minHeight: spacing.touchMin - 4,
                          borderRadius: radii.md,
                          borderWidth:
                            fatherWolfInfectMode === "pack"
                              ? borders.medium
                              : borders.hairline,
                          borderColor:
                            fatherWolfInfectMode === "pack"
                              ? colors.goldLeaf
                              : colors.borderStrong,
                          backgroundColor:
                            fatherWolfInfectMode === "pack"
                              ? colors.goldSurface
                              : colors.surfaceElevated,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          type.caption,
                          {
                            color:
                              fatherWolfInfectMode === "pack"
                                ? colors.goldOnSurface
                                : colors.inkPrimary,
                          },
                        ]}
                      >
                        {t("infectPackTargetLabel")}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setFatherWolfInfectMode("specific")}
                      style={[
                        styles.modeBtn,
                        {
                          minHeight: spacing.touchMin - 4,
                          borderRadius: radii.md,
                          borderWidth:
                            fatherWolfInfectMode === "specific"
                              ? borders.medium
                              : borders.hairline,
                          borderColor:
                            fatherWolfInfectMode === "specific"
                              ? colors.goldLeaf
                              : colors.borderStrong,
                          backgroundColor:
                            fatherWolfInfectMode === "specific"
                              ? colors.goldSurface
                              : colors.surfaceElevated,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          type.caption,
                          {
                            color:
                              fatherWolfInfectMode === "specific"
                                ? colors.goldOnSurface
                                : colors.inkPrimary,
                          },
                        ]}
                      >
                        {t("infectSpecificTargetLabel")}
                      </Text>
                    </Pressable>
                  </View>

                  {fatherWolfInfectMode === "pack" ? (
                    <Banner
                      variant="warning"
                      message={t("infectPackTargetDesc")}
                      tornEdge={false}
                      pageMode={STORYBOOK_MODES.NIGHT}
                    />
                  ) : (
                    <>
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
                    </>
                  )}
                </View>
              )}
            </View>
          )}

          {/* Father Wolf Chosen Infection Notice */}
          {scopedView.fatherWolfInfected && (
            <Banner
              variant="warning"
              title={t("alphaChoseInfectTitle")}
              message={t("alphaChoseInfectDesc")}
              tornEdge={false}
              pageMode={STORYBOOK_MODES.NIGHT}
            />
          )}

          {/* Father Wolf Deferred Pack-Target Infection Notice for Other Wolves */}
          {scopedView.fatherWolfDeferredInfect && !scopedView.isFatherWolf && (
            <Banner
              variant="warning"
              message={t("infectPackTargetDesc")}
              tornEdge={false}
              pageMode={STORYBOOK_MODES.NIGHT}
            />
          )}

          {/* Normal Wolf Pack Kill Vote */}
          {!scopedView.fatherWolfInfected &&
            (!scopedView.isFatherWolf ||
              fatherWolfAction === "kill" ||
              fatherWolfInfectMode === "pack") &&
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
                    .filter((target) =>
                      gameState.settings?.wolvesCanTargetOwnTeam === false
                        ? !scopedView.wolfTeammates?.some(
                            (w) => w.id === target.id,
                          ) && target.id !== currentPlayer.id
                        : target.id !== currentPlayer.id,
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
                  {t("wolfIntentChipsTitle")}
                </Text>
                <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
                  {t("wolfIntentChipsSubtitle")}
                </Text>

                <View
                  style={[
                    styles.chipWrap,
                    { flexDirection: rowDirection, gap: spacing.xs + 2 },
                  ]}
                >
                  {WOLF_INTENT_CHIPS.map((chip) => {
                    const isSelected = wolfIntentChip === chip.key;
                    return (
                      <Pressable
                        key={chip.key}
                        onPress={() =>
                          setWolfIntentChip(isSelected ? null : chip.key)
                        }
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        style={({ pressed }) => [
                          styles.intentChip,
                          {
                            flexDirection: rowDirection,
                            minHeight: spacing.touchMin,
                            borderRadius: radii.md,
                            borderWidth: isSelected
                              ? borders.medium
                              : borders.hairline,
                            borderColor: isSelected
                              ? colors.factions.werewolfDanger.border
                              : colors.borderStrong,
                            backgroundColor: isSelected
                              ? colors.factions.werewolfDanger.bg
                              : pressed
                              ? colors.surfacePressed
                              : colors.surfaceElevated,
                            paddingHorizontal: spacing.md,
                            paddingVertical: spacing.xs + 2,
                            gap: spacing.xs,
                          },
                        ]}
                      >
                        <StorybookIcon
                          name={chip.icon}
                          size={15}
                          color={
                            isSelected
                              ? colors.factions.werewolfDanger.text
                              : colors.inkSecondary
                          }
                        />
                        <Text
                          style={[
                            isSelected ? type.bodyStrong : type.body,
                            {
                              color: isSelected
                                ? colors.factions.werewolfDanger.text
                                : colors.inkPrimary,
                            },
                          ]}
                        >
                          {t(chip.labelKey)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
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
                      disabled: Boolean(mysticResult),
                      tone: "neutral",
                      icon: "eye",
                      onPress: () => {
                        if (mysticResult) return;
                        setMysticTargetId(target.id);
                      },
                    }),
                  )}
              </View>
              {mysticTargetId && !mysticResult && (
                <SealButton
                  label={t("revealRoleButton")}
                  icon="eye"
                  showSeal
                  variant="secondary"
                  size="regular"
                  pageMode={STORYBOOK_MODES.NIGHT}
                  onPress={() => {
                    const targetPlayer = gameState.players.find(
                      (p) => p.id === mysticTargetId,
                    );
                    if (!targetPlayer) return;
                    const exactRole = getMysticVisibleRole(targetPlayer);
                    const rDef = getRoleById(exactRole);
                    setMysticResult({
                      targetName: targetPlayer.name,
                      roleName: rDef ? localize(rDef.names) : exactRole,
                    });
                  }}
                />
              )}
            </View>
          )}

          {/* Fallen Angel Curse Action (and private transformation notice) */}
          {scopedView.hasFallenAngelAction && (
            <View
              style={{
                marginTop: spacing.sm,
                borderTopWidth: borders.hairline,
                borderTopColor: colors.divider,
                paddingTop: spacing.md,
                gap: spacing.xs + 2,
              }}
            >
              {scopedView.justFellToFallenAngel && (
                <Banner
                  variant="warning"
                  message={t("guardianAngelFellNotice")}
                  tornEdge={false}
                  pageMode={STORYBOOK_MODES.NIGHT}
                />
              )}
              <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
                {t("fallenAngelCurseTitle")}
              </Text>
              <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
                {t("fallenAngelPrompt")}
              </Text>
              <View style={{ gap: spacing.xs + 2 }}>
                {scopedView.livingTargets.map((target) => {
                  const isConsecutive = scopedView.lastCursedId === target.id;
                  const isSelected = fallenAngelTargetId === target.id;
                  return renderTargetRow({
                    key: `curse_${target.id}`,
                    label: isConsecutive
                      ? `${target.name} (${t("cannotRepeatLastNight")})`
                      : target.name,
                    isSelected,
                    disabled: isConsecutive,
                    tone: "danger",
                    icon: "warning",
                    onPress: () =>
                      setFallenAngelTargetId(isSelected ? null : target.id),
                  });
                })}
              </View>
            </View>
          )}

          {/* White Wolf One-Time Solo Strike */}
          {scopedView.hasWhiteWolfAction && (
            <View
              style={{
                marginTop: spacing.sm,
                borderTopWidth: borders.hairline,
                borderTopColor: colors.divider,
                paddingTop: spacing.md,
                gap: spacing.xs + 2,
              }}
            >
              <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
                {t("whiteWolfStrikeTitle")}
              </Text>
              <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
                {t("whiteWolfStrikePrompt")}
              </Text>
              <View style={{ gap: spacing.xs + 2 }}>
                {scopedView.livingTargets.map((target) => {
                  const isSelected = whiteWolfTargetId === target.id;
                  return renderTargetRow({
                    key: `ww_${target.id}`,
                    label: target.name,
                    isSelected,
                    tone: "danger",
                    icon: "swords",
                    onPress: () =>
                      setWhiteWolfTargetId(isSelected ? null : target.id),
                  });
                })}
              </View>
            </View>
          )}
        </View>
      )}

      {/* 3b. Detective Investigation (Locked Confirm-to-Reveal) */}
      {scopedView?.roleId === "detective" && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
            {t("detectiveSelectTwoPrompt")}
          </Text>
          {detectiveResult && (
            <Banner
              variant={detectiveResult.sameTeam ? "success" : "warning"}
              message={
                detectiveResult.sameTeam
                  ? t("detectiveResultSameTeam", {
                      a: detectiveResult.targetAName,
                      b: detectiveResult.targetBName,
                    })
                  : t("detectiveResultDifferentTeam", {
                      a: detectiveResult.targetAName,
                      b: detectiveResult.targetBName,
                    })
              }
              tornEdge={false}
              pageMode={STORYBOOK_MODES.NIGHT}
            />
          )}
          <View style={{ gap: spacing.xs + 2 }}>
            {scopedView.livingTargets
              .filter((target) => target.id !== currentPlayer.id)
              .map((target) => {
                const isSelected = detectiveTargets.includes(target.id);
                return renderTargetRow({
                  key: `det_${target.id}`,
                  label: target.name,
                  isSelected,
                  disabled: Boolean(detectiveResult),
                  tone: "gold",
                  icon: "eye",
                  onPress: () => {
                    if (detectiveResult) return;
                    setDetectiveTargets((prev) => {
                      if (prev.includes(target.id)) {
                        return prev.filter((id) => id !== target.id);
                      }
                      if (prev.length >= 2) return [prev[1], target.id];
                      return [...prev, target.id];
                    });
                  },
                });
              })}
          </View>
          {detectiveTargets.length === 2 && !detectiveResult && onCompareDetective && (
            <SealButton
              label={t("detectiveCompareButton")}
              icon="eye"
              showSeal
              variant="secondary"
              size="regular"
              pageMode={STORYBOOK_MODES.NIGHT}
              onPress={() => {
                const res = onCompareDetective(
                  currentPlayer.id,
                  detectiveTargets[0],
                  detectiveTargets[1],
                );
                if (res?.success && res.detectiveResult) {
                  setDetectiveResult(res.detectiveResult);
                } else if (res?.error) {
                  setErrorMsg(res.error);
                }
              }}
            />
          )}
        </View>
      )}

      {/* 3c. Guardian Angel Shield */}
      {scopedView?.roleId === "guardianAngel" && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
            {t("guardianAngelShieldTitle")}
          </Text>
          <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
            {t("guardianAngelPrompt")}
          </Text>
          <View style={{ gap: spacing.xs + 2 }}>
            {scopedView.livingTargets.map((target) => {
              const isConsecutive = scopedView.lastShieldedId === target.id;
              const isSelected = guardianAngelTargetId === target.id;
              return renderTargetRow({
                key: `ga_${target.id}`,
                label: isConsecutive
                  ? `${target.name} (${t("cannotRepeatLastNight")})`
                  : target.name,
                isSelected,
                disabled: isConsecutive,
                tone: "gold",
                icon: "shield",
                onPress: () =>
                  setGuardianAngelTargetId(isSelected ? null : target.id),
              });
            })}
          </View>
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
                  isSelected: (isWolf ? specialTargetId : selectedTargetId) === target.id,
                  disabled: Boolean(investigationCard),
                  tone: "gold",
                  icon: "eye",
                  onPress: () =>
                    isWolf
                      ? !investigationCard && setSpecialTargetId(target.id)
                      : handleSelectTarget(target.id),
                }),
              )}
          </View>
          {(isWolf ? specialTargetId : selectedTargetId) && !investigationCard && (
            <SealButton
              label={t("revealVisionButton")}
              icon="eye"
              showSeal
              variant="primary"
              size="regular"
              pageMode={STORYBOOK_MODES.NIGHT}
              onPress={() => {
                const tid = isWolf ? specialTargetId : selectedTargetId;
                if (!tid || investigationCard) return;
                const res = onInvestigate(currentPlayer.id, tid);
                if (res?.success && res.investigation) {
                  setInvestigationCard(res.investigation);
                }
              }}
            />
          )}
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
                isSelected: (isWolf ? specialTargetId : selectedTargetId) === target.id,
                disabled: isRestricted,
                tone: "gold",
                icon: "shield",
                onPress: () =>
                  isWolf
                    ? setSpecialTargetId(target.id)
                    : handleSelectTarget(target.id),
              });
            })}
          </View>
        </View>
      )}

      {/* 5. Witch Potions (Order-Independent Conditional Heal) */}
      {scopedView?.roleId === "witch" && (
        <View style={cardSurfaceStyle}>
          {(scopedView.healingPotions ?? 1) > 0 ? (
            <View style={{ gap: spacing.xs }}>
              <Banner
                variant="info"
                title={
                  scopedView.conditionalWitchHeal
                    ? t("witchConditionalHealPrompt")
                    : undefined
                }
                message={
                  scopedView.conditionalWitchHeal
                    ? t("witchConditionalHealNote")
                    : scopedView.hasSuccessfulWolfKill
                    ? t("witchVictimPartialNotification") ||
                      "A player was mortally wounded by the wolves tonight."
                    : t("witchNoVictim") ||
                      "No player was killed by the wolves tonight."
                }
                tornEdge={false}
                pageMode={STORYBOOK_MODES.NIGHT}
              />
              {(scopedView.conditionalWitchHeal ||
                scopedView.hasSuccessfulWolfKill) && (
                <SealButton
                  label={
                    witchHeal
                      ? scopedView.conditionalWitchHeal
                        ? t("witchConditionalHealSelected")
                        : t("savingVictimAnonymous") || "Revival Potion Selected"
                      : scopedView.conditionalWitchHeal
                      ? t("witchConditionalHealButton")
                      : t("saveVictimAnonymous") || "Use Healing Potion to Revive"
                  }
                  icon={witchHeal ? "check" : "potion"}
                  onPress={() => {
                    const nextHeal = !witchHeal;
                    setWitchHeal(nextHeal);
                    if (nextHeal) {
                      setWitchPoisonTargetId(null);
                    }
                  }}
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
                  onPress: () => {
                    const nextPoison = isSelected ? null : target.id;
                    setWitchPoisonTargetId(nextPoison);
                    if (nextPoison) {
                      setWitchHeal(false);
                    }
                  },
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
              ? t("bearDangerDesc")
              : t("bearSafeDesc")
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
                  "Choose any living player. If they die, you will transform into a Werewolf."}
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
                  ? t("wildChildTransformedMsg")
                  : t("wildChildProtectedMsg")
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
                    disabled: Boolean(foxResult),
                    tone: "gold",
                    icon: "eye",
                    onPress: () => {
                      if (foxResult) return;
                      setFoxTargets([left.id, target.id, right.id]);
                    },
                  });
                })}
              </View>
              {foxTargets.length === 3 && !foxResult && (
                <SealButton
                  label={t("sniffTrioButton")}
                  icon="eye"
                  showSeal
                  variant="primary"
                  size="regular"
                  pageMode={STORYBOOK_MODES.NIGHT}
                  onPress={() => {
                    const hasWolf = foxTargets.some((tid) => {
                      const p = gameState.players.find((pl) => pl.id === tid);
                      return p && getFoxVisibleTeam(p) === TEAMS.WEREWOLF;
                    });
                    setFoxResult(hasWolf ? "wolf_detected" : "all_innocent");
                  }}
                />
              )}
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

      {/* 10. Raven Curse (only at night when setting is "During the night" / before_votes) */}
      {scopedView?.roleId === "raven" && scopedView.hasRavenAction && (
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
                    disabled: Boolean(investigationCard),
                    tone: "gold",
                    icon: "eye",
                    onPress: () => {
                      if (investigationCard) return;
                      setSelectedTargetId(target.id);
                    },
                  }),
                )}
              {selectedTargetId && !investigationCard && (
                <SealButton
                  label={t("revealVisionButton")}
                  icon="eye"
                  showSeal
                  variant="primary"
                  size="regular"
                  pageMode={STORYBOOK_MODES.NIGHT}
                  onPress={() => {
                    const targetPlayer = gameState.players.find(
                      (p) => p.id === selectedTargetId,
                    );
                    if (!targetPlayer) return;
                    const resultTeam = getSeerVisibleTeam(targetPlayer);
                    setInvestigationCard({
                      targetName: targetPlayer.name,
                      resultTeam,
                    });
                  }}
                />
              )}
            </View>
          )}

          {scopedView.threeFacedPersona === "witch" && (
            <View style={{ gap: spacing.sm }}>
              {(scopedView.healingPotions ?? 1) > 0 &&
                (scopedView.conditionalWitchHeal ||
                  scopedView.hasSuccessfulWolfKill) && (
                  <View style={{ gap: spacing.xs }}>
                    <Banner
                      variant={
                        scopedView.conditionalWitchHeal ? "info" : "error"
                      }
                      title={
                        scopedView.conditionalWitchHeal
                          ? t("witchConditionalHealPrompt")
                          : undefined
                      }
                      message={
                        scopedView.conditionalWitchHeal
                          ? t("witchConditionalHealNote")
                          : t("witchVictimPartialNotification") ||
                            "A player was mortally wounded by the wolves tonight."
                      }
                      tornEdge={false}
                      pageMode={STORYBOOK_MODES.NIGHT}
                    />
                    <SealButton
                      label={
                        witchHeal
                          ? scopedView.conditionalWitchHeal
                            ? t("witchConditionalHealSelected")
                            : t("savingVictimAnonymous") ||
                              "Revival Potion Selected"
                          : scopedView.conditionalWitchHeal
                          ? t("witchConditionalHealButton")
                          : t("saveVictimAnonymous") ||
                            "Use Healing Potion to Revive"
                      }
                      icon={witchHeal ? "check" : "potion"}
                      onPress={() => {
                        const nextHeal = !witchHeal;
                        setWitchHeal(nextHeal);
                        if (nextHeal) {
                          setWitchPoisonTargetId(null);
                        }
                      }}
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
                      onPress: () => {
                        const nextPoison = isSelected ? null : target.id;
                        setWitchPoisonTargetId(nextPoison);
                        if (nextPoison) {
                          setWitchHeal(false);
                        }
                      },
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
          message={t("littleGirlPeekDesc")}
          tornEdge={false}
          pageMode={STORYBOOK_MODES.NIGHT}
        />
      )}

      {/* 13. Priest Holy Water (One-Time Optional Action) */}
      {scopedView?.roleId === "priest" && scopedView.hasPriestAction && (
        <View style={cardSurfaceStyle}>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>
            {t("priestHolyWaterTitle")}
          </Text>
          <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
            {t("priestHolyWaterDesc")}
          </Text>
          <View style={{ gap: spacing.xs + 2 }}>
            {scopedView.livingTargets
              ?.filter((target) => target.id !== currentPlayer.id)
              .map((target) => {
                const isSelected = (isWolf ? specialTargetId : selectedTargetId) === target.id;
                return renderTargetRow({
                  key: target.id,
                  label: target.name,
                  isSelected,
                  tone: "gold",
                  icon: "shield",
                  onPress: () =>
                    isWolf
                      ? setSpecialTargetId(isSelected ? null : target.id)
                      : setSelectedTargetId(isSelected ? null : target.id),
                });
              })}
          </View>
          {!selectedTargetId && (
            <Text style={[type.caption, { color: colors.inkMuted, textAlign }]}>
              {t("priestSkipOption")}
            </Text>
          )}
        </View>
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
        isLoneWolf ||
        (scopedView?.isFatherWolf &&
          fatherWolfAction === "infect" &&
          fatherWolfInfectMode === "specific") ? (
          <SealButton
            label={t("confirmAndPassWolf")}
            icon="lock"
            showSeal
            onPress={() => {
              const currentTarget =
                selectedTargetId || scopedView?.currentWolfTarget;
              const needsTarget =
                !(
                  scopedView?.isFatherWolf && fatherWolfAction === "infect"
                ) && !currentTarget;
              if (needsTarget) {
                setErrorMsg(t("chooseWolfTarget"));
              } else {
                handleFinishTurn();
              }
            }}
            variant="danger"
            size="large"
            pageMode={STORYBOOK_MODES.NIGHT}
            style={styles.actionBtn}
          />
        ) : wolfStep === "select" ? (
          <SealButton
            label={t("nextPackMessageButton")}
            icon="arrowForward"
            showSeal
            onPress={() => {
              const currentTarget =
                selectedTargetId || scopedView?.currentWolfTarget;
              if (
                !currentTarget &&
                !(
                  scopedView?.isFatherWolf &&
                  fatherWolfAction === "infect" &&
                  fatherWolfInfectMode === "pack"
                )
              ) {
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
  chipWrap: {
    flexWrap: "wrap",
  },
  intentChip: {
    alignItems: "center",
    justifyContent: "center",
  },
  wolfButtonGroup: {
    alignItems: "center",
  },
});

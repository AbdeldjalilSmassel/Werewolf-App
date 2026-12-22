import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  BackHandler,
  Animated,
} from "react-native";
import {
  getCachedReduceMotion,
  isReduceMotionLoaded,
  loadReduceMotionPreference,
} from "../../utils/reduceMotion";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import { useGame } from "../../context/GameContext";
import { GAME_PHASES, GAME_MODES, WINNERS } from "../../game/engine/constants";
import { StorybookIcon } from "../../assets";
import { Page, SealButton, Dialog } from "../../components/storybook";

// Sub-views
import NightIntroView from "./NightIntroView";
import NightActionView from "./NightActionView";
import DaybreakView from "./DaybreakView";
import DiscussionView from "./DiscussionView";
import VotingView from "./VotingView";
import VoteResolutionView from "./VoteResolutionView";
import DeathTriggerView from "./DeathTriggerView";
import GameOverView from "./GameOverView";
import PassPlayNightView from "./PassPlayNightView";
import PassPlayVotingView from "./PassPlayVotingView";
import PassPlayDeathTriggerView from "./PassPlayDeathTriggerView";
import PassPlayMayorElectionView from "./PassPlayMayorElectionView";
import MayorElectionView from "./MayorElectionView";

export default function GameplayScreen({ navigation }) {
  const { t } = useI18n();

  const {
    setup,
    gameState,
    initGameplay,
    engineStartNight,
    engineProceedFromNightIntro,
    engineSubmitNightAction,
    engineProceedToDiscussion,
    engineProceedToHangmanBonusVote,
    engineProceedToVoting,
    engineSubmitVote,
    engineResolveVoting,
    engineSubmitDeathTrigger,
    engineProceedToNextNight,
    engineSetPassPlayHandoffStage,
    engineInvestigatePassPlayTarget,
    engineCompareDetectivePassPlayTargets,
    engineSubmitPassPlayNightAction,
    engineSubmitPassPlayVote,
    engineSkipDay1Vote,
    engineStartMayorElection,
    engineSetMayorElectionCandidates,
    engineSubmitMayorVote,
    engineSubmitPassPlayMayorVote,
    engineResolveMayorElection,
    engineRevealMayor,
    engineProceedFromMayorElection,
    draftSelections,
    updateDraftSelection,
    clearDraftSelection,
    playAgainRandomize,
    playAgainManual,
    resetSetup,
  } = useGame();

  const [leaveModalVisible, setLeaveModalVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(getCachedReduceMotion);
  const phaseFadeAnim = useRef(new Animated.Value(1)).current;

  const phase = gameState?.phase;
  const isPassPlay = gameState?.gameMode === GAME_MODES.PASS_AND_PLAY;
  const isNightPage =
    !gameState ||
    phase === GAME_PHASES.NIGHT_INTRO ||
    phase === GAME_PHASES.NIGHT_ACTION ||
    (phase === GAME_PHASES.GAME_OVER && gameState?.winner === WINNERS.WEREWOLF);
  const pageMode = isNightPage ? STORYBOOK_MODES.NIGHT : STORYBOOK_MODES.DAY;

  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    motion,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode);

  const currentActionDef =
    gameState?.currentNightActions?.[gameState?.currentNightActionIndex];
  const actionKey = currentActionDef
    ? `${gameState.nightNumber}_${gameState.currentNightActionIndex}_${currentActionDef.roleId}_${currentActionDef.actionType}`
    : "";

  useEffect(() => {
    if (isReduceMotionLoaded()) {
      return () => {
        phaseFadeAnim.stopAnimation();
      };
    }
    let mounted = true;
    loadReduceMotionPreference().then((enabled) => {
      if (mounted) setReduceMotion(Boolean(enabled));
    });
    return () => {
      mounted = false;
      phaseFadeAnim.stopAnimation();
    };
  }, [phaseFadeAnim]);

  // Subtle native-driver Day/Night page fade when phase changes
  useEffect(() => {
    if (reduceMotion || !phase) {
      phaseFadeAnim.setValue(1);
      return;
    }
    phaseFadeAnim.setValue(0.65);
    Animated.timing(phaseFadeAnim, {
      toValue: 1,
      duration: motion.durations.pageTurn,
      useNativeDriver: true,
    }).start();
  }, [phase, pageMode, reduceMotion, phaseFadeAnim, motion.durations.pageTurn]);

  const handleNightDraftChange = useCallback(
    (draft) => {
      if (actionKey) {
        updateDraftSelection(actionKey, draft);
      }
    },
    [actionKey, updateDraftSelection],
  );

  const handleSubmitNightAction = useCallback(
    (payload) => {
      const res = engineSubmitNightAction(payload);
      if (!res || res.success !== false) {
        clearDraftSelection(actionKey);
      }
      return res;
    },
    [actionKey, clearDraftSelection, engineSubmitNightAction],
  );

  const handleReturnToHall = useCallback(() => {
    navigation.navigate("Completion");
  }, [navigation]);

  // Initialize gameplay on first mount if not already present
  useEffect(() => {
    if (!gameState) {
      const initial = initGameplay();
      if (
        initial &&
        (initial.mayorOption || "elected") === "elected"
      ) {
        engineStartMayorElection({ awaitingCandidates: true });
      } else {
        engineStartNight();
      }
    }
  }, [gameState, initGameplay, engineStartNight, engineStartMayorElection]);

  // Auto-return to Narrator Hall once night finishes resolving into Daybreak
  useEffect(() => {
    if (
      !isPassPlay &&
      gameState?.nightResolved &&
      phase === GAME_PHASES.DAYBREAK &&
      (typeof navigation.isFocused !== "function" || navigation.isFocused())
    ) {
      navigation.navigate("Completion");
    }
  }, [isPassPlay, gameState?.nightResolved, phase, navigation]);

  // Intercept back button
  useEffect(() => {
    const onBackPress = () => {
      setLeaveModalVisible(true);
      return true;
    };
    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, []);

  if (!gameState) {
    return (
      <Page pageMode={STORYBOOK_MODES.NIGHT} contentStyle={styles.center}>
        <Text style={[type.section, { color: colors.inkPrimary }]}>
          {t("loadingGame")}
        </Text>
      </Page>
    );
  }

  const { nightNumber, dayNumber, players } = gameState;
  const livingCount = players.filter((p) => p.alive).length;

  const handleConfirmLeave = () => {
    setLeaveModalVisible(false);
    resetSetup();
    navigation.reset({ index: 0, routes: [{ name: "Main" }] });
  };

  const handlePlayAgainRandomize = () => {
    playAgainRandomize();
    navigation.reset({
      index: 1,
      routes: [{ name: "Main" }, { name: "RoleReveal" }],
    });
  };

  const handlePlayAgainManual = () => {
    playAgainManual();
    navigation.reset({
      index: 1,
      routes: [{ name: "Main" }, { name: "ManualRoleAssignment" }],
    });
  };

  const handleViewRoster = () => {
    navigation.navigate("Completion");
  };

  // Localized phase title & woodcut icon
  let phaseTitle = "";
  let phaseIcon = "moon";
  if (phase === GAME_PHASES.NIGHT_INTRO || phase === GAME_PHASES.NIGHT_ACTION) {
    phaseTitle = t("nightPhaseLabel", { number: nightNumber || 1 });
    phaseIcon = "moon";
  } else if (phase === GAME_PHASES.DAYBREAK) {
    phaseTitle = t("phaseMorningLabel", { number: nightNumber || 1 });
    phaseIcon = "sun";
  } else if (phase === GAME_PHASES.MAYOR_ELECTION) {
    phaseTitle = t("mayorElectionTitle");
    phaseIcon = "crown";
  } else if (phase === GAME_PHASES.DISCUSSION) {
    phaseTitle = t("dayPhaseLabel", { number: dayNumber || nightNumber || 1 });
    phaseIcon = "sun";
  } else if (
    phase === GAME_PHASES.VOTING ||
    phase === GAME_PHASES.VOTE_RESOLUTION
  ) {
    phaseTitle = t("phaseTribunalLabel", {
      number: dayNumber || nightNumber || 1,
    });
    phaseIcon = "scales";
  } else if (phase === GAME_PHASES.DEATH_TRIGGER) {
    phaseTitle = t("phaseDyingAction");
    phaseIcon = "swords";
  } else if (phase === GAME_PHASES.GAME_OVER) {
    phaseTitle = t("phaseGameOver");
    phaseIcon = "crown";
  }

  return (
    <Page pageMode={pageMode} padded={false}>
      {/* Top Gameplay Chapter Bar */}
      <View
        style={[
          styles.topBar,
          elevation.card,
          {
            flexDirection: rowDirection,
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            borderWidth: borders.hairline,
            borderRadius: radii.md,
            marginHorizontal: spacing.lg,
            marginTop: spacing.sm,
            marginBottom: spacing.xs,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: spacing.sm,
          },
        ]}
      >
        <View
          style={[
            styles.phaseInfoRow,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          <View
            style={[
              styles.phaseMedallion,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name={phaseIcon}
              size={18}
              color={colors.goldOnSurface}
            />
          </View>
          <View style={styles.phaseInfo}>
            <Text
              style={[
                type.section,
                { color: colors.inkPrimary, textAlign },
              ]}
              numberOfLines={1}
            >
              {phaseTitle}
            </Text>
            <Text
              style={[
                type.caption,
                { color: colors.goldInk, textAlign },
              ]}
              numberOfLines={1}
            >
              {t("livingSurvivorsCount", { count: livingCount })}
            </Text>
          </View>
        </View>

        <SealButton
          label={t("close")}
          variant="secondary"
          size="compact"
          pageMode={pageMode}
          onPress={() => setLeaveModalVisible(true)}
          style={styles.exitBtn}
        />
      </View>

      {/* Main Phase View with subtle native-driver fade */}
      <Animated.View style={[styles.viewContainer, { opacity: phaseFadeAnim }]}>
        {phase === GAME_PHASES.NIGHT_INTRO && (
          <NightIntroView
            nightNumber={nightNumber}
            onProceed={engineProceedFromNightIntro}
          />
        )}

        {phase === GAME_PHASES.NIGHT_ACTION &&
          (isPassPlay ? (
            <PassPlayNightView
              gameState={gameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitNightAction={engineSubmitPassPlayNightAction}
              onInvestigate={engineInvestigatePassPlayTarget}
              onCompareDetective={engineCompareDetectivePassPlayTargets}
            />
          ) : currentActionDef ? (
            <NightActionView
              key={actionKey}
              actionKey={actionKey}
              gameState={gameState}
              currentActionDef={currentActionDef}
              witchVictimInfo={
                gameState?.settings?.witchVictimInfo ||
                setup?.settings?.witchVictimInfo ||
                "full"
              }
              initialDraft={draftSelections?.[actionKey]}
              onDraftChange={handleNightDraftChange}
              onSubmitAction={handleSubmitNightAction}
              onReturnToHall={handleReturnToHall}
            />
          ) : null)}

        {phase === GAME_PHASES.DAYBREAK && (
          <DaybreakView
            gameState={gameState}
            onProceedToDiscussion={() => {
              if (
                !gameState.nightResults?.nobleSkipDay &&
                (gameState.mayorOption || "elected") !== "role" &&
                (gameState.nightNumber === 1 || gameState.dayNumber === 1) &&
                !gameState.mayorPlayerId
              ) {
                engineStartMayorElection();
              } else {
                engineProceedToDiscussion();
              }
            }}
          />
        )}

        {phase === GAME_PHASES.MAYOR_ELECTION &&
          (isPassPlay ? (
            <PassPlayMayorElectionView
              gameState={gameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSetCandidates={engineSetMayorElectionCandidates}
              onSubmitVote={engineSubmitPassPlayMayorVote}
              onProceedToDiscussion={engineProceedFromMayorElection}
            />
          ) : (
            <MayorElectionView
              gameState={gameState}
              onSetCandidates={engineSetMayorElectionCandidates}
              onSubmitVote={engineSubmitMayorVote}
              onResolveElection={engineResolveMayorElection}
              onProceedToDiscussion={engineProceedFromMayorElection}
            />
          ))}

        {phase === GAME_PHASES.DISCUSSION && (
          <DiscussionView
            gameState={gameState}
            onProceedToVoting={engineProceedToVoting}
            onSkipDay1Vote={engineSkipDay1Vote}
            onRevealMayor={isPassPlay ? null : engineRevealMayor}
          />
        )}

        {phase === GAME_PHASES.VOTING &&
          (isPassPlay ? (
            <PassPlayVotingView
              gameState={gameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitVote={engineSubmitPassPlayVote}
              onRevealMayor={engineRevealMayor}
            />
          ) : (
            <VotingView
              gameState={gameState}
              onSubmitVote={engineSubmitVote}
              onResolveVoting={engineResolveVoting}
              onRevealMayor={engineRevealMayor}
            />
          ))}

        {phase === GAME_PHASES.VOTE_RESOLUTION && (
          <VoteResolutionView
            gameState={gameState}
            onProceedToNextNight={engineProceedToNextNight}
            onProceedToHangmanBonusVote={engineProceedToHangmanBonusVote}
          />
        )}

        {phase === GAME_PHASES.DEATH_TRIGGER &&
          (isPassPlay ? (
            <PassPlayDeathTriggerView
              gameState={gameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitDeathTrigger={engineSubmitDeathTrigger}
            />
          ) : (
            <DeathTriggerView
              key={`${gameState.activeDeathTrigger?.type || "trigger"}_${gameState.activeDeathTrigger?.hunterId || gameState.activeDeathTrigger?.mayorId || "none"}`}
              gameState={gameState}
              activeTrigger={gameState.activeDeathTrigger}
              onSubmitDeathTrigger={engineSubmitDeathTrigger}
            />
          ))}

        {phase === GAME_PHASES.GAME_OVER && (
          <GameOverView
            gameState={gameState}
            onPlayAgain={handlePlayAgainRandomize}
            onPlayAgainRandomize={handlePlayAgainRandomize}
            onPlayAgainManual={handlePlayAgainManual}
            onViewRoster={isPassPlay ? null : handleViewRoster}
            onReturnHome={handleConfirmLeave}
          />
        )}
      </Animated.View>

      {/* Leave Confirmation Dialog */}
      <Dialog
        visible={leaveModalVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        destructive
        pageMode={pageMode}
        onConfirm={handleConfirmLeave}
        onCancel={() => setLeaveModalVisible(false)}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  topBar: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  phaseInfoRow: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
  phaseMedallion: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  phaseInfo: {
    flex: 1,
    minWidth: 0,
  },
  exitBtn: {
    minWidth: 72,
    flexShrink: 0,
  },
  viewContainer: {
    flex: 1,
  },
});

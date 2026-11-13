import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, BackHandler } from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { useGame } from "../../context/GameContext";
import { GAME_PHASES, GAME_MODES, WINNERS } from "../../game/engine/constants";
import ScreenContainer from "../../components/ScreenContainer";
import GameButton from "../../components/GameButton";
import ConfirmDialog from "../../components/ConfirmDialog";
import GothicIcon from "../../components/GothicIcon";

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
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const {
    setup,
    gameState,
    initGameplay,
    engineStartNight,
    engineProceedFromNightIntro,
    engineSubmitNightAction,
    engineProceedToDiscussion,
    engineProceedToVoting,
    engineSubmitVote,
    engineResolveVoting,
    engineSubmitDeathTrigger,
    engineProceedToNextNight,
    engineSetPassPlayHandoffStage,
    engineInvestigatePassPlayTarget,
    engineSubmitPassPlayNightAction,
    engineSubmitPassPlayVote,
    engineStartMayorElection,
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

  const phase = gameState?.phase;
  const isPassPlay = gameState?.gameMode === GAME_MODES.PASS_AND_PLAY;
  const currentActionDef =
    gameState?.currentNightActions?.[gameState?.currentNightActionIndex];
  const actionKey = currentActionDef
    ? `${gameState.nightNumber}_${gameState.currentNightActionIndex}_${currentActionDef.roleId}_${currentActionDef.actionType}`
    : "";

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
      initGameplay();
      engineStartNight();
    }
  }, [gameState, initGameplay, engineStartNight]);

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
      <ScreenContainer style={styles.center} phase="twilight">
        <Text style={[styles.loadingText, { color: colors.textPrimary }]}>
          Loading Game...
        </Text>
      </ScreenContainer>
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
    navigation.reset({ index: 1, routes: [{ name: "Main" }, { name: "RoleReveal" }] });
  };

  const handlePlayAgainManual = () => {
    playAgainManual();
    navigation.reset({ index: 1, routes: [{ name: "Main" }, { name: "ManualRoleAssignment" }] });
  };

  const handleViewRoster = () => {
    navigation.navigate("Completion");
  };

  // Select dynamic backdrop lighting mood
  let containerPhase = "night";
  if (phase === GAME_PHASES.NIGHT_INTRO || phase === GAME_PHASES.NIGHT_ACTION) {
    containerPhase = "night";
  } else if (phase === GAME_PHASES.DAYBREAK) {
    containerPhase = "day";
  } else if (phase === GAME_PHASES.DISCUSSION || phase === GAME_PHASES.MAYOR_ELECTION) {
    containerPhase = "day";
  } else if (
    phase === GAME_PHASES.VOTING ||
    phase === GAME_PHASES.VOTE_RESOLUTION ||
    phase === GAME_PHASES.DEATH_TRIGGER
  ) {
    containerPhase = "trial";
  } else if (phase === GAME_PHASES.GAME_OVER) {
    containerPhase = gameState?.winner === WINNERS.WEREWOLF ? "wolfWin" : "win";
  }

  // Phase title & icon helper
  let phaseTitle = "";
  let phaseIcon = "moon";
  if (phase === GAME_PHASES.NIGHT_INTRO || phase === GAME_PHASES.NIGHT_ACTION) {
    phaseTitle = `NIGHT ${nightNumber || 1}`;
    phaseIcon = "moon";
  } else if (phase === GAME_PHASES.DAYBREAK) {
    phaseTitle = `MORNING ${nightNumber || 1}`;
    phaseIcon = "sun";
  } else if (phase === GAME_PHASES.MAYOR_ELECTION) {
    phaseTitle = "MAYOR ELECTION";
    phaseIcon = "crown";
  } else if (phase === GAME_PHASES.DISCUSSION) {
    phaseTitle = `DAY ${dayNumber || nightNumber || 1}`;
    phaseIcon = "speech";
  } else if (phase === GAME_PHASES.VOTING || phase === GAME_PHASES.VOTE_RESOLUTION) {
    phaseTitle = `TRIBUNAL ${dayNumber || nightNumber || 1}`;
    phaseIcon = "scales";
  } else if (phase === GAME_PHASES.DEATH_TRIGGER) {
    phaseTitle = "DYING ACTION";
    phaseIcon = "bow";
  } else if (phase === GAME_PHASES.GAME_OVER) {
    phaseTitle = "GAME OVER";
    phaseIcon = "trophy";
  }

  return (
    <ScreenContainer style={styles.container} phase={containerPhase}>
      {/* Top Gameplay Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <View
          style={[
            styles.phaseInfoRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <GothicIcon
            name={phaseIcon}
            size={18}
            color={colors.primary}
            medallion
            variant="gold"
          />
          <View style={styles.phaseInfo}>
            <Text
              style={[
                styles.phaseTitle,
                type.card,
                { color: colors.primary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {phaseTitle}
            </Text>
            <Text
              style={[
                styles.livingCount,
                type.caption,
                { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              ◈ {livingCount} LIVING SURVIVORS ◈
            </Text>
          </View>
        </View>

        <GameButton
          label={t("close")}
          variant="iron"
          size="compact"
          onPress={() => setLeaveModalVisible(true)}
          style={styles.exitBtn}
        />
      </View>

      {/* Main Phase View */}
      <View style={styles.viewContainer}>
        {phase === GAME_PHASES.NIGHT_INTRO && (
          <NightIntroView
            nightNumber={nightNumber}
            onProceed={engineProceedFromNightIntro}
          />
        )}

        {phase === GAME_PHASES.NIGHT_ACTION && (
          isPassPlay ? (
            <PassPlayNightView
              gameState={gameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitNightAction={engineSubmitPassPlayNightAction}
              onInvestigate={engineInvestigatePassPlayTarget}
            />
          ) : currentActionDef ? (
            <NightActionView
              key={actionKey}
              actionKey={actionKey}
              gameState={gameState}
              currentActionDef={currentActionDef}
              witchVictimInfo={gameState?.settings?.witchVictimInfo || setup?.settings?.witchVictimInfo || "full"}
              initialDraft={draftSelections?.[actionKey]}
              onDraftChange={handleNightDraftChange}
              onSubmitAction={handleSubmitNightAction}
              onReturnToHall={handleReturnToHall}
            />
          ) : null
        )}

        {phase === GAME_PHASES.DAYBREAK && (
          <DaybreakView
            gameState={gameState}
            onProceedToDiscussion={() => {
              if (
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

        {phase === GAME_PHASES.MAYOR_ELECTION && (
          isPassPlay ? (
            <PassPlayMayorElectionView
              gameState={gameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitVote={engineSubmitPassPlayMayorVote}
              onProceedToDiscussion={engineProceedFromMayorElection}
            />
          ) : (
            <MayorElectionView
              gameState={gameState}
              onSubmitVote={engineSubmitMayorVote}
              onResolveElection={engineResolveMayorElection}
              onProceedToDiscussion={engineProceedFromMayorElection}
            />
          )
        )}

        {phase === GAME_PHASES.DISCUSSION && (
          <DiscussionView
            gameState={gameState}
            onProceedToVoting={engineProceedToVoting}
            onRevealMayor={engineRevealMayor}
          />
        )}

        {phase === GAME_PHASES.VOTING && (
          isPassPlay ? (
            <PassPlayVotingView
              gameState={gameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitVote={engineSubmitPassPlayVote}
            />
          ) : (
            <VotingView
              gameState={gameState}
              onSubmitVote={engineSubmitVote}
              onResolveVoting={engineResolveVoting}
              onRevealMayor={engineRevealMayor}
            />
          )
        )}

        {phase === GAME_PHASES.VOTE_RESOLUTION && (
          <VoteResolutionView
            gameState={gameState}
            onProceedToNextNight={engineProceedToNextNight}
          />
        )}

        {phase === GAME_PHASES.DEATH_TRIGGER && (
          isPassPlay ? (
            <PassPlayDeathTriggerView
              gameState={gameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitDeathTrigger={engineSubmitDeathTrigger}
            />
          ) : (
            <DeathTriggerView
              key={gameState.activeDeathTrigger?.hunterId || "trigger"}
              gameState={gameState}
              activeTrigger={gameState.activeDeathTrigger}
              onSubmitDeathTrigger={engineSubmitDeathTrigger}
            />
          )
        )}

        {phase === GAME_PHASES.GAME_OVER && (
          <GameOverView
            gameState={gameState}
            onPlayAgain={handlePlayAgainRandomize}
            onPlayAgainRandomize={handlePlayAgainRandomize}
            onPlayAgainManual={handlePlayAgainManual}
            onViewRoster={handleViewRoster}
            onReturnHome={handleConfirmLeave}
          />
        )}
      </View>

      {/* Leave Confirmation Dialog */}
      <ConfirmDialog
        visible={leaveModalVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        onConfirm={handleConfirmLeave}
        onCancel={() => setLeaveModalVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingVertical: spacing.sm },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { fontSize: 18, fontWeight: "700" },
  topBar: {
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
    ...gothicElevation.low,
  },
  phaseInfoRow: {
    flex: 1,
    alignItems: "center",
    gap: spacing.sm,
  },
  phaseInfo: { flex: 1 },
  phaseTitle: { fontSize: 17, fontWeight: "900", letterSpacing: 1.2 },
  livingCount: { fontWeight: "700", letterSpacing: 0.8, marginTop: 1 },
  topBarRight: { flexDirection: "row", alignItems: "center" },
  hallBtn: { minWidth: 70 },
  exitBtn: { minWidth: 70 },
  viewContainer: { flex: 1 },
});

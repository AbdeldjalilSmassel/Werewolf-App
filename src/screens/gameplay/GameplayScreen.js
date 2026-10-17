import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, BackHandler } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { useGame } from "../../context/GameContext";
import { GAME_PHASES, GAME_MODES, WINNERS, HANDOFF_STAGES } from "../../game/engine/constants";
import ScreenContainer from "../../components/ScreenContainer";
import GameButton from "../../components/GameButton";
import ConfirmDialog from "../../components/ConfirmDialog";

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
    engineProceedFromMayorElection,
    resetSetup,
    assignments,
  } = useGame();

  const [leaveModalVisible, setLeaveModalVisible] = useState(false);

  // Initialize gameplay on first mount if not already present
  useEffect(() => {
    if (!gameState && assignments && assignments.length > 0) {
      initGameplay();
      engineStartNight();
    }
  }, [gameState, assignments, initGameplay, engineStartNight]);

  // Intercept back button
  useEffect(() => {
    const onBackPress = () => {
      setLeaveModalVisible(true);
      return true;
    };
    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, []);

  const fallbackGameState = {
    phase: GAME_PHASES.NIGHT_INTRO,
    nightNumber: 1,
    dayNumber: 0,
    gameMode: GAME_MODES.NARRATOR,
    players: [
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
    ],
    currentNightActions: [
      { roleId: "werewolf", type: "kill" },
      { roleId: "seer", type: "investigate" },
      { roleId: "witch", type: "potion" },
    ],
    currentNightActionIndex: 0,
  };

  const activeGameState = gameState || fallbackGameState;
  const { phase, nightNumber, dayNumber, players } = activeGameState;
  const livingCount = players.filter((p) => p.alive).length;
  const isPassPlay = activeGameState.gameMode === GAME_MODES.PASS_AND_PLAY;
  const currentActionDef =
    activeGameState.currentNightActions?.[activeGameState.currentNightActionIndex];

  const handleConfirmLeave = () => {
    setLeaveModalVisible(false);
    resetSetup();
    navigation.reset({ index: 0, routes: [{ name: "Main" }] });
  };

  const handlePlayAgain = () => {
    initGameplay();
    engineStartNight();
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
    containerPhase = activeGameState?.winner === WINNERS.WEREWOLF ? "werewolfWin" : "villageWin";
  }

  // Phase title helper
  let phaseTitle = "";
  if (phase === GAME_PHASES.NIGHT_INTRO || phase === GAME_PHASES.NIGHT_ACTION) {
    phaseTitle = `✨ Nocturnal Phase Ritual ✨`;
  } else if (phase === GAME_PHASES.DAYBREAK) {
    phaseTitle = `☀️ Morning Has Broken`;
  } else if (phase === GAME_PHASES.MAYOR_ELECTION) {
    phaseTitle = `🎖️ Mayor Election`;
  } else if (phase === GAME_PHASES.DISCUSSION) {
    phaseTitle = `🗣️ Day Discussion`;
  } else if (phase === GAME_PHASES.VOTING || phase === GAME_PHASES.VOTE_RESOLUTION) {
    phaseTitle = `⚖️ Village Tribunal`;
  } else if (phase === GAME_PHASES.DEATH_TRIGGER) {
    phaseTitle = "🏹 Dying Vengeance";
  } else if (phase === GAME_PHASES.GAME_OVER) {
    phaseTitle = "🏆 Game Over";
  }

  const isGameOver = phase === GAME_PHASES.GAME_OVER;

  return (
    <ScreenContainer
      style={styles.container}
      phase={containerPhase}
      withBackdrop={!isGameOver}
    >
      {/* Top Gameplay Bar (Hidden on GameOver for full victory immersion) */}
      {!isGameOver && (
        <View
          style={[
            styles.topBar,
            {
              backgroundColor: "rgba(14, 20, 29, 0.95)",
              borderColor: colors.border,
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
        <GameButton
          label="←"
          variant="iron"
          size="compact"
          onPress={() => setLeaveModalVisible(true)}
          style={styles.backBtn}
        />

        <View style={styles.topCenterColumn}>
          <Text style={[styles.topGrimoireKicker, type.caption, { color: colors.primary }]}>
            GRIMOIRE RECORD
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.topPhaseTitle,
              type.card,
              { color: colors.textPrimary },
            ]}
          >
            {phaseTitle}
          </Text>
        </View>

        <View style={[styles.profileAvatarCircle, { borderColor: colors.primary }]}>
          <Text style={styles.profileAvatarGlyph}>👤</Text>
        </View>
      </View>
      )}

      {/* Main Phase View */}
      <View style={styles.viewContainer}>
        {phase === GAME_PHASES.NIGHT_INTRO && (
          <NightIntroView
            nightNumber={nightNumber}
            gameState={activeGameState}
            onProceed={engineProceedFromNightIntro}
          />
        )}

        {phase === GAME_PHASES.NIGHT_ACTION && (
          isPassPlay ? (
            <PassPlayNightView
              gameState={activeGameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitNightAction={engineSubmitPassPlayNightAction}
              onInvestigate={engineInvestigatePassPlayTarget}
            />
          ) : currentActionDef ? (
            <NightActionView
              gameState={activeGameState}
              currentActionDef={currentActionDef}
              onSubmitAction={engineSubmitNightAction}
            />
          ) : null
        )}

        {phase === GAME_PHASES.DAYBREAK && (
          <DaybreakView
            gameState={activeGameState}
            onProceedToDiscussion={() => {
              if (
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
              gameState={activeGameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitVote={engineSubmitPassPlayMayorVote}
              onProceedToDiscussion={engineProceedFromMayorElection}
            />
          ) : (
            <MayorElectionView
              gameState={activeGameState}
              onSubmitVote={engineSubmitMayorVote}
              onResolveElection={engineResolveMayorElection}
              onProceedToDiscussion={engineProceedFromMayorElection}
            />
          )
        )}

        {phase === GAME_PHASES.DISCUSSION && (
          <DiscussionView
            gameState={activeGameState}
            onProceedToVoting={engineProceedToVoting}
          />
        )}

        {phase === GAME_PHASES.VOTING && (
          isPassPlay ? (
            <PassPlayVotingView
              gameState={activeGameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitVote={engineSubmitPassPlayVote}
            />
          ) : (
            <VotingView
              gameState={activeGameState}
              onSubmitVote={engineSubmitVote}
              onResolveVoting={engineResolveVoting}
            />
          )
        )}

        {phase === GAME_PHASES.VOTE_RESOLUTION && (
          <VoteResolutionView
            gameState={activeGameState}
            onProceedToNextNight={engineProceedToNextNight}
          />
        )}

        {phase === GAME_PHASES.DEATH_TRIGGER && (
          isPassPlay ? (
            <PassPlayDeathTriggerView
              gameState={activeGameState}
              onSetStage={engineSetPassPlayHandoffStage}
              onSubmitDeathTrigger={engineSubmitDeathTrigger}
            />
          ) : (
            <DeathTriggerView
              gameState={activeGameState}
              activeTrigger={gameState.activeDeathTrigger}
              onSubmitDeathTrigger={engineSubmitDeathTrigger}
            />
          )
        )}

        {phase === GAME_PHASES.GAME_OVER && (
          <GameOverView
            gameState={activeGameState}
            onPlayAgain={handlePlayAgain}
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
  container: {
    flex: 1,
    paddingVertical: spacing.xs,
    maxWidth: 390,
    width: "100%",
    alignSelf: "center",
  },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { fontSize: 18, fontWeight: "700" },
  topBar: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
    height: 52,
  },
  backBtn: {
    minWidth: 42,
    width: 42,
    height: 38,
    paddingHorizontal: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  topCenterColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  topGrimoireKicker: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  topPhaseTitle: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  profileAvatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    backgroundColor: "rgba(224, 122, 95, 0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  profileAvatarGlyph: {
    fontSize: 18,
  },
  viewContainer: { flex: 1 },
});

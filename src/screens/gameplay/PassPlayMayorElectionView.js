import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { HANDOFF_STAGES } from "../../game/engine/constants";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import GothicIcon from "../../components/GothicIcon";

export default function PassPlayMayorElectionView({
  gameState,
  onSetStage,
  onSubmitVote,
  onProceedToDiscussion,
}) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { passPlay, players, mayorElection } = gameState;
  const currentVoterId = passPlay?.handoffQueue?.[passPlay?.handoffIndex];
  const currentVoter = players?.find((p) => p.id === currentVoterId);
  const stage = passPlay?.handoffStage || HANDOFF_STAGES.HANDOFF;

  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Reset selected candidate whenever voter or round changes
  useEffect(() => {
    setSelectedCandidateId(null);
    setErrorMsg(null);
  }, [currentVoterId, mayorElection?.round]);

  // ---------------------------------------------------------------------------
  // Resolved Screen: Public Mayor Announcement
  // ---------------------------------------------------------------------------
  if (mayorElection?.resolved && mayorElection.electedMayorId) {
    const electedMayor = players.find((p) => p.id === mayorElection.electedMayorId);
    return (
      <ScrollView
        contentContainerStyle={styles.centeredContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <GothicCard variant="gold" elevated style={styles.card}>
          <View style={styles.mayorCrest}>
            <GothicIcon name="crown" size={30} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ MILLERS HOLLOW LEADERSHIP ◈
          </Text>
          <Text
            style={[
              styles.title,
              type.screen,
              { color: colors.primary, textAlign: "center" },
            ]}
          >
            {t("mayorElectedTitle").toUpperCase()}
          </Text>

          <Text
            style={[
              styles.name,
              type.title,
              { color: colors.textPrimary, textAlign: "center", marginVertical: spacing.md },
            ]}
          >
            {t("mayorElectedNotice", { name: electedMayor?.name || "" })}
          </Text>

          <GameButton
            label={t("continue")}
            icon="speech"
            onPress={onProceedToDiscussion}
            variant="gold"
            size="large"
            hasOrnaments
            style={styles.actionBtn}
          />
        </GothicCard>
      </ScrollView>
    );
  }

  if (!currentVoter) {
    return null;
  }

  // Eligible candidates for this round
  const candidateIds = mayorElection?.candidates || players.filter((p) => p.alive).map((p) => p.id);
  const eligibleCandidates = players.filter((p) => p.alive && candidateIds.includes(p.id));

  // ---------------------------------------------------------------------------
  // Stage: Handoff
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.HANDOFF) {
    return (
      <ScrollView
        contentContainerStyle={styles.centeredContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <GothicCard variant="dark" elevated style={styles.card}>
          <View style={styles.mayorCrest}>
            <GothicIcon name="crown" size={30} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ MAYOR ELECTION BALLOT ◈
          </Text>
          <Text
            style={[
              styles.name,
              type.h2,
              { color: colors.primary, textAlign: "center" },
            ]}
          >
            {t("givePhoneTo", { name: currentVoter.name })}
          </Text>

          <Text
            style={[
              styles.notice,
              type.body,
              { color: colors.textSecondary, textAlign: "center" },
            ]}
          >
            {t("secretMayorVotingInstructions")}
          </Text>

          <GameButton
            label={t("imReady")}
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
  // Stage: Privacy Confirmation Gate
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.CONFIRM) {
    return (
      <ScrollView
        contentContainerStyle={styles.centeredContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <GothicCard variant="gold" elevated style={styles.card}>
          <View style={styles.mayorCrest}>
            <GothicIcon name="lock" size={30} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ PRIVATE CIVIC BALLOT ◈
          </Text>
          <Text
            style={[
              styles.name,
              type.h2,
              { color: colors.primary, textAlign: "center" },
            ]}
          >
            {currentVoter.name}
          </Text>

          <Text
            style={[
              styles.notice,
              type.body,
              { color: colors.textSecondary, textAlign: "center" },
            ]}
          >
            {t("ensurePrivate")}
          </Text>

          <GameButton
            label={t("voteForMayor")}
            icon="crown"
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
  // Stage: Active Secret Ballot
  // ---------------------------------------------------------------------------
  const handleConfirmVote = () => {
    if (!selectedCandidateId) {
      setErrorMsg(t("chooseMayorPrompt"));
      return;
    }

    const voteTarget = selectedCandidateId;
    setSelectedCandidateId(null);
    setErrorMsg(null);
    onSubmitVote(currentVoter.id, voteTarget);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <GothicCard
        variant="gold"
        elevated
        style={styles.ballotHeader}
      >
        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          ◈ CIVIC MAYOR BALLOT ◈
        </Text>
        <Text
          style={[
            styles.voterName,
            type.h2,
            { color: colors.primary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {currentVoter.name}
        </Text>
        <Text
          style={[
            styles.ballotInstructions,
            type.body,
            { color: colors.textSecondary, marginTop: 4, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {t("chooseMayorPrompt")}
        </Text>

        {mayorElection?.isTie && (
          <View
            style={[
              styles.tieBanner,
              { backgroundColor: "rgba(245, 158, 11, 0.15)", borderColor: "#f59e0b" },
            ]}
          >
            <View style={styles.tieRow}>
              <GothicIcon name="warning" size={14} color="#f59e0b" />
              <Text
                style={[
                  type.caption,
                  { color: "#f59e0b", fontWeight: "800", textAlign: "center" },
                ]}
              >
                {t("mayorRevoteTie")}
              </Text>
            </View>
          </View>
        )}
      </GothicCard>

      {/* Eligible Candidates List */}
      <View style={styles.candidatesList}>
        {eligibleCandidates.map((player) => {
          const isSelected = selectedCandidateId === player.id;
          const isSelf = player.id === currentVoter.id;

          return (
            <Pressable
              key={player.id}
              onPress={() => {
                setErrorMsg(null);
                setSelectedCandidateId(player.id);
              }}
              style={[
                styles.candidateRow,
                {
                  backgroundColor: isSelected
                    ? colors.selectedSurface || colors.surfaceElevated
                    : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.candidateName,
                  type.body,
                  {
                    color: isSelected ? colors.primary : colors.textPrimary,
                    fontWeight: isSelected ? "800" : "600",
                  },
                ]}
              >
                {player.name} {isSelf ? `(${t("you") || "You"})` : ""}
              </Text>
              {isSelected && (
                <GothicIcon name="crown" size={18} color={colors.primary} />
              )}
            </Pressable>
          );
        })}
      </View>

      {errorMsg && (
        <View style={styles.errorRow}>
          <GothicIcon name="warning" size={16} color={colors.danger} />
          <Text
            style={[
              styles.errorText,
              type.caption,
              { color: colors.danger, textAlign: "center" },
            ]}
          >
            {errorMsg}
          </Text>
        </View>
      )}

      <GameButton
        label={t("confirmMayorVote")}
        icon="crown"
        onPress={handleConfirmVote}
        disabled={!selectedCandidateId}
        variant="gold"
        size="large"
        hasOrnaments
        style={styles.submitBtn}
      />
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
  card: {
    width: "100%",
    maxWidth: 420,
    padding: spacing.xl,
    alignItems: "center",
  },
  mayorCrest: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "#221D15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.goldGlow,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 2,
  },
  title: { fontWeight: "900", letterSpacing: 1.2 },
  name: { fontSize: 26, fontWeight: "900", marginBottom: spacing.xs, letterSpacing: 1 },
  notice: { fontSize: 14, marginBottom: spacing.xl, lineHeight: 20 },
  actionBtn: { width: "100%" },
  ballotHeader: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  voterName: { fontSize: 20, fontWeight: "900", letterSpacing: 0.8 },
  ballotInstructions: { fontSize: 14 },
  tieBanner: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  tieRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  candidatesList: { gap: spacing.sm, marginBottom: spacing.lg },
  candidateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
    minHeight: 52,
  },
  candidateName: { fontSize: 16 },
  submitBtn: { width: "100%" },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: spacing.md,
  },
  errorText: { fontSize: 14, fontWeight: "700" },
});

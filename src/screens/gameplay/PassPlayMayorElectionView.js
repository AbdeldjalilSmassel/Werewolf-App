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
  radii,
  getTypography,
  elevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { HANDOFF_STAGES } from "../../game/engine/constants";
import PrimaryButton from "../../components/PrimaryButton";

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
      <View style={[styles.centeredContainer, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.primary },
          ]}
        >
          <Text style={styles.icon}>🎖️</Text>
          <Text
            style={[
              styles.title,
              type.h1,
              { color: colors.primary, textAlign: "center" },
            ]}
          >
            {t("mayorElectedTitle")}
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

          <PrimaryButton
            label={t("continue")}
            onPress={onProceedToDiscussion}
            style={styles.actionBtn}
          />
        </View>
      </View>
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
      <View style={[styles.centeredContainer, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={styles.icon}>🎖️</Text>
          <Text
            style={[
              styles.title,
              type.title,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {t("mayorElectionTitle")}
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
              type.caption,
              { color: colors.textSecondary, textAlign: "center" },
            ]}
          >
            {t("secretMayorVotingInstructions")}
          </Text>

          <PrimaryButton
            label={t("imReady")}
            onPress={() => onSetStage(HANDOFF_STAGES.CONFIRM)}
            style={styles.actionBtn}
          />
        </View>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Stage: Privacy Confirmation Gate
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.CONFIRM) {
    return (
      <View style={[styles.centeredContainer, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={styles.icon}>🤫</Text>
          <Text
            style={[
              styles.title,
              type.title,
              { color: colors.textPrimary, textAlign: "center" },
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

          <PrimaryButton
            label={t("voteForMayor")}
            onPress={() => onSetStage(HANDOFF_STAGES.ACTIVE)}
            style={styles.actionBtn}
          />
        </View>
      </View>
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
      <View
        style={[
          styles.ballotHeader,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.voterName, type.h2, { color: colors.primary }]}>
          {currentVoter.name}
        </Text>
        <Text
          style={[
            styles.ballotInstructions,
            type.body,
            { color: colors.textSecondary, marginTop: 4 },
          ]}
        >
          {t("chooseMayorPrompt")}
        </Text>

        {mayorElection?.isTie && (
          <View
            style={[
              styles.tieBanner,
              { backgroundColor: colors.warning + "22", borderColor: colors.warning },
            ]}
          >
            <Text
              style={[
                type.caption,
                { color: colors.warning, fontWeight: "700", textAlign: "center" },
              ]}
            >
              ⚠️ {t("mayorRevoteTie")}
            </Text>
          </View>
        )}
      </View>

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
                  backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.candidateName,
                  type.body,
                  {
                    color: isSelected ? colors.primary : colors.textPrimary,
                    fontWeight: isSelected ? "700" : "500",
                  },
                ]}
              >
                {player.name} {isSelf ? `(${t("you") || "You"})` : ""}
              </Text>
              {isSelected && <Text style={styles.checkIcon}>🎖️</Text>}
            </Pressable>
          );
        })}
      </View>

      {errorMsg && (
        <Text
          style={[
            styles.errorText,
            type.caption,
            { color: colors.error, textAlign: "center", marginBottom: spacing.md },
          ]}
        >
          {errorMsg}
        </Text>
      )}

      <PrimaryButton
        label={t("confirmMayorVote")}
        onPress={handleConfirmVote}
        disabled={!selectedCandidateId}
        style={styles.submitBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: spacing.md, paddingBottom: spacing.xxl },
  centeredContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: "center",
    ...elevation.high,
  },
  icon: { fontSize: 56, marginBottom: spacing.md },
  title: { fontSize: 22, fontWeight: "800", marginBottom: spacing.sm },
  name: { fontSize: 26, fontWeight: "900", marginBottom: spacing.sm },
  notice: { fontSize: 14, marginBottom: spacing.xl, lineHeight: 20 },
  actionBtn: { width: "100%", minHeight: 52 },
  ballotHeader: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...elevation.low,
  },
  voterName: { fontSize: 20, fontWeight: "800" },
  ballotInstructions: { fontSize: 14 },
  tieBanner: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  candidatesList: { gap: spacing.sm, marginBottom: spacing.lg },
  candidateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    minHeight: 52,
  },
  candidateName: { fontSize: 16 },
  checkIcon: { fontSize: 20 },
  submitBtn: { width: "100%", minHeight: 52 },
  errorText: { fontSize: 13 },
});

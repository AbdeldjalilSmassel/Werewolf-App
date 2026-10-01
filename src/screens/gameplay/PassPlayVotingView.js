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

export default function PassPlayVotingView({
  gameState,
  onSetStage,
  onSubmitVote,
}) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { passPlay, players } = gameState;
  const currentVoterId = passPlay?.handoffQueue?.[passPlay?.handoffIndex];
  const currentVoter = players.find((p) => p.id === currentVoterId);
  const stage = passPlay?.handoffStage || HANDOFF_STAGES.HANDOFF;

  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Reset selected candidate whenever voter changes
  useEffect(() => {
    setSelectedCandidateId(null);
    setErrorMsg(null);
  }, [currentVoterId]);

  if (!currentVoter) {
    return null;
  }

  const livingPlayers = players.filter((p) => p.alive);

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
          <Text style={styles.icon}>🗳️</Text>
          <Text
            style={[
              styles.title,
              type.title,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {t("castSecretVote")}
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
            {t("secretVotingInstructions")}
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
            label={t("castVote")}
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
      setErrorMsg(t("secretVotingInstructions"));
      return;
    }

    const voteTarget = selectedCandidateId === "ABSTAIN" ? null : selectedCandidateId;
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
          {t("secretBallotFor", { name: currentVoter.name })}
        </Text>
        <Text
          style={[
            styles.ballotInstructions,
            type.body,
            { color: colors.textSecondary },
          ]}
        >
          {t("secretVotingInstructions")}
        </Text>
      </View>

      {/* Living Candidates List */}
      <View style={styles.candidatesList}>
        {livingPlayers.map((player) => {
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
                {player.name} {isSelf ? `(${t("you") || "You"})` : ""}{player.id === (gameState.mayorPlayerId || gameState.mayorId) ? ` • 🎖️ ${t("mayorBadge") || "Mayor"}` : ""}{player.id === gameState.silencedPlayerId ? " • 🤐 (Silenced)" : ""}
              </Text>
              {isSelected && <Text style={styles.checkIcon}>🗳️</Text>}
            </Pressable>
          );
        })}

        {/* Abstain Option */}
        <Pressable
          onPress={() => {
            setErrorMsg(null);
            setSelectedCandidateId("ABSTAIN");
          }}
          style={[
            styles.candidateRow,
            {
              backgroundColor:
                selectedCandidateId === "ABSTAIN" ? colors.surfaceHover : colors.surface,
              borderColor:
                selectedCandidateId === "ABSTAIN" ? colors.textSecondary : colors.border,
              borderStyle: "dashed",
            },
          ]}
        >
          <Text
            style={[
              styles.candidateName,
              type.body,
              {
                color:
                  selectedCandidateId === "ABSTAIN"
                    ? colors.textPrimary
                    : colors.textSecondary,
                fontStyle: "italic",
              },
            ]}
          >
            {t("abstainVote")}
          </Text>
          {selectedCandidateId === "ABSTAIN" && (
            <Text style={styles.checkIcon}>⚪</Text>
          )}
        </Pressable>
      </View>

      {errorMsg && (
        <Text style={[styles.errorText, type.caption, { color: colors.error }]}>
          {errorMsg}
        </Text>
      )}

      {/* Confirm & Hide Screen */}
      <PrimaryButton
        label={t("hideAndPass")}
        onPress={handleConfirmVote}
        style={styles.doneBtn}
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
  voterName: { fontSize: 20, fontWeight: "800", marginBottom: spacing.xs },
  ballotInstructions: { fontSize: 14, lineHeight: 20 },
  candidatesList: { marginBottom: spacing.md },
  candidateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    ...elevation.low,
  },
  candidateName: { fontSize: 16 },
  checkIcon: { fontSize: 18 },
  errorText: { textAlign: "center", marginBottom: spacing.sm, fontWeight: "600" },
  doneBtn: { minHeight: 52 },
});

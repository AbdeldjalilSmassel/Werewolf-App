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
import { PLAYER_STATUS, hasStatus } from "../../game/engine/PlayerStatusSystem";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import GothicIcon from "../../components/GothicIcon";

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
      <ScrollView
        contentContainerStyle={styles.centeredContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <GothicCard variant="dark" elevated style={styles.card}>
          <View style={styles.ballotCrest}>
            <GothicIcon name="scales" size={30} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ SECRET TRIBUNAL BALLOT ◈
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
            {t("secretVotingInstructions")}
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
          <View style={styles.ballotCrest}>
            <GothicIcon name="lock" size={30} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ PRIVATE BALLOT ◈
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
            label={t("castVote")}
            icon="scales"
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
          ◈ SECRET CONDEMNATION BALLOT ◈
        </Text>
        <Text
          style={[
            styles.voterName,
            type.h2,
            { color: colors.primary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {t("secretBallotFor", { name: currentVoter.name })}
        </Text>
        <Text
          style={[
            styles.ballotInstructions,
            type.body,
            { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {t("secretVotingInstructions")}
        </Text>
      </GothicCard>

      {/* Living Candidates List */}
      <View style={styles.candidatesList}>
        {livingPlayers.map((player) => {
          const isSelected = selectedCandidateId === player.id;
          const isSelf = player.id === currentVoter.id;
          const isMayor =
            hasStatus(player, PLAYER_STATUS.ELECTED_MAYOR, gameState) ||
            hasStatus(player, PLAYER_STATUS.REVEALED_MAYOR, gameState) ||
            player.id ===
              (gameState.revealedMayorId ||
                ((gameState.mayorOption || "elected") !== "role"
                  ? gameState.mayorPlayerId || gameState.mayorId
                  : null));
          const isSilenced =
            hasStatus(player, PLAYER_STATUS.SILENCED, gameState) ||
            player.id === gameState.silencedPlayerId;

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
                    ? colors.selectedCrimsonSurface || colors.surfaceElevated
                    : colors.surface,
                  borderColor: isSelected ? colors.danger : colors.borderStrong,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <View
                style={[
                  styles.avatarCircle,
                  {
                    borderColor: isSelected ? colors.danger : colors.border,
                    backgroundColor: colors.surfaceElevated,
                  },
                ]}
              >
                <GothicIcon
                  name={isMayor ? "crown" : isSilenced ? "mute" : "user"}
                  size={15}
                  color={isSelected ? colors.danger : isMayor ? colors.primary : colors.textSecondary}
                />
              </View>

              <View style={styles.candidateTextCol}>
                <Text
                  style={[
                    styles.candidateName,
                    type.body,
                    {
                      color: isSelected ? "#FF858D" : colors.textPrimary,
                      fontWeight: isSelected ? "800" : "600",
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {player.name} {isSelf ? `(${t("you") || "You"})` : ""}
                </Text>
                {(isMayor || isSilenced) && (
                  <Text
                    style={[
                      styles.candidateBadge,
                      type.caption,
                      { color: isMayor ? colors.primary : colors.danger, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {isMayor ? `${t("mayorBadge") || "Mayor"}` : ""}
                    {isMayor && isSilenced ? " • " : ""}
                    {isSilenced ? "Silenced" : ""}
                  </Text>
                )}
              </View>

              <View
                style={[
                  styles.radioCircle,
                  { borderColor: isSelected ? colors.danger : colors.borderStrong },
                ]}
              >
                {isSelected && (
                  <View style={[styles.radioDot, { backgroundColor: colors.danger }]} />
                )}
              </View>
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
                selectedCandidateId === "ABSTAIN"
                  ? colors.selectedSurface || colors.surfaceElevated
                  : colors.surface,
              borderColor:
                selectedCandidateId === "ABSTAIN" ? colors.primary : colors.border,
              borderStyle: "dashed",
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <View
            style={[
              styles.avatarCircle,
              {
                borderColor: selectedCandidateId === "ABSTAIN" ? colors.primary : colors.border,
                backgroundColor: colors.surfaceElevated,
              },
            ]}
          >
            <GothicIcon
              name="scales"
              size={15}
              color={selectedCandidateId === "ABSTAIN" ? colors.primary : colors.textSecondary}
            />
          </View>
          <View style={styles.candidateTextCol}>
            <Text
              style={[
                styles.candidateName,
                type.body,
                {
                  color:
                    selectedCandidateId === "ABSTAIN"
                      ? colors.primary
                      : colors.textSecondary,
                  fontStyle: "italic",
                  fontWeight: selectedCandidateId === "ABSTAIN" ? "800" : "500",
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("abstainVote")}
            </Text>
          </View>
          <View
            style={[
              styles.radioCircle,
              { borderColor: selectedCandidateId === "ABSTAIN" ? colors.primary : colors.borderStrong },
            ]}
          >
            {selectedCandidateId === "ABSTAIN" && (
              <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />
            )}
          </View>
        </Pressable>
      </View>

      {errorMsg && (
        <View style={styles.errorRow}>
          <GothicIcon name="warning" size={16} color={colors.danger} />
          <Text style={[styles.errorText, type.caption, { color: colors.danger }]}>
            {errorMsg}
          </Text>
        </View>
      )}

      {/* Confirm & Hide Screen */}
      <GameButton
        label={t("hideAndPass")}
        onPress={handleConfirmVote}
        variant="crimson"
        size="large"
        hasOrnaments
        style={styles.doneBtn}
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
    gap: spacing.xs,
  },
  ballotCrest: {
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
  name: { fontSize: 26, fontWeight: "900", marginBottom: spacing.xs, letterSpacing: 1 },
  notice: { fontSize: 14, marginBottom: spacing.xl, lineHeight: 20 },
  actionBtn: { width: "100%" },
  ballotHeader: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  voterName: { fontSize: 20, fontWeight: "900", marginBottom: spacing.xs, letterSpacing: 0.8 },
  ballotInstructions: { fontSize: 14, lineHeight: 20 },
  candidatesList: { marginBottom: spacing.md },
  candidateRow: {
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  candidateTextCol: { flex: 1, minWidth: 0 },
  candidateName: { fontSize: 16 },
  candidateBadge: { fontSize: 11, fontWeight: "700", marginTop: 2 },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: spacing.sm,
  },
  errorText: { textAlign: "center", fontWeight: "700" },
  doneBtn: { width: "100%" },
});

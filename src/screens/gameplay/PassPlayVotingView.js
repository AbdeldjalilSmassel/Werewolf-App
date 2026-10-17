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
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { HANDOFF_STAGES } from "../../game/engine/constants";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";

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

  // Reset selected candidate whenever voter changes
  useEffect(() => {
    setSelectedCandidateId(null);
    setErrorMsg(null);
    setHoldProgress(0);
  }, [currentVoterId]);

  if (!currentVoter) {
    return null;
  }

  const livingPlayers = players.filter((p) => p.alive);
  const handoffIndex = passPlay?.handoffIndex || 0;
  const prevPlayerId = handoffIndex > 0 ? passPlay?.handoffQueue?.[handoffIndex - 1] : null;
  const prevPlayer = prevPlayerId ? players.find((p) => p.id === prevPlayerId) : null;
  const prevPlayerName = prevPlayer?.name || null;

  const playerSeat = players.findIndex((p) => p.id === currentVoter.id) + 1;
  const currentNum = handoffIndex + 1;
  const totalNum = passPlay?.handoffQueue?.length || players.length;

  // ---------------------------------------------------------------------------
  // Stage: Handoff (Screen 07 Stitch Design)
  // ---------------------------------------------------------------------------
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

        <GothicCard variant="dark" elevated style={styles.card}>
          <View style={[styles.padlockAuraRing, { borderColor: colors.primary }]}>
            <View style={styles.padlockCenter}>
              <Text style={styles.padlockGlyph}>🔒</Text>
            </View>
          </View>

          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.primary },
            ]}
          >
            ◈ {t("passPhoneToNextSoul").toUpperCase()} ◈
          </Text>

          <Text
            style={[
              styles.name,
              type.display,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {currentVoter.name}
          </Text>

          <View style={[styles.playerSeatBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <Text style={[styles.playerSeatText, type.caption, { color: colors.textSecondary }]}>
              {`${t("players").replace(/s$/, "")} ${currentNum} of ${totalNum} • ${t("seatNumber", { seat: playerSeat < 10 ? `0${playerSeat}` : playerSeat })}`}
            </Text>
          </View>

          {/* Shield Screen Warning */}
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
                {t("shieldScreenDesc", { name: currentVoter.name })}
              </Text>
            </View>
          </View>

          {/* Hold-to-Reveal Button */}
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

          {/* Previous Voter Receipt */}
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
          <View style={[styles.padlockAuraRing, { borderColor: colors.primary }]}>
            <View style={styles.padlockCenter}>
              <Text style={styles.padlockGlyph}>🤫</Text>
            </View>
          </View>

          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.primary },
            ]}
          >
            ◈ {t("confidentialIdentity").toUpperCase()} ◈
          </Text>

          <Text
            style={[
              styles.name,
              type.display,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {t("welcomePlayer", { name: currentVoter.name })}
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
            label={`🗳️  ${t("castVote").toUpperCase()}  →`}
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
          const isMayor = player.id === (gameState.mayorPlayerId || gameState.mayorId);
          const isSilenced = player.id === gameState.silencedPlayerId;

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
                  backgroundColor: isSelected ? "rgba(158, 42, 43, 0.22)" : colors.surface,
                  borderColor: isSelected ? colors.danger : colors.borderStrong,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
                isSelected && gothicElevation.crimsonGlow,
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
                <Text style={styles.avatarIcon}>👤</Text>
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
                    {isMayor ? `🎖️ ${t("mayorBadge") || "Mayor"}` : ""}
                    {isSilenced ? " • 🤐 Silenced" : ""}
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
                selectedCandidateId === "ABSTAIN" ? "rgba(212, 175, 55, 0.15)" : colors.surface,
              borderColor:
                selectedCandidateId === "ABSTAIN" ? colors.primary : colors.border,
              borderStyle: "dashed",
              flexDirection: isRTL ? "row-reverse" : "row",
            },
            selectedCandidateId === "ABSTAIN" && gothicElevation.goldGlow,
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
            <Text style={styles.avatarIcon}>⚪</Text>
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
        <Text style={[styles.errorText, type.caption, { color: colors.danger }]}>
          ⚠ {errorMsg}
        </Text>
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
    backgroundColor: "rgba(212, 175, 55, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.goldGlow,
  },
  ballotIcon: { fontSize: 32 },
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
  avatarIcon: { fontSize: 18 },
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
  checkIcon: { fontSize: 18 },
  doneBtn: { width: "100%" },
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

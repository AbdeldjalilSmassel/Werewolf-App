import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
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
        contentContainerStyle={styles.handoffScrollContent}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        {/* Atmospheric Moonlit Hero Vignette with Overlapping Padlock Motif */}
        <View style={styles.vignetteWrapper}>
          <View style={[styles.heroCard, { borderColor: colors.border }]}>
            <Image
              source={require("../../../design-assets/backgrounds/home-cliff-werewolf.jpg")}
              style={StyleSheet.absoluteFillObject}
              resizeMode="cover"
            />
            <View style={styles.heroOverlay} />

            {/* Top Status Badges inside Hero Banner */}
            <View
              style={[
                styles.heroTopRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <View
                style={[
                  styles.witchingHourBadge,
                  {
                    backgroundColor: "rgba(14, 20, 29, 0.9)",
                    borderColor: colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <Text style={styles.witchingHourMoon}>🗳️</Text>
                <Text style={[styles.witchingHourTitle, type.caption, { color: colors.primary }]}>
                  {t("secretBallot").toUpperCase()}
                </Text>
              </View>

              <View
                style={[
                  styles.lockedGateBadge,
                  {
                    backgroundColor: "rgba(14, 20, 29, 0.9)",
                    borderColor: colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <View style={[styles.pulsingRedDot, { backgroundColor: colors.danger }]} />
                <Text style={[styles.lockedGateText, type.caption, { color: colors.textSecondary }]}>
                  {t("lockedGate").toUpperCase()}
                </Text>
              </View>
            </View>
          </View>

          {/* Overlapping Antique Padlock Crest */}
          <View style={styles.padlockCrestWrapper}>
            <View style={[styles.padlockOuterRing, { borderColor: colors.primary, backgroundColor: colors.surface }]}>
              <View style={[styles.padlockInnerCircle, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={styles.padlockGlyph}>🔒</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Handoff In Progress Status Pill */}
        <View
          style={[
            styles.handoffStatusPill,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <Text style={styles.handoffSyncIcon}>⇄</Text>
          <Text style={[styles.handoffStatusText, type.caption, { color: colors.textSecondary }]}>
            {t("handoffInProgress").toUpperCase()}
          </Text>
        </View>

        {/* Passing Title & Recipient Focus */}
        <View style={styles.recipientPlaque}>
          <Text style={[styles.handoffKicker, type.caption, { color: colors.textSecondary }]}>
            {t("passPhoneToNextSoul").toUpperCase()}
          </Text>
          <Text style={[styles.recipientName, type.display, { color: colors.primary }]}>
            {currentVoter.name}
          </Text>
          <View style={[styles.playerSeatBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.playerSeatText, type.caption, { color: colors.textSecondary }]}>
              {`${t("players").replace(/s$/, "")} ${currentNum} of ${totalNum}  •  ${t("seatNumber", { seat: playerSeat < 10 ? `0${playerSeat}` : playerSeat })}`}
            </Text>
          </View>
        </View>

        {/* Explicit Secrecy Manuscript Banner */}
        <View
          style={[
            styles.secrecyCard,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <View
            style={[
              styles.secrecyStripe,
              {
                backgroundColor: colors.danger,
                left: isRTL ? undefined : 0,
                right: isRTL ? 0 : undefined,
              },
            ]}
          />
          <View style={[styles.secrecyIconBox, { backgroundColor: "rgba(158, 42, 43, 0.2)" }]}>
            <Text style={styles.secrecyIcon}>👁️</Text>
          </View>
          <View style={[styles.secrecyTexts, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
            <Text style={[styles.secrecyTitle, type.caption, { color: colors.danger }]}>
              {t("shieldScreenEyes").toUpperCase()}
            </Text>
            <Text style={[styles.secrecyDesc, type.body, { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" }]}>
              {t("shieldScreenDesc", { name: currentVoter.name })}
            </Text>
          </View>
        </View>

        {/* Security Reveal Gate: Circular Sigil Hold Target */}
        <View style={styles.sigilGateWrapper}>
          <Pressable
            onPressIn={handleHoldStart}
            onPressOut={handleHoldCancel}
            style={[
              styles.sigilCircleButton,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: holdProgress > 0 ? colors.primary : colors.border,
              },
              holdProgress > 0 && gothicElevation.goldGlow,
            ]}
          >
            {/* Fill progress indicator */}
            <View
              style={[
                styles.sigilProgressOverlay,
                {
                  height: `${Math.min(100, Math.round(holdProgress * 100))}%`,
                  backgroundColor: "rgba(212, 175, 55, 0.25)",
                },
              ]}
            />
            <View
              style={[
                styles.sigilInnerGlyphBox,
                {
                  backgroundColor: holdProgress > 0 ? "rgba(212, 175, 55, 0.3)" : colors.surface,
                },
              ]}
            >
              <Text style={styles.sigilGlyph}>
                {holdProgress >= 1 ? "🔓" : holdProgress > 0 ? "⏳" : "👆"}
              </Text>
            </View>
            <Text
              style={[
                styles.sigilBtnText,
                type.caption,
                { color: holdProgress > 0 ? colors.primary : colors.textSecondary },
              ]}
            >
              {holdProgress > 0
                ? `${Math.round(holdProgress * 100)}% UNSEALING`
                : t("holdToReveal").toUpperCase()}
            </Text>
          </Pressable>

          <View
            style={[
              styles.timerInstructionRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Text style={styles.timerGlyph}>⏱</Text>
            <Text
              style={[
                styles.timerPromptText,
                type.caption,
                { color: colors.textPrimary },
              ]}
            >
              {t("pressAndHold15s")}
            </Text>
          </View>
          <Text
            style={[
              styles.sealedAntiTapText,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            🛡️ {t("sealedAgainstTaps")}
          </Text>
        </View>

        {/* Previous Player Handover Receipt */}
        {prevPlayerName && (
          <View
            style={[
              styles.prevPlayerReceipt,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <View style={[styles.prevCheckCircle, { backgroundColor: "rgba(46, 125, 50, 0.2)" }]}>
              <Text style={[styles.prevCheckIcon, { color: colors.success }]}>✓</Text>
            </View>
            <View style={[styles.prevTexts, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
              <Text style={[styles.prevPlayerTitle, type.caption, { color: colors.textPrimary }]}>
                {t("playerHasConcluded", { name: prevPlayerName })}
              </Text>
              <Text style={[styles.prevPlayerDesc, type.caption, { color: colors.textSecondary }]}>
                {t("actionCommittedSealed")}
              </Text>
            </View>
            <View style={[styles.doneTag, { backgroundColor: "rgba(46, 125, 50, 0.2)" }]}>
              <Text style={[styles.doneTagText, type.caption, { color: colors.success }]}>
                ✓ Done
              </Text>
            </View>
          </View>
        )}

        {/* Direct Ready Button Fallback */}
        <GameButton
          label={`👉  ${t("imReady").toUpperCase()}`}
          onPress={() => onSetStage(HANDOFF_STAGES.CONFIRM)}
          variant="gold"
          size="large"
          hasOrnaments
          style={styles.actionBtn}
        />
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Stage: Privacy Confirmation Gate
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.CONFIRM) {
    return (
      <ScrollView
        contentContainerStyle={styles.handoffScrollContent}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <View style={styles.vignetteWrapper}>
          <View style={[styles.heroCard, { borderColor: colors.border }]}>
            <Image
              source={require("../../../design-assets/backgrounds/home-cliff-werewolf.jpg")}
              style={StyleSheet.absoluteFillObject}
              resizeMode="cover"
            />
            <View style={styles.heroOverlay} />
          </View>
          <View style={styles.padlockCrestWrapper}>
            <View style={[styles.padlockOuterRing, { borderColor: colors.primary, backgroundColor: colors.surface }]}>
              <View style={[styles.padlockInnerCircle, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={styles.padlockGlyph}>✨</Text>
              </View>
            </View>
          </View>
        </View>

        <GothicCard variant="gold" elevated style={styles.confirmCard}>
          <Text
            style={[
              styles.handoffKicker,
              type.caption,
              { color: colors.primary, textAlign: "center" },
            ]}
          >
            ◈ {t("confidentialIdentity").toUpperCase()} ◈
          </Text>

          <Text
            style={[
              styles.recipientName,
              type.display,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {t("welcomePlayer", { name: currentVoter.name })}
          </Text>

          <View
            style={[
              styles.secrecyCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                flexDirection: isRTL ? "row-reverse" : "row",
                marginVertical: spacing.md,
              },
            ]}
          >
            <Text style={{ fontSize: 24 }}>👁️</Text>
            <Text
              style={[
                styles.secrecyDesc,
                type.body,
                { color: colors.textSecondary, textAlign: isRTL ? "right" : "left", flex: 1 },
              ]}
            >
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
  handoffScrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl + 20,
    gap: spacing.sm,
    maxWidth: 390,
    width: "100%",
    alignSelf: "center",
  },
  vignetteWrapper: {
    width: "100%",
    position: "relative",
    marginBottom: spacing.md,
  },
  heroCard: {
    width: "100%",
    height: 160,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 14, 20, 0.45)",
  },
  heroTopRow: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 2,
  },
  witchingHourBadge: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  witchingHourMoon: {
    fontSize: 12,
  },
  witchingHourTitle: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  lockedGateBadge: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  pulsingRedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  lockedGateText: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 10,
  },
  padlockCrestWrapper: {
    position: "absolute",
    bottom: -24,
    alignSelf: "center",
    zIndex: 10,
  },
  padlockOuterRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
  },
  padlockInnerCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  padlockGlyph: {
    fontSize: 20,
  },
  handoffStatusPill: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignSelf: "center",
    marginTop: spacing.xs,
  },
  handoffSyncIcon: {
    fontSize: 13,
    color: "#E9C349",
  },
  handoffStatusText: {
    fontWeight: "800",
    letterSpacing: 1.2,
    fontSize: 10.5,
  },
  recipientPlaque: {
    alignItems: "center",
    gap: 2,
    width: "100%",
    marginVertical: spacing.xs,
  },
  handoffKicker: {
    letterSpacing: 1.5,
    fontWeight: "800",
    fontSize: 11,
  },
  recipientName: {
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 1.5,
    textAlign: "center",
    marginVertical: 2,
  },
  playerSeatBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  playerSeatText: {
    fontSize: 11,
    fontWeight: "700",
  },
  secrecyCard: {
    width: "100%",
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
    alignItems: "center",
    gap: spacing.sm,
  },
  secrecyStripe: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 4,
  },
  secrecyIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  secrecyIcon: {
    fontSize: 18,
  },
  secrecyTexts: {
    flex: 1,
    gap: 2,
  },
  secrecyTitle: {
    fontWeight: "900",
    letterSpacing: 1,
    fontSize: 11,
  },
  secrecyDesc: {
    fontSize: 11.5,
    lineHeight: 17,
  },
  sigilGateWrapper: {
    width: "100%",
    alignItems: "center",
    gap: spacing.xs,
    marginVertical: spacing.xs,
  },
  sigilCircleButton: {
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: 2.5,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
    elevation: 8,
  },
  sigilProgressOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  sigilInnerGlyphBox: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
    zIndex: 2,
  },
  sigilGlyph: {
    fontSize: 22,
  },
  sigilBtnText: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    zIndex: 2,
  },
  timerInstructionRow: {
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },
  timerGlyph: {
    fontSize: 13,
  },
  timerPromptText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  sealedAntiTapText: {
    fontSize: 10,
    textAlign: "center",
    fontStyle: "italic",
  },
  prevPlayerReceipt: {
    width: "100%",
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: "center",
    gap: spacing.sm,
  },
  prevCheckCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  prevCheckIcon: {
    fontSize: 14,
    fontWeight: "900",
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
  doneTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  doneTagText: {
    fontSize: 10,
    fontWeight: "800",
  },
  confirmCard: {
    width: "100%",
    padding: spacing.lg,
    alignItems: "center",
  },
});

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  BackHandler,
  ScrollView,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  useWindowDimensions,
} from "react-native";
import {
  useTheme,
  spacing,
  typography,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import ParchmentBanner from "../components/ParchmentBanner";
import ProgressBadge from "../components/ProgressBadge";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleCard from "../components/RoleCard";

const PHASE = {
  NAME_ENTRY: "name-entry",
  READY_TO_REVEAL: "ready-to-reveal",
  REVEALED: "revealed",
  HIDDEN: "hidden",
};

export default function RoleRevealScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { width: screenWidth } = useWindowDimensions();
  const heroCardWidth = Math.min(276, Math.max(220, Math.round(screenWidth * 0.7)));
  const faceDownWidth = Math.min(220, Math.max(180, Math.round(screenWidth * 0.54)));

  const {
    assignments,
    currentAssignment,
    currentPlayerIndex,
    totalPlayers,
    isComplete,
    recordCurrentPlayerName,
    markCurrentPlayerRevealed,
    advanceToNextPlayer,
    resetGame,
    resetSetup,
    isPlayerNameTaken,
  } = useGame();

  const [name, setName] = useState("");
  const [phase, setPhase] = useState(PHASE.NAME_ENTRY);
  const [nameError, setNameError] = useState(null);
  const [restartVisible, setRestartVisible] = useState(false);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const actionLockRef = useRef(false);

  useEffect(() => {
    if (isComplete) {
      navigation.replace("NarratorHandoff");
    }
  }, [isComplete, navigation]);

  useEffect(() => {
    actionLockRef.current = false;
    setIsCardFlipped(false);
    if (!currentAssignment) return;
    setName(currentAssignment.playerName || "");
    setNameError(null);
    setPhase(
      currentAssignment.playerName ? PHASE.READY_TO_REVEAL : PHASE.NAME_ENTRY,
    );
  }, [currentAssignment?.playerId]);

  useEffect(() => {
    const onBackPress = () => {
      setLeaveVisible(true);
      return true;
    };
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      onBackPress,
    );
    return () => subscription.remove();
  }, []);

  const role = currentAssignment ? getRoleById(currentAssignment.roleId) : null;
  const isWerewolfFaction = Boolean(
    role && (role.category === "werewolf" || role.category === "werewolves"),
  );

  const handleReveal = useCallback(() => {
    if (phase !== PHASE.NAME_ENTRY || actionLockRef.current) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError("required");
      return;
    }
    if (isPlayerNameTaken(trimmed)) {
      setNameError("duplicate");
      return;
    }
    actionLockRef.current = true;
    Keyboard.dismiss();
    setNameError(null);
    recordCurrentPlayerName(trimmed);
    markCurrentPlayerRevealed();
    setPhase(PHASE.REVEALED);
    actionLockRef.current = false;
  }, [phase, name, isPlayerNameTaken, recordCurrentPlayerName, markCurrentPlayerRevealed]);

  const handleHide = useCallback(() => {
    if (phase !== PHASE.REVEALED || actionLockRef.current) return;
    actionLockRef.current = true;
    setIsCardFlipped(false);
    const nextIndex = currentPlayerIndex + 1;
    if (assignments && nextIndex < assignments.length) {
      const nextAssignment = assignments[nextIndex];
      const nextHasPreassigned = Boolean(
        nextAssignment.playerName && nextAssignment.playerName.trim().length > 0,
      );
      setName(nextAssignment.playerName || "");
      setNameError(null);
      setPhase(nextHasPreassigned ? PHASE.READY_TO_REVEAL : PHASE.NAME_ENTRY);
    } else {
      setName("");
      setNameError(null);
      setPhase(PHASE.HIDDEN);
    }
    advanceToNextPlayer();
    // Reset actionLockRef so the next player's first tap on "Reveal Role" is never blocked
    actionLockRef.current = false;
  }, [phase, currentPlayerIndex, assignments, advanceToNextPlayer]);

  const handleReadyReveal = useCallback(() => {
    if (phase !== PHASE.READY_TO_REVEAL || actionLockRef.current) return;
    actionLockRef.current = true;
    markCurrentPlayerRevealed();
    setPhase(PHASE.REVEALED);
    actionLockRef.current = false;
  }, [phase, markCurrentPlayerRevealed]);

  const handleRestart = useCallback(() => {
    setRestartVisible(false);
    resetGame();
    navigation.replace("DistributionConfirmation");
  }, [resetGame, navigation]);

  const handleLeave = useCallback(() => {
    setLeaveVisible(false);
    resetSetup();
    navigation.reset({ index: 0, routes: [{ name: "Main" }] });
  }, [resetSetup, navigation]);

  if (!currentAssignment || phase === PHASE.HIDDEN) {
    return <ScreenContainer phase="night" />;
  }

  const backdropPhase =
    phase === PHASE.REVEALED
      ? isWerewolfFaction
        ? "werewolfWin"
        : "twilight"
      : "night";

  return (
    <ScreenContainer phase={backdropPhase}>
      <View
        style={[
          styles.topBar,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <GameButton
          label={t("restartGame")}
          onPress={() => setRestartVisible(true)}
          variant="iron"
          size="compact"
          style={styles.topBtn}
        />
        <GameButton
          label={t("returnToMainScreen")}
          onPress={() => setLeaveVisible(true)}
          variant="iron"
          size="compact"
          style={styles.topBtn}
        />
      </View>

      <ProgressBadge
        label={t("playerOf", {
          current: currentPlayerIndex + 1,
          total: totalPlayers,
        })}
      />

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.center}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={phase !== PHASE.REVEALED || !isCardFlipped}
          nestedScrollEnabled={true}
        >
          {phase === PHASE.NAME_ENTRY && (
            <View style={styles.contentColumn}>
              <View style={styles.cardWrapper}>
                <View pointerEvents="none" style={styles.sealedAura} />
                <RoleCard
                  faceDown
                  neutralBack
                  width={faceDownWidth}
                  style={styles.faceDownCard}
                />
              </View>

              <View style={styles.sealTitleRow}>
                <GothicIcon name="lock" size={26} medallion variant="gold" />
                <Text
                  style={[
                    styles.mysteryTitle,
                    type.card,
                    { color: colors.primary },
                  ]}
                >
                  {t("secretRole")}
                </Text>
              </View>
              <Text
                style={[
                  styles.mysteryHint,
                  type.helper,
                  { color: colors.textSecondary },
                ]}
              >
                {t("secretRoleHint")}
              </Text>

              <GothicCard variant="iron" style={styles.nameEntryPanel}>
                <Text
                  style={[
                    styles.prompt,
                    type.card,
                    {
                      color: colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("enterYourName")}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      color: colors.textPrimary,
                      borderColor: nameError ? colors.danger : colors.primary,
                      backgroundColor: colors.surfaceElevated,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                  placeholder={t("namePlaceholder")}
                  placeholderTextColor={colors.textTertiary}
                  value={name}
                  onChangeText={(val) => {
                    setName(val);
                    if (nameError) setNameError(null);
                  }}
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={handleReveal}
                />
                {nameError && (
                  <Text
                    style={[
                      styles.errorText,
                      {
                        color: "#F08C89",
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    •{" "}
                    {t(
                      nameError === "duplicate"
                        ? "nameAlreadyUsed"
                        : "nameRequired",
                    )}
                  </Text>
                )}

                <GameButton
                  label={t("revealMyRole")}
                  icon="eye"
                  onPress={handleReveal}
                  variant="gold"
                  size="large"
                  hasOrnaments
                  style={{ marginTop: spacing.md, width: "100%" }}
                />
              </GothicCard>
            </View>
          )}

          {phase === PHASE.READY_TO_REVEAL && (
            <View style={styles.contentColumn}>
              <View style={styles.cardWrapper}>
                <View pointerEvents="none" style={styles.sealedAura} />
                <RoleCard
                  faceDown
                  neutralBack
                  selected
                  width={heroCardWidth}
                  onPress={handleReadyReveal}
                  style={styles.faceDownCard}
                />
              </View>

              <GothicCard variant="gold" style={styles.handoffPanel}>
                {/* Commanding Next-Player Heraldic Seal */}
                <View style={styles.handoffBadgeContainer}>
                  <View
                    style={[
                      styles.handoffKickerRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <GothicIcon name="crown" size={14} color="#D4AF37" />
                    <Text
                      style={[
                        styles.handoffKickerText,
                        type.caption,
                        { color: "#D4AF37" },
                      ]}
                    >
                      {t("nextPlayer").toUpperCase()}
                    </Text>
                    <GothicIcon name="crown" size={14} color="#D4AF37" />
                  </View>

                  <View style={styles.handoffNameplate}>
                    <Text
                      style={[
                        styles.handoffPlayerName,
                        type.display,
                        { color: "#FDE68A" },
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {currentAssignment.playerName}
                    </Text>
                  </View>
                </View>

                {/* High-visibility phone passing banner */}
                <View
                  style={[
                    styles.instructionBanner,
                    {
                      backgroundColor: "#1F1610",
                      borderColor: "#967341",
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.instructionTitleRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <GothicIcon name="user" size={24} medallion variant="gold" />
                    <Text
                      style={[
                        styles.instructionText,
                        type.card,
                        {
                          color: "#FFF4DA",
                          textAlign: isRTL ? "right" : "left",
                          flex: 1,
                        },
                      ]}
                    >
                      {t("passPhoneToPlayer", {
                        name: currentAssignment.playerName,
                      })}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.instructionSubtitle,
                      type.caption,
                      {
                        color: "#C4A062",
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    {t("passPhoneToPlayerPrompt", {
                      name: currentAssignment.playerName,
                    })}
                  </Text>
                </View>

                <GameButton
                  label={t("revealMyRole")}
                  icon="eye"
                  onPress={handleReadyReveal}
                  variant="gold"
                  size="large"
                  hasOrnaments
                  style={{ marginTop: spacing.xs, width: "100%" }}
                />
              </GothicCard>
            </View>
          )}

          {phase === PHASE.REVEALED && (
            <View style={styles.contentColumn}>
              <View
                style={[
                  styles.factionSealPill,
                  {
                    backgroundColor: isWerewolfFaction ? "#261216" : "#231C11",
                    borderColor: isWerewolfFaction ? "#9E2A2B" : "#967341",
                  },
                ]}
              >
                <GothicIcon
                  name={isWerewolfFaction ? "wolf" : "shield"}
                  size={16}
                  color={isWerewolfFaction ? "#F08C89" : "#D4AF37"}
                />
                <Text
                  style={[
                    styles.youAre,
                    type.caption,
                    {
                      color: isWerewolfFaction ? "#F08C89" : "#E5C168",
                    },
                  ]}
                >
                  {t("youAre").toUpperCase()}
                </Text>
              </View>

              <Text
                style={[
                  styles.roleName,
                  type.display,
                  {
                    color: isWerewolfFaction ? "#F08C89" : "#FDE68A",
                  },
                ]}
              >
                {localize(role.names).toUpperCase()}
              </Text>

              <View style={styles.cardWrapper}>
                <View
                  pointerEvents="none"
                  style={[
                    styles.revealedAura,
                    {
                      backgroundColor: isWerewolfFaction
                        ? "rgba(185, 43, 39, 0.16)"
                        : "rgba(212, 175, 55, 0.14)",
                      borderColor: isWerewolfFaction
                        ? "rgba(224, 79, 75, 0.35)"
                        : "rgba(212, 175, 55, 0.32)",
                    },
                  ]}
                />
                <RoleCard
                  role={role}
                  playerId={currentAssignment?.playerId}
                  width={heroCardWidth}
                  selected
                  showName={true}
                  showFaction={true}
                  showShortDescription={true}
                  style={styles.revealedCard}
                  flippable={true}
                  flipped={isCardFlipped}
                  onFlipChange={(f) => setIsCardFlipped(f)}
                />
              </View>

              {/* Flip Instruction Affordance Banner */}
              <Pressable
                onPress={() => setIsCardFlipped((prev) => !prev)}
                accessibilityRole="button"
                accessibilityLabel={
                  isCardFlipped
                    ? t("tapCardToReturnFront")
                    : t("tapCardToReadDetails")
                }
                style={({ pressed }) => [
                  styles.flipInstructionBanner,
                  {
                    borderColor: isWerewolfFaction
                      ? "rgba(224, 79, 75, 0.45)"
                      : "rgba(212, 175, 55, 0.45)",
                    backgroundColor: isWerewolfFaction ? "#231115" : "#1F1A12",
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                  pressed && styles.flipInstructionPressed,
                ]}
              >
                <GothicIcon
                  name={isCardFlipped ? "reset" : "scroll"}
                  size={15}
                  color={isWerewolfFaction ? "#F08C89" : "#D4AF37"}
                />
                <Text
                  style={[
                    styles.flipInstructionText,
                    type.caption,
                    {
                      color: isWerewolfFaction ? "#FFD6D8" : "#FDE68A",
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {isCardFlipped
                    ? t("tapCardToReturnFront")
                    : t("tapCardToReadDetails")}
                </Text>
              </Pressable>

              <GameButton
                label={t("hideRole")}
                icon="lock"
                onPress={handleHide}
                variant="crimson"
                size="large"
                hasOrnaments
                style={{ marginTop: spacing.lg, width: "100%" }}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={restartVisible}
        title={t("restartConfirmTitle")}
        body={t("restartConfirmBody")}
        confirmLabel={t("restart")}
        cancelLabel={t("cancel")}
        onConfirm={handleRestart}
        onCancel={() => setRestartVisible(false)}
      />

      <ConfirmDialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        onConfirm={handleLeave}
        onCancel={() => setLeaveVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    alignItems: "stretch",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  topBtn: { flex: 1, minWidth: 0 },
  keyboardAvoid: {
    flex: 1,
    width: "100%",
  },
  center: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl + 24,
  },
  contentColumn: {
    width: "100%",
    maxWidth: 390,
    alignItems: "center",
  },
  cardWrapper: {
    marginBottom: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  sealedAura: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(212, 175, 55, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.16)",
  },
  revealedAura: {
    position: "absolute",
    width: 290,
    height: 290,
    borderRadius: 145,
    borderWidth: 1.5,
  },
  sealTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  nameEntryPanel: {
    width: "100%",
    marginTop: spacing.md,
  },
  handoffPanel: {
    width: "100%",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  handoffBadgeContainer: {
    width: "100%",
    alignItems: "center",
    marginBottom: 2,
  },
  handoffKickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 4,
  },
  handoffKickerText: {
    letterSpacing: 2,
    fontWeight: "900",
    fontSize: 11,
  },
  handoffNameplate: {
    width: "100%",
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "rgba(35, 28, 17, 0.7)",
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1.5,
    borderColor: "rgba(212, 175, 55, 0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  handoffPlayerName: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "900",
    letterSpacing: 1.2,
    textAlign: "center",
  },
  instructionBanner: {
    width: "100%",
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1.5,
    gap: 6,
  },
  instructionTitleRow: {
    alignItems: "center",
    gap: 10,
  },
  instructionText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "900",
  },
  instructionSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
    paddingHorizontal: 2,
  },
  faceDownCard: {
    marginVertical: spacing.xs,
  },
  flipInstructionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 2,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  flipInstructionText: {
    fontSize: 12.5,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  revealedCard: {
    marginVertical: spacing.xs,
  },
  mysteryTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900",
    letterSpacing: 1.2,
    textAlign: "center",
  },
  mysteryHint: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  prompt: {
    width: "100%",
    marginBottom: spacing.sm,
    fontWeight: "800",
  },
  input: {
    width: "100%",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...typography.body,
    minHeight: 52,
    fontWeight: "700",
  },
  errorText: {
    width: "100%",
    marginTop: spacing.xs,
    ...typography.helper,
    fontWeight: "800",
  },
  factionSealPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 6,
  },
  youAre: {
    letterSpacing: 2.2,
    fontWeight: "900",
    textAlign: "center",
  },
  roleName: {
    maxWidth: "100%",
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: 1.5,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  roleBanner: {
    width: "100%",
    marginTop: spacing.sm,
  },
  flipInstructionBanner: {
    width: "100%",
    maxWidth: 320,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    marginBottom: spacing.sm,
    gap: 8,
  },
  flipInstructionPressed: {
    opacity: 0.8,
  },
  flipInstructionText: {
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});

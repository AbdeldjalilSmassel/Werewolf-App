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
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { GAME_MODES } from "../game/engine/constants";
import { getRoleById } from "../data/roles";
import { ORNAMENTS, SCENERY, StorybookIcon } from "../assets";
import {
  Page,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  Banner,
  StatusChip,
  Dialog,
} from "../components/storybook";
import ProgressBadge from "../components/ProgressBadge";
import RoleCard from "../components/RoleCard";

const { CornerFlourish } = ORNAMENTS;
const { CrescentMoonScene } = SCENERY;

const PHASE = {
  NAME_ENTRY: "name-entry",
  READY_TO_REVEAL: "ready-to-reveal",
  REVEALED: "revealed",
  HIDDEN: "hidden",
};

export default function RoleRevealScreen({ navigation }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.NIGHT);
  const { t, localize } = useI18n();
  const { width: screenWidth } = useWindowDimensions();
  const heroCardWidth = Math.min(276, Math.max(220, Math.round(screenWidth * 0.7)));
  const faceDownWidth = Math.min(220, Math.max(180, Math.round(screenWidth * 0.54)));

  const {
    setup,
    assignments,
    currentAssignment,
    currentPlayerIndex,
    totalPlayers,
    isComplete,
    recordCurrentPlayerName,
    markCurrentPlayerRevealed,
    advanceToNextPlayer,
    ensureSessionId,
    initGameplay,
    engineStartNight,
    resetGame,
    resetSetup,
    isPlayerNameTaken,
  } = useGame();

  const isPassPlay = setup?.gameMode === GAME_MODES.PASS_AND_PLAY;

  const [name, setName] = useState(
    () => currentAssignment?.playerName || "",
  );
  const [phase, setPhase] = useState(() =>
    currentAssignment?.playerName ? PHASE.READY_TO_REVEAL : PHASE.NAME_ENTRY,
  );
  const [nameError, setNameError] = useState(null);
  const [restartVisible, setRestartVisible] = useState(false);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const actionLockRef = useRef(false);
  const navigatedToHandoffRef = useRef(false);

  const navigateAfterRevealComplete = useCallback(() => {
    if (navigatedToHandoffRef.current) return;
    navigatedToHandoffRef.current = true;
    if (isPassPlay) {
      if (typeof ensureSessionId === "function") ensureSessionId();
      if (typeof initGameplay === "function") initGameplay();
      if (typeof engineStartNight === "function") engineStartNight();
      navigation.replace("Gameplay");
    } else {
      navigation.replace("NarratorHandoff");
    }
  }, [isPassPlay, ensureSessionId, initGameplay, engineStartNight, navigation]);

  useEffect(() => {
    if (isComplete) {
      navigateAfterRevealComplete();
    }
  }, [isComplete, navigateAfterRevealComplete]);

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
    setNameError(null);
    recordCurrentPlayerName(trimmed);
    markCurrentPlayerRevealed();
    setPhase(PHASE.REVEALED);
    actionLockRef.current = false;
    requestAnimationFrame(() => Keyboard.dismiss());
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
      advanceToNextPlayer();
      navigateAfterRevealComplete();
      actionLockRef.current = false;
      return;
    }
    advanceToNextPlayer();
    // Reset actionLockRef so the next player's first tap on "Reveal Role" is never blocked
    actionLockRef.current = false;
  }, [phase, currentPlayerIndex, assignments, advanceToNextPlayer, navigateAfterRevealComplete]);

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
    return <Page pageMode={STORYBOOK_MODES.NIGHT} />;
  }

  const revealAccent = isWerewolfFaction
    ? colors.factions.werewolfDanger
    : colors.factions.village;

  return (
    <Page pageMode={STORYBOOK_MODES.NIGHT} padded={false}>
      <View
        style={[
          styles.topBar,
          {
            flexDirection: rowDirection,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            gap: spacing.sm,
            marginBottom: spacing.sm,
          },
        ]}
      >
        <SealButton
          label={t("restartGame")}
          onPress={() => setRestartVisible(true)}
          variant="secondary"
          size="compact"
          pageMode={STORYBOOK_MODES.NIGHT}
          style={styles.topBtn}
        />
        <SealButton
          label={t("returnToMainScreen")}
          onPress={() => setLeaveVisible(true)}
          variant="secondary"
          size="compact"
          pageMode={STORYBOOK_MODES.NIGHT}
          style={styles.topBtn}
        />
      </View>

      <ProgressBadge
        label={t("playerOf", {
          current: currentPlayerIndex + 1,
          total: totalPlayers,
        })}
        icon="moon"
        pageMode={STORYBOOK_MODES.NIGHT}
      />

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.center,
            {
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.xs,
              paddingBottom: spacing.xxl + spacing.lg,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          scrollEnabled={phase !== PHASE.REVEALED || !isCardFlipped}
          nestedScrollEnabled={true}
        >
          {phase === PHASE.NAME_ENTRY && (
            <View style={styles.contentColumn}>
              <CrescentMoonScene
                moonColor={colors.sceneryMoon}
                accentColor={colors.goldLeaf}
                width={96}
                height={42}
                style={styles.moonAccent}
              />

              <View style={[styles.cardWrapper, { marginBottom: spacing.md }]}>
                <RoleCard
                  faceDown
                  neutralBack
                  width={faceDownWidth}
                  pageMode={STORYBOOK_MODES.NIGHT}
                  style={styles.faceDownCard}
                />
              </View>

              <View style={[styles.sealTitleRow, { flexDirection: rowDirection, gap: spacing.sm }]}>
                <View
                  style={[
                    styles.lockMedallion,
                    {
                      backgroundColor: colors.goldSurface,
                      borderColor: colors.goldLeaf,
                      borderWidth: borders.hairline,
                    },
                  ]}
                >
                  <StorybookIcon name="lock" size={16} color={colors.goldOnSurface} />
                </View>
                <ChapterTitle
                  title={t("secretRole")}
                  size="section"
                  align="center"
                  pageMode={STORYBOOK_MODES.NIGHT}
                  style={styles.inlineChapterTitle}
                />
              </View>
              <Text
                style={[
                  type.helper,
                  styles.mysteryHint,
                  {
                    color: colors.inkSecondary,
                    marginTop: spacing.xs,
                    paddingHorizontal: spacing.sm,
                  },
                ]}
              >
                {t("secretRoleHint")}
              </Text>

              <View
                style={[
                  styles.bookPanel,
                  elevation.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    borderWidth: borders.hairline,
                    borderRadius: radii.lg,
                    padding: spacing.lg,
                    marginTop: spacing.md,
                    gap: spacing.sm,
                  },
                ]}
              >
                <View pointerEvents="none" style={styles.cornerTL}>
                  <CornerFlourish color={colors.goldLeaf} size={14} position="tl" />
                </View>
                <View pointerEvents="none" style={styles.cornerTR}>
                  <CornerFlourish color={colors.goldLeaf} size={14} position="tr" />
                </View>

                <Text
                  style={[
                    type.cardTitle,
                    { color: colors.inkPrimary, textAlign },
                  ]}
                >
                  {t("enterYourName")}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    type.bodyStrong,
                    {
                      color: colors.inkPrimary,
                      borderColor: nameError
                        ? colors.semantic.error.border
                        : colors.goldLeaf,
                      borderWidth: borders.medium,
                      borderRadius: radii.md,
                      backgroundColor: colors.surfaceElevated,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm + 2,
                      minHeight: spacing.touchMin + 6,
                      textAlign,
                    },
                  ]}
                  placeholder={t("namePlaceholder")}
                  placeholderTextColor={colors.inkMuted}
                  value={name}
                  onChangeText={(val) => {
                    setName(val);
                    if (nameError) setNameError(null);
                  }}
                  autoCorrect={false}
                  returnKeyType="done"
                  blurOnSubmit={false}
                  onSubmitEditing={handleReveal}
                />
                {Boolean(nameError) && (
                  <Banner
                    variant="error"
                    message={t(
                      nameError === "duplicate"
                        ? "nameAlreadyUsed"
                        : "nameRequired",
                    )}
                    tornEdge={false}
                    pageMode={STORYBOOK_MODES.NIGHT}
                  />
                )}
              </View>
            </View>
          )}

          {phase === PHASE.READY_TO_REVEAL && (
            <View style={styles.contentColumn}>
              <View style={[styles.cardWrapper, { marginBottom: spacing.md }]}>
                <RoleCard
                  faceDown
                  neutralBack
                  selected
                  width={heroCardWidth}
                  onPress={handleReadyReveal}
                  pageMode={STORYBOOK_MODES.NIGHT}
                  style={styles.faceDownCard}
                />
              </View>

              <View
                style={[
                  styles.bookPanel,
                  elevation.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.goldLeaf,
                    borderWidth: borders.medium,
                    borderRadius: radii.lg,
                    padding: spacing.lg,
                    gap: spacing.md,
                  },
                ]}
              >
                <View pointerEvents="none" style={styles.cornerTL}>
                  <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
                </View>
                <View pointerEvents="none" style={styles.cornerTR}>
                  <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
                </View>
                <View pointerEvents="none" style={styles.cornerBL}>
                  <CornerFlourish color={colors.goldLeaf} size={16} position="bl" />
                </View>
                <View pointerEvents="none" style={styles.cornerBR}>
                  <CornerFlourish color={colors.goldLeaf} size={16} position="br" />
                </View>

                {/* Next-Player Nameplate */}
                <View style={styles.handoffBadgeContainer}>
                  <View
                    style={[
                      styles.handoffKickerRow,
                      { flexDirection: rowDirection, gap: spacing.xs + 2 },
                    ]}
                  >
                    <StorybookIcon name="crown" size={14} color={colors.goldInk} />
                    <Text style={[type.kicker, { color: colors.goldInk }]}>
                      {t("nextPlayer")}
                    </Text>
                    <StorybookIcon name="crown" size={14} color={colors.goldInk} />
                  </View>

                  <View
                    style={[
                      styles.handoffNameplate,
                      {
                        backgroundColor: colors.goldSurface,
                        borderColor: colors.goldLeaf,
                        borderWidth: borders.hairline,
                        borderRadius: radii.md,
                        paddingVertical: spacing.sm,
                        paddingHorizontal: spacing.md,
                        marginTop: spacing.xs,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.hero,
                        styles.handoffPlayerName,
                        { color: colors.goldOnSurface },
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {currentAssignment.playerName}
                    </Text>
                  </View>
                </View>

                {/* High-visibility phone passing callout */}
                <View
                  style={[
                    styles.instructionBanner,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.borderStrong,
                      borderWidth: borders.hairline,
                      borderRadius: radii.md,
                      paddingVertical: spacing.sm + 4,
                      paddingHorizontal: spacing.md,
                      gap: spacing.xs,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.instructionTitleRow,
                      { flexDirection: rowDirection, gap: spacing.sm },
                    ]}
                  >
                    <View
                      style={[
                        styles.lockMedallion,
                        {
                          backgroundColor: colors.goldSurface,
                          borderColor: colors.goldLeaf,
                          borderWidth: borders.hairline,
                        },
                      ]}
                    >
                      <StorybookIcon name="users" size={16} color={colors.goldOnSurface} />
                    </View>
                    <Text
                      style={[
                        type.bodyStrong,
                        {
                          color: colors.inkPrimary,
                          textAlign,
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
                      type.helper,
                      {
                        color: colors.inkSecondary,
                        textAlign,
                      },
                    ]}
                  >
                    {t("passPhoneToPlayerPrompt", {
                      name: currentAssignment.playerName,
                    })}
                  </Text>
                </View>

                <SealButton
                  key="btn-ready-reveal"
                  label={t("revealMyRole")}
                  icon="eye"
                  showSeal
                  lockMs={0}
                  onPress={handleReadyReveal}
                  variant="primary"
                  size="large"
                  pageMode={STORYBOOK_MODES.NIGHT}
                  style={styles.fullWidth}
                />
              </View>
            </View>
          )}

          {phase === PHASE.REVEALED && (
            <View style={styles.contentColumn}>
              <StatusChip
                label={t("youAre")}
                icon={isWerewolfFaction ? "wolf" : "shield"}
                tone={isWerewolfFaction ? "danger" : "village"}
                pageMode={STORYBOOK_MODES.NIGHT}
                style={{ alignSelf: "center", marginBottom: spacing.xs }}
              />

              <Text
                style={[
                  type.hero,
                  styles.roleName,
                  {
                    color: revealAccent.text,
                    marginBottom: spacing.xs,
                  },
                ]}
              >
                {localize(role.names)}
              </Text>

              <OrnamentDivider
                variant={isWerewolfFaction ? "paw" : "moon"}
                pageMode={STORYBOOK_MODES.NIGHT}
                style={{ marginBottom: spacing.sm }}
              />

              <View style={[styles.cardWrapper, { marginBottom: spacing.sm }]}>
                <RoleCard
                  role={role}
                  playerId={currentAssignment?.playerId}
                  width={heroCardWidth}
                  selected
                  showName={true}
                  showFaction={true}
                  showShortDescription={true}
                  pageMode={STORYBOOK_MODES.NIGHT}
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
                    flexDirection: rowDirection,
                    borderColor: revealAccent.border,
                    borderWidth: borders.hairline,
                    borderRadius: radii.md,
                    backgroundColor: pressed
                      ? colors.surfacePressed
                      : revealAccent.bg,
                    minHeight: spacing.touchMin,
                    paddingVertical: spacing.sm,
                    paddingHorizontal: spacing.md,
                    marginTop: spacing.xs,
                    marginBottom: spacing.sm,
                    gap: spacing.sm,
                  },
                ]}
              >
                <StorybookIcon
                  name={isCardFlipped ? "flip" : "book"}
                  size={16}
                  color={revealAccent.text}
                />
                <Text
                  style={[
                    type.caption,
                    {
                      color: revealAccent.text,
                      textAlign,
                      flexShrink: 1,
                    },
                  ]}
                >
                  {isCardFlipped
                    ? t("tapCardToReturnFront")
                    : t("tapCardToReadDetails")}
                </Text>
              </Pressable>

              <SealButton
                key="btn-hide-role"
                label={t("hideRole")}
                icon="lock"
                showSeal
                lockMs={0}
                onPress={handleHide}
                variant="primary"
                size="large"
                pageMode={STORYBOOK_MODES.NIGHT}
                style={{ marginTop: spacing.md, width: "100%" }}
              />
            </View>
          )}
        </ScrollView>

        {phase === PHASE.NAME_ENTRY && (
          <View
            style={{
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.sm,
              paddingBottom: spacing.md,
              backgroundColor: colors.canvas,
              borderTopColor: colors.border,
              borderTopWidth: borders.hairline,
            }}
          >
            <SealButton
              key="btn-name-reveal"
              label={t("revealMyRole")}
              icon="eye"
              showSeal
              lockMs={0}
              onPress={handleReveal}
              variant="primary"
              size="large"
              pageMode={STORYBOOK_MODES.NIGHT}
              style={{ width: "100%" }}
            />
          </View>
        )}
      </KeyboardAvoidingView>

      <Dialog
        visible={restartVisible}
        title={t("restartConfirmTitle")}
        body={t("restartConfirmBody")}
        confirmLabel={t("restart")}
        cancelLabel={t("cancel")}
        destructive
        pageMode={STORYBOOK_MODES.NIGHT}
        onConfirm={handleRestart}
        onCancel={() => setRestartVisible(false)}
      />

      <Dialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        destructive
        pageMode={STORYBOOK_MODES.NIGHT}
        onConfirm={handleLeave}
        onCancel={() => setLeaveVisible(false)}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  topBar: {
    alignItems: "stretch",
    justifyContent: "space-between",
  },
  topBtn: {
    flex: 1,
    minWidth: 0,
  },
  keyboardAvoid: {
    flex: 1,
    width: "100%",
  },
  center: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  contentColumn: {
    width: "100%",
    maxWidth: 400,
    alignItems: "center",
  },
  moonAccent: {
    marginBottom: 2,
  },
  cardWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  faceDownCard: {
    marginVertical: 4,
  },
  revealedCard: {
    marginVertical: 4,
  },
  sealTitleRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  inlineChapterTitle: {
    width: "auto",
  },
  lockMedallion: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  mysteryHint: {
    textAlign: "center",
  },
  bookPanel: {
    width: "100%",
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 6,
    left: 6,
  },
  cornerTR: {
    position: "absolute",
    top: 6,
    right: 6,
  },
  cornerBL: {
    position: "absolute",
    bottom: 6,
    left: 6,
  },
  cornerBR: {
    position: "absolute",
    bottom: 6,
    right: 6,
  },
  input: {
    width: "100%",
  },
  handoffBadgeContainer: {
    width: "100%",
    alignItems: "center",
  },
  handoffKickerRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  handoffNameplate: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  handoffPlayerName: {
    textAlign: "center",
  },
  instructionBanner: {
    width: "100%",
  },
  instructionTitleRow: {
    alignItems: "center",
  },
  roleName: {
    maxWidth: "100%",
    textAlign: "center",
  },
  flipInstructionBanner: {
    width: "100%",
    maxWidth: 320,
    alignItems: "center",
    justifyContent: "center",
  },
  fullWidth: {
    width: "100%",
  },
});

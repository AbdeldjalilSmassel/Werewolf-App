import React, { useEffect, useRef, useState } from "react";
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
  useWindowDimensions,
} from "react-native";
import {
  useTheme,
  spacing,
  typography,
  getTypography,
  gothicBorders,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { ASSIGNMENT_MODES } from "../game/validation";
import { getRoleById } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import ParchmentBanner from "../components/ParchmentBanner";
import ProgressBadge from "../components/ProgressBadge";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleCard from "../components/RoleCard";

const PHASE = {
  NAME_ENTRY: "name-entry",
  READY_TO_REVEAL: "ready-to-reveal",
  REVEALED: "revealed",
};

export default function RoleRevealScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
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
    resetGame,
    resetSetup,
    isPlayerNameTaken,
  } = useGame();

  const [name, setName] = useState("");
  const [phase, setPhase] = useState(PHASE.NAME_ENTRY);
  const [nameError, setNameError] = useState(null);
  const [restartVisible, setRestartVisible] = useState(false);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const actionLockRef = useRef(false);

  useEffect(() => {
    if (isComplete) {
      navigation.replace("Completion");
    }
  }, [isComplete, navigation]);

  useEffect(() => {
    actionLockRef.current = false;
    if (!currentAssignment) return;
    setName(currentAssignment.playerName || "");
    setNameError(null);
    setPhase(
      currentAssignment.playerName ? PHASE.READY_TO_REVEAL : PHASE.NAME_ENTRY,
    );
  }, [currentAssignment?.playerId]);

  // Intercept the hardware back button on Android so mid-reveal
  // navigation always goes through the same confirmation as the
  // explicit "Return to Main Screen" button (privacy + accidental
  // data-loss protection).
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

  if (!currentAssignment) return null;

  const role = getRoleById(currentAssignment.roleId);
  const isWerewolfFaction =
    role?.category === "werewolf" || role?.category === "werewolves";

  const handleReveal = () => {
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
  };

  const handleHide = () => {
    if (phase !== PHASE.REVEALED || actionLockRef.current) return;
    actionLockRef.current = true;
    const nextIndex = currentPlayerIndex + 1;
    if (assignments && nextIndex < assignments.length) {
      const nextAssignment = assignments[nextIndex];
      const nextHasPreassigned = Boolean(
        nextAssignment.playerName && nextAssignment.playerName.trim().length > 0
      );
      setName(nextAssignment.playerName || "");
      setNameError(null);
      setPhase(nextHasPreassigned ? PHASE.READY_TO_REVEAL : PHASE.NAME_ENTRY);
    } else {
      setPhase(PHASE.NAME_ENTRY);
    }
    advanceToNextPlayer();
  };

  const handleReadyReveal = () => {
    if (phase !== PHASE.READY_TO_REVEAL || actionLockRef.current) return;
    actionLockRef.current = true;
    markCurrentPlayerRevealed();
    setPhase(PHASE.REVEALED);
    actionLockRef.current = false;
  };

  const handleRestart = () => {
    setRestartVisible(false);
    resetGame();
    navigation.replace("DistributionConfirmation");
  };

  const handleLeave = () => {
    setLeaveVisible(false);
    resetSetup();
    navigation.reset({ index: 0, routes: [{ name: "Main" }] });
  };

  // Select backdrop atmosphere: blood moon for werewolf, mystic twilight for village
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

      {/* Only the current player's own role is ever rendered. Once
          "Hide Role" is tapped, this component holds no visible trace
          of it, and the very next player starts from NAME_ENTRY again. */}
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
      <ScrollView
        contentContainerStyle={styles.center}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {phase === PHASE.NAME_ENTRY && (
          <View style={styles.contentColumn}>
            <View style={styles.cardWrapper}>
              <RoleCard
                faceDown
                width={faceDownWidth}
                style={styles.faceDownCard}
              />
            </View>

            <Text
              style={[
                styles.mysteryTitle,
                type.card,
                { color: colors.primary },
              ]}
            >
              {t("secretRole")}
            </Text>
            <Text
              style={[
                styles.mysteryHint,
                type.helper,
                { color: colors.textSecondary },
              ]}
            >
              {t("secretRoleHint")}
            </Text>

            <Text
              style={[
                styles.prompt,
                type.card,
                {
                  color: colors.textPrimary,
                  textAlign: isRTL ? "right" : "left",
                  marginTop: spacing.md,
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
                  borderColor: nameError ? colors.danger : colors.borderStrong,
                  backgroundColor: colors.surface,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
              placeholder={t("namePlaceholder")}
              placeholderTextColor={colors.textSecondary}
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
                  { color: colors.danger, textAlign: isRTL ? "right" : "left" },
                ]}
              >
                {t(
                  nameError === "duplicate"
                    ? "nameAlreadyUsed"
                    : "nameRequired",
                )}
              </Text>
            )}

            <GameButton
              label={t("revealMyRole")}
              onPress={handleReveal}
              variant="gold"
              size="large"
              hasOrnaments
              style={{ marginTop: spacing.lg, width: "100%" }}
            />
          </View>
        )}

        {phase === PHASE.READY_TO_REVEAL && (
          <View style={styles.contentColumn}>
            <View style={styles.cardWrapper}>
              <RoleCard
                faceDown
                width={heroCardWidth}
                onPress={handleReadyReveal}
                style={styles.faceDownCard}
              />
            </View>

            <Text
              style={[
                styles.mysteryTitle,
                type.card,
                { color: colors.primary },
              ]}
            >
              {currentAssignment.playerName}
            </Text>

            <View
              style={[
                styles.instructionBanner,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.instructionText,
                  type.card,
                  { color: colors.textPrimary, textAlign: "center" },
                ]}
              >
                {t("passPhoneToPlayer", {
                  name: currentAssignment.playerName,
                })}
              </Text>
            </View>

            <Text
              style={[
                styles.mysteryHint,
                type.helper,
                { color: colors.textSecondary },
              ]}
            >
              {t("passPhoneToPlayerPrompt", {
                name: currentAssignment.playerName,
              })}
            </Text>

            <GameButton
              label={t("revealMyRole")}
              onPress={handleReadyReveal}
              variant="gold"
              size="large"
              hasOrnaments
              style={{ marginTop: spacing.lg, width: "100%" }}
            />
          </View>
        )}

        {phase === PHASE.REVEALED && (
          <View style={styles.contentColumn}>
            <Text
              style={[
                styles.youAre,
                type.caption,
                { color: colors.textSecondary },
              ]}
            >
              ◈ {t("youAre").toUpperCase()} ◈
            </Text>

            <Text
              style={[
                styles.roleName,
                type.display,
                {
                  color: isWerewolfFaction ? colors.danger : colors.primary,
                },
              ]}
            >
              {localize(role.names).toUpperCase()}
            </Text>

            <View style={styles.cardWrapper}>
              <RoleCard
                role={role}
                width={heroCardWidth}
                selected
                showName={true}
                showFaction={true}
                style={styles.revealedCard}
              />
            </View>

            {role?.descriptions && (
              <ParchmentBanner
                accent={isWerewolfFaction ? "crimson" : "gold"}
                subtitle={localize(role.descriptions)}
                style={styles.roleBanner}
              />
            )}

            <GameButton
              label={t("hideRole")}
              onPress={handleHide}
              variant="crimson"
              size="large"
              hasOrnaments
              style={{ marginTop: spacing.xl, width: "100%" }}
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
    paddingBottom: spacing.xxl + 32,
  },
  contentColumn: {
    width: "100%",
    maxWidth: 380,
    alignItems: "center",
  },
  cardWrapper: {
    marginBottom: spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
  instructionBanner: {
    width: "100%",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  instructionText: {
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 20,
  },
  faceDownCard: {
    marginVertical: spacing.xs,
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
    paddingHorizontal: spacing.md,
  },
  prompt: {
    width: "100%",
    marginBottom: spacing.sm,
    fontWeight: "700",
  },
  input: {
    width: "100%",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...typography.body,
    minHeight: 52,
  },
  errorText: {
    width: "100%",
    marginTop: spacing.xs,
    ...typography.helper,
    fontWeight: "700",
  },
  youAre: {
    letterSpacing: 2.5,
    marginBottom: 4,
    fontWeight: "700",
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
});

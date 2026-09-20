import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TextInput, BackHandler } from "react-native";
import {
  useTheme,
  radii,
  spacing,
  typography,
  getTypography,
  elevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";
import ProgressBadge from "../components/ProgressBadge";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleEmblem from "../components/RoleEmblem";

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
  const {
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

  useEffect(() => {
    if (isComplete) {
      navigation.replace("Completion");
    }
  }, [isComplete, navigation]);

  useEffect(() => {
    if (!currentAssignment) return;
    setName(currentAssignment.playerName);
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

  const handleReveal = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError("required");
      return;
    }
    if (isPlayerNameTaken(trimmed)) {
      setNameError("duplicate");
      return;
    }
    setNameError(null);
    recordCurrentPlayerName(trimmed);
    markCurrentPlayerRevealed();
    setPhase(PHASE.REVEALED);
  };

  const handleHide = () => setPhase(PHASE.HIDDEN);

  const handleReadyReveal = () => {
    markCurrentPlayerRevealed();
    setPhase(PHASE.REVEALED);
  };

  const handleNext = () => {
    advanceToNextPlayer();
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

  return (
    <ScreenContainer>
      <View
        style={[
          styles.topBar,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <PrimaryButton
          label={t("restartGame")}
          onPress={() => setRestartVisible(true)}
          variant="outline"
          style={styles.topBtn}
        />
        <PrimaryButton
          label={t("returnToMainScreen")}
          onPress={() => setLeaveVisible(true)}
          variant="outline"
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
      <View style={styles.center}>
        {phase === PHASE.NAME_ENTRY && (
          <>
            <View
              style={[
                styles.mysteryCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.mysteryIcon, { color: colors.primary }]}>
                ?
              </Text>
              <Text
                style={[
                  styles.mysteryTitle,
                  type.card,
                  { color: colors.textPrimary },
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
            </View>
            <Text
              style={[styles.prompt, type.card, { color: colors.textPrimary }]}
            >
              {t("enterYourName")}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  borderColor: nameError ? colors.danger : colors.border,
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
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {t(
                  nameError === "duplicate"
                    ? "nameAlreadyUsed"
                    : "nameRequired",
                )}
              </Text>
            )}
            <PrimaryButton
              label={t("revealMyRole")}
              onPress={handleReveal}
              style={{ marginTop: 20 }}
            />
          </>
        )}

        {phase === PHASE.READY_TO_REVEAL && (
          <>
            <View
              style={[
                styles.mysteryCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.mysteryIcon, { color: colors.primary }]}>✦</Text>
              <Text style={[styles.mysteryTitle, type.card, { color: colors.textPrimary }]}>
                {currentAssignment.playerName}
              </Text>
              <Text style={[styles.mysteryHint, type.helper, { color: colors.textSecondary }]}>
                {t("secretRoleHint")}
              </Text>
            </View>
            <PrimaryButton
              label={t("revealMyRole")}
              onPress={handleReadyReveal}
            />
          </>
        )}

        {phase === PHASE.REVEALED && (
          <>
            <RoleEmblem role={role} icon={role?.icon} />
            <Text
              style={[
                styles.youAre,
                type.body,
                { color: colors.textSecondary },
              ]}
            >
              {t("youAre")}
            </Text>
            <Text
              style={[styles.roleName, type.display, { color: colors.primary }]}
            >
              {localize(role.names).toUpperCase()}
            </Text>
            <PrimaryButton
              label={t("hideRole")}
              onPress={handleHide}
              variant="danger"
              style={{ marginTop: 30 }}
            />
          </>
        )}

        {phase === PHASE.HIDDEN && (
          <>
            <Text style={styles.hiddenIcon}>🙈</Text>
            <Text
              style={[
                styles.hiddenText,
                type.card,
                { color: colors.textPrimary },
              ]}
            >
              {t("roleHidden")}
            </Text>
            <Text
              style={[
                styles.passText,
                type.helper,
                { color: colors.textSecondary },
              ]}
            >
              {t("passThePhone")}
            </Text>
            <PrimaryButton
              label={t("nextPlayer")}
              onPress={handleNext}
              style={{ marginTop: 30 }}
            />
          </>
        )}
      </View>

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
  topBtn: { flex: 1, minWidth: 0, paddingVertical: spacing.sm },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  mysteryCard: {
    width: "100%",
    maxWidth: 360,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    marginBottom: spacing.xl,
    ...elevation.low,
  },
  mysteryIcon: {
    fontSize: 64,
    lineHeight: 72,
    fontWeight: "900",
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  mysteryTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
    textAlign: "center",
  },
  mysteryHint: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginTop: spacing.sm,
  },
  prompt: { ...typography.card, marginBottom: spacing.md },
  input: {
    width: "100%",
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...typography.body,
    minHeight: 52,
  },
  errorText: { marginTop: spacing.sm, ...typography.helper, fontWeight: "600" },
  youAre: { ...typography.body, fontWeight: "600" },
  roleName: {
    maxWidth: "100%",
    flexShrink: 1,
    ...typography.display,
    fontSize: 32,
    letterSpacing: 1,
    marginTop: 4,
    textAlign: "center",
  },
  hiddenIcon: { fontSize: 56, marginBottom: 14 },
  hiddenText: { ...typography.card, marginBottom: spacing.xs },
  passText: { ...typography.helper, textAlign: "center" },
});

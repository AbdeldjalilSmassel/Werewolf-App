import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TextInput, BackHandler, Image } from "react-native";
import {
  useTheme,
  radii,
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
import ParchmentBanner from "../components/ParchmentBanner";
import ProgressBadge from "../components/ProgressBadge";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleEmblem from "../components/RoleEmblem";

const CARD_BACK_ORNATE = require("../../assets/cards/card-back-ornate.jpg");

const PHASE = {
  NAME_ENTRY: "name-entry",
  READY_TO_REVEAL: "ready-to-reveal",
  REVEALED: "revealed",
};

export default function RoleRevealScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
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

  useEffect(() => {
    if (isComplete) {
      navigation.replace("Completion");
    }
  }, [isComplete, navigation]);

  useEffect(() => {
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
  const isWerewolfFaction = role?.faction === "werewolves";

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

  const handleHide = () => {
    const nextIndex = currentPlayerIndex + 1;
    if (assignments && nextIndex < assignments.length) {
      const nextAssignment = assignments[nextIndex];
      setName(nextAssignment.playerName || "");
      setNameError(null);
      setPhase(
        nextAssignment.playerName ? PHASE.READY_TO_REVEAL : PHASE.NAME_ENTRY,
      );
    } else {
      setPhase(PHASE.NAME_ENTRY);
    }
    advanceToNextPlayer();
  };

  const handleReadyReveal = () => {
    markCurrentPlayerRevealed();
    setPhase(PHASE.REVEALED);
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
      <View style={styles.center}>
        {phase === PHASE.NAME_ENTRY && (
          <View style={styles.contentColumn}>
            <GothicCard
              variant="gold"
              elevated
              style={styles.mysteryCard}
            >
              <View style={styles.cardBackContainer}>
                <Image
                  source={CARD_BACK_ORNATE}
                  style={styles.cardBackImage}
                  resizeMode="cover"
                />
                <View style={styles.cardBackOverlay}>
                  <Text style={styles.sealGlyph}>⚔</Text>
                </View>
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
            </GothicCard>

            <Text
              style={[
                styles.prompt,
                type.card,
                { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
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
              style={{ marginTop: spacing.xl, width: "100%" }}
            />
          </View>
        )}

        {phase === PHASE.READY_TO_REVEAL && (
          <View style={styles.contentColumn}>
            <GothicCard
              variant="gold"
              elevated
              style={styles.mysteryCard}
            >
              <View style={styles.cardBackContainer}>
                <Image
                  source={CARD_BACK_ORNATE}
                  style={styles.cardBackImage}
                  resizeMode="cover"
                />
                <View style={styles.cardBackOverlay}>
                  <Text style={styles.sealGlyph}>✦</Text>
                </View>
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
              <Text
                style={[
                  styles.mysteryHint,
                  type.helper,
                  { color: colors.textSecondary },
                ]}
              >
                {t("secretRoleHint")}
              </Text>
            </GothicCard>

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
            <View style={styles.emblemWrapper}>
              <RoleEmblem role={role} icon={role?.icon} size={150} />
            </View>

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
                  color: isWerewolfFaction
                    ? colors.danger
                    : colors.primary,
                },
              ]}
            >
              {localize(role.names).toUpperCase()}
            </Text>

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
  topBtn: { flex: 1, minWidth: 0 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
  },
  contentColumn: {
    width: "100%",
    maxWidth: 380,
    alignItems: "center",
  },
  mysteryCard: {
    width: "100%",
    alignItems: "center",
    marginBottom: spacing.xl,
    paddingVertical: spacing.xl,
  },
  cardBackContainer: {
    width: 90,
    height: 125,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: gothicBorders.ornate,
    borderColor: "#D4AF37",
    overflow: "hidden",
    marginBottom: spacing.md,
    ...gothicElevation.goldGlow,
  },
  cardBackImage: {
    width: "100%",
    height: "100%",
  },
  cardBackOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 14, 20, 0.42)",
    alignItems: "center",
    justifyContent: "center",
  },
  sealCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "rgba(212, 175, 55, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  sealGlyph: {
    fontSize: 28,
    color: "#FDE68A",
    textAlign: "center",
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
    marginTop: spacing.sm,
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
  emblemWrapper: {
    marginBottom: spacing.md,
    alignItems: "center",
  },
  youAre: {
    letterSpacing: 2.5,
    marginBottom: 4,
    fontWeight: "700",
    textAlign: "center",
  },
  roleName: {
    maxWidth: "100%",
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: 1.5,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: spacing.md,
  },
  roleBanner: {
    width: "100%",
    marginTop: spacing.xs,
  },
});

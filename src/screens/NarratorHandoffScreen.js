import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  BackHandler,
  useWindowDimensions,
} from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getSanitizedHandoffSummary } from "../game/revealFlow";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleCard from "../components/RoleCard";

export default function NarratorHandoffScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { width: screenWidth } = useWindowDimensions();
  const sealedCardWidth = Math.min(200, Math.max(164, Math.round(screenWidth * 0.46)));

  const {
    assignments,
    isComplete,
    confirmNarratorHandoff,
    resetGame,
    resetSetup,
  } = useGame();

  const [restartVisible, setRestartVisible] = useState(false);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const actionLockRef = useRef(false);

  // Guard against invalid entry if distribution has not completed
  useEffect(() => {
    if (!assignments || assignments.length === 0) {
      navigation.replace("GameSetup");
      return;
    }
    if (!isComplete) {
      navigation.replace("RoleReveal");
    }
  }, [assignments, isComplete, navigation]);

  // Intercept Android hardware back button to preserve the privacy boundary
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

  if (!assignments || !isComplete) {
    return <ScreenContainer phase="night" />;
  }

  const sanitizedSummary = getSanitizedHandoffSummary({ assignments });

  const handleNarratorContinue = () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    confirmNarratorHandoff();
    navigation.replace("Completion");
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
    <ScreenContainer phase="night">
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

      <ScrollView
        contentContainerStyle={styles.center}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentColumn}>
          <View style={styles.cardWrapper}>
            <View pointerEvents="none" style={styles.sealedAura} />
            <RoleCard
              faceDown
              selected
              width={sealedCardWidth}
              style={styles.faceDownCard}
            />
          </View>

          <GothicCard variant="gold" elevated style={styles.handoffPanel}>
            <View
              style={[
                styles.sealBadgeRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GothicIcon name="lock" size={24} medallion variant="gold" />
              <Text
                style={[
                  styles.kicker,
                  type.caption,
                  { color: colors.primary },
                ]}
              >
                {t("narratorHandoffKicker").toUpperCase()}
              </Text>
            </View>

            <Text
              style={[
                styles.title,
                type.screen,
                { color: "#FDE68A", textAlign: "center" },
              ]}
            >
              {t("passPhoneToNarratorTitle")}
            </Text>

            <View
              style={[
                styles.instructionBanner,
                {
                  backgroundColor: "#231C11",
                  borderColor: "#967341",
                },
              ]}
            >
              <Text
                style={[
                  styles.instructionText,
                  type.body,
                  {
                    color: colors.textPrimary,
                    textAlign: "center",
                    writingDirection: isRTL ? "rtl" : "ltr",
                  },
                ]}
              >
                {t("passPhoneToNarratorBody")}
              </Text>
            </View>

            {sanitizedSummary.totalPlayers > 0 && (
              <Text
                style={[
                  styles.countNotice,
                  type.helper,
                  {
                    color: colors.textSecondary,
                    textAlign: "center",
                    writingDirection: isRTL ? "rtl" : "ltr",
                  },
                ]}
              >
                {t("allPlayersReceived", {
                  count: sanitizedSummary.totalPlayers,
                })}
              </Text>
            )}

            <Text
              style={[
                styles.privacyNotice,
                type.caption,
                {
                  color: colors.textTertiary,
                  textAlign: "center",
                  writingDirection: isRTL ? "rtl" : "ltr",
                },
              ]}
            >
              {t("narratorHandoffPrivacyNotice")}
            </Text>

            <GameButton
              label={t("narratorContinueButton")}
              icon="scroll"
              onPress={handleNarratorContinue}
              variant="gold"
              size="large"
              hasOrnaments
              style={styles.continueBtn}
            />
          </GothicCard>
        </View>
      </ScrollView>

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
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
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
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(212, 175, 55, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.18)",
  },
  faceDownCard: {
    marginVertical: spacing.xs,
  },
  handoffPanel: {
    width: "100%",
    alignItems: "center",
    padding: spacing.lg,
    gap: spacing.xs,
  },
  sealBadgeRow: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 2,
  },
  kicker: {
    letterSpacing: 1.8,
    fontWeight: "800",
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  instructionBanner: {
    width: "100%",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    marginVertical: spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  instructionText: {
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 22,
  },
  countNotice: {
    marginTop: 2,
    lineHeight: 19,
  },
  privacyNotice: {
    marginTop: 2,
    lineHeight: 17,
    paddingHorizontal: spacing.xs,
  },
  continueBtn: {
    marginTop: spacing.md,
    width: "100%",
  },
});

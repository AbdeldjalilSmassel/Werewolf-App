import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  BackHandler,
  useWindowDimensions,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getSanitizedHandoffSummary } from "../game/revealFlow";
import { ORNAMENTS, SCENERY, StorybookIcon } from "../assets";
import {
  Page,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
  Dialog,
} from "../components/storybook";
import RoleCard from "../components/RoleCard";

const { CornerFlourish } = ORNAMENTS;
const { CrescentMoonScene } = SCENERY;

export default function NarratorHandoffScreen({ navigation }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
  } = useStorybookTheme(STORYBOOK_MODES.NIGHT);
  const { t } = useI18n();
  const { width: screenWidth } = useWindowDimensions();
  const sealedCardWidth = Math.min(200, Math.max(164, Math.round(screenWidth * 0.46)));

  const {
    assignments,
    isComplete,
    narratorHandoffConfirmed,
    confirmNarratorHandoff,
    resetGame,
    resetSetup,
  } = useGame();

  const [restartVisible, setRestartVisible] = useState(false);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const actionLockRef = useRef(false);

  // Guard against invalid entry if distribution has not completed, and
  // transition to Narrator Hall only after context commits confirmation
  useEffect(() => {
    if (!assignments || assignments.length === 0) {
      navigation.replace("GameSetup");
      return;
    }
    if (!isComplete) {
      navigation.replace("RoleReveal");
      return;
    }
    if (narratorHandoffConfirmed) {
      navigation.replace("Completion");
    }
  }, [assignments, isComplete, narratorHandoffConfirmed, navigation]);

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
    return <Page pageMode={STORYBOOK_MODES.NIGHT} />;
  }

  const sanitizedSummary = getSanitizedHandoffSummary({ assignments });

  const handleNarratorContinue = () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    confirmNarratorHandoff();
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

      <ScrollView
        contentContainerStyle={[
          styles.center,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xs,
            paddingBottom: spacing.xxl,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentColumn}>
          <CrescentMoonScene
            moonColor={colors.sceneryMoon}
            accentColor={colors.goldLeaf}
            width={104}
            height={46}
            style={styles.moonAccent}
          />

          <View style={[styles.cardWrapper, { marginBottom: spacing.md }]}>
            <RoleCard
              faceDown
              selected
              width={sealedCardWidth}
              pageMode={STORYBOOK_MODES.NIGHT}
              style={styles.faceDownCard}
            />
          </View>

          <View
            style={[
              styles.handoffPanel,
              elevation.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
                padding: spacing.lg,
                gap: spacing.sm,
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

            <StatusChip
              label={t("narratorHandoffKicker")}
              icon="lock"
              tone="village"
              pageMode={STORYBOOK_MODES.NIGHT}
              style={styles.centerChip}
            />

            <ChapterTitle
              title={t("passPhoneToNarratorTitle")}
              size="chapter"
              align="center"
              pageMode={STORYBOOK_MODES.NIGHT}
            />

            <OrnamentDivider
              variant="moon"
              pageMode={STORYBOOK_MODES.NIGHT}
            />

            <View
              style={[
                styles.instructionBanner,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.borderStrong,
                  borderWidth: borders.hairline,
                  borderRadius: radii.md,
                  paddingVertical: spacing.md,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <Text
                style={[
                  type.bodyStrong,
                  styles.centeredText,
                  {
                    color: colors.inkPrimary,
                    writingDirection: isRTL ? "rtl" : "ltr",
                  },
                ]}
              >
                {t("passPhoneToNarratorBody")}
              </Text>
            </View>

            {sanitizedSummary.totalPlayers > 0 && (
              <View
                style={[
                  styles.countRow,
                  { flexDirection: rowDirection, gap: spacing.xs + 2 },
                ]}
              >
                <StorybookIcon
                  name="users"
                  size={15}
                  color={colors.goldInk}
                />
                <Text
                  style={[
                    type.helper,
                    styles.centeredText,
                    {
                      color: colors.goldInk,
                      writingDirection: isRTL ? "rtl" : "ltr",
                    },
                  ]}
                >
                  {t("allPlayersReceived", {
                    count: sanitizedSummary.totalPlayers,
                  })}
                </Text>
              </View>
            )}

            <Text
              style={[
                type.caption,
                styles.privacyNotice,
                {
                  color: colors.inkMuted,
                  writingDirection: isRTL ? "rtl" : "ltr",
                  paddingHorizontal: spacing.xs,
                },
              ]}
            >
              {t("narratorHandoffPrivacyNotice")}
            </Text>

            <SealButton
              label={t("narratorContinueButton")}
              icon="scroll"
              showSeal
              lockMs={0}
              onPress={handleNarratorContinue}
              variant="primary"
              size="large"
              pageMode={STORYBOOK_MODES.NIGHT}
              style={{ marginTop: spacing.sm, width: "100%" }}
            />
          </View>
        </View>
      </ScrollView>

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
  handoffPanel: {
    width: "100%",
    alignItems: "center",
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
  centerChip: {
    alignSelf: "center",
  },
  instructionBanner: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  centeredText: {
    textAlign: "center",
  },
  countRow: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  privacyNotice: {
    textAlign: "center",
    marginTop: 2,
  },
});

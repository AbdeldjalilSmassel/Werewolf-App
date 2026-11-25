import React, { memo, useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { ChapterTitle, RibbonStepper } from "./storybook";

const SetupStepIndicator = memo(function SetupStepIndicator({
  currentStep = 1,
  totalSteps = 3,
  title,
  subtitle,
  showChapterTitle = true,
}) {
  const { spacing } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t } = useI18n();

  const defaultTitles = useMemo(
    () => ({
      1: t("step1Title"),
      2: t("step2Title"),
      3: t("step3Title"),
    }),
    [t],
  );

  const defaultSubtitles = useMemo(
    () => ({
      1: t("step1Subtitle"),
      2: t("step2Subtitle"),
      3: t("step3Subtitle"),
    }),
    [t],
  );

  const steps = useMemo(() => {
    const base = [
      { key: "1", numeral: "I", label: t("setupStepRoles") },
      { key: "2", numeral: "II", label: t("setupStepPlayers") },
      { key: "3", numeral: "III", label: t("setupStepRules") },
    ];
    return base.slice(0, Math.max(1, Math.min(3, totalSteps)));
  }, [t, totalSteps]);

  const stepTitle = title || defaultTitles[currentStep] || defaultTitles[1];
  const stepSubtitle =
    subtitle !== undefined ? subtitle : defaultSubtitles[currentStep] || "";

  return (
    <View style={[styles.container, { gap: spacing.sm, marginBottom: spacing.md }]}>
      <RibbonStepper
        steps={steps}
        currentStep={currentStep}
        pageMode={STORYBOOK_MODES.DAY}
      />

      {showChapterTitle && (
        <ChapterTitle
          title={stepTitle}
          subtitle={stepSubtitle}
          align="start"
          size="chapter"
          pageMode={STORYBOOK_MODES.DAY}
        />
      )}
    </View>
  );
});

export default SetupStepIndicator;

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
});

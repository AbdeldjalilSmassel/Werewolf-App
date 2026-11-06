import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import GothicIcon from "./GothicIcon";

const SetupStepIndicator = memo(function SetupStepIndicator({
  currentStep = 1,
  totalSteps = 3,
  title,
  subtitle,
}) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const defaultTitles = {
    1: t("step1Title"),
    2: t("step2Title"),
    3: t("step3Title"),
  };

  const defaultSubtitles = {
    1: t("step1Subtitle"),
    2: t("step2Subtitle"),
    3: t("step3Subtitle"),
  };

  const stepTitle = title || defaultTitles[currentStep] || `Step ${currentStep}`;
  const stepSubtitle = subtitle || defaultSubtitles[currentStep] || "";

  const steps = Array.from({ length: totalSteps }, (_, i) => i + 1);

  return (
    <View style={styles.container}>
      {/* Top Badge: Step X of Y */}
      <View
        style={[
          styles.badge,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.borderStrong,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
          gothicElevation.low,
        ]}
      >
        <View style={[styles.diamond, { backgroundColor: colors.primary }]} />
        <Text style={[styles.badgeText, type.caption, { color: colors.primary }]}>
          {t("stepOf", { step: currentStep, total: totalSteps }).toUpperCase()}
        </Text>
        <View style={[styles.diamond, { backgroundColor: colors.primary }]} />
      </View>

      {/* Segmented Track with Step Dots */}
      <View
        style={[
          styles.trackRow,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        {steps.map((stepNum, idx) => {
          const isCompleted = stepNum < currentStep;
          const isActive = stepNum === currentStep;

          let dotBg = "rgba(100, 116, 139, 0.25)";
          let dotBorder = colors.border;
          let textColor = colors.textSecondary;

          if (isActive) {
            dotBg = colors.primaryContainer || "#D4AF37";
            dotBorder = colors.primary;
            textColor = colors.onPrimaryContainer || "#FDE68A";
          } else if (isCompleted) {
            dotBg = "rgba(46, 125, 50, 0.25)";
            dotBorder = "#40916C";
            textColor = "#81C784";
          }

          return (
            <React.Fragment key={stepNum}>
              {idx > 0 && (
                <View
                  style={[
                    styles.trackLine,
                    {
                      backgroundColor:
                        stepNum <= currentStep
                          ? colors.primary
                          : "rgba(100, 116, 139, 0.25)",
                    },
                  ]}
                />
              )}
              <View
                style={[
                  styles.stepPill,
                  {
                    backgroundColor: dotBg,
                    borderColor: dotBorder,
                  },
                  isActive && gothicElevation.goldGlow,
                ]}
              >
                {isCompleted ? (
                  <GothicIcon name="swords" size={12} color="#81C784" />
                ) : (
                  <Text style={[styles.stepNumText, type.caption, { color: textColor }]}>
                    {stepNum}
                  </Text>
                )}
              </View>
            </React.Fragment>
          );
        })}
      </View>

      {/* Step Title & Subtitle */}
      <View style={styles.titleBlock}>
        <Text
          style={[
            styles.titleText,
            type.gothicTitle,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {stepTitle.toUpperCase()}
        </Text>
        {Boolean(stepSubtitle) && (
          <Text
            style={[
              styles.subtitleText,
              type.vellumBody,
              { color: colors.textSecondary, textAlign: "center" },
            ]}
          >
            {stepSubtitle}
          </Text>
        )}
      </View>
    </View>
  );
});

export default SetupStepIndicator;

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    marginBottom: spacing.md,
    marginTop: spacing.xs,
  },
  badge: {
    alignSelf: "center",
    alignItems: "center",
    gap: 8,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  diamond: {
    width: 5,
    height: 5,
    transform: [{ rotate: "45deg" }],
  },
  badgeText: {
    letterSpacing: 1.5,
    fontWeight: "800",
  },
  trackRow: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: spacing.xs,
    width: "70%",
    maxWidth: 240,
  },
  trackLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 4,
  },
  stepPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: gothicBorders.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: {
    fontWeight: "900",
    fontSize: 11,
  },
  titleBlock: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  titleText: {
    letterSpacing: 0.8,
  },
  subtitleText: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
  },
});

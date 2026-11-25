import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { ORNAMENTS, StorybookIcon } from "../../assets";

const { BookmarkRibbonTail } = ORNAMENTS;

function RibbonStepper({
  steps = [], // [{ key, label, numeral }]
  currentStep = 1, // 1-based index
  subtitle,
  pageMode = STORYBOOK_MODES.DAY,
  modeOverride = null,
  isRTLOverride = null,
  style,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  const normalizedSteps =
    steps.length > 0
      ? steps
      : [
          { key: "1", label: "I", numeral: "1" },
          { key: "2", label: "II", numeral: "2" },
          { key: "3", label: "III", numeral: "3" },
        ];

  const activeStep = normalizedSteps[Math.max(0, Math.min(normalizedSteps.length - 1, currentStep - 1))];
  const isLastActive = currentStep === normalizedSteps.length;
  const tailFill = isLastActive ? colors.ribbonActiveBg : colors.ribbonBg;
  const tailBorder = isLastActive ? colors.goldLeaf : colors.borderStrong;

  return (
    <View style={[styles.wrapper, style]}>
      {/* Bookmark Ribbon Strip */}
      <View
        style={[
          styles.ribbonRow,
          { flexDirection: rowDirection },
        ]}
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 1,
          max: normalizedSteps.length,
          now: currentStep,
        }}
      >
        <View
          style={[
            styles.ribbonBody,
            elevation.card,
            {
              flexDirection: rowDirection,
              backgroundColor: colors.ribbonBg,
              borderColor: colors.borderStrong,
              borderWidth: borders.hairline,
              borderTopLeftRadius: isRTL ? 0 : radii.sm,
              borderBottomLeftRadius: isRTL ? 0 : radii.sm,
              borderTopRightRadius: isRTL ? radii.sm : 0,
              borderBottomRightRadius: isRTL ? radii.sm : 0,
            },
          ]}
        >
          {normalizedSteps.map((step, idx) => {
            const stepNum = idx + 1;
            const isCompleted = stepNum < currentStep;
            const isActive = stepNum === currentStep;

            let segBg = "transparent";
            let textColor = colors.inkMuted;

            if (isActive) {
              segBg = colors.ribbonActiveBg;
              textColor = colors.ribbonActiveText;
            } else if (isCompleted) {
              segBg = colors.ribbonCompletedBg;
              textColor = colors.ribbonCompletedText;
            }

            return (
              <View
                key={step.key || String(stepNum)}
                style={[
                  styles.segment,
                  {
                    flexDirection: rowDirection,
                    backgroundColor: segBg,
                    paddingHorizontal: spacing.sm,
                    gap: spacing.xs,
                    borderRightWidth: !isRTL && idx < normalizedSteps.length - 1 ? borders.hairline : 0,
                    borderLeftWidth: isRTL && idx < normalizedSteps.length - 1 ? borders.hairline : 0,
                    borderColor: colors.border,
                  },
                ]}
              >
                {isCompleted ? (
                  <StorybookIcon name="check" size={14} color={textColor} />
                ) : (
                  <Text style={[type.caption, { color: textColor }]}>
                    {step.numeral || stepNum}
                  </Text>
                )}
                <Text
                  style={[
                    type.caption,
                    { color: textColor, flexShrink: 1 },
                  ]}
                  numberOfLines={1}
                >
                  {step.label}
                </Text>
              </View>
            );
          })}
        </View>

        <BookmarkRibbonTail
          fillColor={tailFill}
          borderColor={tailBorder}
          width={14}
          height={38}
          isRTL={isRTL}
        />
      </View>

      {/* Active step subtitle only — avoids repeating headers below stepper */}
      {Boolean(subtitle || activeStep?.subtitle) && (
        <Text
          style={[
            type.helper,
            styles.subtitle,
            {
              color: colors.inkSecondary,
              marginTop: spacing.xs,
            },
          ]}
        >
          {subtitle || activeStep?.subtitle}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    alignItems: "center",
  },
  ribbonRow: {
    width: "100%",
    alignItems: "center",
  },
  ribbonBody: {
    flex: 1,
    minHeight: 38,
    overflow: "hidden",
    alignItems: "stretch",
  },
  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  subtitle: {
    textAlign: "center",
    paddingHorizontal: 8,
  },
});

export default memo(RibbonStepper);

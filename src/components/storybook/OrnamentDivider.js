import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { ORNAMENTS, StorybookIcon } from "../../assets";

const { DividerVines, DividerMoon, DividerPaw } = ORNAMENTS;

function OrnamentDivider({
  variant = "vines", // "vines" | "moon" | "paw" | "rule"
  label,
  icon,
  tone = "gold", // "gold" | "werewolf" | "danger" | "neutral"
  pageMode = STORYBOOK_MODES.DAY,
  modeOverride = null,
  isRTLOverride = null,
  style,
}) {
  const { colors, spacing, borders, type, rowDirection, textAlign } =
    useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  let accentColor = colors.goldInk;
  let ornamentColor = colors.goldLeaf;
  if (tone === "werewolf") {
    accentColor = colors.factions.werewolf.text;
    ornamentColor = colors.factions.werewolf.border;
  } else if (tone === "danger") {
    accentColor = colors.factions.werewolfDanger.text;
    ornamentColor = colors.factions.werewolfDanger.border;
  } else if (tone === "neutral") {
    accentColor = colors.factions.neutral.text;
    ornamentColor = colors.factions.neutral.border;
  }

  if (label) {
    return (
      <View
        style={[
          styles.labeledRow,
          {
            flexDirection: rowDirection,
            gap: spacing.sm,
            marginVertical: spacing.md,
          },
          style,
        ]}
      >
        {Boolean(icon) && (
          <StorybookIcon name={icon} size={16} color={accentColor} />
        )}
        <Text
          style={[
            type.kicker,
            { color: accentColor, textAlign },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
        <View
          style={[
            styles.ruleLine,
            { backgroundColor: colors.borderStrong, height: borders.hairline },
          ]}
        />
      </View>
    );
  }

  if (variant === "rule") {
    return (
      <View
        style={[
          styles.simpleRule,
          {
            backgroundColor: colors.divider,
            height: borders.hairline,
            marginVertical: spacing.md,
          },
          style,
        ]}
      />
    );
  }

  const OrnamentComponent =
    variant === "moon"
      ? DividerMoon
      : variant === "paw"
      ? DividerPaw
      : DividerVines;

  return (
    <View style={[styles.ornamentWrap, { marginVertical: spacing.sm }, style]}>
      <OrnamentComponent color={colors.borderStrong} accentColor={ornamentColor} />
    </View>
  );
}

const styles = StyleSheet.create({
  ornamentWrap: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  labeledRow: {
    width: "100%",
    alignItems: "center",
  },
  ruleLine: {
    flex: 1,
    opacity: 0.65,
  },
  simpleRule: {
    width: "100%",
  },
});

export default memo(OrnamentDivider);

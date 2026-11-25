import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { StorybookIcon } from "../../assets";

function StatusChip({
  label,
  tone = "village", // "village" | "werewolf" | "danger" | "neutral" | "info" | "warning" | "success" | "muted"
  icon,
  scopeTag,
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
    type,
    rowDirection,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  let palette = colors.factions.village;
  if (tone === "werewolf") palette = colors.factions.werewolf;
  else if (tone === "danger" || tone === "error") palette = colors.factions.werewolfDanger;
  else if (tone === "neutral") palette = colors.factions.neutral;
  else if (tone === "info") palette = colors.semantic.info;
  else if (tone === "warning") palette = colors.semantic.warning;
  else if (tone === "success") palette = colors.semantic.success;
  else if (tone === "muted") {
    palette = {
      text: colors.inkSecondary,
      bg: colors.surfaceSunken,
      border: colors.border,
    };
  }

  return (
    <View
      style={[
        styles.chip,
        {
          flexDirection: rowDirection,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: borders.hairline,
          borderRadius: radii.pill,
          paddingHorizontal: spacing.sm + 2,
          paddingVertical: spacing.xs,
          gap: spacing.xs,
        },
        style,
      ]}
    >
      {Boolean(icon) && (
        <StorybookIcon name={icon} size={13} color={palette.text} />
      )}
      <Text
        style={[type.caption, { color: palette.text }]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {Boolean(scopeTag) && (
        <Text
          style={[
            type.caption,
            styles.scope,
            { color: palette.text, borderColor: palette.border },
          ]}
          numberOfLines={1}
        >
          {scopeTag}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    alignSelf: "flex-start",
  },
  scope: {
    opacity: 0.85,
  },
});

export default memo(StatusChip);

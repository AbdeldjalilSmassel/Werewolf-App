import React, { memo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { ABILITY_DEFINITIONS } from "../data/roles";
import { StorybookIcon } from "../assets";

const ABILITY_ICON_MAP = {
  wolf: "wolf",
  blood: "paw",
  mute: "lock",
  eye: "eye",
  shield: "shield",
  potion: "potion",
  skull: "warning",
  bow: "swords",
  heart: "heart",
  warning: "warning",
  user: "users",
  scroll: "scroll",
};

function resolveAbilityIcon(icon) {
  return ABILITY_ICON_MAP[icon] || "sparkles";
}

function AbilityCounter({
  ability,
  value,
  onChange,
  pageMode = STORYBOOK_MODES.DAY,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode);
  const { localize } = useI18n();
  const definition = ABILITY_DEFINITIONS[ability.id];
  const iconName = resolveAbilityIcon(ability.icon);
  const decDisabled = value <= 0;

  return (
    <View
      style={[
        styles.row,
        {
          flexDirection: rowDirection,
          gap: spacing.sm,
          minHeight: spacing.touchMin,
        },
      ]}
    >
      <View
        style={[
          styles.iconBadge,
          {
            backgroundColor: colors.goldSurface,
            borderColor: colors.goldLeaf,
            borderWidth: borders.hairline,
          },
        ]}
      >
        <StorybookIcon name={iconName} size={15} color={colors.goldOnSurface} />
      </View>

      <Text
        style={[
          styles.label,
          type.helper,
          { color: colors.inkPrimary, textAlign },
        ]}
        numberOfLines={2}
      >
        {localize(definition?.names)}
      </Text>

      <View style={[styles.stepper, { flexDirection: rowDirection, gap: spacing.xs }]}>
        <Pressable
          onPress={() => onChange(value - 1)}
          disabled={decDisabled}
          accessibilityRole="button"
          accessibilityLabel="-"
          style={({ pressed }) => [
            styles.stepBtn,
            {
              minWidth: spacing.touchMin,
              minHeight: spacing.touchMin,
              borderRadius: radii.sm,
              borderWidth: borders.hairline,
              borderColor: colors.borderStrong,
              backgroundColor: pressed
                ? colors.surfacePressed
                : colors.surfaceElevated,
              opacity: decDisabled ? 0.4 : 1,
            },
          ]}
        >
          <StorybookIcon name="minus" size={16} color={colors.inkPrimary} />
        </Pressable>

        <Text
          style={[
            styles.value,
            type.cardTitle,
            { color: colors.goldInk },
          ]}
        >
          {value}
        </Text>

        <Pressable
          onPress={() => onChange(value + 1)}
          accessibilityRole="button"
          accessibilityLabel="+"
          style={({ pressed }) => [
            styles.stepBtn,
            {
              minWidth: spacing.touchMin,
              minHeight: spacing.touchMin,
              borderRadius: radii.sm,
              borderWidth: borders.hairline,
              borderColor: colors.goldLeaf,
              backgroundColor: pressed
                ? colors.surfacePressed
                : colors.goldSurface,
            },
          ]}
        >
          <StorybookIcon name="plus" size={16} color={colors.goldOnSurface} />
        </Pressable>
      </View>
    </View>
  );
}

export const AbilitySummary = memo(function AbilitySummary({
  ability,
  value,
  pageMode = STORYBOOK_MODES.DAY,
}) {
  const { colors, spacing, type, rowDirection, textAlign } =
    useStorybookTheme(pageMode);
  const { localize, t } = useI18n();
  const definition = ABILITY_DEFINITIONS[ability.id];
  const iconName = resolveAbilityIcon(ability.icon);

  return (
    <View
      style={[
        styles.summaryRow,
        { flexDirection: rowDirection, gap: spacing.xs + 2 },
      ]}
    >
      <StorybookIcon name={iconName} size={15} color={colors.goldInk} />
      <Text
        style={[
          type.helper,
          { color: colors.inkSecondary, textAlign, flexShrink: 1 },
        ]}
      >
        {localize(definition?.names)}: {value} {t("remaining")}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
  },
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  label: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
  },
  stepper: {
    alignItems: "center",
    flexShrink: 0,
  },
  stepBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    minWidth: 26,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  summaryRow: {
    alignItems: "center",
  },
});

export default memo(AbilityCounter);

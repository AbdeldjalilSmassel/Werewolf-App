import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import { ABILITY_DEFINITIONS } from "../data/roles";
import IconButton from "./IconButton";

export default function AbilityCounter({ ability, value, onChange }) {
  const { colors } = useTheme();
  const { localize, t, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const definition = ABILITY_DEFINITIONS[ability.id];
  return (
    <View
      style={[styles.row, { flexDirection: isRTL ? "row-reverse" : "row" }]}
    >
      <Text style={styles.icon}>{ability.icon}</Text>
      <Text
        style={[
          styles.label,
          type.helper,
          { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        {localize(definition?.names)}
      </Text>
      <IconButton
        label="–"
        onPress={() => onChange(value - 1)}
        disabled={value <= 0}
      />
      <Text style={[styles.value, type.card, { color: colors.primary }]}>
        {value}
      </Text>
      <IconButton label="+" onPress={() => onChange(value + 1)} />
    </View>
  );
}

export function AbilitySummary({ ability, value }) {
  const { colors } = useTheme();
  const { localize, t, isRTL } = useI18n();
  const definition = ABILITY_DEFINITIONS[ability.id];
  return (
    <Text
      style={[
        styles.summary,
        { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
      ]}
    >
      {ability.icon} {localize(definition?.names)}: {value} {t("remaining")}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    gap: spacing.xs,
    minHeight: 38,
    flexWrap: "wrap",
    paddingVertical: 2,
  },
  icon: { fontSize: 18, width: 24, textAlign: "center" },
  label: {
    flex: 1,
    minWidth: 60,
    flexShrink: 1,
    fontWeight: "600",
    fontSize: 12,
  },
  value: {
    minWidth: 22,
    textAlign: "center",
    fontSize: 15,
  },
  summary: { fontSize: 13, lineHeight: 19 },
});

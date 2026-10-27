import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import { ABILITY_DEFINITIONS } from "../data/roles";
import IconButton from "./IconButton";
import GothicIcon from "./GothicIcon";

export default function AbilityCounter({ ability, value, onChange }) {
  const { colors } = useTheme();
  const { localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const definition = ABILITY_DEFINITIONS[ability.id];
  return (
    <View
      style={[styles.row, { flexDirection: isRTL ? "row-reverse" : "row" }]}
    >
      <GothicIcon
        name={ability.icon}
        size={26}
        medallion
        variant="gold"
      />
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
      <Text style={[styles.value, type.card, { color: "#FDE68A" }]}>
        {value}
      </Text>
      <IconButton
        label="+"
        variant="gold"
        onPress={() => onChange(value + 1)}
      />
    </View>
  );
}

export function AbilitySummary({ ability, value }) {
  const { colors } = useTheme();
  const { localize, t, isRTL } = useI18n();
  const definition = ABILITY_DEFINITIONS[ability.id];
  return (
    <View
      style={[
        styles.summaryRow,
        { flexDirection: isRTL ? "row-reverse" : "row" },
      ]}
    >
      <GothicIcon name={ability.icon} size={16} color={colors.primary} />
      <Text
        style={[
          styles.summary,
          { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        {localize(definition?.names)}: {value} {t("remaining")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: "center", gap: spacing.sm, minHeight: 48 },
  label: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    fontWeight: "700",
  },
  value: {
    minWidth: 26,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "900",
  },
  summaryRow: {
    alignItems: "center",
    gap: 8,
  },
  summary: { fontSize: 13, lineHeight: 19, fontWeight: "600" },
});

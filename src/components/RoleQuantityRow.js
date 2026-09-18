import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, radii, spacing } from "../theme";
import { useI18n } from "../i18n";
import IconButton from "./IconButton";

// Renders one configurable role as a quantity stepper rather than a
// checkbox, since a role can be selected any number of times (see
// data/roles.js + game/distribution.js for how quantities become
// multiple instances of the same role at distribution time).
export default function RoleQuantityRow({
  role,
  quantity,
  onIncrement,
  onDecrement,
  incrementDisabled,
  onInfoPress,
}) {
  const { colors } = useTheme();
  const { localize, isRTL } = useI18n();

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.header,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <Text style={styles.icon}>{role.icon}</Text>

        <View style={styles.nameWrap}>
          <Text
            style={[
              styles.name,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {localize(role.names)}
          </Text>
        </View>

        <IconButton label="i" size={28} onPress={() => onInfoPress(role)} />
      </View>

      <View
        style={[
          styles.stepper,
          {
            flexDirection: isRTL ? "row-reverse" : "row",
            alignSelf: isRTL ? "flex-start" : "flex-end",
          },
        ]}
      >
        <IconButton label="–" onPress={onDecrement} disabled={quantity <= 0} />
        <Text style={[styles.quantity, { color: colors.textPrimary }]}>
          {quantity}
        </Text>
        <IconButton
          label="+"
          onPress={onIncrement}
          disabled={incrementDisabled}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  header: { alignItems: "flex-start", gap: spacing.md, minWidth: 0 },
  icon: { fontSize: 22, width: 30, textAlign: "center" },
  nameWrap: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, lineHeight: 22, fontWeight: "600", flexShrink: 1 },
  stepper: { alignItems: "center", gap: spacing.sm, marginTop: spacing.xs },
  quantity: {
    fontSize: 16,
    fontWeight: "700",
    minWidth: 22,
    textAlign: "center",
  },
});

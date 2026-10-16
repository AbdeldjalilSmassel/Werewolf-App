import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography, gothicBorders, gothicElevation } from "../theme";
import { useI18n } from "../i18n";
import IconButton from "./IconButton";
import RoleIcon from "./RoleIcon";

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
  const type = getTypography(isRTL);

  const isSelected = quantity > 0;
  const isWolf = role?.category === "werewolf";
  const activeBorder = isWolf ? colors.danger : colors.primary;
  const activeBg = isWolf ? "rgba(158, 42, 43, 0.14)" : "rgba(212, 175, 55, 0.10)";
  const activeBadgeBg = isWolf ? colors.danger : colors.primary;
  const activeBadgeText = isWolf ? "#FFFFFF" : colors.onPrimary;

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: isSelected ? activeBg : colors.surface,
          borderColor: isSelected ? activeBorder : colors.border,
        },
        isSelected && (isWolf ? gothicElevation.crimsonGlow : gothicElevation.goldGlow),
      ]}
    >
      <View
        style={[
          styles.header,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <View
          style={[
            styles.iconFrame,
            {
              borderColor: isSelected ? activeBorder : colors.border,
              backgroundColor: colors.surfaceElevated,
            },
          ]}
        >
          <RoleIcon role={role} size={28} isCircular={true} />
        </View>

        <View style={styles.nameWrap}>
          <Text
            style={[
              styles.name,
              type.card,
              {
                color: isSelected ? (isWolf ? "#FF858D" : colors.primary) : colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {localize(role.names)}
          </Text>
          {isSelected && (
            <Text
              style={[
                styles.activeCategory,
                type.caption,
                {
                  color: isWolf ? "#E63946" : colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              ◈ {isWolf ? "WEREWOLF COVEN" : "VILLAGE"}
            </Text>
          )}
        </View>

        <IconButton
          label="i"
          size={32}
          onPress={() => onInfoPress(role)}
          variant={isSelected ? "gold" : "iron"}
        />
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
        <IconButton label="–" onPress={onDecrement} disabled={quantity <= 0} size={36} />
        <View
          style={[
            styles.quantityMedallion,
            {
              backgroundColor: isSelected ? activeBadgeBg : colors.surfaceElevated,
              borderColor: isSelected ? activeBorder : colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.quantity,
              type.card,
              { color: isSelected ? activeBadgeText : colors.textPrimary },
            ]}
          >
            {quantity}
          </Text>
        </View>
        <IconButton
          label="+"
          onPress={onIncrement}
          disabled={incrementDisabled}
          size={36}
          variant={isSelected ? "gold" : "iron"}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    borderRadius: gothicBorders.radii.card,
    borderWidth: gothicBorders.beveled,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  header: {
    alignItems: "center",
    gap: spacing.md,
    minWidth: 0,
  },
  iconFrame: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: gothicBorders.hairline,
    alignItems: "center",
    justifyContent: "center",
  },
  nameWrap: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  activeCategory: {
    marginTop: 2,
    letterSpacing: 1,
    fontSize: 10,
    fontWeight: "800",
  },
  stepper: {
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  quantityMedallion: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  quantity: {
    fontWeight: "900",
    textAlign: "center",
  },
});

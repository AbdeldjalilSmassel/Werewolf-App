import React, { memo, useCallback } from "react";
import { View, Text, StyleSheet, Pressable, Dimensions } from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
} from "../theme";
import { useI18n } from "../i18n";
import RoleCard from "./RoleCard";

const COLUMN_GAP = 12;
const TOTAL_HORIZONTAL_PADDING = spacing.lg * 2 + spacing.md * 2;
const DEFAULT_SCREEN_WIDTH = Dimensions.get("window").width;

function RoleQuantityRow({
  role,
  quantity,
  cardWidth: propCardWidth,
  isAutoFallback = false,
  locked = false,
  onIncrement,
  onDecrement,
  onIncrementRole,
  onDecrementRole,
  incrementDisabled,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const availableWidth = Math.max(260, DEFAULT_SCREEN_WIDTH - TOTAL_HORIZONTAL_PADDING);
  const cardWidth =
    propCardWidth || Math.floor((availableWidth - COLUMN_GAP) / 2);

  const isSelected = locked || quantity > 0;
  const isWolf =
    role?.category === "werewolf" || role?.category === "werewolves";
  const activeBorder = isWolf ? "#E04F4B" : "#D4AF37";
  const idleBorder = isWolf ? "rgba(158, 42, 43, 0.55)" : "rgba(150, 115, 65, 0.55)";
  const activeBg = isWolf ? "#261216" : "#221C12";
  const activeBadgeBg = isWolf ? "#7A181C" : "#33270F";

  const handleInc = useCallback(() => {
    if (locked) return;
    if (onIncrementRole) {
      onIncrementRole(role.id);
    } else if (onIncrement) {
      onIncrement();
    }
  }, [locked, onIncrementRole, onIncrement, role.id]);

  const handleDec = useCallback(() => {
    if (locked) return;
    if (onDecrementRole) {
      onDecrementRole(role.id);
    } else if (onDecrement) {
      onDecrement();
    }
  }, [locked, onDecrementRole, onDecrement, role.id]);

  return (
    <View
      style={[
        styles.gridItem,
        {
          width: cardWidth,
        },
      ]}
    >
      <RoleCard
        role={role}
        width={cardWidth}
        flippable={true}
        selected={isSelected}
        disabled={false}
        badge={locked ? "×1" : isSelected ? `×${quantity}` : null}
      />

      {/* Collectible card pedestal & deck quantity bar */}
      <View
        style={[
          styles.controlBar,
          {
            flexDirection: isRTL ? "row-reverse" : "row",
            backgroundColor: isSelected ? activeBg : "#111626",
            borderColor: isSelected ? activeBorder : idleBorder,
          },
        ]}
      >
        {locked ? (
          <View
            style={[
              styles.autoFallbackBar,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Text
              style={[
                styles.autoLabel,
                type.caption,
                { color: "#E5C168" },
              ]}
              numberOfLines={1}
            >
              🔒 {t("roleLocked")}
            </Text>
            <View
              style={[
                styles.countBadge,
                {
                  backgroundColor: activeBadgeBg,
                  borderColor: activeBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.countText,
                  type.card,
                  { color: "#FDE68A" },
                ]}
              >
                ×1
              </Text>
            </View>
          </View>
        ) : isAutoFallback ? (
          <View
            style={[
              styles.autoFallbackBar,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Text
              style={[
                styles.autoLabel,
                type.caption,
                { color: isSelected ? "#E5C168" : colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {t("remainingVillagers")}
            </Text>
            <View
              style={[
                styles.countBadge,
                {
                  backgroundColor: isSelected
                    ? activeBadgeBg
                    : colors.surfaceElevated,
                  borderColor: isSelected ? activeBorder : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.countText,
                  type.card,
                  { color: isSelected ? "#FDE68A" : colors.textSecondary },
                ]}
              >
                ×{quantity}
              </Text>
            </View>
          </View>
        ) : (
          <>
            <Pressable
              onPress={handleDec}
              disabled={quantity <= 0}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Decrease ${localize(role.names)}`}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: "#181F34",
                  borderColor: quantity > 0 ? activeBorder : colors.border,
                  opacity: quantity <= 0 ? 0.35 : pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnText, { color: colors.textPrimary }]}>
                –
              </Text>
            </Pressable>

            <View style={styles.countCenter}>
              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: isSelected ? activeBadgeBg : "#151B2D",
                    borderColor: isSelected ? activeBorder : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countText,
                    type.card,
                    {
                      color: isSelected
                        ? isWolf
                          ? "#FFD6D8"
                          : "#FDE68A"
                        : colors.textSecondary,
                    },
                  ]}
                >
                  {isSelected ? `×${quantity}` : "0"}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={handleInc}
              disabled={incrementDisabled}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Increase ${localize(role.names)}`}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: isSelected ? activeBadgeBg : "#181F34",
                  borderColor: isSelected ? activeBorder : "#967341",
                  opacity: incrementDisabled ? 0.35 : pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.stepBtnText,
                  {
                    color: isSelected
                      ? isWolf
                        ? "#FFD6D8"
                        : "#FDE68A"
                      : colors.primary,
                  },
                ]}
              >
                +
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

export default memo(RoleQuantityRow);

const styles = StyleSheet.create({
  gridItem: {
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  controlBar: {
    width: "100%",
    marginTop: 6,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1.5,
    paddingVertical: 5,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 42,
  },
  autoFallbackBar: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    gap: 6,
  },
  autoLabel: {
    flex: 1,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  stepBtn: {
    width: 34,
    height: 31,
    borderRadius: 6,
    borderWidth: 1.2,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnText: {
    fontSize: 18,
    fontWeight: "900",
    lineHeight: 20,
  },
  countCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  countBadge: {
    minWidth: 38,
    height: 26,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  countText: {
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
});

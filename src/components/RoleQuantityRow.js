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
const DEFAULT_SCREEN_WIDTH = Dimensions.get("window").width;

function RoleQuantityRow({
  role,
  quantity,
  cardWidth: propCardWidth,
  isAutoFallback = false,
  onIncrement,
  onDecrement,
  onIncrementRole,
  onDecrementRole,
  incrementDisabled,
  onInfoPress,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const availableWidth = Math.max(280, DEFAULT_SCREEN_WIDTH - spacing.lg * 2);
  const cardWidth =
    propCardWidth || Math.floor((availableWidth - COLUMN_GAP) / 2);

  const isSelected = quantity > 0;
  const isWolf =
    role?.category === "werewolf" || role?.category === "werewolves";
  const activeBorder = isWolf ? "#C1292E" : "#C5A059";
  const activeBg = isWolf
    ? colors.selectedCrimsonSurface || "#281519"
    : colors.selectedSurface || "#221D15";
  const activeBadgeBg = isWolf ? "#8B1E22" : "#8A6D2F";

  const handleInfo = useCallback(() => {
    if (onInfoPress) onInfoPress(role);
  }, [onInfoPress, role]);

  const handleInc = useCallback(() => {
    if (onIncrementRole) {
      onIncrementRole(role.id);
    } else if (onIncrement) {
      onIncrement();
    }
  }, [onIncrementRole, onIncrement, role.id]);

  const handleDec = useCallback(() => {
    if (onDecrementRole) {
      onDecrementRole(role.id);
    } else if (onDecrement) {
      onDecrement();
    }
  }, [onDecrementRole, onDecrement, role.id]);

  const infoBadge = (
    <Pressable
      onPress={handleInfo}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`${localize(role.names)} info`}
      style={[
        styles.infoPill,
        {
          borderColor: isSelected ? activeBorder : "rgba(197, 160, 89, 0.45)",
        },
      ]}
    >
      <Text style={styles.infoPillText}>i</Text>
    </Pressable>
  );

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
        selected={isSelected}
        disabled={!isSelected}
        badge={isSelected ? `×${quantity}` : null}
        statusBadge={infoBadge}
        onPress={handleInfo}
      />

      {/* Compact secondary control bar beneath the card */}
      <View
        style={[
          styles.controlBar,
          {
            flexDirection: isRTL ? "row-reverse" : "row",
            backgroundColor: isSelected ? activeBg : colors.surface,
            borderColor: isSelected ? activeBorder : colors.border,
          },
        ]}
      >
        {isAutoFallback ? (
          <Pressable
            onPress={handleInfo}
            style={[
              styles.autoFallbackBar,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Text
              style={[
                styles.autoLabel,
                type.caption,
                { color: colors.textSecondary },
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
                  { color: isSelected ? "#FFFFFF" : colors.textSecondary },
                ]}
              >
                {quantity}
              </Text>
            </View>
          </Pressable>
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
                  backgroundColor: colors.surfaceElevated,
                  borderColor: quantity > 0 ? activeBorder : colors.border,
                  opacity: quantity <= 0 ? 0.38 : pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnText, { color: colors.textPrimary }]}>
                –
              </Text>
            </Pressable>

            <Pressable
              onPress={handleInfo}
              style={styles.countCenter}
            >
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
                    {
                      color: isSelected ? "#FFFFFF" : colors.textSecondary,
                    },
                  ]}
                >
                  {quantity}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={handleInc}
              disabled={incrementDisabled}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Increase ${localize(role.names)}`}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: isSelected
                    ? activeBadgeBg
                    : colors.surfaceElevated,
                  borderColor: isSelected ? activeBorder : colors.border,
                  opacity: incrementDisabled ? 0.38 : pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.stepBtnText,
                  { color: isSelected ? "#FFFFFF" : colors.primary },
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
  infoPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: "rgba(10, 8, 14, 0.82)",
    alignItems: "center",
    justifyContent: "center",
  },
  infoPillText: {
    color: "#E6C770",
    fontSize: 12,
    fontWeight: "900",
    fontStyle: "italic",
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
    textTransform: "uppercase",
  },
  stepBtn: {
    width: 34,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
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
    minWidth: 34,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  countText: {
    fontSize: 14,
    fontWeight: "900",
    textAlign: "center",
  },
});

import React, { memo, useCallback } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { StorybookIcon } from "../../assets";
import RoleCardFrame from "./RoleCardFrame";

function RoleTile({
  roleId,
  roleName,
  faction = "village",
  quantity = 0,
  width = 160,
  locked = false,
  lockedLabel = "Locked",
  onLockedPress,
  isAutoFallback = false,
  autoFallbackLabel,
  incrementDisabled = false,
  onIncrement,
  onDecrement,
  onPressCard,
  decreaseAccessibilityLabel,
  increaseAccessibilityLabel,
  cardSlot = null,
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

  const isWolf = faction === "werewolf" || faction === "werewolves";
  const isNeutral = faction === "neutral";
  const factionPalette = isWolf
    ? colors.factions.werewolf
    : isNeutral
    ? colors.factions.neutral
    : colors.factions.village;

  const isSelected = !locked && quantity > 0;

  const handleDec = useCallback(() => {
    if (locked || quantity <= 0 || typeof onDecrement !== "function") return;
    onDecrement(roleId);
  }, [locked, quantity, onDecrement, roleId]);

  const handleInc = useCallback(() => {
    if (locked || incrementDisabled || typeof onIncrement !== "function") return;
    onIncrement(roleId);
  }, [locked, incrementDisabled, onIncrement, roleId]);

  const handleCardPress = useCallback(() => {
    if (locked && typeof onLockedPress === "function") {
      onLockedPress(roleId);
      return;
    }
    if (typeof onPressCard === "function") {
      onPressCard(roleId);
    }
  }, [locked, onLockedPress, onPressCard, roleId]);

  const cardBody = cardSlot || (
    <RoleCardFrame
      roleId={roleId}
      roleName={roleName}
      faction={faction}
      badgeText={isSelected ? `×${quantity}` : null}
      selected={isSelected}
      locked={locked}
      width={width}
      showCorners={false}
      pageMode={pageMode}
      modeOverride={modeOverride}
      isRTLOverride={isRTLOverride}
    />
  );

  const shouldWrapCardPress =
    !cardSlot &&
    (typeof onPressCard === "function" ||
      (locked && typeof onLockedPress === "function"));

  return (
    <View style={[styles.tile, { width }, style]}>
      {shouldWrapCardPress ? (
        <Pressable
          onPress={handleCardPress}
          accessibilityRole="button"
          accessibilityLabel={roleName}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          {cardBody}
        </Pressable>
      ) : (
        cardBody
      )}

      {/* Compact stepper / auto-fill / lock bar */}
      <View
        style={[
          styles.controlBar,
          {
            flexDirection: rowDirection,
            marginTop: spacing.xs,
            backgroundColor: locked
              ? colors.surfaceSunken
              : isSelected
              ? factionPalette.bg
              : colors.surface,
            borderColor: locked
              ? colors.border
              : isSelected
              ? factionPalette.border
              : colors.borderStrong,
            borderWidth: borders.hairline,
            borderRadius: radii.sm,
            minHeight: spacing.touchMin,
          },
        ]}
      >
        {locked ? (
          <Pressable
            onPress={onLockedPress}
            disabled={!onLockedPress}
            accessibilityRole="button"
            accessibilityLabel={lockedLabel}
            style={({ pressed }) => [
              styles.lockedStrip,
              {
                flexDirection: rowDirection,
                gap: spacing.xs,
                paddingHorizontal: spacing.sm,
                minHeight: spacing.touchMin,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <StorybookIcon
              name="lock"
              size={14}
              color={colors.semantic.warning.icon}
            />
            <Text
              style={[type.caption, { color: colors.semantic.warning.text, flexShrink: 1 }]}
              numberOfLines={1}
            >
              {lockedLabel}
            </Text>
          </Pressable>
        ) : isAutoFallback ? (
          <View
            style={[
              styles.autoBar,
              {
                flexDirection: rowDirection,
                paddingHorizontal: spacing.sm,
                gap: spacing.xs,
              },
            ]}
          >
            <Text
              style={[type.caption, { color: colors.inkSecondary, flex: 1 }]}
              numberOfLines={1}
            >
              {autoFallbackLabel}
            </Text>
            <Text
              style={[
                type.cardTitle,
                { color: isSelected ? factionPalette.text : colors.inkMuted },
              ]}
            >
              ×{quantity}
            </Text>
          </View>
        ) : (
          <>
            <Pressable
              onPress={handleDec}
              disabled={quantity <= 0}
              accessibilityRole="button"
              accessibilityLabel={decreaseAccessibilityLabel || `Decrease ${roleName}`}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  minWidth: spacing.touchMin,
                  minHeight: spacing.touchMin,
                  opacity: quantity <= 0 ? 0.32 : pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.stepGlyph,
                  { color: isSelected ? factionPalette.text : colors.inkPrimary },
                ]}
              >
                −
              </Text>
            </Pressable>

            <View style={styles.countSlot}>
              <Text
                style={[
                  type.cardTitle,
                  {
                    color: isSelected ? factionPalette.text : colors.inkMuted,
                    fontVariant: ["tabular-nums"],
                  },
                ]}
              >
                {isSelected ? `×${quantity}` : "0"}
              </Text>
            </View>

            <Pressable
              onPress={handleInc}
              disabled={incrementDisabled}
              accessibilityRole="button"
              accessibilityLabel={increaseAccessibilityLabel || `Increase ${roleName}`}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  minWidth: spacing.touchMin,
                  minHeight: spacing.touchMin,
                  opacity: incrementDisabled ? 0.32 : pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.stepGlyph,
                  { color: isSelected ? factionPalette.text : colors.inkPrimary },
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

const styles = StyleSheet.create({
  tile: {
    alignItems: "stretch",
  },
  pressed: {
    opacity: 0.9,
  },
  controlBar: {
    alignItems: "center",
    justifyContent: "space-between",
    overflow: "hidden",
  },
  lockedStrip: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  autoBar: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  stepGlyph: {
    fontSize: 20,
    lineHeight: 22,
    fontWeight: "600",
    textAlign: "center",
  },
  countSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default memo(RoleTile);

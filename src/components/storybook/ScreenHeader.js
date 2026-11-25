import React, { memo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { SCENERY, StorybookIcon } from "../../assets";

const { ForestEdge, VillageSkyline, CrescentMoonScene } = SCENERY;

function ScreenHeader({
  title,
  backLabel,
  onBack,
  rightSlot = null,
  badgeText,
  badgeIcon,
  scenery = "none", // "none" | "forest" | "village" | "moon"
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
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  return (
    <View style={[styles.wrapper, style]}>
      {/* Top navigation & badge bar — always unobstructed */}
      <View
        style={[
          styles.bar,
          {
            flexDirection: rowDirection,
            paddingVertical: spacing.xs,
            gap: spacing.sm,
          },
        ]}
      >
        {typeof onBack === "function" ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={backLabel || "Back"}
            style={({ pressed }) => [
              styles.backBtn,
              {
                flexDirection: rowDirection,
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                borderWidth: borders.hairline,
                borderRadius: radii.sm,
                paddingHorizontal: spacing.md,
                minHeight: spacing.touchMin,
                gap: spacing.xs,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <StorybookIcon
              name="arrowBack"
              size={16}
              color={colors.inkPrimary}
              isRTL={isRTL}
            />
            {Boolean(backLabel) && (
              <Text style={[type.caption, { color: colors.inkPrimary }]}>
                {backLabel}
              </Text>
            )}
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}

        {Boolean(title) && (
          <Text
            style={[
              type.section,
              styles.barTitle,
              { color: colors.inkPrimary, textAlign: "center" },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
        )}

        {rightSlot ? (
          rightSlot
        ) : badgeText ? (
          <View
            style={[
              styles.badge,
              {
                flexDirection: rowDirection,
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
                borderRadius: radii.pill,
                paddingHorizontal: spacing.md,
                minHeight: 34,
                gap: spacing.xs,
              },
            ]}
          >
            {Boolean(badgeIcon) && (
              <StorybookIcon
                name={badgeIcon}
                size={15}
                color={colors.goldOnSurface}
              />
            )}
            <Text style={[type.caption, { color: colors.goldOnSurface }]}>
              {badgeText}
            </Text>
          </View>
        ) : (
          <View style={styles.spacer} />
        )}
      </View>

      {/* Dedicated scenery strip — cleanly below top bar so pills never collide with the moon */}
      {scenery === "village" && (
        <View
          pointerEvents="none"
          style={[
            styles.sceneryStrip,
            {
              marginTop: spacing.xs,
              borderRadius: radii.md,
              borderColor: colors.border,
              borderWidth: borders.hairline,
              backgroundColor: colors.surfaceSunken,
            },
          ]}
        >
          <VillageSkyline
            primaryColor={colors.sceneryPrimary}
            secondaryColor={colors.scenerySecondary}
            windowColor={colors.sceneryWindow}
            moonColor={colors.sceneryMoon}
            height={60}
          />
        </View>
      )}

      {scenery === "forest" && (
        <View
          pointerEvents="none"
          style={[
            styles.sceneryStrip,
            {
              marginTop: spacing.xs,
              borderRadius: radii.sm,
              backgroundColor: colors.surfaceSunken,
            },
          ]}
        >
          <ForestEdge
            primaryColor={colors.sceneryPrimary}
            secondaryColor={colors.scenerySecondary}
            height={36}
          />
        </View>
      )}

      {scenery === "moon" && (
        <View pointerEvents="none" style={styles.moonWrap}>
          <CrescentMoonScene
            moonColor={colors.sceneryMoon}
            accentColor={colors.goldLeaf}
            width={116}
            height={52}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
  },
  bar: {
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  barTitle: {
    flex: 1,
    minWidth: 0,
  },
  badge: {
    alignItems: "center",
    justifyContent: "center",
  },
  spacer: {
    minWidth: 44,
  },
  sceneryStrip: {
    width: "100%",
    overflow: "hidden",
  },
  moonWrap: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default memo(ScreenHeader);

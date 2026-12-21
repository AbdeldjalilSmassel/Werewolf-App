import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
  Animated,
} from "react-native";
import {
  getCachedReduceMotion,
  loadReduceMotionPreference,
} from "../../utils/reduceMotion";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { ORNAMENTS, StorybookIcon } from "../../assets";

const { WaxSealMedallion } = ORNAMENTS;

function SealButton({
  label,
  onPress,
  variant = "primary", // "primary" | "secondary" | "danger" | "ghost"
  size = "regular", // "compact" | "regular" | "large"
  icon,
  showSeal = false,
  disabled = false,
  loading = false,
  lockMs = 350,
  pageMode = STORYBOOK_MODES.DAY,
  modeOverride = null,
  isRTLOverride = null,
  accessibilityLabel,
  testID,
  style,
  textStyle,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    motion,
    type,
    isRTL,
    rowDirection,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const lastPressTimeRef = useRef(0);
  const [reduceMotion, setReduceMotion] = useState(getCachedReduceMotion);

  useEffect(() => {
    let mounted = true;
    loadReduceMotionPreference().then((enabled) => {
      if (mounted) setReduceMotion(Boolean(enabled));
    });
    return () => {
      mounted = false;
      scaleAnim.stopAnimation();
    };
  }, [scaleAnim]);

  const animateScale = useCallback(
    (toValue) => {
      if (reduceMotion) return;
      Animated.timing(scaleAnim, {
        toValue,
        duration: motion.durations.press,
        useNativeDriver: true,
      }).start();
    },
    [reduceMotion, scaleAnim, motion.durations.press],
  );

  const handlePressIn = useCallback(() => {
    if (disabled || loading) return;
    animateScale(motion.scales.sealPressed);
  }, [disabled, loading, animateScale, motion.scales.sealPressed]);

  const handlePressOut = useCallback(() => {
    animateScale(1);
  }, [animateScale]);

  const handlePress = useCallback(() => {
    if (disabled || loading || typeof onPress !== "function") return;
    const now = Date.now();
    if (lockMs > 0 && now - lastPressTimeRef.current < lockMs) return;
    lastPressTimeRef.current = now;
    onPress();
  }, [disabled, loading, onPress, lockMs]);

  let bg = colors.waxPrimary;
  let pressedBg = colors.waxPressed;
  let borderColor = colors.waxBorder;
  let fg = colors.onWax;
  let shadowStyle = elevation.seal;

  if (variant === "secondary") {
    bg = colors.secondaryCta;
    pressedBg = colors.secondaryCtaPressed;
    borderColor = colors.secondaryCtaBorder;
    fg = colors.onSecondaryCta;
    shadowStyle = elevation.card;
  } else if (variant === "danger") {
    bg = colors.factions.werewolfDanger.accent;
    pressedBg = colors.waxPressed;
    borderColor = colors.factions.werewolfDanger.border;
    fg = colors.factions.werewolfDanger.onAccent;
    shadowStyle = elevation.seal;
  } else if (variant === "ghost") {
    bg = "transparent";
    pressedBg = colors.surfacePressed;
    borderColor = "transparent";
    fg = colors.goldInk;
    shadowStyle = elevation.none;
  }

  const isCompact = size === "compact";
  const isLarge = size === "large";
  const minHeight = isLarge ? 56 : isCompact ? spacing.touchMin : 48;
  const paddingVertical = isCompact ? spacing.sm : isLarge ? spacing.lg - 2 : spacing.md;
  const paddingHorizontal = isCompact ? spacing.md : isLarge ? spacing.xl : spacing.lg;

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || label}
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: pressed && !disabled ? pressedBg : bg,
            borderColor,
            borderWidth: variant === "ghost" ? 0 : borders.medium,
            borderRadius: radii.md,
            minHeight,
            paddingVertical,
            paddingHorizontal,
          },
          !disabled && !loading && shadowStyle,
          disabled && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : (
          <View
            pointerEvents="none"
            style={[
              styles.contentRow,
              { flexDirection: rowDirection, gap: spacing.sm },
            ]}
          >
            {showSeal && !isCompact && (
              <View style={styles.sealWrap}>
                <WaxSealMedallion
                  fillColor={variant === "secondary" ? colors.waxPrimary : colors.goldLeaf}
                  ringColor={variant === "secondary" ? colors.onWax : bg}
                  size={24}
                />
              </View>
            )}
            {Boolean(icon) && (
              <StorybookIcon
                name={icon}
                size={isLarge ? 20 : 18}
                color={fg}
                isRTL={isRTL}
              />
            )}
            <Text
              style={[
                type.button,
                styles.label,
                { color: fg },
                textStyle,
              ]}
              numberOfLines={2}
            >
              {label}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
  },
  contentRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  sealWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    textAlign: "center",
    flexShrink: 1,
  },
  disabled: {
    opacity: 0.45,
  },
});

export default memo(SealButton);

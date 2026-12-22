import React, { memo, useEffect, useRef, useState } from "react";
import { View, Text, Pressable, Animated, StyleSheet } from "react-native";
import {
  getCachedReduceMotion,
  isReduceMotionLoaded,
  loadReduceMotionPreference,
} from "../../utils/reduceMotion";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { StorybookIcon } from "../../assets";

function Toast({
  visible = false,
  message,
  variant = "info", // "info" | "success" | "warning" | "error"
  duration,
  onDismiss,
  dismissLabel = "Close",
  position = "bottom", // "top" | "bottom"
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
    elevation,
    motion,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(position === "top" ? -16 : 16)).current;
  const [rendered, setRendered] = useState(visible);
  const [reduceMotion, setReduceMotion] = useState(getCachedReduceMotion);

  useEffect(() => {
    if (isReduceMotionLoaded()) return undefined;
    let mounted = true;
    loadReduceMotionPreference().then((enabled) => {
      if (mounted) setReduceMotion(Boolean(enabled));
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let hideTimer = null;

    if (visible) {
      setRendered(true);
      if (reduceMotion) {
        opacity.setValue(1);
        translateY.setValue(0);
      } else {
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 1,
            duration: motion.durations.fast,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: motion.durations.fast,
            useNativeDriver: true,
          }),
        ]).start();
      }

      const holdMs = duration ?? motion.durations.toastHold;
      if (holdMs > 0 && typeof onDismiss === "function") {
        hideTimer = setTimeout(() => {
          onDismiss();
        }, holdMs);
      }
    } else if (rendered) {
      if (reduceMotion) {
        opacity.setValue(0);
        setRendered(false);
      } else {
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0,
            duration: motion.durations.fast,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: position === "top" ? -16 : 16,
            duration: motion.durations.fast,
            useNativeDriver: true,
          }),
        ]).start(({ finished }) => {
          if (finished) setRendered(false);
        });
      }
    }

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      opacity.stopAnimation();
      translateY.stopAnimation();
    };
  }, [
    visible,
    rendered,
    reduceMotion,
    duration,
    onDismiss,
    position,
    opacity,
    translateY,
    motion.durations.fast,
    motion.durations.toastHold,
  ]);

  if (!rendered || !message) return null;

  const semantic = colors.semantic[variant] || colors.semantic.info;
  const iconName =
    variant === "error"
      ? "error"
      : variant === "warning"
      ? "warning"
      : variant === "success"
      ? "check"
      : "info";

  return (
    <Animated.View
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
      style={[
        styles.host,
        position === "top" ? styles.hostTop : styles.hostBottom,
        {
          paddingHorizontal: spacing.lg,
          opacity,
          transform: [{ translateY }],
        },
        style,
      ]}
    >
      <View
        style={[
          styles.pill,
          elevation.floating,
          {
            flexDirection: rowDirection,
            backgroundColor: semantic.bg,
            borderColor: semantic.border,
            borderWidth: borders.medium,
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            gap: spacing.sm,
          },
        ]}
      >
        <StorybookIcon name={iconName} size={18} color={semantic.icon} />
        <Text
          style={[
            type.bodyStrong,
            styles.message,
            { color: semantic.text, textAlign },
          ]}
          numberOfLines={3}
        >
          {message}
        </Text>
        {typeof onDismiss === "function" && (
          <Pressable
            onPress={onDismiss}
            accessibilityRole="button"
            accessibilityLabel={dismissLabel}
            hitSlop={8}
            style={styles.closeBtn}
          >
            <StorybookIcon name="close" size={16} color={semantic.text} />
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 50,
    alignItems: "center",
  },
  hostTop: {
    top: 16,
  },
  hostBottom: {
    bottom: 24,
  },
  pill: {
    width: "100%",
    maxWidth: 440,
    alignItems: "center",
  },
  message: {
    flex: 1,
    minWidth: 0,
  },
  closeBtn: {
    minWidth: 36,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default memo(Toast);

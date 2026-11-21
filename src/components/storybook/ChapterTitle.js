import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { ORNAMENTS } from "../../assets";

const { DropCapFrame } = ORNAMENTS;

function ChapterTitle({
  title,
  kicker,
  subtitle,
  dropCap = false,
  align = "start", // "start" | "center"
  size = "chapter", // "hero" | "chapter" | "section"
  pageMode = STORYBOOK_MODES.DAY,
  modeOverride = null,
  isRTLOverride = null,
  style,
}) {
  const { colors, spacing, type, isRTL, rowDirection, textAlign } =
    useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  const isCentered = align === "center";
  const resolvedTextAlign = isCentered ? "center" : textAlign;
  const headingStyle =
    size === "hero" ? type.hero : size === "section" ? type.section : type.chapter;

  // Never split connected Arabic script into a separate drop-cap box
  const safeTitle = typeof title === "string" ? title : "";
  const showDropCap = dropCap && !isRTL && !isCentered && safeTitle.length > 1;
  const initialChar = showDropCap ? safeTitle.charAt(0) : "";
  const restTitle = showDropCap ? safeTitle.slice(1) : safeTitle;

  return (
    <View
      style={[
        styles.container,
        isCentered && styles.centered,
        style,
      ]}
    >
      {Boolean(kicker) && (
        <Text
          style={[
            type.kicker,
            {
              color: colors.goldInk,
              textAlign: resolvedTextAlign,
              marginBottom: spacing.xs,
            },
          ]}
        >
          {kicker}
        </Text>
      )}

      {showDropCap ? (
        <View style={[styles.dropCapRow, { flexDirection: rowDirection, gap: spacing.sm }]}>
          <View style={styles.dropCapBox}>
            <DropCapFrame
              borderColor={colors.goldLeaf}
              fillColor={colors.goldSurface}
              size={42}
            />
            <Text
              style={[
                styles.dropCapLetter,
                type.chapter,
                { color: colors.goldOnSurface },
              ]}
            >
              {initialChar}
            </Text>
          </View>
          <Text
            style={[
              headingStyle,
              styles.flexTitle,
              { color: colors.inkPrimary, textAlign: resolvedTextAlign },
            ]}
          >
            {restTitle}
          </Text>
        </View>
      ) : (
        <Text
          style={[
            headingStyle,
            { color: colors.inkPrimary, textAlign: resolvedTextAlign },
          ]}
        >
          {safeTitle}
        </Text>
      )}

      {Boolean(subtitle) && (
        <Text
          style={[
            type.helper,
            {
              color: colors.inkSecondary,
              textAlign: resolvedTextAlign,
              marginTop: spacing.xs,
            },
          ]}
        >
          {subtitle}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  centered: {
    alignItems: "center",
  },
  dropCapRow: {
    alignItems: "center",
  },
  dropCapBox: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  dropCapLetter: {
    position: "absolute",
    textAlign: "center",
  },
  flexTitle: {
    flex: 1,
    minWidth: 0,
  },
});

export default memo(ChapterTitle);

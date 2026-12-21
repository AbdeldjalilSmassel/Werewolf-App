import React, { memo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { StorybookIcon } from "../../assets";
import StatusChip from "./StatusChip";

function SettingRow({
  title,
  description,
  valuePreview,
  icon,
  requiredLabel,
  missingRequired = false,
  locked = false,
  lockedReason,
  collapsible = false,
  expanded = true,
  onToggleExpand,
  children,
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
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  const borderColor = missingRequired
    ? colors.semantic.error.border
    : locked
    ? colors.border
    : colors.borderStrong;

  const containerBg = missingRequired
    ? colors.semantic.error.bg
    : locked
    ? colors.surfaceSunken
    : colors.surface;

  const headerContent = (
    <View style={[styles.headerRow, { flexDirection: rowDirection, gap: spacing.sm }]}>
      {Boolean(icon) && (
        <View style={styles.iconSlot}>
          <StorybookIcon
            name={locked ? "lock" : icon}
            size={18}
            color={
              missingRequired
                ? colors.semantic.error.icon
                : locked
                ? colors.inkMuted
                : colors.goldInk
            }
          />
        </View>
      )}

      <View style={styles.titleCol}>
        <View style={[styles.titleLine, { flexDirection: rowDirection, gap: spacing.xs }]}>
          <Text
            style={[
              type.cardTitle,
              styles.titleText,
              {
                color: locked ? colors.inkMuted : colors.inkPrimary,
                textAlign,
              },
            ]}
          >
            {title}
          </Text>
          {Boolean(requiredLabel) && (
            <StatusChip
              label={requiredLabel}
              tone={missingRequired ? "danger" : "warning"}
              pageMode={pageMode}
              modeOverride={modeOverride}
              isRTLOverride={isRTLOverride}
            />
          )}
        </View>

        {Boolean(description) && (
          <Text
            style={[
              type.helper,
              {
                color: missingRequired
                  ? colors.semantic.error.text
                  : colors.inkSecondary,
                textAlign,
                marginTop: spacing.xxs,
              },
            ]}
          >
            {description}
          </Text>
        )}
      </View>

      {(Boolean(valuePreview) || collapsible) && (
        <View style={[styles.trailing, { flexDirection: rowDirection, gap: spacing.xs }]}>
          {Boolean(valuePreview) && (
            <Text
              style={[
                type.caption,
                styles.valuePreviewText,
                { color: colors.goldInk },
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {valuePreview}
            </Text>
          )}
          {collapsible && (
            <StorybookIcon
              name={expanded ? "chevronUp" : "chevronDown"}
              size={18}
              color={colors.inkSecondary}
              isRTL={isRTL}
            />
          )}
        </View>
      )}
    </View>
  );

  return (
    <View
      style={[
        styles.card,
        elevation.card,
        {
          backgroundColor: containerBg,
          borderColor,
          borderWidth: missingRequired ? borders.medium : borders.hairline,
          borderRadius: radii.md,
          padding: spacing.md,
        },
        style,
      ]}
    >
      {collapsible && typeof onToggleExpand === "function" ? (
        <Pressable
          onPress={onToggleExpand}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          style={({ pressed }) => [
            styles.headerPressable,
            { minHeight: spacing.touchMin, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          {headerContent}
        </Pressable>
      ) : (
        headerContent
      )}

      {locked && Boolean(lockedReason) && (
        <View
          style={[
            styles.lockedReasonBox,
            {
              flexDirection: rowDirection,
              backgroundColor: colors.semantic.warning.bg,
              borderColor: colors.semantic.warning.border,
              borderWidth: borders.hairline,
              borderRadius: radii.sm,
              padding: spacing.sm,
              marginTop: spacing.sm,
              gap: spacing.xs,
            },
          ]}
        >
          <StorybookIcon
            name="lock"
            size={14}
            color={colors.semantic.warning.icon}
          />
          <Text
            style={[
              type.helper,
              styles.flexText,
              { color: colors.semantic.warning.text, textAlign },
            ]}
          >
            {lockedReason}
          </Text>
        </View>
      )}

      {!locked && (!collapsible || expanded) && Boolean(children) && (
        <View style={{ marginTop: spacing.md }}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
  },
  headerPressable: {
    justifyContent: "center",
  },
  headerRow: {
    alignItems: "center",
  },
  iconSlot: {
    width: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  titleLine: {
    alignItems: "center",
    flexWrap: "wrap",
  },
  titleText: {
    flexShrink: 1,
  },
  trailing: {
    alignItems: "center",
    flexShrink: 1,
    maxWidth: "46%",
  },
  valuePreviewText: {
    flexShrink: 1,
  },
  lockedReasonBox: {
    alignItems: "center",
  },
  flexText: {
    flex: 1,
    minWidth: 0,
  },
});

export default memo(SettingRow);

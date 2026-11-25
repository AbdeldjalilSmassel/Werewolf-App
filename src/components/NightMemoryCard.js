import React, { memo, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import {
  getNightMemoryForNight,
  NIGHT_MEMORY_STATUS,
} from "../game/engine/NightMemory.js";
import { TEAMS } from "../game/engine/constants.js";
import { StorybookIcon } from "../assets";
import { StatusChip } from "./storybook";

function NightMemoryRow({
  iconName,
  roleLabel,
  actionLabel,
  entries,
  t,
  isRTL,
  colors,
  spacing,
  radii,
  borders,
  type,
  pageMode,
}) {
  if (!entries || entries.length === 0) return null;

  const isMultiCopy = entries.length > 1;
  const textAlign = isRTL ? "right" : "left";

  return (
    <View
      style={[
        styles.sectionBlock,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
          borderWidth: borders.hairline,
          borderRadius: radii.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          gap: spacing.xs,
        },
      ]}
    >
      <View
        style={[
          styles.sectionTitleRow,
          { flexDirection: isRTL ? "row-reverse" : "row", gap: spacing.xs + 2 },
        ]}
      >
        <StorybookIcon name={iconName} size={15} color={colors.goldInk} />
        <Text
          style={[
            type.cardTitle,
            { color: colors.goldInk, textAlign },
          ]}
        >
          {roleLabel}
        </Text>
      </View>

      {entries.map((entry, idx) => {
        const copyPrefix = isMultiCopy
          ? `${entry.actorNames?.[0] || `#${idx + 1}`} — `
          : "";

        let valueText = t("nightMemoryNotCompleted");
        let valueColor = colors.inkSecondary;
        if (entry.status === NIGHT_MEMORY_STATUS.COMPLETED && entry.targetPlayerName) {
          valueText = entry.targetPlayerName;
          valueColor = colors.inkPrimary;
        } else if (entry.status === NIGHT_MEMORY_STATUS.SKIPPED) {
          valueText = t("nightMemorySkipped");
          valueColor = colors.inkMuted;
        } else if (entry.status === NIGHT_MEMORY_STATUS.COMPLETED_NO_TARGET) {
          valueText = t("nightMemoryCompletedNoTarget");
          valueColor = colors.inkSecondary;
        }

        return (
          <View
            key={entry.key || `${entry.roleId}-${idx}`}
            style={[
              styles.entryRow,
              { flexDirection: isRTL ? "row-reverse" : "row", gap: spacing.xs + 2 },
            ]}
          >
            <Text
              style={[
                styles.entryLabel,
                type.helper,
                {
                  color: colors.inkSecondary,
                  textAlign,
                },
              ]}
            >
              {copyPrefix}
              {actionLabel}:
            </Text>
            <View
              style={[
                styles.valueWrap,
                { flexDirection: isRTL ? "row-reverse" : "row", gap: spacing.xs + 2 },
              ]}
            >
              <Text
                style={[
                  entry.status === NIGHT_MEMORY_STATUS.COMPLETED
                    ? type.bodyStrong
                    : type.helper,
                  {
                    color: valueColor,
                    textAlign,
                  },
                ]}
              >
                {valueText}
              </Text>
              {entry.abilityRole === "seer" &&
              entry.status === NIGHT_MEMORY_STATUS.COMPLETED &&
              entry.resultTeam ? (
                <StatusChip
                  label={
                    entry.resultTeam === TEAMS.WEREWOLF
                      ? t("factionWerewolf")
                      : t("factionVillage")
                  }
                  tone={entry.resultTeam === TEAMS.WEREWOLF ? "danger" : "success"}
                  icon={entry.resultTeam === TEAMS.WEREWOLF ? "wolf" : "shield"}
                  pageMode={pageMode}
                />
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function NightMemoryCard({ gameState, pageMode = STORYBOOK_MODES.DAY }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
  } = useStorybookTheme(pageMode);
  const { t, isRTL } = useI18n();
  const [expanded, setExpanded] = useState(true);

  const memory = useMemo(
    () => getNightMemoryForNight(gameState, gameState?.nightNumber),
    [gameState],
  );

  if (!gameState || !gameState.nightNumber || gameState.nightNumber <= 0) {
    return null;
  }

  const hasVisibleSections =
    memory.seerEntries.length > 0 ||
    memory.doctorEntries.length > 0 ||
    memory.threeFacedDoctorEntries.length > 0 ||
    memory.threeFacedSeerEntries.length > 0;

  if (!hasVisibleSections) {
    return null;
  }

  return (
    <View
      style={[
        styles.card,
        elevation.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.goldLeaf,
          borderWidth: borders.hairline,
          borderRadius: radii.lg,
          padding: spacing.md,
          gap: spacing.xs,
        },
      ]}
    >
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={t("nightMemoryTitle")}
        style={({ pressed }) => [
          styles.headerButton,
          {
            flexDirection: isRTL ? "row-reverse" : "row",
            minHeight: spacing.touchMin,
            gap: spacing.sm,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <View
          style={[
            styles.headerTitleGroup,
            { flexDirection: isRTL ? "row-reverse" : "row", gap: spacing.sm },
          ]}
        >
          <View
            style={[
              styles.iconMedallion,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon name="moon" size={16} color={colors.goldOnSurface} />
          </View>
          <Text
            style={[
              type.cardTitle,
              styles.headerTitle,
              { color: colors.inkPrimary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("nightMemoryTitle")} —{" "}
            {t("nightMemoryNightLabel", { night: gameState.nightNumber })}
          </Text>
        </View>
        <StorybookIcon
          name={expanded ? "chevronUp" : "chevronDown"}
          size={18}
          color={colors.goldInk}
        />
      </Pressable>

      {expanded ? (
        <View style={[styles.body, { gap: spacing.sm, marginTop: spacing.xs }]}>
          <NightMemoryRow
            iconName="eye"
            roleLabel={t("nightMemorySeerSection")}
            actionLabel={t("nightMemoryInvestigatedLabel")}
            entries={memory.seerEntries}
            t={t}
            isRTL={isRTL}
            colors={colors}
            spacing={spacing}
            radii={radii}
            borders={borders}
            type={type}
            pageMode={pageMode}
          />
          <NightMemoryRow
            iconName="shield"
            roleLabel={t("nightMemoryDoctorSection")}
            actionLabel={t("nightMemoryProtectedLabel")}
            entries={memory.doctorEntries}
            t={t}
            isRTL={isRTL}
            colors={colors}
            spacing={spacing}
            radii={radii}
            borders={borders}
            type={type}
            pageMode={pageMode}
          />
          <NightMemoryRow
            iconName="sparkles"
            roleLabel={t("nightMemoryThreeFacedDoctorSection")}
            actionLabel={t("nightMemoryProtectedLabel")}
            entries={memory.threeFacedDoctorEntries}
            t={t}
            isRTL={isRTL}
            colors={colors}
            spacing={spacing}
            radii={radii}
            borders={borders}
            type={type}
            pageMode={pageMode}
          />
          <NightMemoryRow
            iconName="sparkles"
            roleLabel={t("nightMemoryThreeFacedSeerSection")}
            actionLabel={t("nightMemoryInvestigatedLabel")}
            entries={memory.threeFacedSeerEntries}
            t={t}
            isRTL={isRTL}
            colors={colors}
            spacing={spacing}
            radii={radii}
            borders={borders}
            type={type}
            pageMode={pageMode}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
  },
  headerButton: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitleGroup: {
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  iconMedallion: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  headerTitle: {
    flexShrink: 1,
  },
  body: {
    width: "100%",
  },
  sectionBlock: {
    width: "100%",
  },
  sectionTitleRow: {
    alignItems: "center",
  },
  entryRow: {
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
  },
  entryLabel: {
    flexShrink: 1,
  },
  valueWrap: {
    alignItems: "center",
    flexWrap: "wrap",
    flexShrink: 1,
  },
});

export default memo(NightMemoryCard);

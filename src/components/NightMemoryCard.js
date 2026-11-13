import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme, spacing, getTypography, gothicBorders } from "../theme";
import { useI18n } from "../i18n";
import {
  getNightMemoryForNight,
  NIGHT_MEMORY_STATUS,
} from "../game/engine/NightMemory.js";
import { TEAMS } from "../game/engine/constants.js";
import GothicCard from "./GothicCard";

function NightMemoryRow({
  icon,
  roleLabel,
  actionLabel,
  entries,
  t,
  isRTL,
  colors,
  type,
}) {
  if (!entries || entries.length === 0) return null;

  const isMultiCopy = entries.length > 1;

  return (
    <View style={[styles.sectionBlock, { borderColor: colors.border }]}>
      <View
        style={[
          styles.sectionTitleRow,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <Text style={styles.roleIcon}>{icon}</Text>
        <Text
          style={[
            styles.roleHeading,
            type.card,
            { color: colors.primary, textAlign: isRTL ? "right" : "left" },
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
        let valueColor = colors.textSecondary;
        if (entry.status === NIGHT_MEMORY_STATUS.COMPLETED && entry.targetPlayerName) {
          valueText = entry.targetPlayerName;
          valueColor = colors.textPrimary;
        } else if (entry.status === NIGHT_MEMORY_STATUS.SKIPPED) {
          valueText = t("nightMemorySkipped");
          valueColor = colors.textMuted || colors.textSecondary;
        } else if (entry.status === NIGHT_MEMORY_STATUS.COMPLETED_NO_TARGET) {
          valueText = t("nightMemoryCompletedNoTarget");
          valueColor = colors.textSecondary;
        }

        return (
          <View
            key={entry.key || `${entry.roleId}-${idx}`}
            style={[
              styles.entryRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Text
              style={[
                styles.entryLabel,
                type.caption,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {copyPrefix}
              {actionLabel}:
            </Text>
            <View
              style={[
                styles.valueWrap,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text
                style={[
                  styles.entryValue,
                  type.body,
                  {
                    color: valueColor,
                    fontWeight:
                      entry.status === NIGHT_MEMORY_STATUS.COMPLETED ? "800" : "600",
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {valueText}
              </Text>
              {entry.abilityRole === "seer" &&
              entry.status === NIGHT_MEMORY_STATUS.COMPLETED &&
              entry.resultTeam ? (
                <View
                  style={[
                    styles.teamPill,
                    {
                      backgroundColor:
                        entry.resultTeam === TEAMS.WEREWOLF
                          ? "rgba(224, 79, 75, 0.22)"
                          : "rgba(16, 185, 129, 0.18)",
                      borderColor:
                        entry.resultTeam === TEAMS.WEREWOLF
                          ? "rgba(224, 79, 75, 0.65)"
                          : "rgba(16, 185, 129, 0.5)",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.teamPillText,
                      {
                        color:
                          entry.resultTeam === TEAMS.WEREWOLF ? "#F08C89" : "#6EE7B7",
                      },
                    ]}
                  >
                    {entry.resultTeam === TEAMS.WEREWOLF
                      ? t("factionWerewolf")
                      : t("factionVillage")}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function NightMemoryCard({ gameState }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);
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
    <GothicCard variant="dark" elevated style={styles.card}>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityRole="button"
        accessibilityLabel={t("nightMemoryTitle")}
        style={[
          styles.headerButton,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <View
          style={[
            styles.headerTitleGroup,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <Text style={styles.headerEmoji}>🌙</Text>
          <Text
            style={[
              styles.headerTitle,
              { color: colors.primary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("nightMemoryTitle").toUpperCase()} —{" "}
            {t("nightMemoryNightLabel", { night: gameState.nightNumber })}
          </Text>
        </View>
        <Text style={[styles.chevron, { color: colors.primary }]}>
          {expanded ? "▾" : isRTL ? "◂" : "▸"}
        </Text>
      </Pressable>

      {expanded ? (
        <View style={styles.body}>
          <NightMemoryRow
            icon="🔮"
            roleLabel={t("nightMemorySeerSection")}
            actionLabel={t("nightMemoryInvestigatedLabel")}
            entries={memory.seerEntries}
            t={t}
            isRTL={isRTL}
            colors={colors}
            type={type}
          />
          <NightMemoryRow
            icon="🛡️"
            roleLabel={t("nightMemoryDoctorSection")}
            actionLabel={t("nightMemoryProtectedLabel")}
            entries={memory.doctorEntries}
            t={t}
            isRTL={isRTL}
            colors={colors}
            type={type}
          />
          <NightMemoryRow
            icon="🎭"
            roleLabel={t("nightMemoryThreeFacedDoctorSection")}
            actionLabel={t("nightMemoryProtectedLabel")}
            entries={memory.threeFacedDoctorEntries}
            t={t}
            isRTL={isRTL}
            colors={colors}
            type={type}
          />
          <NightMemoryRow
            icon="🎭"
            roleLabel={t("nightMemoryThreeFacedSeerSection")}
            actionLabel={t("nightMemoryInvestigatedLabel")}
            entries={memory.threeFacedSeerEntries}
            t={t}
            isRTL={isRTL}
            colors={colors}
            type={type}
          />
        </View>
      ) : null}
    </GothicCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    gap: spacing.xs,
    borderColor: "rgba(212, 175, 55, 0.45)",
    borderWidth: 1,
    borderRadius: gothicBorders.radii.card,
  },
  headerButton: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  headerTitleGroup: {
    alignItems: "center",
    gap: spacing.xs,
    flex: 1,
    flexShrink: 1,
  },
  headerEmoji: {
    fontSize: 15,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.1,
    flexShrink: 1,
  },
  chevron: {
    fontSize: 15,
    fontWeight: "900",
    paddingHorizontal: 4,
  },
  body: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  sectionBlock: {
    borderWidth: 1,
    borderRadius: 10,
    backgroundColor: "rgba(20, 18, 28, 0.65)",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 4,
  },
  sectionTitleRow: {
    alignItems: "center",
    gap: 6,
  },
  roleIcon: {
    fontSize: 13,
  },
  roleHeading: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  entryRow: {
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  entryLabel: {
    fontSize: 12,
    flexShrink: 1,
  },
  valueWrap: {
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    flexShrink: 1,
  },
  entryValue: {
    fontSize: 13,
  },
  teamPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    borderWidth: 1,
  },
  teamPillText: {
    fontSize: 10,
    fontWeight: "800",
  },
});

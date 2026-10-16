import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography, gothicBorders, gothicElevation } from "../theme";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import RoleIcon from "./RoleIcon";
import GothicCard from "./GothicCard";

const NIGHT_ONE = ["cupid", "wildChild", "bear"];
const FIRST_TWO_NIGHTS = ["fatherWolf"];
const EVERY_NIGHT = [
  "werewolf",
  "blackWolf",
  "mysticWolf",
  "seer",
  "fox",
  "doctor",
  "witch",
];

function TimelineRow({ roleId, index }) {
  const { colors } = useTheme();
  const { localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const role = getRoleById(roleId);
  if (!role) return null;

  const isWolf = role.category === "werewolves";

  return (
    <View
      style={[
        styles.row,
        {
          flexDirection: isRTL ? "row-reverse" : "row",
          backgroundColor: colors.surface,
          borderColor: isWolf ? "rgba(230, 57, 70, 0.3)" : colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.step,
          {
            backgroundColor: isWolf ? colors.danger : colors.primary,
          },
        ]}
      >
        <Text style={[styles.stepText, { color: colors.onPrimary }]}>
          {index + 1}
        </Text>
      </View>
      <RoleIcon role={role} size={28} style={styles.roleIcon} />
      <Text
        style={[
          styles.roleName,
          type.helper,
          {
            color: isWolf ? colors.danger : colors.textPrimary,
            textAlign: isRTL ? "right" : "left",
          },
        ]}
      >
        {localize(role.names).toUpperCase()}
      </Text>
    </View>
  );
}

function TimelineGroup({ title, roleIds }) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);
  if (!roleIds.length) return null;
  return (
    <View style={styles.group}>
      <Text
        style={[
          styles.groupTitle,
          type.caption,
          { color: colors.primary, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        ◈ {title.toUpperCase()} ◈
      </Text>
      {roleIds.map((roleId, index) => (
        <TimelineRow key={roleId} roleId={roleId} index={index} />
      ))}
    </View>
  );
}

export default function NightOrderTimeline({ assignments = [] }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const activeRoleIds = new Set(assignments.map((assignment) => assignment.roleId));
  const nightOne = NIGHT_ONE.filter((roleId) => activeRoleIds.has(roleId));
  const firstTwoNights = FIRST_TWO_NIGHTS.filter((roleId) =>
    activeRoleIds.has(roleId),
  );
  const everyNight = EVERY_NIGHT.filter((roleId) => activeRoleIds.has(roleId));

  if (!nightOne.length && !firstTwoNights.length && !everyNight.length) return null;

  return (
    <GothicCard
      variant="dark"
      elevated
      style={styles.card}
    >
      <Text style={[styles.title, { color: colors.primary }]}>
        🌙 {t("nightOrder").toUpperCase()}
      </Text>
      <TimelineGroup title={t("nightOne")} roleIds={nightOne} />
      <TimelineGroup title={t("firstTwoNights")} roleIds={firstTwoNights} />
      <TimelineGroup title={t("everyNight")} roleIds={everyNight} />
      <Text
        style={[
          styles.hint,
          type.caption,
          { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        {t("nightOrderHint")}
      </Text>
    </GothicCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  title: { fontSize: 17, lineHeight: 23, fontWeight: "900", letterSpacing: 1.2, marginBottom: spacing.xs },
  group: { gap: spacing.xs, marginTop: spacing.sm },
  groupTitle: { letterSpacing: 1.2, fontWeight: "800", marginBottom: spacing.xs },
  row: {
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 40,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  step: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  stepText: { fontSize: 12, lineHeight: 15, fontWeight: "900" },
  roleIcon: { width: 28, height: 28 },
  roleName: { flex: 1, minWidth: 0, fontWeight: "800", letterSpacing: 0.8 },
  hint: { marginTop: spacing.sm, fontWeight: "600", paddingHorizontal: 4 },
});

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, radii, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import RoleIcon from "./RoleIcon";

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

  return (
    <View
      style={[
        styles.row,
        { flexDirection: isRTL ? "row-reverse" : "row" },
      ]}
    >
      <View style={[styles.step, { backgroundColor: colors.primary }]}>
        <Text style={[styles.stepText, { color: colors.onPrimary }]}>
          {index + 1}
        </Text>
      </View>
      <RoleIcon role={role} size={26} style={styles.roleIcon} />
      <Text
        style={[
          styles.roleName,
          type.helper,
          { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        {localize(role.names)}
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
          { color: colors.accent, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        {title}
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
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        🌙 {t("nightOrder")}
      </Text>
      <TimelineGroup title={t("nightOne")} roleIds={nightOne} />
      <TimelineGroup title={t("firstTwoNights")} roleIds={firstTwoNights} />
      <TimelineGroup title={t("everyNight")} roleIds={everyNight} />
      <Text
        style={[
          styles.hint,
          type.caption,
          { color: colors.textTertiary, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        {t("nightOrderHint")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  title: { fontSize: 17, lineHeight: 23, fontWeight: "900", marginBottom: spacing.md },
  group: { gap: spacing.xs, marginTop: spacing.sm },
  groupTitle: { letterSpacing: 1, textTransform: "uppercase", marginBottom: spacing.xs },
  row: { alignItems: "center", gap: spacing.sm, minHeight: 32 },
  step: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  stepText: { fontSize: 11, lineHeight: 14, fontWeight: "900" },
  roleIcon: { fontSize: 18, width: 26, textAlign: "center" },
  roleName: { flex: 1, minWidth: 0, fontWeight: "700" },
  hint: { marginTop: spacing.xs, fontWeight: "600" },
});

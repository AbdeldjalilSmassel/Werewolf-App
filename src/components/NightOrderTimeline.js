import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography, gothicBorders } from "../theme";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import RoleCard from "./RoleCard";
import GothicCard from "./GothicCard";
import GothicIcon from "./GothicIcon";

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

  const isWolf =
    role.category === "werewolf" || role.category === "werewolves";

  return (
    <View
      style={[
        styles.row,
        {
          flexDirection: isRTL ? "row-reverse" : "row",
          backgroundColor: colors.surface,
          borderColor: isWolf ? "rgba(224, 79, 75, 0.38)" : colors.border,
        },
      ]}
    >
      <RoleCard
        role={role}
        width={64}
        showName={false}
        badge={`${index + 1}`}
      />
      <View style={styles.roleCopy}>
        <Text
          style={[
            styles.roleName,
            type.card,
            {
              color: isWolf ? "#F08C89" : colors.textPrimary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {localize(role.names).toUpperCase()}
        </Text>
        {role.descriptions && (
          <Text
            style={[
              styles.roleDesc,
              type.caption,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
            numberOfLines={2}
          >
            {localize(role.descriptions)}
          </Text>
        )}
      </View>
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
        {title.toUpperCase()}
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
  const activeRoleIds = new Set(
    assignments.map((assignment) => assignment.roleId),
  );
  const nightOne = NIGHT_ONE.filter((roleId) => activeRoleIds.has(roleId));
  const firstTwoNights = FIRST_TWO_NIGHTS.filter((roleId) =>
    activeRoleIds.has(roleId),
  );
  const everyNight = EVERY_NIGHT.filter((roleId) => activeRoleIds.has(roleId));

  if (!nightOne.length && !firstTwoNights.length && !everyNight.length)
    return null;

  return (
    <GothicCard variant="dark" elevated style={styles.card}>
      <View
        style={[
          styles.titleRow,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <GothicIcon name="moon" size={24} medallion variant="gold" />
        <Text style={[styles.title, { color: colors.primary }]}>
          {t("nightOrder").toUpperCase()}
        </Text>
      </View>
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
  titleRow: {
    alignItems: "center",
    gap: 10,
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  group: { gap: spacing.xs, marginTop: spacing.sm },
  groupTitle: {
    letterSpacing: 1.2,
    fontWeight: "800",
    marginBottom: spacing.xs,
  },
  row: {
    alignItems: "center",
    gap: spacing.md,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  roleCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  roleName: {
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  roleDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  hint: { marginTop: spacing.sm, fontWeight: "600", paddingHorizontal: 4 },
});

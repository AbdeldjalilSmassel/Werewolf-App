import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography, gothicBorders } from "../theme";
import { useI18n } from "../i18n";
import { TEAMS } from "../game/engine/constants";
import GothicCard from "./GothicCard";
import RoleCard from "./RoleCard";
import GothicIcon from "./GothicIcon";

/**
 * Shared unmistakable Seer / Three-Faced Seer investigation result display.
 * Visually differentiates Werewolf vs Village alignment without leaking exact secret roles.
 */
const SeerResultCard = memo(function SeerResultCard({
  targetName,
  resultTeam,
  compact = false,
  footer = null,
}) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const isWolf = resultTeam === TEAMS.WEREWOLF;
  const accentColor = isWolf
    ? colors.danger || "#E63946"
    : colors.success || "#10B981";
  const badgeBg = isWolf
    ? "rgba(224, 79, 75, 0.18)"
    : "rgba(16, 185, 129, 0.16)";
  const teamLabel = isWolf ? t("teamWerewolf") : t("teamVillage");
  const verdictBadge = isWolf
    ? t("seerResultWerewolfBadge") || "WEREWOLF"
    : t("seerResultVillageBadge") || "VILLAGE — INNOCENT";
  const cardRoleId = isWolf ? "werewolf" : "villager";

  if (compact) {
    return (
      <View
        style={[
          styles.compactWrap,
          {
            backgroundColor: isWolf ? "#241115" : "#0F221C",
            borderColor: accentColor,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <RoleCard role={cardRoleId} size="micro" selected showName={false} />
        <View style={styles.compactTextCol}>
          <View
            style={[
              styles.badgePill,
              {
                backgroundColor: badgeBg,
                borderColor: accentColor,
                alignSelf: isRTL ? "flex-end" : "flex-start",
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <GothicIcon
              name={isWolf ? "wolf" : "shield"}
              size={14}
              color={accentColor}
            />
            <Text style={[type.caption, { color: accentColor, fontWeight: "900" }]}>
              {verdictBadge}
            </Text>
          </View>
          <Text
            style={[
              type.body,
              {
                color: colors.textPrimary,
                fontWeight: "700",
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {t("seerInvestigationResult", { name: targetName, team: teamLabel })}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <GothicCard
      variant={isWolf ? "crimson" : "gold"}
      elevated
      style={[
        styles.fullCard,
        {
          borderColor: accentColor,
          backgroundColor: isWolf ? "#1E0F14" : "#111D1B",
        },
      ]}
    >
      <Text
        style={[
          styles.kicker,
          type.caption,
          { color: isWolf ? "#FCA5A5" : "#A7F3D0" },
        ]}
      >
        ◈ {t("privateResult") || "SEER VISION"} ◈
      </Text>

      <View style={styles.cardArtWrap}>
        <RoleCard role={cardRoleId} size="compact" selected showName={false} />
      </View>

      <View
        style={[
          styles.verdictBanner,
          {
            backgroundColor: badgeBg,
            borderColor: accentColor,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <GothicIcon
          name={isWolf ? "wolf" : "shield"}
          size={22}
          color={accentColor}
        />
        <Text style={[styles.verdictText, type.card, { color: accentColor }]}>
          {verdictBadge}
        </Text>
      </View>

      <Text
        style={[
          styles.targetLine,
          type.body,
          { color: colors.textPrimary, textAlign: "center" },
        ]}
      >
        {t("investigationResultTeam", {
          name: targetName,
          team: teamLabel,
        }) || `${targetName} aligns with ${teamLabel}.`}
      </Text>

      {footer}
    </GothicCard>
  );
});

export default SeerResultCard;

const styles = StyleSheet.create({
  compactWrap: {
    padding: spacing.md,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1.5,
    marginVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.md,
  },
  compactTextCol: {
    flex: 1,
    gap: spacing.xs,
  },
  fullCard: {
    width: "100%",
    maxWidth: 360,
    padding: spacing.xl,
    borderWidth: 2,
    gap: spacing.md,
  },
  kicker: {
    textAlign: "center",
    fontWeight: "900",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  cardArtWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  verdictBanner: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1.5,
  },
  verdictText: {
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1.3,
    textAlign: "center",
  },
  badgePill: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  targetLine: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 24,
  },
});

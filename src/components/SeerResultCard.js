import React, { memo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { TEAMS } from "../game/engine/constants";
import { ORNAMENTS, StorybookIcon } from "../assets";
import { StatusChip } from "./storybook";
import RoleCard from "./RoleCard";

const { CornerFlourish } = ORNAMENTS;

/**
 * Shared unmistakable Seer / Three-Faced Seer investigation result display.
 * Visually differentiates Werewolf vs Village alignment without leaking exact secret roles.
 */
const SeerResultCard = memo(function SeerResultCard({
  targetName,
  resultTeam,
  compact = false,
  footer = null,
  pageMode = STORYBOOK_MODES.NIGHT,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode);
  const { t } = useI18n();

  const isWolf = resultTeam === TEAMS.WEREWOLF;
  const tone = isWolf ? colors.factions.werewolfDanger : colors.semantic.success;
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
          elevation.card,
          {
            flexDirection: rowDirection,
            backgroundColor: tone.bg,
            borderColor: tone.border,
            borderWidth: borders.medium,
            borderRadius: radii.md,
            padding: spacing.md,
            marginVertical: spacing.sm,
            gap: spacing.md,
          },
        ]}
      >
        <RoleCard
          role={cardRoleId}
          size="micro"
          selected
          showName={false}
          pageMode={pageMode}
        />
        <View style={[styles.compactTextCol, { gap: spacing.xs }]}>
          <StatusChip
            label={verdictBadge}
            tone={isWolf ? "danger" : "success"}
            icon={isWolf ? "wolf" : "shield"}
            pageMode={pageMode}
          />
          <Text
            style={[
              type.bodyStrong,
              { color: tone.text, textAlign },
            ]}
          >
            {t("seerInvestigationResult", { name: targetName, team: teamLabel })}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.fullCard,
        elevation.floating,
        {
          backgroundColor: colors.surface,
          borderColor: tone.border,
          borderWidth: borders.medium,
          borderRadius: radii.lg,
          padding: spacing.lg,
          gap: spacing.md,
        },
      ]}
    >
      <View pointerEvents="none" style={styles.cornerTL}>
        <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
      </View>
      <View pointerEvents="none" style={styles.cornerTR}>
        <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
      </View>

      <Text
        style={[
          type.kicker,
          styles.centered,
          { color: tone.text },
        ]}
      >
        {t("privateResult") || "SEER VISION"}
      </Text>

      <View style={styles.cardArtWrap}>
        <RoleCard
          role={cardRoleId}
          size="compact"
          selected
          showName={false}
          pageMode={pageMode}
        />
      </View>

      <View
        style={[
          styles.verdictBanner,
          {
            flexDirection: rowDirection,
            backgroundColor: tone.bg,
            borderColor: tone.border,
            borderWidth: borders.hairline,
            borderRadius: radii.md,
            paddingVertical: spacing.sm + 2,
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        <StorybookIcon
          name={isWolf ? "wolf" : "shield"}
          size={20}
          color={tone.text}
        />
        <Text style={[type.section, styles.centered, { color: tone.text }]}>
          {verdictBadge}
        </Text>
      </View>

      <Text
        style={[
          type.bodyStrong,
          styles.centered,
          { color: colors.inkPrimary },
        ]}
      >
        {t("investigationResultTeam", {
          name: targetName,
          team: teamLabel,
        }) || `${targetName} aligns with ${teamLabel}.`}
      </Text>

      {footer}
    </View>
  );
});

export default SeerResultCard;

const styles = StyleSheet.create({
  compactWrap: {
    alignItems: "center",
  },
  compactTextCol: {
    flex: 1,
    minWidth: 0,
  },
  fullCard: {
    width: "100%",
    maxWidth: 360,
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 8,
    left: 8,
  },
  cornerTR: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  centered: {
    textAlign: "center",
  },
  cardArtWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  verdictBanner: {
    alignItems: "center",
    justifyContent: "center",
  },
});

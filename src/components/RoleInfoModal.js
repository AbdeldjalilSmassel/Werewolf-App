import React from "react";
import {
  Modal,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { ABILITY_DEFINITIONS } from "../data/roles";
import { ORNAMENTS, StorybookIcon } from "../assets";
import {
  OrnamentDivider,
  SealButton,
  StatusChip,
} from "./storybook";
import RoleCard from "./RoleCard";

const { CornerFlourish } = ORNAMENTS;

function mapAbilityIcon(icon) {
  switch (icon) {
    case "eye":
      return "eye";
    case "potion":
      return "potion";
    case "shield":
      return "shield";
    case "heart":
      return "heart";
    case "wolf":
      return "wolf";
    case "feather":
      return "feather";
    case "crown":
      return "crown";
    case "swords":
      return "swords";
    case "skull":
      return "warning";
    default:
      return "sparkles";
  }
}

export default function RoleInfoModal({ role, visible, onClose }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t, localize } = useI18n();

  if (!role) return null;

  const isWerewolf =
    role.category === "werewolf" || role.category === "werewolves";
  const faction = isWerewolf
    ? colors.factions.werewolf
    : colors.factions.village;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.card,
            elevation.floating,
            {
              backgroundColor: colors.surface,
              borderColor: faction.border,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
          onPress={() => {}}
        >
          <CornerFlourish position="tl" color={faction.border} size={18} />
          <CornerFlourish position="tr" color={faction.border} size={18} />
          <CornerFlourish position="bl" color={faction.border} size={18} />
          <CornerFlourish position="br" color={faction.border} size={18} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.copy, { gap: spacing.sm, paddingBottom: spacing.sm }]}
          >
            <View style={styles.cardWrapper}>
              <RoleCard
                role={role}
                width={216}
                selected
                showName={true}
                showFaction={true}
              />
            </View>

            <Text
              style={[
                type.section,
                { color: faction.text, textAlign: "center" },
              ]}
            >
              {localize(role.names)}
            </Text>

            <StatusChip
              label={isWerewolf ? t("teamWerewolf") : t("teamVillage")}
              tone={isWerewolf ? "werewolf" : "village"}
              icon={isWerewolf ? "wolf" : "shield"}
            />

            <OrnamentDivider motif={isWerewolf ? "paw" : "vines"} />

            <View
              style={[
                styles.lorePanel,
                {
                  backgroundColor: colors.surfaceSunken,
                  borderColor: colors.borderStrong,
                  borderWidth: borders.hairline,
                  borderRadius: radii.md,
                  padding: spacing.md,
                },
              ]}
            >
              <Text
                style={[
                  type.body,
                  { color: colors.inkPrimary, textAlign },
                ]}
              >
                {localize(role.detailedDescriptions || role.descriptions)}
              </Text>
            </View>

            {role.abilities && role.abilities.length > 0 && (
              <View
                style={[
                  styles.abilitiesBox,
                  {
                    backgroundColor: faction.bg,
                    borderColor: faction.border,
                    borderWidth: borders.hairline,
                    borderRadius: radii.md,
                    padding: spacing.md,
                    gap: spacing.sm,
                  },
                ]}
              >
                <Text
                  style={[
                    type.kicker,
                    { color: faction.text, textAlign },
                  ]}
                >
                  {t("abilities")}
                </Text>
                {role.abilities.map((ability) => (
                  <View
                    key={ability.id}
                    style={[
                      styles.abilityRow,
                      { flexDirection: rowDirection, gap: spacing.sm },
                    ]}
                  >
                    <View
                      style={[
                        styles.abilityIconBadge,
                        {
                          backgroundColor: colors.surface,
                          borderColor: faction.border,
                          borderWidth: borders.hairline,
                        },
                      ]}
                    >
                      <StorybookIcon
                        name={mapAbilityIcon(ability.icon)}
                        size={15}
                        color={faction.text}
                      />
                    </View>
                    <Text
                      style={[
                        styles.abilityItem,
                        type.bodySmall,
                        { color: colors.inkPrimary, textAlign },
                      ]}
                    >
                      {localize(ABILITY_DEFINITIONS[ability.id]?.names)}
                      <Text style={{ color: colors.inkSecondary }}>
                        {ability.limited
                          ? ` · ${ability.maxUses ?? t("configured")}`
                          : ` · ${t("availableEveryNight")}`}
                      </Text>
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          <SealButton
            label={t("close")}
            onPress={onClose}
            variant="secondary"
            fullWidth
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 390,
    maxHeight: "90%",
    position: "relative",
    overflow: "hidden",
  },
  copy: {
    alignItems: "center",
  },
  cardWrapper: {
    alignItems: "center",
  },
  lorePanel: {
    width: "100%",
  },
  abilitiesBox: {
    width: "100%",
  },
  abilityRow: {
    alignItems: "center",
  },
  abilityIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  abilityItem: {
    flex: 1,
  },
});

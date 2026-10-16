import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  typography,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { ROLES, ABILITY_DEFINITIONS } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import RoleIcon from "../components/RoleIcon";

export default function RoleInformationScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const [expandedRole, setExpandedRole] = useState(null);

  const teamLabel = (category) =>
    t(`team${category.charAt(0).toUpperCase()}${category.slice(1)}`);

  return (
    <ScreenContainer phase="twilight">
      <View style={styles.header}>
        <GameButton
          label={`← ${t("back")}`}
          onPress={() => navigation.goBack()}
          variant="iron"
          size="compact"
          style={styles.back}
        />
        <View style={styles.heading}>
          <Text
            style={[
              styles.kicker,
              type.caption,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            ◈ ANCIENT CODEX OF MILLERS HOLLOW ◈
          </Text>
          <Text
            style={[
              styles.title,
              type.screen,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {t("roleInformation").toUpperCase()}
          </Text>
          <Text
            style={[
              styles.subtitle,
              type.helper,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {t("roleInformationSubtitle")}
          </Text>
        </View>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      >
        {ROLES.map((role) => {
          const expanded = expandedRole === role.id;
          const isWerewolf = role.category === "werewolves";

          return (
            <Pressable
              key={role.id}
              onPress={() => setExpandedRole(expanded ? null : role.id)}
              style={({ pressed }) => [
                styles.pressWrapper,
                pressed && styles.pressed,
              ]}
            >
              <GothicCard
                variant={isWerewolf ? "crimson" : "gold"}
                elevated
                style={styles.card}
              >
                <View
                  style={[
                    styles.roleHeader,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <RoleIcon role={role} size={48} style={styles.icon} />
                  <View style={styles.roleCopy}>
                    <Text
                      style={[
                        styles.roleName,
                        type.card,
                        {
                          color: isWerewolf ? colors.danger : colors.primary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {localize(role.names).toUpperCase()}
                    </Text>
                    <Text
                      style={[
                        styles.team,
                        type.caption,
                        {
                          color: isWerewolf ? colors.danger : colors.primary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      ◈ {teamLabel(role.category).toUpperCase()} ◈
                    </Text>
                  </View>
                  <View style={styles.chevronBox}>
                    <Text style={[styles.chevron, { color: isWerewolf ? colors.danger : colors.primary }]}>
                      {expanded ? "−" : "+"}
                    </Text>
                  </View>
                </View>
                <Text
                  style={[
                    styles.description,
                    type.body,
                    {
                      color: colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {localize(role.descriptions)}
                </Text>
                {expanded && (
                  <View
                    style={[
                      styles.detail,
                      {
                        borderTopColor: isWerewolf
                          ? "rgba(230, 57, 70, 0.3)"
                          : "rgba(212, 175, 55, 0.3)",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.detailLabel,
                        type.caption,
                        {
                          color: isWerewolf ? colors.danger : colors.primary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      ◈ {t("detailedInformation").toUpperCase()} ◈
                    </Text>
                    <Text
                      style={[
                        styles.detailText,
                        type.body,
                        {
                          color: colors.textSecondary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {localize(role.detailedDescriptions)}
                    </Text>
                    {role.abilities.length > 0 && (
                      <View style={styles.abilityList}>
                        <Text
                          style={[
                            styles.detailLabel,
                            type.caption,
                            {
                              color: isWerewolf ? colors.danger : colors.primary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          ◈ {t("abilities").toUpperCase()} ◈
                        </Text>
                        {role.abilities.map((ability) => (
                          <Text
                            key={ability.id}
                            style={[
                              styles.ability,
                              type.helper,
                              {
                                color: colors.textPrimary,
                                textAlign: isRTL ? "right" : "left",
                              },
                            ]}
                          >
                            {ability.icon}{" "}
                            {localize(ABILITY_DEFINITIONS[ability.id]?.names)}
                            {ability.limited
                              ? ` · ${ability.maxUses ?? t("configured")}`
                              : ` · ${t("availableEveryNight")}`}
                          </Text>
                        ))}
                      </View>
                    )}
                  </View>
                )}
              </GothicCard>
            </Pressable>
          );
        })}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.xs, paddingBottom: spacing.sm },
  back: { alignSelf: "flex-start", minWidth: 90 },
  heading: { marginTop: spacing.md },
  kicker: { letterSpacing: 2, fontWeight: "700", marginBottom: 2 },
  title: { fontWeight: "900", letterSpacing: 1.5 },
  subtitle: { marginTop: spacing.xs, lineHeight: 20 },
  list: { gap: spacing.md, paddingBottom: spacing.xxl },
  pressWrapper: { width: "100%" },
  card: {
    padding: spacing.lg,
  },
  pressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  roleHeader: { alignItems: "center", gap: spacing.md },
  icon: { width: 48, height: 48 },
  roleCopy: { flex: 1, minWidth: 0 },
  roleName: { fontSize: 18, fontWeight: "900", letterSpacing: 1 },
  team: { marginTop: 2, fontWeight: "800", letterSpacing: 0.8 },
  chevronBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  chevron: { fontSize: 20, fontWeight: "900", marginTop: -2 },
  description: { marginTop: spacing.md, lineHeight: 22 },
  detail: { borderTopWidth: 1, marginTop: spacing.md, paddingTop: spacing.md },
  detailLabel: {
    letterSpacing: 1.2,
    fontWeight: "800",
    marginBottom: spacing.xs,
  },
  detailText: { fontSize: 14, lineHeight: 22 },
  abilityList: { marginTop: spacing.md, gap: spacing.xs },
  ability: { fontWeight: "700", marginVertical: 2 },
});

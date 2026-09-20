import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  typography,
  getTypography,
  elevation,
} from "../theme";
import { useI18n } from "../i18n";
import { ROLES, ABILITY_DEFINITIONS } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";
import RoleIcon from "../components/RoleIcon";

export default function RoleInformationScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const [expandedRole, setExpandedRole] = useState(null);

  const teamLabel = (category) =>
    t(`team${category.charAt(0).toUpperCase()}${category.slice(1)}`);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <PrimaryButton
          label={t("back")}
          onPress={() => navigation.goBack()}
          variant="outline"
          style={styles.back}
        />
        <View style={styles.heading}>
          <Text
            style={[
              styles.title,
              type.title,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {t("roleInformation")}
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
          return (
            <Pressable
              key={role.id}
              onPress={() => setExpandedRole(expanded ? null : role.id)}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.roleHeader,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <RoleIcon role={role} size={42} style={styles.icon} />
                <View style={styles.roleCopy}>
                  <Text
                    style={[
                      styles.roleName,
                      type.card,
                      {
                        color: colors.textPrimary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    {localize(role.names)}
                  </Text>
                  <Text
                    style={[
                      styles.team,
                      type.caption,
                      {
                        color: colors.primary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    {teamLabel(role.category)}
                  </Text>
                </View>
                <Text style={[styles.chevron, { color: colors.textSecondary }]}>
                  {expanded ? "−" : "+"}
                </Text>
              </View>
              <Text
                style={[
                  styles.description,
                  type.helper,
                  {
                    color: colors.textSecondary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {localize(role.descriptions)}
              </Text>
              {expanded && (
                <View
                  style={[styles.detail, { borderTopColor: colors.border }]}
                >
                  <Text
                    style={[
                      styles.detailLabel,
                      type.section,
                      {
                        color: colors.textPrimary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    {t("detailedInformation")}
                  </Text>
                  <Text
                    style={[
                      styles.detailText,
                      type.body,
                      {
                        color: colors.textPrimary,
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
                          type.section,
                          {
                            color: colors.textPrimary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {t("abilities")}
                      </Text>
                      {role.abilities.map((ability) => (
                        <Text
                          key={ability.id}
                          style={[
                            styles.ability,
                            type.helper,
                            {
                              color: colors.textSecondary,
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
            </Pressable>
          );
        })}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.sm, paddingBottom: spacing.md },
  back: { alignSelf: "flex-start", minWidth: 84 },
  heading: { marginTop: spacing.lg },
  title: { ...typography.title },
  subtitle: { ...typography.helper, marginTop: spacing.xs },
  list: { gap: spacing.sm, paddingBottom: spacing.xl },
  card: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...elevation.low,
  },
  pressed: { opacity: 0.86 },
  roleHeader: { alignItems: "center", gap: spacing.md },
  icon: { fontSize: 30, width: 42, textAlign: "center" },
  roleCopy: { flex: 1, minWidth: 0 },
  roleName: { ...typography.card, flexShrink: 1 },
  team: { ...typography.caption, marginTop: 2 },
  chevron: { fontSize: 24, width: 28, textAlign: "center" },
  description: { ...typography.helper, marginTop: spacing.md },
  detail: { borderTopWidth: 1, marginTop: spacing.lg, paddingTop: spacing.lg },
  detailLabel: {
    ...typography.section,
    marginBottom: spacing.xs,
  },
  detailText: { ...typography.body, fontSize: 14 },
  abilityList: { marginTop: spacing.lg, gap: spacing.xs },
  ability: { ...typography.helper },
});

import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useTheme, spacing, radii } from "../theme";
import { useI18n } from "../i18n";
import { ROLES, ABILITY_DEFINITIONS } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";

export default function RoleInformationScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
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
                <Text style={styles.icon}>{role.icon}</Text>
                <View style={styles.roleCopy}>
                  <Text
                    style={[
                      styles.roleName,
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
  title: { fontSize: 28, lineHeight: 34, fontWeight: "800" },
  subtitle: { fontSize: 14, lineHeight: 20, marginTop: spacing.xs },
  list: { gap: spacing.sm, paddingBottom: spacing.xl },
  card: { borderWidth: 1, borderRadius: radii.md, padding: spacing.lg },
  pressed: { opacity: 0.86 },
  roleHeader: { alignItems: "center", gap: spacing.md },
  icon: { fontSize: 30, width: 42, textAlign: "center" },
  roleCopy: { flex: 1, minWidth: 0 },
  roleName: { fontSize: 18, lineHeight: 24, fontWeight: "800", flexShrink: 1 },
  team: { fontSize: 12, lineHeight: 18, fontWeight: "700", marginTop: 2 },
  chevron: { fontSize: 24, width: 28, textAlign: "center" },
  description: { fontSize: 14, lineHeight: 20, marginTop: spacing.md },
  detail: { borderTopWidth: 1, marginTop: spacing.lg, paddingTop: spacing.lg },
  detailLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "800",
    marginBottom: spacing.xs,
  },
  detailText: { fontSize: 14, lineHeight: 21 },
  abilityList: { marginTop: spacing.lg, gap: spacing.xs },
  ability: { fontSize: 14, lineHeight: 21 },
});

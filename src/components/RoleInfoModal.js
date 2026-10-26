import React from "react";
import {
  Modal,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useTheme, elevation, radii, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import { ABILITY_DEFINITIONS } from "../data/roles";
import PrimaryButton from "./PrimaryButton";
import RoleCard from "./RoleCard";

export default function RoleInfoModal({ role, visible, onClose }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  if (!role) return null;

  const isWerewolf =
    role.category === "werewolf" || role.category === "werewolves";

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
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: isWerewolf ? "#9E2A2B" : colors.borderStrong,
            },
            elevation.medium,
          ]}
          onPress={() => {}}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.copy}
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
                styles.title,
                type.card,
                { color: isWerewolf ? colors.danger : colors.primary },
              ]}
            >
              {localize(role.names).toUpperCase()}
            </Text>

            <Text
              style={[
                styles.subtitle,
                type.caption,
                { color: isWerewolf ? "#FF858D" : colors.textSecondary },
              ]}
            >
              ◈{" "}
              {isWerewolf
                ? t("teamWerewolf").toUpperCase()
                : t("teamVillage").toUpperCase()}{" "}
              ◈
            </Text>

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
              {localize(role.detailedDescriptions || role.descriptions)}
            </Text>

            {role.abilities && role.abilities.length > 0 && (
              <View style={styles.abilitiesBox}>
                <Text
                  style={[
                    styles.abilityHeader,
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
                      styles.abilityItem,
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
          </ScrollView>

          <PrimaryButton
            label={t("close")}
            onPress={onClose}
            variant="outline"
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
    maxWidth: 380,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: spacing.lg,
    maxHeight: "90%",
  },
  copy: {
    paddingBottom: spacing.md,
    alignItems: "center",
  },
  cardWrapper: {
    marginVertical: spacing.xs,
    alignItems: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 1,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  subtitle: {
    marginTop: 2,
    marginBottom: spacing.md,
    textAlign: "center",
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: spacing.md,
    width: "100%",
  },
  abilitiesBox: {
    width: "100%",
    borderTopWidth: 1,
    borderTopColor: "rgba(212, 175, 55, 0.2)",
    paddingTop: spacing.sm,
    marginBottom: spacing.md,
    gap: 4,
  },
  abilityHeader: {
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  abilityItem: {
    fontWeight: "600",
  },
});

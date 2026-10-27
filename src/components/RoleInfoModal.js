import React from "react";
import {
  Modal,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useTheme, gothicElevation, radii, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import { ABILITY_DEFINITIONS } from "../data/roles";
import GameButton from "./GameButton";
import RoleCard from "./RoleCard";
import GothicIcon from "./GothicIcon";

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
              backgroundColor: colors.surface,
              borderColor: isWerewolf ? "#9E2A2B" : "#D4AF37",
            },
            isWerewolf ? gothicElevation.crimsonGlow : gothicElevation.goldGlow,
          ]}
          onPress={() => {}}
        >
          {/* Corner filigree */}
          <View
            style={[
              styles.cornerTL,
              { borderColor: isWerewolf ? "#E04F4B" : "#FDE68A" },
            ]}
          />
          <View
            style={[
              styles.cornerTR,
              { borderColor: isWerewolf ? "#E04F4B" : "#FDE68A" },
            ]}
          />
          <View
            style={[
              styles.cornerBL,
              { borderColor: isWerewolf ? "#E04F4B" : "#FDE68A" },
            ]}
          />
          <View
            style={[
              styles.cornerBR,
              { borderColor: isWerewolf ? "#E04F4B" : "#FDE68A" },
            ]}
          />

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
                { color: isWerewolf ? "#F08C89" : colors.primary },
              ]}
            >
              {localize(role.names).toUpperCase()}
            </Text>

            <View
              style={[
                styles.factionPill,
                {
                  backgroundColor: isWerewolf ? "#261216" : "#221C11",
                  borderColor: isWerewolf ? "#8B1E1E" : "#967341",
                },
              ]}
            >
              <GothicIcon
                name={isWerewolf ? "wolf" : "shield"}
                size={14}
                color={isWerewolf ? "#E04F4B" : "#D4AF37"}
              />
              <Text
                style={[
                  styles.subtitle,
                  type.caption,
                  { color: isWerewolf ? "#F08C89" : "#E5C168" },
                ]}
              >
                {isWerewolf
                  ? t("teamWerewolf").toUpperCase()
                  : t("teamVillage").toUpperCase()}
              </Text>
            </View>

            <View
              style={[
                styles.lorePanel,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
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
            </View>

            {role.abilities && role.abilities.length > 0 && (
              <View
                style={[
                  styles.abilitiesBox,
                  {
                    backgroundColor: "#121829",
                    borderColor: isWerewolf
                      ? "rgba(185, 43, 39, 0.35)"
                      : "rgba(150, 115, 65, 0.35)",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.abilityHeader,
                    type.caption,
                    {
                      color: isWerewolf ? "#F08C89" : colors.primary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("abilities").toUpperCase()}
                </Text>
                {role.abilities.map((ability) => (
                  <View
                    key={ability.id}
                    style={[
                      styles.abilityRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <GothicIcon
                      name={ability.icon}
                      size={24}
                      medallion
                      variant={isWerewolf ? "crimson" : "gold"}
                    />
                    <Text
                      style={[
                        styles.abilityItem,
                        type.helper,
                        {
                          color: colors.textPrimary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {localize(ABILITY_DEFINITIONS[ability.id]?.names)}
                      <Text style={{ color: colors.textSecondary }}>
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

          <GameButton
            label={t("close")}
            onPress={onClose}
            variant="iron"
            hasOrnaments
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
    borderRadius: radii.lg,
    borderWidth: 2,
    padding: spacing.lg,
    maxHeight: "90%",
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 4,
    left: 4,
    width: 10,
    height: 10,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cornerTR: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 10,
    height: 10,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cornerBL: {
    position: "absolute",
    bottom: 4,
    left: 4,
    width: 10,
    height: 10,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cornerBR: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 10,
    height: 10,
    borderBottomWidth: 2,
    borderRightWidth: 2,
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
    fontSize: 21,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  factionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 6,
    marginBottom: spacing.md,
  },
  subtitle: {
    textAlign: "center",
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  lorePanel: {
    width: "100%",
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: spacing.md,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    width: "100%",
  },
  abilitiesBox: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: spacing.sm,
    gap: 8,
  },
  abilityHeader: {
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  abilityRow: {
    alignItems: "center",
    gap: 10,
  },
  abilityItem: {
    flex: 1,
    fontWeight: "700",
  },
});

import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useTheme, radii, spacing, getTypography, elevation } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";
import RoleCard from "../components/RoleCard";
import RoleInfoModal from "../components/RoleInfoModal";

export default function NarratorRoleRevealScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { assignments } = useGame();
  const playerId = route.params?.playerId;
  const assignment = assignments?.find((item) => item.playerId === playerId);
  const role = assignment ? getRoleById(assignment.roleId) : null;
  const [infoRole, setInfoRole] = useState(null);

  if (!assignment || !role) {
    return (
      <ScreenContainer>
        <PrimaryButton label={t("back")} onPress={() => navigation.goBack()} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inspectionGroup}>
          <Text
            style={[styles.eyebrow, type.caption, { color: colors.accent }]}
          >
            {t("rosterTitle")}
          </Text>

          <Text
            style={[
              styles.playerName,
              type.title,
              { color: colors.textPrimary },
            ]}
          >
            {assignment.playerName}
          </Text>

          <RoleCard
            role={role}
            variant="inspection"
            onInfoPress={() => setInfoRole(role)}
          />

          <View
            style={[
              styles.descriptionBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.descriptionText,
                type.body,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {localize(role.detailedDescriptions || role.descriptions)}
            </Text>
          </View>

          <PrimaryButton
            label={t("done")}
            onPress={() => navigation.goBack()}
            style={styles.doneButton}
          />
        </View>
      </ScrollView>

      <RoleInfoModal
        role={infoRole}
        visible={!!infoRole}
        onClose={() => setInfoRole(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  inspectionGroup: {
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  eyebrow: {
    letterSpacing: 1.5,
    textTransform: "uppercase",
    textAlign: "center",
  },
  playerName: {
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  descriptionBox: {
    width: "100%",
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    marginTop: spacing.xs,
    ...elevation.low,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 20,
  },
  doneButton: {
    width: "100%",
    marginTop: spacing.xs,
  },
});

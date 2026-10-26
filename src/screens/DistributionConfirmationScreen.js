import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView, useWindowDimensions } from "react-native";
import {
  useTheme,
  spacing,
  typography,
  getTypography,
  gothicBorders,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { CONFIGURABLE_ROLES, FALLBACK_ROLE } from "../data/roles";
import { validateSetup } from "../game/validation";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleCard from "../components/RoleCard";
import RoleInfoModal from "../components/RoleInfoModal";

function errorKeyFor(code) {
  switch (code) {
    case "MIN_PLAYERS":
      return "errorMinPlayers";
    case "MAX_PLAYERS":
      return "errorMaxPlayers";
    case "TOO_MANY_ROLES":
      return "errorTooManyRoles";
    case "NO_WEREWOLF":
      return "errorNoWerewolf";
    case "WOLVES_ALREADY_WIN":
      return "errorWolvesAlreadyWin";
    case "PLAYER_NAMES_REQUIRED":
      return "errorPlayerNamesRequired";
    case "PLAYER_NAMES_DUPLICATE":
      return "errorPlayerNamesDuplicate";
    default:
      return code;
  }
}

export default function DistributionConfirmationScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { setup, startDistribution, resetSetup } = useGame();
  const [leaveVisible, setLeaveVisible] = useState(false);
  const [infoRole, setInfoRole] = useState(null);
  const { width: screenWidth } = useWindowDimensions();

  const availableWidth = Math.max(280, screenWidth - spacing.lg * 2);
  const cardColumnWidth = Math.floor((availableWidth - 12) / 2);

  const validation = useMemo(() => validateSetup(setup), [setup]);

  // Every role instance the summary should show, including the
  // auto-calculated Villagers, purely for display purposes here —
  // the actual pool is (re)built by generateDistribution().
  const rows = useMemo(() => {
    const list = CONFIGURABLE_ROLES.map((role) => ({
      role,
      quantity: setup.roleQuantities[role.id] || 0,
    })).filter((entry) => entry.quantity > 0);

    if (validation.remainingVillagers > 0 && FALLBACK_ROLE) {
      list.push({
        role: FALLBACK_ROLE,
        quantity: validation.remainingVillagers,
      });
    }
    return list;
  }, [setup, validation]);

  const handleStart = () => {
    startDistribution();
    navigation.replace("RoleReveal");
  };

  return (
    <ScreenContainer phase="twilight">
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.topBar,
            { alignItems: isRTL ? "flex-end" : "flex-start" },
          ]}
        >
          <GameButton
            label={`← ${t("home")}`}
            onPress={() => setLeaveVisible(true)}
            variant="iron"
            size="compact"
            style={styles.homeButton}
          />
        </View>

        <GothicCard variant="dark" elevated style={styles.headerCard}>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ MILLERS HOLLOW COVENANTS ◈
          </Text>
          <Text
            style={[styles.title, type.screen, { color: colors.textPrimary }]}
          >
            {t("gameReady").toUpperCase()}
          </Text>
          <Text
            style={[
              styles.playerCount,
              type.body,
              { color: colors.primary },
            ]}
          >
            ◈ {setup.playerCount} {t("players").toUpperCase()} READY TO RECEIVE DESTINY ◈
          </Text>
        </GothicCard>

        {/* Two-column collectible role card deck summary */}
        <View
          style={[
            styles.cardGrid,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          {rows.map(({ role, quantity }) => (
            <View
              key={role.id}
              style={{ width: cardColumnWidth, alignItems: "center" }}
            >
              <RoleCard
                role={role}
                width={cardColumnWidth}
                selected={true}
                badge={`×${quantity}`}
                onPress={() => setInfoRole(role)}
              />
            </View>
          ))}
        </View>

        {(setup.roleQuantities.witch || 0) > 0 && (
          <GothicCard variant="gold" elevated style={styles.potionCard}>
            <Text
              style={[
                styles.potionTitle,
                {
                  color: colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              ◈ {t("witchConfiguration").toUpperCase()} ◈
            </Text>
            <Text
              style={[
                styles.potionText,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              🧪 {t("healingPotions")}: {setup.witchHealingPotions}
            </Text>
            <Text
              style={[
                styles.potionText,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              ☠️ {t("poisonPotions")}: {setup.witchPoisonPotions}
            </Text>
          </GothicCard>
        )}

        {validation.valid ? (
          <View style={styles.validBanner}>
            <Text style={[styles.good, { color: colors.success }]}>
              ✓ {t("everythingLooksGood").toUpperCase()}
            </Text>
          </View>
        ) : (
          validation.errors.map((err) => (
            <Text
              key={err.code}
              style={[
                styles.error,
                { color: colors.danger, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              ⚠ {t(errorKeyFor(err.code), err.params)}
            </Text>
          ))
        )}
      </ScrollView>

      <View style={styles.footer}>
        <GameButton
          label={t("startDistribution")}
          onPress={handleStart}
          disabled={!validation.valid}
          variant="gold"
          size="large"
          hasOrnaments
        />
        {setup.collectPlayerNames && (
          <GameButton
            label={t("assignRolesManually")}
            onPress={() => navigation.navigate("ManualRoleAssignment")}
            disabled={!validation.valid}
            variant="iron"
            size="regular"
            style={{ marginTop: spacing.xs }}
          />
        )}
        <GameButton
          label={t("editSetup")}
          onPress={() => navigation.goBack()}
          variant="iron"
          size="regular"
          style={{ marginTop: spacing.xs }}
        />
      </View>

      <RoleInfoModal
        role={infoRole}
        visible={!!infoRole}
        onClose={() => setInfoRole(null)}
      />

      <ConfirmDialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        onConfirm={() => {
          setLeaveVisible(false);
          resetSetup();
          navigation.reset({ index: 0, routes: [{ name: "Main" }] });
        }}
        onCancel={() => setLeaveVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingTop: spacing.xs, paddingBottom: spacing.lg },
  topBar: { alignItems: "flex-start", marginBottom: spacing.sm },
  homeButton: { minWidth: 90 },
  headerCard: {
    padding: spacing.lg,
    alignItems: "center",
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 2,
  },
  title: {
    ...typography.screen,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
    textAlign: "center",
  },
  playerCount: {
    fontWeight: "800",
    letterSpacing: 1,
    textAlign: "center",
  },
  cardGrid: {
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "flex-start",
    marginBottom: spacing.md,
  },
  potionCard: {
    padding: spacing.md,
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  validBanner: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: "rgba(46, 125, 50, 0.15)",
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    borderColor: "#2E7D32",
    alignItems: "center",
  },
  good: {
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
  },
  error: {
    marginTop: spacing.md,
    fontWeight: "700",
    textAlign: "center",
  },
  potionTitle: { fontWeight: "900", letterSpacing: 1 },
  potionText: { fontWeight: "600" },
  footer: { paddingVertical: spacing.md, gap: spacing.xs },
});

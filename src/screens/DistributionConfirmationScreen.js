import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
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
import { useGame } from "../context/GameContext";
import { CONFIGURABLE_ROLES, FALLBACK_ROLE } from "../data/roles";
import { validateSetup } from "../game/validation";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleIcon from "../components/RoleIcon";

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
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { setup, startDistribution, resetSetup } = useGame();
  const [leaveVisible, setLeaveVisible] = useState(false);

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
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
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
          <View style={styles.crest}>
            <Text style={styles.crestIcon}>📜</Text>
          </View>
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

        <GothicCard
          variant="gold"
          elevated
          style={styles.card}
        >
          {rows.map(({ role, quantity }) => {
            const isWolf = role.category === "werewolves";
            return (
              <View
                key={role.id}
                style={[
                  styles.row,
                  {
                    flexDirection: isRTL ? "row-reverse" : "row",
                    backgroundColor: colors.surface,
                    borderColor: isWolf ? "rgba(230, 57, 70, 0.3)" : colors.border,
                  },
                ]}
              >
                <RoleIcon role={role} size={34} style={styles.icon} />
                <Text
                  style={[
                    styles.roleName,
                    type.card,
                    {
                      color: isWolf ? colors.danger : colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {localize(role.names).toUpperCase()}
                </Text>
                <View
                  style={[
                    styles.quantityBadge,
                    {
                      backgroundColor: isWolf
                        ? "rgba(158, 42, 43, 0.25)"
                        : "rgba(212, 175, 55, 0.2)",
                      borderColor: isWolf ? colors.danger : colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.roleCount,
                      { color: isWolf ? colors.danger : colors.primary },
                    ]}
                  >
                    ×{quantity}
                  </Text>
                </View>
              </View>
            );
          })}

          {(setup.roleQuantities.witch || 0) > 0 && (
            <View
              style={[styles.potionSummary, { borderTopColor: "rgba(212, 175, 55, 0.25)" }]}
            >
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
            </View>
          )}
        </GothicCard>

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
        <GameButton
          label={t("editSetup")}
          onPress={() => navigation.goBack()}
          variant="iron"
          size="regular"
          style={{ marginTop: spacing.xs }}
        />
      </View>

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
  crest: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "rgba(212, 175, 55, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.goldGlow,
  },
  crestIcon: { fontSize: 28 },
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
  card: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  row: {
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    minHeight: 52,
  },
  icon: { width: 34, height: 34 },
  roleName: {
    fontWeight: "800",
    letterSpacing: 0.8,
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
  },
  quantityBadge: {
    borderWidth: 1,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  roleCount: { fontWeight: "900", fontSize: 16 },
  validBanner: {
    marginTop: spacing.md,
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
  potionSummary: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  potionTitle: { fontWeight: "900", letterSpacing: 1 },
  potionText: { fontWeight: "600" },
  footer: { paddingVertical: spacing.md, gap: spacing.xs },
});

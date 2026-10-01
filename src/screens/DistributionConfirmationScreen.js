import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  typography,
  getTypography,
  elevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { CONFIGURABLE_ROLES, FALLBACK_ROLE } from "../data/roles";
import { validateSetup } from "../game/validation";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";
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
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View
          style={[
            styles.topBar,
            { alignItems: isRTL ? "flex-end" : "flex-start" },
          ]}
        >
          <PrimaryButton
            label={t("home")}
            onPress={() => setLeaveVisible(true)}
            variant="outline"
            style={styles.homeButton}
          />
        </View>
        <Text
          style={[styles.title, type.screen, { color: colors.textPrimary }]}
        >
          {t("gameReady")}
        </Text>
        <Text
          style={[
            styles.playerCount,
            type.body,
            { color: colors.textSecondary },
          ]}
        >
          {setup.playerCount} {t("players")}
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {rows.map(({ role, quantity }) => (
            <View
              key={role.id}
              style={[
                styles.row,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <RoleIcon role={role} size={30} style={styles.icon} />
              <Text
                style={[
                  styles.roleName,
                  type.card,
                  { color: colors.textPrimary },
                ]}
              >
                {localize(role.names)}
              </Text>
              <Text style={[styles.roleCount, { color: colors.primary }]}>
                {quantity}
              </Text>
            </View>
          ))}
          {(setup.roleQuantities.witch || 0) > 0 && (
            <View
              style={[styles.potionSummary, { borderTopColor: colors.border }]}
            >
              <Text
                style={[
                  styles.potionTitle,
                  {
                    color: colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t("witchConfiguration")}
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
                {t("healingPotions")}: {setup.witchHealingPotions}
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
                {t("poisonPotions")}: {setup.witchPoisonPotions}
              </Text>
            </View>
          )}
        </View>

        {validation.valid ? (
          <Text style={[styles.good, { color: colors.success }]}>
            {t("everythingLooksGood")}
          </Text>
        ) : (
          validation.errors.map((err) => (
            <Text
              key={err.code}
              style={[
                styles.error,
                { color: colors.danger, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {t(errorKeyFor(err.code), err.params)}
            </Text>
          ))
        )}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={t("startDistribution")}
          onPress={handleStart}
          disabled={!validation.valid}
        />
        <PrimaryButton
          label={t("editSetup")}
          onPress={() => navigation.goBack()}
          variant="outline"
          style={{ marginTop: 10 }}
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
  scroll: { paddingTop: spacing.sm, paddingBottom: spacing.lg },
  topBar: { alignItems: "flex-start", marginBottom: spacing.lg },
  homeButton: { minWidth: 100 },
  title: {
    ...typography.screen,
    marginBottom: spacing.xs,
    textAlign: "center",
  },
  playerCount: {
    ...typography.body,
    marginBottom: spacing.xl,
    textAlign: "center",
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
    ...elevation.low,
  },
  row: {
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  icon: { fontSize: 20, width: 30 },
  roleName: {
    ...typography.card,
    fontWeight: "700",
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    paddingHorizontal: 8,
  },
  roleCount: { ...typography.card, flexShrink: 0, paddingTop: 1 },
  good: {
    marginTop: spacing.xl,
    ...typography.body,
    fontWeight: "700",
    textAlign: "center",
  },
  error: {
    marginTop: spacing.xl,
    ...typography.body,
    fontWeight: "700",
    textAlign: "center",
  },
  potionSummary: { borderTopWidth: 1, paddingTop: spacing.md, gap: spacing.xs },
  potionTitle: { ...typography.section },
  potionText: { ...typography.helper },
  footer: { paddingVertical: spacing.lg },
});

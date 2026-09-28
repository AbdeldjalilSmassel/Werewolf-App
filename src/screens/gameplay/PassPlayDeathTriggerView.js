import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  elevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { HANDOFF_STAGES } from "../../game/engine/constants";
import PrimaryButton from "../../components/PrimaryButton";

export default function PassPlayDeathTriggerView({
  gameState,
  onSetStage,
  onSubmitDeathTrigger,
}) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { passPlay, players, activeDeathTrigger } = gameState;
  const hunter = players.find((p) => p.id === activeDeathTrigger?.hunterId);
  const stage = passPlay?.handoffStage || HANDOFF_STAGES.HANDOFF;

  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!hunter) return null;

  const livingPlayers = players.filter((p) => p.alive);

  // ---------------------------------------------------------------------------
  // Stage: Handoff
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.HANDOFF) {
    return (
      <View style={[styles.centeredContainer, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={styles.icon}>🏹</Text>
          <Text
            style={[
              styles.title,
              type.title,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {t("hunterShoots")}
          </Text>

          <Text
            style={[
              styles.name,
              type.h2,
              { color: colors.error, textAlign: "center" },
            ]}
          >
            {t("givePhoneTo", { name: hunter.name })}
          </Text>

          <Text
            style={[
              styles.notice,
              type.caption,
              { color: colors.textSecondary, textAlign: "center" },
            ]}
          >
            {t("ensurePrivate")}
          </Text>

          <PrimaryButton
            label={t("imReady")}
            onPress={() => onSetStage(HANDOFF_STAGES.CONFIRM)}
            style={styles.actionBtn}
          />
        </View>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Stage: Privacy Gate
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.CONFIRM) {
    return (
      <View style={[styles.centeredContainer, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={styles.icon}>🤫</Text>
          <Text
            style={[
              styles.title,
              type.title,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {hunter.name}
          </Text>

          <Text
            style={[
              styles.notice,
              type.body,
              { color: colors.textSecondary, textAlign: "center" },
            ]}
          >
            {t("ensurePrivate")}
          </Text>

          <PrimaryButton
            label={t("hunterShoots")}
            onPress={() => onSetStage(HANDOFF_STAGES.ACTIVE)}
            style={styles.actionBtn}
          />
        </View>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Stage: Active Shot Selection
  // ---------------------------------------------------------------------------
  const handleFireShot = () => {
    if (!selectedTargetId) {
      setErrorMsg(t("hunterDyingShotPrompt"));
      return;
    }
    onSubmitDeathTrigger({ targetId: selectedTargetId });
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View
        style={[
          styles.headerCard,
          { backgroundColor: colors.surface, borderColor: colors.error },
        ]}
      >
        <Text style={[styles.hunterTitle, type.h2, { color: colors.error }]}>
          🏹 {hunter.name}
        </Text>
        <Text
          style={[
            styles.hunterPrompt,
            type.body,
            { color: colors.textSecondary },
          ]}
        >
          {t("hunterDyingShotPrompt")}
        </Text>
      </View>

      <View style={styles.targetsList}>
        {livingPlayers.map((player) => {
          const isSelected = selectedTargetId === player.id;
          return (
            <Pressable
              key={player.id}
              onPress={() => {
                setErrorMsg(null);
                setSelectedTargetId(player.id);
              }}
              style={[
                styles.targetRow,
                {
                  backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                  borderColor: isSelected ? colors.error : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.targetName,
                  type.body,
                  {
                    color: isSelected ? colors.error : colors.textPrimary,
                    fontWeight: isSelected ? "700" : "500",
                  },
                ]}
              >
                {player.name}
              </Text>
              {isSelected && <Text style={styles.checkIcon}>🎯</Text>}
            </Pressable>
          );
        })}
      </View>

      {errorMsg && (
        <Text style={[styles.errorText, type.caption, { color: colors.error }]}>
          {errorMsg}
        </Text>
      )}

      <PrimaryButton
        label={t("hunterShoots")}
        onPress={handleFireShot}
        style={styles.actionBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: spacing.md, paddingBottom: spacing.xxl },
  centeredContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: "center",
    ...elevation.high,
  },
  icon: { fontSize: 56, marginBottom: spacing.md },
  title: { fontSize: 22, fontWeight: "800", marginBottom: spacing.sm },
  name: { fontSize: 26, fontWeight: "900", marginBottom: spacing.sm },
  notice: { fontSize: 14, marginBottom: spacing.xl, lineHeight: 20 },
  actionBtn: { width: "100%", minHeight: 52 },
  headerCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...elevation.low,
  },
  hunterTitle: { fontSize: 20, fontWeight: "800", marginBottom: spacing.xs },
  hunterPrompt: { fontSize: 15, lineHeight: 22 },
  targetsList: { marginBottom: spacing.md },
  targetRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    ...elevation.low,
  },
  targetName: { fontSize: 16 },
  checkIcon: { fontSize: 18 },
  errorText: { textAlign: "center", marginBottom: spacing.sm, fontWeight: "600" },
});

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
  getTypography,
  gothicBorders,
} from "../../theme";
import { useI18n } from "../../i18n";
import { HANDOFF_STAGES } from "../../game/engine/constants";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import RoleCard from "../../components/RoleCard";
import GothicIcon from "../../components/GothicIcon";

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
      <ScrollView
        contentContainerStyle={styles.centeredContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <GothicCard variant="crimson" elevated style={styles.card}>
          <RoleCard
            role="hunter"
            size="medium"
            selected
            showName={true}
            showFaction={false}
            style={{ marginBottom: spacing.xs }}
          />
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ HUNTER&apos;S FINAL BULLET ◈
          </Text>

          <Text
            style={[
              styles.title,
              type.title,
              { color: colors.danger, textAlign: "center" },
            ]}
          >
            {t("hunterShoots").toUpperCase()}
          </Text>

          <Text
            style={[
              styles.name,
              type.h2,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {t("givePhoneTo", { name: hunter.name })}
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

          <GameButton
            label={t("imReady")}
            onPress={() => onSetStage(HANDOFF_STAGES.CONFIRM)}
            variant="crimson"
            size="large"
            hasOrnaments
            style={styles.actionBtn}
          />
        </GothicCard>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Stage: Privacy Gate
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.CONFIRM) {
    return (
      <ScrollView
        contentContainerStyle={styles.centeredContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <GothicCard variant="crimson" elevated style={styles.card}>
          <RoleCard
            role="hunter"
            size="medium"
            selected
            showName={true}
            showFaction={false}
            style={{ marginBottom: spacing.xs }}
          />
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ PRIVATE VENGEANCE ◈
          </Text>
          <Text
            style={[
              styles.name,
              type.h2,
              { color: colors.danger, textAlign: "center" },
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

          <GameButton
            label={t("hunterShoots")}
            icon="bow"
            onPress={() => onSetStage(HANDOFF_STAGES.ACTIVE)}
            variant="crimson"
            size="large"
            hasOrnaments
            style={styles.actionBtn}
          />
        </GothicCard>
      </ScrollView>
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
      <GothicCard variant="crimson" elevated style={styles.headerCard}>
        <View
          style={[
            styles.activeHeaderRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <RoleCard
            role="hunter"
            size="compact"
            selected
            showName={false}
          />
          <View style={styles.activeHeaderCopy}>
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
              ◈ DYING RETRIBUTION ◈
            </Text>
            <Text
              style={[
                styles.hunterTitle,
                type.h2,
                {
                  color: colors.danger,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {hunter.name}
            </Text>
            <Text
              style={[
                styles.hunterPrompt,
                type.body,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("hunterDyingShotPrompt")}
            </Text>
          </View>
        </View>
      </GothicCard>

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
                  backgroundColor: isSelected
                    ? colors.selectedCrimsonSurface || colors.surfaceElevated
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.danger
                    : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.targetName,
                  type.body,
                  {
                    color: isSelected ? colors.danger : colors.textPrimary,
                    fontWeight: isSelected ? "800" : "600",
                  },
                ]}
              >
                {player.name}
              </Text>
              {isSelected && (
                <GothicIcon name="bow" size={18} color={colors.danger} />
              )}
            </Pressable>
          );
        })}
      </View>

      {errorMsg && (
        <View style={styles.errorRow}>
          <GothicIcon name="warning" size={16} color={colors.danger} />
          <Text
            style={[
              styles.errorText,
              type.caption,
              {
                color: colors.danger,
                textAlign: "center",
              },
            ]}
          >
            {errorMsg}
          </Text>
        </View>
      )}

      <GameButton
        label={t("hunterShoots")}
        icon="bow"
        onPress={handleFireShot}
        variant="crimson"
        size="large"
        hasOrnaments
        style={styles.actionBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: spacing.md, paddingBottom: spacing.xxl },
  centeredContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    padding: spacing.xl,
    alignItems: "center",
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 2,
  },
  title: { fontSize: 22, fontWeight: "900", letterSpacing: 1.2 },
  name: {
    fontSize: 26,
    fontWeight: "900",
    marginBottom: spacing.xs,
    letterSpacing: 1,
  },
  notice: { fontSize: 14, marginBottom: spacing.xl, lineHeight: 20 },
  actionBtn: { width: "100%" },
  headerCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  activeHeaderRow: {
    alignItems: "center",
    gap: spacing.md,
  },
  activeHeaderCopy: {
    flex: 1,
    minWidth: 0,
  },
  hunterTitle: { fontSize: 20, fontWeight: "900", letterSpacing: 1 },
  hunterPrompt: { fontSize: 15, lineHeight: 22, marginTop: 4 },
  targetsList: { marginBottom: spacing.md, gap: spacing.xs },
  targetRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  targetName: { fontSize: 16 },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: spacing.md,
  },
  errorText: { fontWeight: "700" },
});

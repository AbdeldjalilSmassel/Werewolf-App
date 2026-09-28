import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  elevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import PrimaryButton from "../../components/PrimaryButton";

export default function DeathTriggerView({
  gameState,
  activeTrigger,
  onSubmitDeathTrigger,
}) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const livingPlayers = gameState.players.filter((p) => p.alive);
  const hunterName = activeTrigger?.hunterName || "Hunter";

  const handleShoot = () => {
    if (!selectedTargetId) {
      setErrorMsg("Please select a player to eliminate.");
      return;
    }
    const res = onSubmitDeathTrigger({ targetId: selectedTargetId });
    if (res && !res.success) setErrorMsg(res.error);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.headerCard,
          { backgroundColor: colors.danger + "18", borderColor: colors.danger },
        ]}
      >
        <Text style={styles.icon}>🏹</Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.danger, textAlign: "center" },
          ]}
        >
          Hunter Shot!
        </Text>
        <Text
          style={[
            styles.subtitle,
            type.card,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {hunterName} has fallen!
        </Text>
        <Text
          style={[
            styles.prompt,
            type.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {t("hunterDeathPrompt")}
        </Text>
      </View>

      {errorMsg && (
        <Text style={[styles.error, { color: colors.danger }]}>{errorMsg}</Text>
      )}

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Select Target to Eliminate:
        </Text>
        <View style={styles.playerList}>
          {livingPlayers.map((player) => {
            const isSelected = selectedTargetId === player.id;
            return (
              <Pressable
                key={player.id}
                onPress={() => {
                  setSelectedTargetId(player.id);
                  setErrorMsg(null);
                }}
                style={[
                  styles.playerCard,
                  {
                    backgroundColor: isSelected
                      ? colors.danger + "22"
                      : colors.surface,
                    borderColor: isSelected ? colors.danger : colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <Text style={{ fontSize: 20 }}>👤</Text>
                <Text
                  style={[
                    styles.playerName,
                    type.body,
                    { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  {player.name}
                </Text>
                {isSelected && (
                  <Text style={{ color: colors.danger, fontWeight: "800" }}>
                    🎯 Target
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      <PrimaryButton
        label={t("hunterShoots")}
        variant="danger"
        onPress={handleShoot}
        style={styles.button}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: spacing.md,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
    ...elevation.low,
  },
  icon: { fontSize: 48, marginBottom: spacing.xs },
  title: { fontWeight: "900" },
  subtitle: { fontWeight: "800" },
  prompt: { lineHeight: 22, marginTop: spacing.xs },
  error: { fontWeight: "700", textAlign: "center" },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: "800" },
  playerList: { gap: spacing.xs },
  playerCard: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
  },
  playerName: { flex: 1, fontWeight: "700" },
  button: { width: "100%", marginTop: spacing.md },
});

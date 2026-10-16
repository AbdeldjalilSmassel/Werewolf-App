import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";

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
      <GothicCard variant="crimson" elevated style={styles.headerCard}>
        <View style={styles.bowCrest}>
          <Text style={styles.bowIcon}>🏹</Text>
        </View>
        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.textSecondary },
          ]}
        >
          ◈ LAST RITES OF THE FALLEN HUNTER ◈
        </Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.danger, textAlign: "center" },
          ]}
        >
          HUNTER'S DYING SHOT!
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
        <View style={styles.divider} />
        <Text
          style={[
            styles.prompt,
            type.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {t("hunterDeathPrompt")}
        </Text>
      </GothicCard>

      {errorMsg && (
        <Text style={[styles.error, { color: colors.danger }]}>⚠ {errorMsg}</Text>
      )}

      <View style={styles.section}>
        <Text
          style={[
            styles.sectionTitle,
            type.card,
            { color: colors.danger, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          🎯 SELECT TARGET TO ELIMINATE:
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
                      ? "rgba(158, 42, 43, 0.3)"
                      : colors.surface,
                    borderColor: isSelected ? colors.danger : colors.borderStrong,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                  isSelected && gothicElevation.crimsonGlow,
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
                  <Text style={{ color: colors.danger, fontWeight: "900", letterSpacing: 1 }}>
                    🎯 TARGET ACQUIRED
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      <GameButton
        label={t("hunterShoots")}
        variant="crimson"
        size="large"
        hasOrnaments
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
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
  },
  bowCrest: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#E63946",
    backgroundColor: "rgba(158, 42, 43, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.crimsonGlow,
  },
  bowIcon: { fontSize: 32 },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 2,
  },
  title: { fontWeight: "900", letterSpacing: 1.5 },
  subtitle: { fontWeight: "800", marginTop: 2 },
  divider: {
    width: "45%",
    height: 1,
    backgroundColor: "rgba(230, 57, 70, 0.35)",
    marginVertical: spacing.xs,
  },
  prompt: { lineHeight: 22, marginTop: spacing.xs, paddingHorizontal: spacing.sm },
  error: { fontWeight: "700", textAlign: "center" },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "900", letterSpacing: 1.2 },
  playerList: { gap: spacing.xs },
  playerCard: {
    minHeight: 52,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
  },
  playerName: { flex: 1, fontWeight: "700" },
  button: { width: "100%", marginTop: spacing.md },
});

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
import PrimaryButton from "../../components/PrimaryButton";

export default function MayorElectionView({
  gameState,
  onSubmitVote,
  onResolveElection,
  onProceedToDiscussion,
}) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { players, mayorElection, mayorPlayerId } = gameState;
  const livingPlayers = players.filter((p) => p.alive);
  const candidates = mayorElection?.candidates || livingPlayers.map((p) => p.id);
  const eligibleCandidates = livingPlayers.filter((p) => candidates.includes(p.id));

  const [selectedMayorId, setSelectedMayorId] = useState(mayorPlayerId || null);

  // If already resolved or elected
  if (mayorElection?.resolved || mayorPlayerId) {
    const electedPlayer = players.find((p) => p.id === (mayorElection?.electedMayorId || mayorPlayerId));
    return (
      <View style={[styles.centeredContainer, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.primary },
          ]}
        >
          <Text style={styles.icon}>🎖️</Text>
          <Text
            style={[
              styles.title,
              type.h1,
              { color: colors.primary, textAlign: "center" },
            ]}
          >
            {t("mayorElectedTitle")}
          </Text>

          <Text
            style={[
              styles.name,
              type.title,
              { color: colors.textPrimary, textAlign: "center", marginVertical: spacing.md },
            ]}
          >
            {t("mayorElectedNotice", { name: electedPlayer?.name || "" })}
          </Text>

          <PrimaryButton
            label={t("continue")}
            onPress={onProceedToDiscussion}
            style={styles.actionBtn}
          />
        </View>
      </View>
    );
  }

  const handleElectDirectly = (candidateId) => {
    setSelectedMayorId(candidateId);
  };

  const handleConfirmElection = () => {
    if (!selectedMayorId) return;
    // Set all living players voting for selectedMayorId so resolveMayorElection elects them
    for (const p of livingPlayers) {
      onSubmitVote(p.id, selectedMayorId);
    }
    onResolveElection();
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View
        style={[
          styles.headerCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={styles.icon}>🎖️</Text>
        <Text
          style={[
            styles.title,
            type.h1,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("mayorElectionTitle")}
        </Text>
        <Text
          style={[
            styles.instructions,
            type.body,
            { color: colors.textSecondary, textAlign: "center", marginTop: 4 },
          ]}
        >
          {t("mayorElectionDesc")}
        </Text>
      </View>

      <Text
        style={[
          type.caption,
          {
            color: colors.textSecondary,
            textTransform: "uppercase",
            marginBottom: spacing.sm,
            letterSpacing: 0.5,
          },
        ]}
      >
        {t("chooseMayorPrompt")}
      </Text>

      <View style={styles.candidatesList}>
        {eligibleCandidates.map((player) => {
          const isSelected = selectedMayorId === player.id;
          return (
            <Pressable
              key={player.id}
              onPress={() => handleElectDirectly(player.id)}
              style={[
                styles.candidateRow,
                {
                  backgroundColor: isSelected ? colors.surfaceHover : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.candidateName,
                  type.body,
                  {
                    color: isSelected ? colors.primary : colors.textPrimary,
                    fontWeight: isSelected ? "700" : "500",
                  },
                ]}
              >
                {player.name}
              </Text>
              {isSelected && <Text style={styles.checkIcon}>🎖️</Text>}
            </Pressable>
          );
        })}
      </View>

      <PrimaryButton
        label={t("confirmMayorVote")}
        onPress={handleConfirmElection}
        disabled={!selectedMayorId}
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
  icon: { fontSize: 48, marginBottom: spacing.sm, textAlign: "center" },
  title: { fontSize: 22, fontWeight: "800" },
  name: { fontSize: 22, fontWeight: "800" },
  instructions: { fontSize: 14, lineHeight: 20 },
  actionBtn: { width: "100%", minHeight: 52 },
  headerCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: "center",
    ...elevation.low,
  },
  candidatesList: { gap: spacing.sm, marginBottom: spacing.lg },
  candidateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    minHeight: 52,
  },
  candidateName: { fontSize: 16 },
  checkIcon: { fontSize: 20 },
});

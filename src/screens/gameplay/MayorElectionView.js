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
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import GothicIcon from "../../components/GothicIcon";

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
    const electedPlayer = players.find(
      (p) => p.id === (mayorElection?.electedMayorId || mayorPlayerId),
    );
    return (
      <ScrollView
        contentContainerStyle={styles.centeredContainer}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <GothicCard variant="gold" elevated style={styles.card}>
          <View style={styles.mayorCrest}>
            <GothicIcon name="crown" size={30} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ MILLERS HOLLOW LEADERSHIP ◈
          </Text>
          <Text
            style={[
              styles.title,
              type.screen,
              { color: colors.primary, textAlign: "center" },
            ]}
          >
            {t("mayorElectedTitle").toUpperCase()}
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

          <GameButton
            label={t("continue")}
            icon="speech"
            onPress={onProceedToDiscussion}
            variant="gold"
            size="large"
            hasOrnaments
            style={styles.actionBtn}
          />
        </GothicCard>
      </ScrollView>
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
      <GothicCard variant="dark" elevated style={styles.headerCard}>
        <View style={styles.mayorCrest}>
          <GothicIcon name="crown" size={30} color={colors.primary} />
        </View>
        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.textSecondary },
          ]}
        >
          ◈ MILLERS HOLLOW CIVIC COUNCIL ◈
        </Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("mayorElectionTitle").toUpperCase()}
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
      </GothicCard>

      <Text
        style={[
          type.caption,
          {
            color: colors.primary,
            fontWeight: "800",
            marginBottom: spacing.sm,
            letterSpacing: 1,
            textAlign: isRTL ? "right" : "left",
          },
        ]}
      >
        ◈ {t("chooseMayorPrompt").toUpperCase()}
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
                  backgroundColor: isSelected
                    ? colors.selectedSurface || colors.surfaceElevated
                    : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.candidateName,
                  type.body,
                  {
                    color: isSelected ? colors.primary : colors.textPrimary,
                    fontWeight: isSelected ? "800" : "600",
                  },
                ]}
              >
                {player.name}
              </Text>
              {isSelected && (
                <GothicIcon name="crown" size={18} color={colors.primary} />
              )}
            </Pressable>
          );
        })}
      </View>

      <GameButton
        label={t("confirmMayorVote")}
        icon="crown"
        onPress={handleConfirmElection}
        disabled={!selectedMayorId}
        variant="gold"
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
  mayorCrest: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "#221D15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.goldGlow,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 2,
  },
  title: { fontWeight: "900", letterSpacing: 1.2 },
  name: { fontSize: 22, fontWeight: "800" },
  instructions: { fontSize: 14, lineHeight: 20 },
  actionBtn: { width: "100%" },
  headerCard: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: "center",
  },
  candidatesList: { gap: spacing.sm, marginBottom: spacing.lg },
  candidateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
    minHeight: 52,
  },
  candidateName: { fontSize: 16 },
});

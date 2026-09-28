import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
} from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  elevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import {
  getPlayerVoteWeight,
  tallyVotes,
} from "../../game/engine/VotingSystem";
import PrimaryButton from "../../components/PrimaryButton";

export default function VotingView({ gameState, onSubmitVote, onResolveVoting }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const livingPlayers = gameState.players.filter((p) => p.alive);
  const votes = gameState.votes || {};

  const [activeVoter, setActiveVoter] = useState(null);

  const currentTallyResult = tallyVotes(gameState, votes);
  const tally = currentTallyResult.tally;

  const handleSelectTarget = (targetId) => {
    if (!activeVoter) return;
    onSubmitVote({ voterId: activeVoter.id, targetId });
    setActiveVoter(null);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View
        style={[
          styles.headerCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={styles.icon}>⚖️</Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("votingTitle")}
        </Text>
        <Text
          style={[
            styles.hint,
            type.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {t("votingHint")}
        </Text>
      </View>

      {/* Voters List */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Living Voters ({Object.keys(votes).length}/{livingPlayers.length} voted)
        </Text>
        <View style={styles.voterList}>
          {livingPlayers.map((player) => {
            const currentTargetId = votes[player.id];
            const targetPlayer = gameState.players.find(
              (p) => p.id === currentTargetId,
            );
            const weight = getPlayerVoteWeight(player.id, gameState);

            return (
              <Pressable
                key={player.id}
                onPress={() => setActiveVoter(player)}
                style={({ pressed }) => [
                  styles.voterRow,
                  {
                    backgroundColor: currentTargetId
                      ? colors.surface
                      : colors.surfaceVariant,
                    borderColor: currentTargetId
                      ? colors.primary
                      : colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={{ fontSize: 20 }}>👤</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.voterName,
                      { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {player.name}{" "}
                    {weight > 1 && (
                      <Text style={{ color: colors.accent, fontSize: 13 }}>
                        (Mayor • 2 votes)
                      </Text>
                    )}
                  </Text>
                </View>
                <View
                  style={[
                    styles.targetBadge,
                    {
                      backgroundColor: currentTargetId
                        ? colors.primary + "22"
                        : colors.background,
                      borderColor: currentTargetId
                        ? colors.primary
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: currentTargetId
                        ? colors.primary
                        : colors.textSecondary,
                      fontWeight: "700",
                    }}
                  >
                    {currentTargetId === "abstain"
                      ? t("abstain")
                      : targetPlayer
                      ? `→ ${targetPlayer.name}`
                      : t("castVote")}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Live Tally Preview */}
      <View
        style={[
          styles.tallyCard,
          { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.tallyTitle, { color: colors.textPrimary }]}>
          📊 {t("voteTallyTitle")}
        </Text>
        {Object.keys(tally).length === 0 ? (
          <Text style={[type.caption, { color: colors.textSecondary }]}>
            No votes cast yet.
          </Text>
        ) : (
          <View style={styles.tallyList}>
            {Object.entries(tally)
              .sort((a, b) => b[1] - a[1])
              .map(([targetId, count]) => {
                const targetPlayer = gameState.players.find(
                  (p) => p.id === targetId,
                );
                const isLeader =
                  currentTallyResult.tiedPlayerIds.includes(targetId);
                return (
                  <View
                    key={targetId}
                    style={[
                      styles.tallyRow,
                      {
                        backgroundColor: isLeader
                          ? colors.danger + "18"
                          : colors.surface,
                        borderColor: isLeader ? colors.danger : colors.border,
                        flexDirection: isRTL ? "row-reverse" : "row",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tallyPlayerName,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {targetPlayer?.name || targetId}
                    </Text>
                    <Text
                      style={[
                        styles.tallyVotesCount,
                        { color: isLeader ? colors.danger : colors.textPrimary },
                      ]}
                    >
                      {t("votesCount", { count })}
                    </Text>
                  </View>
                );
              })}
          </View>
        )}
      </View>

      <PrimaryButton
        label={t("resolveVote")}
        onPress={onResolveVoting}
        style={styles.resolveButton}
      />

      {/* TARGET SELECTION MODAL */}
      <Modal
        visible={!!activeVoter}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveVoter(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text
              style={[
                styles.modalTitle,
                type.card,
                { color: colors.textPrimary, textAlign: "center" },
              ]}
            >
              Vote for {activeVoter?.name}
            </Text>

            <ScrollView
              style={{ maxHeight: 300 }}
              contentContainerStyle={{ gap: spacing.xs }}
            >
              {livingPlayers
                .filter((p) => p.id !== activeVoter?.id)
                .map((player) => (
                  <Pressable
                    key={player.id}
                    onPress={() => handleSelectTarget(player.id)}
                    style={[
                      styles.targetOption,
                      {
                        backgroundColor: colors.surfaceVariant,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 18 }}>🎯</Text>
                    <Text
                      style={[
                        styles.targetOptionText,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {player.name}
                    </Text>
                  </Pressable>
                ))}

              <Pressable
                onPress={() => handleSelectTarget("abstain")}
                style={[
                  styles.targetOption,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 18 }}>⚪</Text>
                <Text
                  style={[
                    styles.targetOptionText,
                    { color: colors.textSecondary },
                  ]}
                >
                  {t("abstain")}
                </Text>
              </Pressable>
            </ScrollView>

            <PrimaryButton
              label={t("cancel")}
              variant="outline"
              onPress={() => setActiveVoter(null)}
            />
          </View>
        </View>
      </Modal>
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
    padding: spacing.lg,
    alignItems: "center",
    gap: spacing.xs,
    ...elevation.low,
  },
  icon: { fontSize: 44, marginBottom: spacing.xs },
  title: { fontWeight: "900" },
  hint: { marginTop: spacing.xs, lineHeight: 22 },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: "800" },
  voterList: { gap: spacing.xs },
  voterRow: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 48,
  },
  voterName: { fontWeight: "700", fontSize: 15 },
  targetBadge: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  tallyCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  tallyTitle: { fontSize: 16, fontWeight: "900" },
  tallyList: { gap: spacing.xs },
  tallyRow: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    justifyContent: "space-between",
  },
  tallyPlayerName: { fontWeight: "700" },
  tallyVotesCount: { fontWeight: "900" },
  resolveButton: { width: "100%", marginTop: spacing.md },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
    ...elevation.high,
  },
  modalTitle: { fontSize: 18, fontWeight: "900" },
  targetOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  targetOptionText: { fontSize: 16, fontWeight: "700" },
});

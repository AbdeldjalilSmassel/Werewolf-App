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
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import {
  getPlayerVoteWeight,
  tallyVotes,
} from "../../game/engine/VotingSystem";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import GothicIcon from "../../components/GothicIcon";
import { getPublicStatusesForPlayer, PLAYER_STATUS } from "../../game/engine/PlayerStatusSystem";

export default function VotingView({ gameState, onSubmitVote, onResolveVoting, onRevealMayor = null }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const livingPlayers = gameState.players.filter((p) => p.alive);
  const votes = gameState.votes || {};
  const canRevealOption2Mayor = Boolean(
    onRevealMayor &&
      (gameState?.mayorOption || "elected") === "role" &&
      !gameState?.revealedMayorId &&
      livingPlayers.some((p) => p.roleId === "mayor"),
  );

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
      <GothicCard variant="dark" elevated style={styles.headerCard}>
        <View style={styles.scalesCrest}>
          <GothicIcon name="scales" size={30} color={colors.primary} />
        </View>

        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.textSecondary },
          ]}
        >
          ◈ MILLERS HOLLOW TRIBUNAL ◈
        </Text>

        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("votingTitle").toUpperCase()}
        </Text>

        <View style={styles.divider} />

        <Text
          style={[
            styles.hint,
            type.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {t("votingHint")}
        </Text>
      </GothicCard>

      {canRevealOption2Mayor && (
        <GameButton
          label={t("revealMayorAction") || "Reveal Mayor (3 Votes)"}
          icon="crown"
          onPress={() => onRevealMayor()}
          variant="gold"
          size="regular"
        />
      )}

      {/* Voters List */}
      <View style={styles.section}>
        <Text
          style={[
            styles.sectionTitle,
            type.card,
            {
              color: colors.primary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          ◈ LIVING VOTERS ({Object.keys(votes).length}/{livingPlayers.length} CAST) ◈
        </Text>
        <View style={styles.voterList}>
          {livingPlayers.map((player) => {
            const currentTargetId = votes[player.id];
            const targetPlayer = gameState.players.find(
              (p) => p.id === currentTargetId,
            );
            const weight = getPlayerVoteWeight(player.id, gameState);
            const publicStatuses = getPublicStatusesForPlayer(player, gameState);
            const isSilenced = publicStatuses.includes(PLAYER_STATUS.SILENCED);
            const isMarked = publicStatuses.includes(PLAYER_STATUS.MARKED);

            return (
              <Pressable
                key={player.id}
                onPress={() => setActiveVoter(player)}
                style={({ pressed }) => [
                  styles.voterRow,
                  {
                    backgroundColor: currentTargetId
                      ? colors.selectedSurface || colors.surfaceElevated
                      : colors.surface,
                    borderColor: currentTargetId
                      ? colors.primary
                      : colors.borderStrong,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <GothicIcon
                  name={weight > 1 ? "crown" : "user"}
                  size={16}
                  color={currentTargetId ? colors.primary : colors.textSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.voterName,
                      { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {player.name}{" "}
                    {weight > 1 && (
                      <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "800" }}>
                        ({t("mayorBadge") || "Mayor"} • {t("mayorVoteWeightLabel", { count: weight }) || `${weight} votes`})
                      </Text>
                    )}
                    {isSilenced && (
                      <Text style={{ color: colors.danger, fontSize: 12, fontWeight: "800" }}>
                        {" "}• {t("silence") || "Silenced"}
                      </Text>
                    )}
                    {isMarked && (
                      <Text style={{ color: "#F59E0B", fontSize: 12, fontWeight: "800" }}>
                        {" "}• {t("statusMarked") || "Marked (+2)"}
                      </Text>
                    )}
                  </Text>
                </View>
                <View
                  style={[
                    styles.targetBadge,
                    {
                      backgroundColor: currentTargetId
                        ? colors.selectedSurface || colors.surfaceElevated
                        : "transparent",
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
                      fontWeight: "800",
                      letterSpacing: 0.5,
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
      <GothicCard
        variant="crimson"
        elevated
        style={styles.tallyCard}
      >
        <View style={[styles.tallyHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <GothicIcon name="swords" size={16} color={colors.danger} />
          <Text
            style={[
              styles.tallyTitle,
              type.card,
              {
                color: colors.danger,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {t("voteTallyTitle").toUpperCase()}
          </Text>
        </View>
        {Object.keys(tally).length === 0 ? (
          <Text style={[type.caption, { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" }]}>
            No votes cast yet. The gallows await a verdict.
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
                          ? colors.selectedCrimsonSurface || colors.surfaceElevated
                          : colors.surface,
                        borderColor: isLeader ? colors.danger : colors.border,
                        flexDirection: isRTL ? "row-reverse" : "row",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tallyPlayerName,
                        {
                          color: isLeader ? "#FDE68A" : colors.textPrimary,
                          fontWeight: isLeader ? "900" : "700",
                        },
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
      </GothicCard>

      <GameButton
        label={t("resolveVote")}
        icon="scales"
        onPress={onResolveVoting}
        variant="crimson"
        size="large"
        hasOrnaments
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
          <GothicCard variant="gold" elevated style={styles.modalCard}>
            <Text
              style={[
                styles.modalTitle,
                type.card,
                { color: colors.primary, textAlign: "center" },
              ]}
            >
              ◈ CAST VOTE FOR {activeVoter?.name?.toUpperCase()} ◈
            </Text>

            <ScrollView
              style={{ maxHeight: 320 }}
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
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <GothicIcon name="bow" size={16} color={colors.danger} />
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
                    borderStyle: "dashed",
                  },
                ]}
              >
                <GothicIcon name="scales" size={16} color={colors.textSecondary} />
                <Text
                  style={[
                    styles.targetOptionText,
                    { color: colors.textSecondary, fontStyle: "italic" },
                  ]}
                >
                  {t("abstain")}
                </Text>
              </Pressable>
            </ScrollView>

            <GameButton
              label={t("cancel")}
              variant="iron"
              size="regular"
              onPress={() => setActiveVoter(null)}
              style={{ marginTop: spacing.xs }}
            />
          </GothicCard>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  headerCard: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
  },
  scalesCrest: {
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
  },
  title: {
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  divider: {
    width: "45%",
    height: 1,
    backgroundColor: "rgba(212, 175, 55, 0.35)",
    marginVertical: spacing.xs,
  },
  hint: {
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
  section: { gap: spacing.sm },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  voterList: { gap: spacing.xs },
  voterRow: {
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 52,
  },
  voterName: { fontWeight: "700", fontSize: 16 },
  targetBadge: {
    borderWidth: 1,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  tallyCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  tallyHeaderRow: {
    alignItems: "center",
    gap: spacing.xs,
  },
  tallyTitle: { fontSize: 16, fontWeight: "900", letterSpacing: 1.2 },
  tallyList: { gap: spacing.xs },
  tallyRow: {
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    justifyContent: "space-between",
  },
  tallyPlayerName: { fontSize: 15 },
  tallyVotesCount: { fontWeight: "900", fontSize: 15 },
  resolveButton: { width: "100%", marginTop: spacing.xs },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalTitle: { fontSize: 17, fontWeight: "900", letterSpacing: 1 },
  targetOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
  },
  targetOptionText: { fontSize: 16, fontWeight: "700" },
});

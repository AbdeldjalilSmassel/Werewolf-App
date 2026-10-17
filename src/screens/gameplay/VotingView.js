import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Image,
} from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import {
  getPlayerVoteWeight,
  tallyVotes,
} from "../../game/engine/VotingSystem";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";

export default function VotingView({ gameState, onSubmitVote, onResolveVoting }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const players = gameState?.players || [];
  const livingPlayers = players.filter((p) => p.alive);
  const votes = gameState?.votes || {};

  const [activeVoter, setActiveVoter] = useState(null);

  const currentTallyResult = tallyVotes(gameState, votes);
  const tally = currentTallyResult.tally;
  const castCount = Object.keys(votes).length;

  const handleSelectTarget = (targetId) => {
    if (!activeVoter) return;
    onSubmitVote({ voterId: activeVoter.id, targetId });
    setActiveVoter(null);
  };

  return (
    <View style={styles.mainContainer}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Atmospheric Header Vignette */}
        <View style={[styles.heroCard, { borderColor: colors.border }]}>
          <Image
            source={require("../../../design-assets/backgrounds/home-cliff-werewolf.jpg")}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
          />
          <View style={styles.heroOverlay} />

          {/* Overlaid Badges inside Banner */}
          <View
            style={[
              styles.heroBottomRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View
              style={[
                styles.phasePill,
                {
                  backgroundColor: "rgba(14, 20, 29, 0.9)",
                  borderColor: colors.primary,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <Text style={styles.voteGlyph}>🗳️</Text>
              <Text
                style={[
                  styles.phasePillText,
                  type.caption,
                  { color: colors.primary },
                ]}
              >
                {t("votingTitle").toUpperCase()}
              </Text>
            </View>

            <View
              style={[
                styles.censusPill,
                {
                  backgroundColor: "rgba(14, 20, 29, 0.9)",
                  borderColor: colors.border,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <View
                style={[
                  styles.greenDot,
                  {
                    backgroundColor:
                      castCount === livingPlayers.length
                        ? colors.success
                        : colors.primary,
                  },
                ]}
              />
              <Text
                style={[
                  styles.censusPillText,
                  type.caption,
                  { color: colors.textSecondary },
                ]}
              >
                {`${castCount}/${livingPlayers.length} CAST`}
              </Text>
            </View>
          </View>
        </View>

        {/* Phase Header Title */}
        <View style={styles.titleSection}>
          <Text
            style={[
              styles.kicker,
              type.screen,
              { color: colors.primary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            VOTE FOR AN ELIMINATION
          </Text>
          <Text
            style={[
              styles.subtitle,
              type.body,
              { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("votingHint") || "Tap each living soul to register their condemnation vote."}
          </Text>
        </View>

        {/* Living Voters Grid (2-Column) */}
        <View style={styles.votersSection}>
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View
              style={[
                styles.sectionHeaderLeft,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text style={styles.sectionIcon}>⚖️</Text>
              <Text
                style={[
                  styles.sectionTitle,
                  type.card,
                  { color: colors.textPrimary },
                ]}
              >
                Living Ballots
              </Text>
            </View>
            <View
              style={[
                styles.statusTag,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusTagText,
                  type.caption,
                  { color: colors.textSecondary },
                ]}
              >
                {castCount === livingPlayers.length ? "All Ballots Sealed" : "Awaiting Ballots"}
              </Text>
            </View>
          </View>

          <View style={styles.votersGrid}>
            {livingPlayers.map((player, idx) => {
              const currentTargetId = votes[player.id];
              const targetPlayer = players.find((p) => p.id === currentTargetId);
              const weight = getPlayerVoteWeight(player.id, gameState);
              const isMayor = player.id === (gameState.mayorPlayerId || gameState.mayorId);
              const isSilenced = player.id === gameState.silencedPlayerId;
              const initial = (player.name || "P")[0].toUpperCase();
              const hasVoted = Boolean(currentTargetId);

              return (
                <Pressable
                  key={player.id}
                  onPress={() => setActiveVoter(player)}
                  style={({ pressed }) => [
                    styles.voterCard,
                    {
                      backgroundColor: hasVoted
                        ? "rgba(212, 175, 55, 0.12)"
                        : colors.surfaceElevated,
                      borderColor: hasVoted ? colors.primary : colors.border,
                    },
                    hasVoted && gothicElevation.goldGlow,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <View
                    style={[
                      styles.cardTopRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <View
                      style={[
                        styles.avatarAndName,
                        { flexDirection: isRTL ? "row-reverse" : "row" },
                      ]}
                    >
                      <View
                        style={[
                          styles.avatarCircle,
                          {
                            backgroundColor: isMayor
                              ? colors.primary
                              : isSilenced
                              ? "rgba(158, 42, 43, 0.4)"
                              : colors.surface,
                            borderColor: isMayor ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.avatarInitial,
                            { color: isMayor ? colors.surface : colors.textPrimary },
                          ]}
                        >
                          {isMayor ? "🎖️" : isSilenced ? "🤐" : initial}
                        </Text>
                      </View>

                      <View style={[styles.playerCol, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
                        <Text
                          style={[
                            styles.playerCardName,
                            type.card,
                            {
                              color: isMayor
                                ? colors.primary
                                : isSilenced
                                ? colors.danger
                                : colors.textPrimary,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {player.name}
                        </Text>
                        <Text
                          style={[
                            styles.seatText,
                            type.caption,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {isMayor ? "Mayor (2x)" : `Seat #${idx + 1}`}
                        </Text>
                      </View>
                    </View>

                    <Text style={{ fontSize: 13 }}>
                      {hasVoted ? "✓" : "⏳"}
                    </Text>
                  </View>

                  {/* Target Pill on bottom of voter card */}
                  <View
                    style={[
                      styles.voteTargetPill,
                      {
                        backgroundColor: hasVoted
                          ? "rgba(212, 175, 55, 0.2)"
                          : "rgba(10, 14, 20, 0.5)",
                        borderColor: hasVoted ? colors.primary : "transparent",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.voteTargetText,
                        type.caption,
                        {
                          color: hasVoted ? colors.primary : colors.textSecondary,
                          fontWeight: hasVoted ? "800" : "600",
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {currentTargetId === "abstain"
                        ? "Abstained"
                        : targetPlayer
                        ? `→ ${targetPlayer.name}`
                        : "Tap to Vote"}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Live Vote Tally Preview Card */}
        <View
          style={[
            styles.tallyCard,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.tallyHeaderRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Text style={styles.tallyIcon}>⚔️</Text>
            <Text
              style={[
                styles.tallyTitle,
                type.card,
                { color: colors.danger },
              ]}
            >
              {t("voteTallyTitle").toUpperCase()}
            </Text>
          </View>

          {Object.keys(tally).length === 0 ? (
            <Text
              style={[
                styles.emptyTallyText,
                type.caption,
                { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              No votes cast yet. The gallows await a verdict.
            </Text>
          ) : (
            <View style={styles.tallyList}>
              {Object.entries(tally)
                .sort((a, b) => b[1] - a[1])
                .map(([targetId, count]) => {
                  const targetPlayer = players.find((p) => p.id === targetId);
                  const isLeader = currentTallyResult.tiedPlayerIds.includes(targetId);

                  return (
                    <View
                      key={targetId}
                      style={[
                        styles.tallyRow,
                        {
                          backgroundColor: isLeader
                            ? "rgba(158, 42, 43, 0.25)"
                            : colors.surface,
                          borderColor: isLeader ? colors.danger : colors.border,
                          flexDirection: isRTL ? "row-reverse" : "row",
                        },
                        isLeader && gothicElevation.crimsonGlow,
                      ]}
                    >
                      <Text
                        style={[
                          styles.tallyPlayerName,
                          type.card,
                          {
                            color: isLeader ? "#FF858D" : colors.textPrimary,
                            fontWeight: isLeader ? "900" : "700",
                          },
                        ]}
                      >
                        {targetPlayer?.name || targetId}
                      </Text>
                      <View
                        style={[
                          styles.tallyCountBadge,
                          {
                            backgroundColor: isLeader
                              ? colors.danger
                              : colors.surfaceElevated,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.tallyCountText,
                            type.caption,
                            { color: isLeader ? colors.surface : colors.primary },
                          ]}
                        >
                          {t("votesCount", { count })}
                        </Text>
                      </View>
                    </View>
                  );
                })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Docked Bottom Resolve Button */}
      <View
        style={[
          styles.bottomDock,
          {
            backgroundColor: "rgba(9, 12, 16, 0.95)",
            borderTopColor: colors.border,
          },
        ]}
      >
        <GameButton
          label={`⚖️  ${t("resolveVote").toUpperCase()} →`}
          onPress={onResolveVoting}
          variant="crimson"
          size="large"
          hasOrnaments
          style={styles.resolveButton}
        />
      </View>

      {/* Target Selection Modal for activeVoter */}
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
            <Text
              style={[
                styles.modalSubtitle,
                type.caption,
                { color: colors.textSecondary, textAlign: "center" },
              ]}
            >
              Choose a candidate to condemn:
            </Text>

            <ScrollView style={styles.modalCandidatesList}>
              {livingPlayers.map((player) => {
                const isSelected = votes[activeVoter?.id] === player.id;
                return (
                  <Pressable
                    key={player.id}
                    onPress={() => handleSelectTarget(player.id)}
                    style={[
                      styles.modalCandidateRow,
                      {
                        backgroundColor: isSelected
                          ? "rgba(158, 42, 43, 0.25)"
                          : colors.surface,
                        borderColor: isSelected ? colors.danger : colors.border,
                        flexDirection: isRTL ? "row-reverse" : "row",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalCandidateName,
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
                      <Text style={{ color: colors.danger, fontWeight: "900" }}>
                        ✓ MARKED
                      </Text>
                    )}
                  </Pressable>
                );
              })}

              {/* Abstain Option */}
              <Pressable
                onPress={() => handleSelectTarget("abstain")}
                style={[
                  styles.modalCandidateRow,
                  {
                    backgroundColor:
                      votes[activeVoter?.id] === "abstain"
                        ? "rgba(212, 175, 55, 0.2)"
                        : colors.surface,
                    borderColor:
                      votes[activeVoter?.id] === "abstain"
                        ? colors.primary
                        : colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modalCandidateName,
                    type.body,
                    { color: colors.textSecondary, fontStyle: "italic" },
                  ]}
                >
                  {t("abstain")} (No Vote)
                </Text>
              </Pressable>
            </ScrollView>

            <GameButton
              label={t("cancel").toUpperCase()}
              onPress={() => setActiveVoter(null)}
              variant="iron"
              size="regular"
              style={{ marginTop: spacing.sm }}
            />
          </GothicCard>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    width: "100%",
  },
  scrollView: {
    flex: 1,
    width: "100%",
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.lg,
    maxWidth: 390,
    width: "100%",
    alignSelf: "center",
  },
  heroCard: {
    width: "100%",
    height: 155,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
    justifyContent: "flex-end",
    padding: spacing.md,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 14, 20, 0.45)",
  },
  heroBottomRow: {
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 2,
  },
  phasePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  voteGlyph: {
    fontSize: 12,
  },
  phasePillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  censusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  censusPillText: {
    fontSize: 10,
    fontWeight: "700",
  },
  titleSection: {
    gap: 2,
  },
  kicker: {
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 12,
  },
  votersSection: {
    gap: spacing.sm,
  },
  sectionHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionHeaderLeft: {
    alignItems: "center",
    gap: 6,
  },
  sectionIcon: {
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
  },
  statusTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  statusTagText: {
    fontSize: 10,
    fontWeight: "700",
  },
  votersGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.xs,
  },
  voterCard: {
    width: "48.5%",
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.sm,
    justifyContent: "space-between",
    minHeight: 76,
  },
  cardTopRow: {
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  avatarAndName: {
    alignItems: "center",
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  avatarCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontSize: 11,
    fontWeight: "900",
  },
  playerCol: {
    flex: 1,
    minWidth: 0,
  },
  playerCardName: {
    fontSize: 12,
    fontWeight: "800",
  },
  seatText: {
    fontSize: 9,
    marginTop: 1,
  },
  voteTargetPill: {
    width: "100%",
    borderRadius: radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    borderWidth: 1,
  },
  voteTargetText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  tallyCard: {
    width: "100%",
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  tallyHeaderRow: {
    alignItems: "center",
    gap: 6,
  },
  tallyIcon: {
    fontSize: 16,
  },
  tallyTitle: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },
  emptyTallyText: {
    fontSize: 11.5,
    fontStyle: "italic",
  },
  tallyList: {
    gap: spacing.xs,
  },
  tallyRow: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "space-between",
  },
  tallyPlayerName: {
    fontSize: 13,
  },
  tallyCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  tallyCountText: {
    fontSize: 10,
    fontWeight: "800",
  },
  bottomDock: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    width: "100%",
    maxWidth: 390,
    alignSelf: "center",
  },
  resolveButton: {
    width: "100%",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.md,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    padding: spacing.lg,
    maxHeight: "80%",
  },
  modalTitle: {
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 11,
    marginBottom: spacing.md,
  },
  modalCandidatesList: {
    maxHeight: 280,
  },
  modalCandidateRow: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    marginBottom: spacing.xs,
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalCandidateName: {
    fontSize: 13,
  },
});

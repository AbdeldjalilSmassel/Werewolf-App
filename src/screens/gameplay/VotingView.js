import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import {
  getPlayerVoteWeight,
  tallyVotes,
} from "../../game/engine/VotingSystem";
import {
  getPublicStatusesForPlayer,
  PLAYER_STATUS,
} from "../../game/engine/PlayerStatusSystem";
import { ORNAMENTS, StorybookIcon } from "../../assets";
import {
  Banner,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
} from "../../components/storybook";

const { CornerFlourish } = ORNAMENTS;

export default function VotingView({
  gameState,
  onSubmitVote,
  onResolveVoting,
  onRevealMayor = null,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t } = useI18n();

  const livingPlayers = gameState.players.filter((p) => p.alive);
  const revealedFoolIds = new Set(gameState.roleState?.fool?.revealedIds || []);
  const isRevealedFool = (p) =>
    Boolean(p?.revealedFool || revealedFoolIds.has(p?.id));
  const eligibleVoters = livingPlayers.filter((p) => !isRevealedFool(p));
  const revoteCandidates =
    Array.isArray(gameState.voteRevoteCandidates) &&
    gameState.voteRevoteCandidates.length > 0
      ? new Set(gameState.voteRevoteCandidates)
      : null;
  const selectableTargets = revoteCandidates
    ? livingPlayers.filter((p) => revoteCandidates.has(p.id))
    : livingPlayers;
  const dayNumber = gameState.dayNumber || gameState.nightNumber || 1;
  const canAbstain = dayNumber === 1;
  const votes = gameState.votes || {};
  const canRevealOption2Mayor = Boolean(
    onRevealMayor &&
      (gameState?.mayorOption || "elected") === "role" &&
      !gameState?.revealedMayorId &&
      livingPlayers.some((p) => p.roleId === "mayor"),
  );

  const [activeVoter, setActiveVoter] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const currentTallyResult = tallyVotes(gameState, votes);
  const tally = currentTallyResult.tally;

  const handleSelectTarget = (targetId) => {
    if (!activeVoter) return;
    setErrorMsg(null);
    const res = onSubmitVote({ voterId: activeVoter.id, targetId });
    if (res && res.success === false) {
      setErrorMsg(res.error);
    }
    setActiveVoter(null);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xxl,
        gap: spacing.md,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Tribunal Header Plate */}
      <View
        style={[
          styles.headerCard,          {
            backgroundColor: colors.surface,
            borderColor: colors.goldLeaf,
            borderWidth: borders.medium,
            borderRadius: radii.lg,
            padding: spacing.lg,
            gap: spacing.xs + 2,
          },
        ]}
      >
        <View pointerEvents="none" style={styles.cornerTL}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
        </View>
        <View pointerEvents="none" style={styles.cornerTR}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
        </View>

        <View
          style={[
            styles.scalesCrest,
            {
              backgroundColor: colors.goldSurface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
            },
          ]}
        >
          <StorybookIcon
            name="scales"
            size={26}
            color={colors.goldOnSurface}
          />
        </View>

        <ChapterTitle
          kicker={t("tribunalKicker")}
          title={t("votingTitle")}
          size="chapter"
          align="center"
        />

        <OrnamentDivider variant="vines" />

        <Text
          style={[
            type.body,
            styles.centered,
            { color: colors.inkSecondary, paddingHorizontal: spacing.xs },
          ]}
        >
          {t("votingHint")}
        </Text>
      </View>

      {canRevealOption2Mayor && (
        <SealButton
          label={t("revealMayorAction") || "Reveal Mayor (3 Votes)"}
          icon="crown"
          onPress={() => onRevealMayor()}
          variant="secondary"
          size="regular"
          style={styles.fullWidth}
        />
      )}

      {Boolean(errorMsg) && (
        <Banner variant="error" message={errorMsg} tornEdge={false} />
      )}

      {Boolean(revoteCandidates) && (
        <Banner
          variant="warning"
          message={t("tieRevoteNotice")}
          tornEdge={false}
        />
      )}

      {!canAbstain && (
        <Banner
          variant="info"
          message={t("noAbstainDay2Note")}
          tornEdge={false}
        />
      )}

      {/* Living Voters List */}
      <View style={{ gap: spacing.sm }}>
        <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
          {t("livingVotersProgress", {
            cast: eligibleVoters.filter((p) => votes[p.id]).length,
            total: eligibleVoters.length,
          })}
        </Text>

        <View style={{ gap: spacing.sm }}>
          {livingPlayers.map((player) => {
            const voterIsFool = isRevealedFool(player);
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
                disabled={voterIsFool}
                onPress={() => {
                  setErrorMsg(null);
                  setActiveVoter(player);
                }}
                accessibilityRole="button"
                accessibilityState={{ disabled: voterIsFool }}
                style={({ pressed }) => [
                  styles.voterRow,
                  {
                    flexDirection: rowDirection,
                    minHeight: spacing.touchMin + 8,
                    opacity: voterIsFool ? 0.55 : 1,
                    backgroundColor: currentTargetId
                      ? colors.goldSurface
                      : pressed
                      ? colors.surfacePressed
                      : colors.surface,
                    borderColor: currentTargetId
                      ? colors.goldLeaf
                      : colors.borderStrong,
                    borderWidth: currentTargetId
                      ? borders.medium
                      : borders.hairline,
                    borderRadius: radii.md,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm + 2,
                    gap: spacing.sm,
                  },
                ]}
              >
                <StorybookIcon
                  name={weight > 1 ? "crown" : "users"}
                  size={16}
                  color={
                    currentTargetId ? colors.goldOnSurface : colors.inkMuted
                  }
                />

                <View style={styles.voterCopy}>
                  <Text
                    style={[
                      currentTargetId ? type.cardTitle : type.bodyStrong,
                      {
                        color: currentTargetId
                          ? colors.goldOnSurface
                          : colors.inkPrimary,
                        textAlign,
                      },
                    ]}
                  >
                    {player.name}
                  </Text>

                  {(weight > 1 || voterIsFool || isSilenced || isMarked) && (
                    <View
                      style={[
                        styles.statusRow,
                        { flexDirection: rowDirection, gap: spacing.xxs },
                      ]}
                    >
                      {voterIsFool && (
                        <StatusChip
                          label={t("foolNoVoteChip")}
                          tone="muted"
                          icon="lock"
                        />
                      )}
                      {weight > 1 && (
                        <StatusChip
                          label={`${t("mayorBadge") || "Mayor"} · ${t("mayorVoteWeightLabel", { count: weight }) || `${weight} votes`}`}
                          tone="village"
                          icon="crown"
                        />
                      )}
                      {isSilenced && (
                        <StatusChip
                          label={t("silence") || "Silenced"}
                          tone="muted"
                          icon="lock"
                        />
                      )}
                      {isMarked && (
                        <StatusChip
                          label={t("statusMarked") || "Marked (+2)"}
                          tone="warning"
                          icon="feather"
                        />
                      )}
                    </View>
                  )}
                </View>

                <View
                  style={[
                    styles.targetBadge,
                    {
                      flexDirection: rowDirection,
                      backgroundColor: currentTargetId
                        ? colors.surface
                        : colors.surfaceElevated,
                      borderColor: currentTargetId
                        ? colors.goldLeaf
                        : colors.border,
                      borderWidth: borders.hairline,
                      borderRadius: radii.sm,
                      paddingHorizontal: spacing.sm + 2,
                      paddingVertical: spacing.xxs + 2,
                      gap: spacing.xxs,
                    },
                  ]}
                >
                  {targetPlayer && (
                    <StorybookIcon
                      name="arrowForward"
                      size={12}
                      color={colors.goldInk}
                      isRTL={isRTL}
                    />
                  )}
                  <Text
                    style={[
                      type.caption,
                      {
                        color: currentTargetId
                          ? colors.goldInk
                          : colors.inkSecondary,
                      },
                    ]}
                  >
                    {voterIsFool
                      ? t("foolNoVoteChip")
                      : currentTargetId === "abstain"
                      ? t("abstain")
                      : targetPlayer
                      ? targetPlayer.name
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
          styles.tallyCard,          {
            backgroundColor: colors.surface,
            borderColor: colors.semantic.error.border,
            borderWidth: borders.hairline,
            borderRadius: radii.lg,
            padding: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        <View
          style={[
            styles.tallyHeaderRow,
            { flexDirection: rowDirection, gap: spacing.xs + 2 },
          ]}
        >
          <StorybookIcon
            name="swords"
            size={16}
            color={colors.semantic.error.icon}
          />
          <Text
            style={[
              type.section,
              { color: colors.semantic.error.text, textAlign },
            ]}
          >
            {t("voteTallyTitle")}
          </Text>
        </View>

        {Object.keys(tally).length === 0 ? (
          <Text style={[type.helper, { color: colors.inkSecondary, textAlign }]}>
            {t("noVotesCastYet")}
          </Text>
        ) : (
          <View style={{ gap: spacing.xs + 2 }}>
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
                        flexDirection: rowDirection,
                        backgroundColor: isLeader
                          ? colors.semantic.error.bg
                          : colors.surfaceElevated,
                        borderColor: isLeader
                          ? colors.semantic.error.border
                          : colors.border,
                        borderWidth: isLeader ? borders.medium : borders.hairline,
                        borderRadius: radii.md,
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.sm,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        isLeader ? type.cardTitle : type.bodyStrong,
                        {
                          color: isLeader
                            ? colors.semantic.error.text
                            : colors.inkPrimary,
                        },
                      ]}
                    >
                      {targetPlayer?.name || targetId}
                    </Text>
                    <StatusChip
                      label={t("votesCount", { count })}
                      tone={isLeader ? "danger" : "muted"}
                      icon={isLeader ? "scales" : undefined}
                    />
                  </View>
                );
              })}
          </View>
        )}
      </View>

      <SealButton
        label={t("resolveVote")}
        icon="scales"
        showSeal
        onPress={onResolveVoting}
        variant="primary"
        size="large"
        style={styles.fullWidth}
      />

      {/* Target Selection Modal */}
      <Modal
        visible={Boolean(activeVoter)}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveVoter(null)}
      >
        <View
          style={[
            styles.modalOverlay,
            { backgroundColor: colors.scrim, padding: spacing.lg },
          ]}
        >
          <View
            style={[
              styles.modalCard,
              elevation.floating,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <View pointerEvents="none" style={styles.cornerTL}>
              <CornerFlourish color={colors.goldLeaf} size={14} position="tl" />
            </View>
            <View pointerEvents="none" style={styles.cornerTR}>
              <CornerFlourish color={colors.goldLeaf} size={14} position="tr" />
            </View>

            <ChapterTitle
              title={t("castVoteForVoter", { name: activeVoter?.name || "" })}
              size="section"
              align="center"
            />

            <OrnamentDivider variant="vines" />

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={{ gap: spacing.xs + 2 }}
              showsVerticalScrollIndicator={false}
            >
              {selectableTargets
                .filter((p) => p.id !== activeVoter?.id)
                .map((player) => (
                  <Pressable
                    key={player.id}
                    onPress={() => handleSelectTarget(player.id)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.targetOption,
                      {
                        flexDirection: rowDirection,
                        minHeight: spacing.touchMin + 4,
                        backgroundColor: pressed
                          ? colors.surfacePressed
                          : colors.surfaceElevated,
                        borderColor: colors.borderStrong,
                        borderWidth: borders.hairline,
                        borderRadius: radii.md,
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.sm + 2,
                        gap: spacing.sm,
                      },
                    ]}
                  >
                    <StorybookIcon
                      name="swords"
                      size={16}
                      color={colors.semantic.error.icon}
                    />
                    <Text
                      style={[
                        type.bodyStrong,
                        { color: colors.inkPrimary, textAlign, flex: 1 },
                      ]}
                    >
                      {player.name}
                    </Text>
                  </Pressable>
                ))}

              {canAbstain && (
                <Pressable
                  onPress={() => handleSelectTarget("abstain")}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.targetOption,
                    {
                      flexDirection: rowDirection,
                      minHeight: spacing.touchMin + 4,
                      backgroundColor: pressed
                        ? colors.surfacePressed
                        : colors.surfaceSunken,
                      borderColor: colors.border,
                      borderWidth: borders.hairline,
                      borderStyle: "dashed",
                      borderRadius: radii.md,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm + 2,
                      gap: spacing.sm,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="scales"
                    size={16}
                    color={colors.inkSecondary}
                  />
                  <Text
                    style={[
                      type.body,
                      styles.italicText,
                      { color: colors.inkSecondary, textAlign, flex: 1 },
                    ]}
                  >
                    {t("abstain")}
                  </Text>
                </Pressable>
              )}
            </ScrollView>

            <SealButton
              label={t("cancel")}
              variant="secondary"
              size="regular"
              onPress={() => setActiveVoter(null)}
              style={styles.fullWidth}
            />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerCard: {
    width: "100%",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 8,
    left: 8,
  },
  cornerTR: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  scalesCrest: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  centered: {
    textAlign: "center",
  },
  fullWidth: {
    width: "100%",
  },
  voterRow: {
    alignItems: "center",
  },
  voterCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  statusRow: {
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 2,
  },
  targetBadge: {
    alignItems: "center",
    flexShrink: 0,
  },
  tallyCard: {
    width: "100%",
  },
  tallyHeaderRow: {
    alignItems: "center",
  },
  tallyRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    position: "relative",
    overflow: "hidden",
  },
  modalScroll: {
    maxHeight: 320,
  },
  targetOption: {
    alignItems: "center",
  },
  italicText: {
    fontStyle: "italic",
  },
});

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import { HANDOFF_STAGES } from "../../game/engine/constants";
import { PLAYER_STATUS, hasStatus } from "../../game/engine/PlayerStatusSystem";
import { ORNAMENTS, StorybookIcon } from "../../assets";
import {
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
  Banner,
} from "../../components/storybook";

const { CornerFlourish } = ORNAMENTS;

export default function PassPlayVotingView({
  gameState,
  onSetStage,
  onSubmitVote,
  onRevealMayor = null,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t } = useI18n();

  const { passPlay, players } = gameState;
  const currentVoterId = passPlay?.handoffQueue?.[passPlay?.handoffIndex];
  const currentVoter = players.find((p) => p.id === currentVoterId);
  const stage = passPlay?.handoffStage || HANDOFF_STAGES.HANDOFF;

  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [selectedRavenTargetId, setSelectedRavenTargetId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    setSelectedCandidateId(null);
    setSelectedRavenTargetId(null);
    setErrorMsg(null);
  }, [currentVoterId]);

  if (!currentVoter) {
    return null;
  }

  const livingPlayers = players.filter((p) => p.alive);
  const ballotCandidates =
    Array.isArray(gameState.voteRevoteCandidates) &&
    gameState.voteRevoteCandidates.length > 0
      ? livingPlayers.filter((p) =>
          gameState.voteRevoteCandidates.includes(p.id),
        )
      : livingPlayers;
  const isRavenWhileVoting =
    (gameState.settings?.ravenNapTiming || "before_votes") === "after_votes";
  const showRavenCurseOnBallot =
    isRavenWhileVoting && currentVoter.roleId === "raven";
  const isDay1 = (gameState.dayNumber || gameState.nightNumber || 1) === 1;
  const allowAbstain = isDay1;
  const canSelfRevealMayor =
    Boolean(onRevealMayor) &&
    (gameState.mayorOption || "elected") === "role" &&
    !gameState.revealedMayorId &&
    currentVoter.roleId === "mayor" &&
    currentVoter.alive;

  // ---------------------------------------------------------------------------
  // Stage: Handoff
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.HANDOFF) {
    return (
      <ScrollView
        contentContainerStyle={[
          styles.centeredContainer,
          { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
        style={styles.container}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.md,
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
              styles.ballotCrest,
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

          <StatusChip
            label={t("turnProgressLabel", {
              current: (passPlay?.handoffIndex || 0) + 1,
              total: passPlay?.handoffQueue?.length || 1,
            })}
            tone="village"
            icon="scales"
          />

          <ChapterTitle
            kicker={t("tribunalKicker")}
            title={t("givePhoneTo", { name: currentVoter.name })}
            subtitle={t("secretVotingInstructions")}
            size="chapter"
            align="center"
          />

          {isRavenWhileVoting && (
            <Banner
              variant="warning"
              message={t("ravenVotesMustBePrivateWarning")}
              tornEdge={false}
            />
          )}

          <OrnamentDivider variant="vines" />

          <SealButton
            label={t("imReady")}
            icon="check"
            showSeal
            onPress={() => onSetStage(HANDOFF_STAGES.CONFIRM)}
            variant="primary"
            size="large"
            style={styles.actionBtn}
          />
        </View>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Stage: Privacy Confirmation Gate
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.CONFIRM) {
    return (
      <ScrollView
        contentContainerStyle={[
          styles.centeredContainer,
          { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
        style={styles.container}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.md,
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
              styles.ballotCrest,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name="lock"
              size={26}
              color={colors.goldOnSurface}
            />
          </View>

          <ChapterTitle
            kicker={t("privateBallotKicker")}
            title={currentVoter.name}
            subtitle={t("ensurePrivate")}
            size="chapter"
            align="center"
          />

          {isRavenWhileVoting && (
            <Banner
              variant="warning"
              message={t("ravenVotesMustBePrivateWarning")}
              tornEdge={false}
            />
          )}

          <OrnamentDivider variant="vines" />

          <SealButton
            label={t("castVote")}
            icon="scales"
            showSeal
            onPress={() => onSetStage(HANDOFF_STAGES.ACTIVE)}
            variant="primary"
            size="large"
            style={styles.actionBtn}
          />
        </View>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Stage: Active Secret Ballot
  // ---------------------------------------------------------------------------
  const handleConfirmVote = () => {
    if (!selectedCandidateId) {
      setErrorMsg(t("secretVotingInstructions"));
      return;
    }

    const voteTarget =
      selectedCandidateId === "ABSTAIN" ? null : selectedCandidateId;
    const voteOptions =
      showRavenCurseOnBallot && selectedRavenTargetId
        ? { ravenTargetId: selectedRavenTargetId }
        : undefined;
    setSelectedCandidateId(null);
    setSelectedRavenTargetId(null);
    setErrorMsg(null);
    onSubmitVote(currentVoter.id, voteTarget, voteOptions);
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
      <View
        style={[
          styles.ballotHeader,
          {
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
          <CornerFlourish color={colors.goldLeaf} size={14} position="tl" />
        </View>
        <View pointerEvents="none" style={styles.cornerTR}>
          <CornerFlourish color={colors.goldLeaf} size={14} position="tr" />
        </View>

        <ChapterTitle
          kicker={t("privateBallotKicker")}
          title={t("secretBallotFor", { name: currentVoter.name })}
          subtitle={t("secretVotingInstructions")}
          size="section"
        />
      </View>

      {isRavenWhileVoting && (
        <Banner
          variant="warning"
          message={t("ravenVotesMustBePrivateWarning")}
          tornEdge={false}
        />
      )}

      {/* Option 2 Mayor: ONLY the Mayor themselves can choose to reveal */}
      {canSelfRevealMayor && (
        <SealButton
          label={t("mayorSelfRevealButton")}
          icon="crown"
          variant="secondary"
          size="regular"
          onPress={() => onRevealMayor(currentVoter.id)}
          style={styles.actionBtn}
        />
      )}

      {/* Living Candidates List */}
      <View style={{ gap: spacing.sm }}>
        {ballotCandidates.map((player) => {
          const isSelected = selectedCandidateId === player.id;
          const isSelf = player.id === currentVoter.id;
          const isMayor =
            hasStatus(player, PLAYER_STATUS.ELECTED_MAYOR, gameState) ||
            hasStatus(player, PLAYER_STATUS.REVEALED_MAYOR, gameState) ||
            player.id ===
              (gameState.revealedMayorId ||
                ((gameState.mayorOption || "elected") !== "role"
                  ? gameState.mayorPlayerId || gameState.mayorId
                  : null));
          const isSilenced =
            hasStatus(player, PLAYER_STATUS.SILENCED, gameState) ||
            player.id === gameState.silencedPlayerId;

          return (
            <Pressable
              key={player.id}
              onPress={() => {
                setErrorMsg(null);
                setSelectedCandidateId(player.id);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={({ pressed }) => [
                styles.candidateRow,
                {
                  flexDirection: rowDirection,
                  minHeight: spacing.touchMin + 8,
                  backgroundColor: isSelected
                    ? colors.semantic.error.bg
                    : pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.semantic.error.border
                    : colors.borderStrong,
                  borderWidth: isSelected ? borders.medium : borders.hairline,
                  borderRadius: radii.md,
                  paddingVertical: spacing.sm + 2,
                  paddingHorizontal: spacing.md,
                  gap: spacing.sm,
                },
              ]}
            >
              <View
                style={[
                  styles.avatarCircle,
                  {
                    borderColor: isSelected
                      ? colors.semantic.error.border
                      : colors.border,
                    borderWidth: borders.hairline,
                    backgroundColor: colors.surfaceElevated,
                  },
                ]}
              >
                <StorybookIcon
                  name={isMayor ? "crown" : isSilenced ? "lock" : "users"}
                  size={15}
                  color={
                    isSelected
                      ? colors.semantic.error.icon
                      : isMayor
                      ? colors.goldInk
                      : colors.inkMuted
                  }
                />
              </View>

              <View style={styles.candidateTextCol}>
                <Text
                  style={[
                    isSelected ? type.cardTitle : type.bodyStrong,
                    {
                      color: isSelected
                        ? colors.semantic.error.text
                        : colors.inkPrimary,
                      textAlign,
                    },
                  ]}
                >
                  {player.name} {isSelf ? `(${t("you") || "You"})` : ""}
                </Text>
                {(isMayor || isSilenced) && (
                  <View
                    style={[
                      styles.chipRow,
                      { flexDirection: rowDirection, gap: spacing.xxs },
                    ]}
                  >
                    {isMayor && (
                      <StatusChip
                        label={t("mayorBadge") || "Mayor"}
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
                  </View>
                )}
              </View>

              <View
                style={[
                  styles.radioCircle,
                  {
                    borderColor: isSelected
                      ? colors.waxPrimary
                      : colors.borderStrong,
                    backgroundColor: isSelected
                      ? colors.waxPrimary
                      : colors.surfaceElevated,
                  },
                ]}
              >
                {isSelected && (
                  <StorybookIcon
                    name="check"
                    size={13}
                    color={colors.onWax}
                  />
                )}
              </View>
            </Pressable>
          );
        })}

        {/* Day 2+ forced voting notice */}
        {!allowAbstain && (
          <Banner
            variant="info"
            message={t("noAbstainDay2Note")}
            tornEdge={false}
          />
        )}

        {/* Abstain Option (Day 1 ONLY) */}
        {allowAbstain && (
        <Pressable
          onPress={() => {
            setErrorMsg(null);
            setSelectedCandidateId("ABSTAIN");
          }}
          accessibilityRole="button"
          accessibilityState={{ selected: selectedCandidateId === "ABSTAIN" }}
          style={({ pressed }) => [
            styles.candidateRow,
            {
              flexDirection: rowDirection,
              minHeight: spacing.touchMin + 8,
              backgroundColor:
                selectedCandidateId === "ABSTAIN"
                  ? colors.goldSurface
                  : pressed
                  ? colors.surfacePressed
                  : colors.surface,
              borderColor:
                selectedCandidateId === "ABSTAIN"
                  ? colors.goldLeaf
                  : colors.border,
              borderWidth:
                selectedCandidateId === "ABSTAIN"
                  ? borders.medium
                  : borders.hairline,
              borderStyle: "dashed",
              borderRadius: radii.md,
              paddingVertical: spacing.sm + 2,
              paddingHorizontal: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.avatarCircle,
              {
                borderColor:
                  selectedCandidateId === "ABSTAIN"
                    ? colors.goldLeaf
                    : colors.border,
                borderWidth: borders.hairline,
                backgroundColor: colors.surfaceElevated,
              },
            ]}
          >
            <StorybookIcon
              name="scales"
              size={15}
              color={
                selectedCandidateId === "ABSTAIN"
                  ? colors.goldOnSurface
                  : colors.inkSecondary
              }
            />
          </View>
          <View style={styles.candidateTextCol}>
            <Text
              style={[
                selectedCandidateId === "ABSTAIN"
                  ? type.bodyStrong
                  : type.body,
                styles.italicText,
                {
                  color:
                    selectedCandidateId === "ABSTAIN"
                      ? colors.goldOnSurface
                      : colors.inkSecondary,
                  textAlign,
                },
              ]}
            >
              {t("abstainVote")}
            </Text>
          </View>
          <View
            style={[
              styles.radioCircle,
              {
                borderColor:
                  selectedCandidateId === "ABSTAIN"
                    ? colors.goldLeaf
                    : colors.borderStrong,
                backgroundColor:
                  selectedCandidateId === "ABSTAIN"
                    ? colors.waxPrimary
                    : colors.surfaceElevated,
              },
            ]}
          >
            {selectedCandidateId === "ABSTAIN" && (
              <StorybookIcon name="check" size={13} color={colors.onWax} />
            )}
          </View>
        </Pressable>
        )}
      </View>

      {/* Option A ("While voting"): Raven's private +2 curse selector on their ballot */}
      {showRavenCurseOnBallot && (
        <View
          style={[
            styles.ballotHeader,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.chipRow,
              { flexDirection: rowDirection, gap: spacing.xs },
            ]}
          >
            <StorybookIcon name="feather" size={16} color={colors.goldInk} />
            <Text style={[type.cardTitle, { color: colors.goldInk, textAlign }]}>
              {t("ravenVoteCurseLabel")}
            </Text>
          </View>
          <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
            {t("ravenVoteCurseDesc")}
          </Text>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((player) => {
              const isMarked = selectedRavenTargetId === player.id;
              return (
                <Pressable
                  key={`raven-${player.id}`}
                  onPress={() =>
                    setSelectedRavenTargetId(isMarked ? null : player.id)
                  }
                  accessibilityRole="button"
                  accessibilityState={{ selected: isMarked }}
                  style={({ pressed }) => [
                    styles.candidateRow,
                    {
                      flexDirection: rowDirection,
                      minHeight: spacing.touchMin,
                      backgroundColor: isMarked
                        ? colors.goldSurface
                        : pressed
                        ? colors.surfacePressed
                        : colors.surfaceElevated,
                      borderColor: isMarked
                        ? colors.goldLeaf
                        : colors.borderStrong,
                      borderWidth: isMarked
                        ? borders.medium
                        : borders.hairline,
                      borderRadius: radii.md,
                      paddingVertical: spacing.xs + 2,
                      paddingHorizontal: spacing.md,
                      gap: spacing.sm,
                    },
                  ]}
                >
                  <Text
                    style={[
                      isMarked ? type.bodyStrong : type.body,
                      {
                        flex: 1,
                        color: isMarked
                          ? colors.goldOnSurface
                          : colors.inkPrimary,
                        textAlign,
                      },
                    ]}
                  >
                    {player.name}
                  </Text>
                  {isMarked && (
                    <StorybookIcon
                      name="feather"
                      size={15}
                      color={colors.goldOnSurface}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {Boolean(errorMsg) && (
        <Banner variant="error" message={errorMsg} tornEdge={false} />
      )}

      <SealButton
        label={t("hideAndPass")}
        icon="lock"
        showSeal
        onPress={handleConfirmVote}
        variant="primary"
        size="large"
        style={styles.actionBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centeredContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  ballotHeader: {
    width: "100%",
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
  ballotCrest: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtn: {
    width: "100%",
  },
  candidateRow: {
    justifyContent: "space-between",
    alignItems: "center",
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  candidateTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  chipRow: {
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 2,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  italicText: {
    fontStyle: "italic",
  },
});

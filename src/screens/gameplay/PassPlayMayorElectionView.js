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
import { ORNAMENTS, StorybookIcon } from "../../assets";
import {
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  Banner,
} from "../../components/storybook";

const { CornerFlourish } = ORNAMENTS;

export default function PassPlayMayorElectionView({
  gameState,
  onSetStage,
  onSetCandidates,
  onSubmitVote,
  onProceedToDiscussion,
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

  const { passPlay, players, mayorElection } = gameState;
  const currentVoterId = passPlay?.handoffQueue?.[passPlay?.handoffIndex];
  const currentVoter = players?.find((p) => p.id === currentVoterId);
  const stage = passPlay?.handoffStage || HANDOFF_STAGES.HANDOFF;

  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [nominatedIds, setNominatedIds] = useState([]);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    setSelectedCandidateId(null);
    setErrorMsg(null);
  }, [currentVoterId, mayorElection?.round]);

  const toggleNominee = (playerId) => {
    setErrorMsg(null);
    setNominatedIds((prev) =>
      prev.includes(playerId)
        ? prev.filter((id) => id !== playerId)
        : [...prev, playerId],
    );
  };

  // ---------------------------------------------------------------------------
  // Nomination Gate: Village picks which players nominated themselves as Mayor
  // ---------------------------------------------------------------------------
  if (mayorElection && mayorElection.nominationsConfirmed === false) {
    const livingPlayers = (players || []).filter((p) => p.alive);
    const handleConfirmNominees = () => {
      if (nominatedIds.length === 0) {
        setErrorMsg(t("mayorNominateAtLeastOne"));
        return;
      }
      setErrorMsg(null);
      if (typeof onSetCandidates === "function") {
        const res = onSetCandidates(nominatedIds);
        if (res && res.success === false) {
          setErrorMsg(res.error);
        }
      }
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
            elevation.card,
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
            kicker={t("mayorNominationKicker")}
            title={t("mayorNominationTitle")}
            subtitle={t("mayorNominationSubtitle")}
            size="section"
          />
        </View>

        <View style={{ gap: spacing.sm }}>
          {livingPlayers.map((player) => {
            const isNominated = nominatedIds.includes(player.id);
            return (
              <Pressable
                key={player.id}
                onPress={() => toggleNominee(player.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isNominated }}
                style={({ pressed }) => [
                  styles.candidateRow,
                  {
                    flexDirection: rowDirection,
                    minHeight: spacing.touchMin + 6,
                    backgroundColor: isNominated
                      ? colors.goldSurface
                      : pressed
                      ? colors.surfacePressed
                      : colors.surface,
                    borderColor: isNominated
                      ? colors.goldLeaf
                      : colors.borderStrong,
                    borderWidth: isNominated ? borders.medium : borders.hairline,
                    borderRadius: radii.md,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm + 2,
                    gap: spacing.sm,
                  },
                ]}
              >
                <Text
                  style={[
                    isNominated ? type.cardTitle : type.bodyStrong,
                    styles.candidateName,
                    {
                      color: isNominated
                        ? colors.goldOnSurface
                        : colors.inkPrimary,
                      textAlign,
                    },
                  ]}
                >
                  {player.name}
                </Text>
                <View
                  style={[
                    styles.checkCircle,
                    {
                      backgroundColor: isNominated
                        ? colors.waxPrimary
                        : colors.surfaceElevated,
                      borderColor: isNominated
                        ? colors.waxBorder
                        : colors.border,
                      borderWidth: borders.hairline,
                    },
                  ]}
                >
                  {isNominated && (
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
        </View>

        {Boolean(errorMsg) && (
          <Banner variant="error" message={errorMsg} tornEdge={false} />
        )}

        <SealButton
          label={
            nominatedIds.length === 1
              ? t("mayorConfirmSingleNominee")
              : t("mayorStartElectionVote", { count: nominatedIds.length })
          }
          icon="crown"
          showSeal
          disabled={nominatedIds.length === 0}
          onPress={handleConfirmNominees}
          variant="primary"
          size="large"
          style={styles.actionBtn}
        />
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Resolved Screen: Public Mayor Announcement
  // ---------------------------------------------------------------------------
  if (mayorElection?.resolved && mayorElection.electedMayorId) {
    const electedMayor = players.find(
      (p) => p.id === mayorElection.electedMayorId,
    );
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
            elevation.card,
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
              styles.mayorCrest,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name="crown"
              size={26}
              color={colors.goldOnSurface}
            />
          </View>

          <ChapterTitle
            kicker={t("mayorLeadershipKicker")}
            title={t("mayorElectedTitle")}
            size="chapter"
            align="center"
          />

          <OrnamentDivider variant="vines" />

          <Text
            style={[
              type.section,
              styles.centeredText,
              { color: colors.inkPrimary },
            ]}
          >
            {t("mayorElectedNotice", { name: electedMayor?.name || "" })}
          </Text>

          <SealButton
            label={
              mayorElection?.isPreNight1
                ? t("startFirstNightButton")
                : t("continue")
            }
            icon={mayorElection?.isPreNight1 ? "moon" : "sun"}
            showSeal
            onPress={onProceedToDiscussion}
            variant="primary"
            size="large"
            style={styles.actionBtn}
          />
        </View>
      </ScrollView>
    );
  }

  if (!currentVoter) {
    return null;
  }

  const candidateIds =
    mayorElection?.candidates ||
    players.filter((p) => p.alive).map((p) => p.id);
  const eligibleCandidates = players.filter(
    (p) => p.alive && candidateIds.includes(p.id),
  );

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
            elevation.card,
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
              styles.mayorCrest,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name="crown"
              size={26}
              color={colors.goldOnSurface}
            />
          </View>

          <ChapterTitle
            kicker={t("mayorElectionBallotKicker")}
            title={t("givePhoneTo", { name: currentVoter.name })}
            subtitle={t("secretMayorVotingInstructions")}
            size="chapter"
            align="center"
          />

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
            elevation.card,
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
              styles.mayorCrest,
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

          <OrnamentDivider variant="vines" />

          <SealButton
            label={t("voteForMayor")}
            icon="crown"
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
      setErrorMsg(t("chooseMayorPrompt"));
      return;
    }

    const voteTarget = selectedCandidateId;
    setSelectedCandidateId(null);
    setErrorMsg(null);
    onSubmitVote(currentVoter.id, voteTarget);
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
          elevation.card,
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
          kicker={t("mayorElectionBallotKicker")}
          title={currentVoter.name}
          subtitle={t("chooseMayorPrompt")}
          size="section"
        />

        {mayorElection?.isTie && (
          <Banner
            variant="warning"
            message={t("mayorRevoteTie")}
            tornEdge={false}
            style={{ marginTop: spacing.xs }}
          />
        )}
      </View>

      {/* Eligible Candidates List */}
      <View style={{ gap: spacing.sm }}>
        {eligibleCandidates.map((player) => {
          const isSelected = selectedCandidateId === player.id;
          const isSelf = player.id === currentVoter.id;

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
                  minHeight: spacing.touchMin + 6,
                  backgroundColor: isSelected
                    ? colors.goldSurface
                    : pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.goldLeaf
                    : colors.borderStrong,
                  borderWidth: isSelected ? borders.medium : borders.hairline,
                  borderRadius: radii.md,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm + 2,
                  gap: spacing.sm,
                },
              ]}
            >
              <Text
                style={[
                  isSelected ? type.cardTitle : type.bodyStrong,
                  styles.candidateName,
                  {
                    color: isSelected
                      ? colors.goldOnSurface
                      : colors.inkPrimary,
                    textAlign,
                  },
                ]}
              >
                {player.name} {isSelf ? `(${t("you") || "You"})` : ""}
              </Text>
              <View
                style={[
                  styles.checkCircle,
                  {
                    backgroundColor: isSelected
                      ? colors.waxPrimary
                      : colors.surfaceElevated,
                    borderColor: isSelected ? colors.waxBorder : colors.border,
                    borderWidth: borders.hairline,
                  },
                ]}
              >
                {isSelected && (
                  <StorybookIcon
                    name="crown"
                    size={13}
                    color={colors.onWax}
                  />
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      {Boolean(errorMsg) && (
        <Banner variant="error" message={errorMsg} tornEdge={false} />
      )}

      <SealButton
        label={t("confirmMayorVote")}
        icon="crown"
        showSeal
        onPress={handleConfirmVote}
        disabled={!selectedCandidateId}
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
  mayorCrest: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  centeredText: {
    textAlign: "center",
  },
  actionBtn: {
    width: "100%",
  },
  candidateRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  candidateName: {
    flex: 1,
    minWidth: 0,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
